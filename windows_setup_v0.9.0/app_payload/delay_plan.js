/* Delay Plans share the curve interpolation and SavGol engine with Spectra. */
const delayPlanView = {key: "", plan: null, selected: new Set(), slice: 0, request: 0, prefs: new Map(), redraw: null, imageChannel: ''};

function prepareDelayPlan(plan, channel, group, options = {}) {
  const points = plan.points.filter(p => group === -1 || p.shape === group);
  const usable = points.filter(p => p.data && !p.error && (!p.incomplete || options.includeIncomplete));
  const source = [];
  const skipped = [];
  for (const point of usable) {
    const series = point.data.series.find(s => s.name === channel);
    if (!series) { skipped.push(point.index); continue; }
    const x = point.data.rows.map(row => row[0]);
    const y = series.values.map((value, i) => series.valid[i] && Number.isFinite(value) ? value : NaN);
    if (new Set(x.filter(Number.isFinite)).size < 2 || !y.some(Number.isFinite)) { skipped.push(point.index); continue; }
    source.push({label: point.label || `Point ${point.index}`, point, x, y});
  }
  if (!source.length) return {points, bundles: [], x: [], skipped, step: null};
  const axes=plan.points.filter(p=>p.data&&!p.error&&(!p.incomplete||options.includeIncomplete)).map(p=>({x:p.data.rows.map(r=>r[0])}));
  const aligned = alignTimeBundles(source, options.step || 0, axes);
  const window = options.window ?? 5, poly = options.poly ?? 2;
  if (options.smooth && (!Number.isInteger(window) || window < 2 || !Number.isInteger(poly) || poly < 0 || poly >= (window % 2 ? window : window+1))) {
    throw new Error("SavGol requires 0 ≤ Poly < effective odd Window. Use Window 0 or 1 to turn it off.");
  }
  const bundles = aligned.bundles.map((bundle, i) => ({...bundle, point: source[i].point,
    y: options.smooth ? smoothFiniteTimeSegments(bundle.y, window, poly) : bundle.y}));
  return {points, bundles, x: bundles[0].x, step: aligned.step, skipped};
}

function delayGridValues(group, points, bundles, slice) {
  const values = Array(group.nx * group.ny).fill(NaN);
  const indices = Array(values.length).fill(null);
  const byIndex = new Map(bundles.map(b => [b.point.index, b]));
  for (const point of points) {
    if (point.shape !== group.index) continue;
    const cell = point.row * group.nx + point.col;
    indices[cell] = point.index;
    const bundle = byIndex.get(point.index);
    values[cell] = bundle ? bundle.y[slice] : NaN;
  }
  return {values, indices};
}

function delayCsv(plan, processed, channel, options, selected = null) {
  const quote = s => `"${String(s ?? "").replace(/"/g, '""').replace(/[\r\n]+/g, " ")}"`;
  const bundles = processed.bundles.filter(b => !selected || selected.has(b.point.index));
  const lines = [`# plan,${quote(plan.path)}`, `# channel,${quote(channel)}`, '# signal_unit,unspecified',
    '# processing,duplicate valid mean; linear interpolation on full set time range; no extrapolation; invalid gaps retained',
    `# step_ps,${processed.step ?? ""}`, `# savgol,${options.smooth ? `window=${options.window % 2 ? options.window : options.window+1};poly=${options.poly};short valid segments unchanged` : "off"}`,
    `# include_incomplete,${Boolean(options.includeIncomplete)}`, '# missing_values,empty cell',
    `# scan_geometry_um,${quote(JSON.stringify(plan.geometry))}`];
  for (const b of bundles) lines.push(`# point,${b.point.index},${quote(b.point.path)},${quote(JSON.stringify({point_index:b.point.point_index,repeat_index:b.point.repeat_index,sequence_index:b.point.sequence_index,target:b.point.target,readback:b.point.readback,shape:b.point.shape,row:b.point.row,col:b.point.col,status:b.point.status,sampling_shortfall:b.point.sampling_shortfall}))}`);
  lines.push(['time_ps', ...bundles.map(b => quote(b.label))].join(','));
  processed.x.forEach((x, i) => lines.push([x, ...bundles.map(b => Number.isFinite(b.y[i]) ? b.y[i] : '')].join(',')));
  return lines.join('\n') + '\n';
}

function delaySliceCsv(plan, group, processed, channel, slice, options) {
  const grid = delayGridValues(group, processed.points, processed.bundles, slice);
  const head = delayCsv(plan, {...processed, x: []}, channel, options).split('\n').filter(s => s.startsWith('#'));
  head.push(`# delay_ps,${processed.x[slice]}`, `# shape_index,${group.index}`, `# grid_bounds_uv,${JSON.stringify([group.a, group.b])}`,
    '# layout,rows=image Y; columns=image X; zero-based grid indices; serpentine acquisition reordered',
    ['y_grid / x_grid', ...Array.from({length: group.nx}, (_, i) => i)].join(','));
  for (let y=0; y<group.ny; y++) head.push([y, ...grid.values.slice(y*group.nx,(y+1)*group.nx).map(v => Number.isFinite(v) ? v : '')].join(','));
  return head.join('\n') + '\n';
}

async function renderDelayPlanPanel(run, renderToken) {
  const panel = document.getElementById('delay-plan-panel');
  const key = `${state.summary?.dataset_dir}:${run.id}`;
  const previous = delayPlanView.requestedPath || (delayPlanView.key === key ? delayPlanView.plan?.path : null);
  delayPlanView.requestedPath=null;
  const plans = run.delay_plans || [];
  panel.innerHTML = `
    <div class="delay-plan-layout">
      <aside class="panel control-panel">
        <label for="dp-plan">Plan</label><select id="dp-plan"></select>
        <p id="dp-status" class="muted" role="status"></p>
        <label for="dp-group">Shape</label><select id="dp-group"></select>
        <label for="dp-channel">Signal</label><select id="dp-channel"></select>
        <label for="dp-image-channel">Image channel</label><select id="dp-image-channel"></select>
        <div class="grid-two"><label>SavGol Window<input id="dp-window" type="number" value="2" min="0" step="1" title="0 or 1: off; even windows round up" /></label><label>Poly<input id="dp-poly" type="number" value="1" min="0" /></label></div>
        <details><summary>Time settings</summary><label for="dp-step">Step (ps) · blank = Auto</label><input id="dp-step" type="number" min="0" step="any" placeholder="Auto" /><p class="muted">Full set range. Unmeasured intervals stay empty. Window 0 or 1 turns smoothing off.</p><p id="dp-processing" class="muted" role="status"></p></details>
        <label class="toggle"><input id="dp-incomplete" type="checkbox" /> Include incomplete curves</label>
        <div class="delay-actions"><button id="dp-all" class="action-button">Select saved</button><button id="dp-none" class="action-button">Clear</button></div>
        <div id="dp-points" class="spectrum-list compact-list"></div>
        <button id="dp-spectra" class="action-button">Compare in Spectra ↗</button>
      </aside>
      <div class="plot-stack">
        <p id="dp-error" role="alert" hidden></p>
        <div class="delay-images">
          <div class="panel"><strong>Measurement map</strong><p class="muted">Filled: measured readback · hollow: planned / unavailable</p><canvas id="dp-map" height="300"></canvas></div>
          <div class="panel"><strong id="dp-slice-title">Delay slice</strong><p id="dp-color-scale" class="muted"></p><canvas id="dp-slice" height="300"></canvas></div>
        </div>
        <div class="panel delay-slider"><label for="dp-slider" id="dp-delay-label">Delay (ps)</label><input id="dp-slider" type="range" min="0" max="1" value="0" step="1" /><div class="delay-actions"><button id="dp-prev" class="action-button" aria-label="Previous delay">←</button><button id="dp-next" class="action-button" aria-label="Next delay">→</button><button id="dp-slice-csv" class="action-button">Slice CSV</button><button id="dp-png" class="action-button">Export PNG</button></div></div>
        <div class="panel"><div class="delay-actions"><strong>Selected delay curves</strong><button id="dp-csv" class="action-button">Curves CSV</button><button id="dp-fit" class="action-button">Reset zoom</button></div><p id="dp-legend" class="muted"></p><canvas id="dp-curves" height="300"></canvas><p id="dp-hover" class="muted">Click the plot to choose a delay. Scroll to zoom.</p></div>
        <details><summary>Acquisition details</summary><div id="dp-issues" class="muted"></div></details>
      </div>
    </div>`;
  const panelRoot = panel.firstElementChild;
  const el = id => panelRoot.querySelector(`#dp-${id}`);
  plans.forEach((plan,i) => el('plan').add(new Option(`Plan ${i+1} · ${[...new Set(plan.groups.map(g=>g.kind))].join('+') || 'points'} · ${plan.saved_count}/${plan.total} · ${plan.phase}`, plan.path)));
  if (plans.some(p => p.path === previous)) el('plan').value = previous;
  for (const image of run.images || []) el('image-channel').add(new Option(image.display_name, image.path));
  if(!run.images?.length)el('image-channel').add(new Option('No source image available',''));
  const topo = (run.images || []).find(i => /^TopographyFwd$/i.test(i.display_name));
  if (topo) el('image-channel').value = topo.path;
  const preferredImage=(run.images || []).find(i=>i.display_name===delayPlanView.imageChannel);
  if(preferredImage)el('image-channel').value=preferredImage.path;
  let plan, processed, options, preview, plotGeometry, plotView = null, hitMap = [], hitSlice = [];
  let channel = '', groupIndex = -1;
  const alive = () => renderToken === state.viewRenderToken && state.selectedTab === 'hyper' && panel.firstElementChild === panelRoot;
  const exportCsv = (text, name) => downloadBlob(new Blob([text], {type:'text/csv;charset=utf-8'}), name);
  const chosen = () => processed?.bundles.filter(b => delayPlanView.selected.has(b.point.index)) || [];
  const toggle = index => { if (delayPlanView.selected.has(index)) delayPlanView.selected.delete(index); else delayPlanView.selected.add(index); draw(); };

  function drawMap() {
    const canvas = el('map'), width = Math.max(250, canvas.parentElement.clientWidth-28), height=300;
    let rect;
    if (preview) rect = renderHeatmapToCanvas(canvas, preview, width, height, 0, 100);
    else {
      const ctx = setCanvasSize(canvas,width,height); fillPlotBackground(ctx,width,height);
      rect = fittedImageRect(plan.geometry.x_range_um || 1,plan.geometry.y_range_um || 1,width,height);
      ctx.fillStyle='#26384a';ctx.fillRect(rect.x,rect.y,rect.width,rect.height);
    }
    const ctx=canvas.getContext('2d'); hitMap=[];
    for (const point of processed.points) {
      const p=point.position || point.target_position;
      if (!p?.in_bounds) continue;
      const x=rect.x+p.norm_x*rect.width, y=rect.y+p.norm_y*rect.height;
      const selected=delayPlanView.selected.has(point.index);
      ctx.strokeStyle=selected?'#ffcc66':'#63d6ef'; ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=selected?3:1.5;
      ctx.beginPath();ctx.arc(x,y,selected?6:4,0,Math.PI*2);
      if(point.path && point.position) ctx.fill(); else ctx.stroke();
      if(plan.points.length<100){ctx.font='11px sans-serif';ctx.fillText(String(point.index),x+7,y-5);}
      hitMap.push({x,y,index:point.index});
    }
  }

  function drawSlice() {
    const canvas=el('slice'),width=Math.max(250,canvas.parentElement.clientWidth-28),height=300;
    const ctx=setCanvasSize(canvas,width,height);fillPlotBackground(ctx,width,height);hitSlice=[];
    const group=plan.groups.find(g=>g.index===groupIndex);
    const finite=[];
    let values=[],indices=[],nx=0,ny=0,aspect=1;
    if (group?.kind==='grid') {
      ({values,indices}=delayGridValues(group,processed.points,processed.bundles,delayPlanView.slice));
      nx=group.nx;ny=group.ny;
      aspect=Math.abs((group.b.u-group.a.u)*plan.geometry.x_range_um/((group.b.v-group.a.v)*plan.geometry.y_range_um));
      el('slice-title').textContent=`Grid ${nx} × ${ny} · Delay slice`;
    } else if(group?.kind==='line' && processed.x.length) {
      nx=processed.x.length;ny=group.count;aspect=1.7;
      const byIndex=new Map(processed.bundles.map(b=>[b.point.index,b]));
      for(const p of processed.points){const b=byIndex.get(p.index);for(let i=0;i<nx;i++){values.push(b?b.y[i]:NaN);indices.push(p.index);}}
      el('slice-title').textContent='Line: distance × delay';
    } else { el('slice-title').textContent='Point values at selected delay'; }
    // Hold the color range fixed while scrubbing delay: brightness stays comparable.
    for(const b of processed.bundles)for(const value of b.y)if(Number.isFinite(value))finite.push(value);
    const low=finite.length?finite.reduce((a,b)=>Math.min(a,b),Infinity):0, high=finite.length?finite.reduce((a,b)=>Math.max(a,b),-Infinity):1;
    const color=v=>`rgb(${getSpectrumColor((v-low)/(high-low || 1)).join(',')})`;
    el('color-scale').textContent=`${formatScientificTick(low,2)} → ${formatScientificTick(high,2)} · ${channel} (unit unspecified) · fixed across delay · gray = missing`;
    if(nx){
      const inner=fittedImageRect(aspect,1,width-54,height-52),r={x:inner.x+42,y:inner.y+12,width:inner.width,height:inner.height};
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const value=values[j*nx+i],x=r.x+i*r.width/nx,y=r.y+j*r.height/ny,w=r.width/nx,h=r.height/ny;
        ctx.fillStyle=Number.isFinite(value)?color(value):'#344252';ctx.fillRect(x,y,w+.2,h+.2);
        if(group.kind==='grid' && delayPlanView.selected.has(indices[j*nx+i])){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);}
        hitSlice.push({x,y,w,h,index:indices[j*nx+i],slice:group.kind==='line'?i:null,value});
      }
      ctx.fillStyle='#c7d7e4';ctx.font='11px sans-serif';
      if(group.kind==='line'){
        ctx.fillText(`${processed.x[0].toFixed(2)} → ${processed.x.at(-1).toFixed(2)} ps`,r.x,height-10);
        ctx.save();ctx.translate(12,230);ctx.rotate(-Math.PI/2);ctx.fillText(`Distance: 0 → ${processed.points.at(-1).distance_um.toFixed(2)} µm`,0,0);ctx.restore();
      } else {
        ctx.fillText(`X span ${Math.abs((group.b.u-group.a.u)*plan.geometry.x_range_um).toFixed(2)} µm`,r.x,height-10);
        ctx.save();ctx.translate(12,230);ctx.rotate(-Math.PI/2);ctx.fillText(`Y span ${Math.abs((group.b.v-group.a.v)*plan.geometry.y_range_um).toFixed(2)} µm`,0,0);ctx.restore();
      }
    }else{
      const r=fittedImageRect(preview?.width||plan.geometry.x_range_um||1,preview?.height||plan.geometry.y_range_um||1,width-30,height-30);
      const byIndex=new Map(processed.bundles.map(b=>[b.point.index,b]));
      for(const p of processed.points){
        const pos=p.target_position;if(!pos?.in_bounds)continue;
        const value=byIndex.get(p.index)?.y[delayPlanView.slice],x=15+r.x+pos.norm_x*r.width,y=15+r.y+pos.norm_y*r.height;
        ctx.fillStyle=Number.isFinite(value)?color(value):'#344252';ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle=delayPlanView.selected.has(p.index)?'#fff':'#668';ctx.stroke();
        ctx.fillStyle='#ddd';ctx.fillText(String(p.index),x+12,y);hitSlice.push({x:x-10,y:y-10,w:20,h:20,index:p.index,value});
      }
    }
  }

  function draw() {
    if(!plan || !processed || !alive())return;
    delayPlanView.slice=Math.min(Math.max(0,delayPlanView.slice),Math.max(0,processed.x.length-1));
    el('slider').max=String(Math.max(0,processed.x.length-1));el('slider').value=String(delayPlanView.slice);el('slider').disabled=!processed.x.length;
    const time=processed.x[delayPlanView.slice];
    el('delay-label').textContent=Number.isFinite(time)?`Delay ${time.toFixed(4)} ps · ${delayPlanView.slice+1} / ${processed.x.length}`:'No aligned delay samples';
    el('points').replaceChildren();
    for(const p of processed.points){
      const label=document.createElement('label');label.className='spectrum-inline-row';
      const check=document.createElement('input');check.type='checkbox';check.checked=delayPlanView.selected.has(p.index);check.disabled=!p.path;check.onchange=()=>toggle(p.index);
      const text=document.createElement('span');text.textContent=`${p.label || p.index} · ${p.status}${p.sampling_shortfall?' · fewer samples':''}${p.actual_points!=null?` (${p.actual_points}/${p.requested_points ?? '?'})`:''}`;
      label.title=[p.path,p.warning,p.error].filter(Boolean).join('\n');label.append(check,text);el('points').append(label);
    }
    drawMap();drawSlice();
    const selected=chosen();
    plotGeometry=drawSimplePlot(el('curves'),selected,'Delay (ps)',{preserveGaps:true,view:plotView});
    el('legend').textContent=`${channel} (unit unspecified) · `;
    const colors=getPlotColors(selected.length);
    selected.forEach((b,i)=>{const label=document.createElement('span');label.textContent=`${i?' · ':''}${b.label}`;label.style.color=colors[i];el('legend').append(label);});
    if(!selected.length)el('legend').append('Select measured points on the map or list');
    for(const id of ['csv','png'])el(id).disabled=!processed.bundles.length;
    el('slice-csv').disabled=!processed.x.length || plan.groups.find(g=>g.index===groupIndex)?.kind!=='grid';
    el('csv').disabled=!selected.length;
  }

  function process() {
    if(!plan)return;
    channel=el('channel').value;groupIndex=Number(el('group').value);plotView=null;
    options={step:Number(el('step').value||0),smooth:Number(el('window').value)>=2,window:Number(el('window').value),poly:Number(el('poly').value),includeIncomplete:el('incomplete').checked};
    delayPlanView.prefs.set(`${key}:${plan.path}`,Object.fromEntries(['group','channel','step','window','poly','incomplete'].map(id=>[id,id==='incomplete'?el(id).checked:el(id).value])));
    try{
      el('error').hidden=true;
      if(el('step').value!=='' && (!Number.isFinite(options.step)||options.step<=0))throw new Error('Step must be positive, or blank for Auto.');
      processed=prepareDelayPlan(plan,channel,groupIndex,options);
      el('processing').textContent=`${processed.bundles.length} usable curves · Δt ${processed.step?.toPrecision(5) || '—'} ps · ${processed.x.length} samples · full set range${options.smooth?' · SavGol':''}${processed.skipped.length?` · skipped unusable points: ${processed.skipped.join(', ')}`:''}`;
    }catch(error){processed={points:plan.points.filter(p=>groupIndex===-1||p.shape===groupIndex),bundles:[],x:[],step:null};el('processing').textContent=error.message;el('error').hidden=false;el('error').textContent=error.message;}
    draw();
  }

  async function loadImage() {
    const path=el('image-channel').value;
    delayPlanView.imageChannel=(run.images || []).find(i=>i.path===path)?.display_name || delayPlanView.imageChannel;
    preview=null;
    if(path){try{const value=await getIntPreview(path);if(alive()&&path===el('image-channel').value)preview=value;}catch{}}
    if(alive()&&plan&&processed)drawMap();
  }

  async function load() {
    const request=++delayPlanView.request;
    el('status').textContent='Loading Plan…';
    try{
      const data=await fetchJson(`/api/delay-plan?path=${encodeURIComponent(el('plan').value)}`);
      if(!alive()||request!==delayPlanView.request)return;
      const same=delayPlanView.key===key&&delayPlanView.plan?.path===data.path;
      plan=data;delayPlanView.plan=plan;delayPlanView.key=key;
      if(!same){delayPlanView.selected=new Set(plan.points.filter(p=>p.path&&!p.incomplete).slice(0,3).map(p=>p.index));delayPlanView.slice=0;}
      el('status').textContent=`${plan.phase} · ${plan.saved_count}/${plan.total} saved · ${plan.shortfall_count} sampling warnings`;
      el('plan').title=plan.label;
      el('group').replaceChildren(new Option('All points', '-1'));
      for(const g of plan.groups)el('group').add(new Option(`${g.kind} ${(g.shape_index ?? g.index)+1}${plan.repeat?.count>1?` · Repeat ${g.repeat_index}`:''} · ${g.kind==='grid'?`${g.nx} × ${g.ny}`:g.count+' points'}`,g.index));
      const preferred=plan.groups.find(g=>g.kind==='grid')||plan.groups.find(g=>g.kind==='line');
      if(preferred)el('group').value=String(preferred.index);
      el('channel').replaceChildren();
      const channels=[...new Set([...plan.channels,...plan.points.flatMap(p=>p.data?.series.map(s=>s.name)||[])])];
      for(const c of channels)el('channel').add(new Option(c,c));
      const prefs=delayPlanView.prefs.get(`${key}:${plan.path}`);
      if(prefs)for(const [id,value] of Object.entries(prefs)){if(!el(id))continue;if(id==='incomplete')el(id).checked=value;else el(id).value=value;}
      el('issues').textContent=plan.issues.join('\n')||'No file or mapping errors. Sampling shortfall means the sweep completed with fewer samples; incomplete means it stopped early.';
      process();await loadImage();
    }catch(error){if(alive())el('status').textContent=error.message;}
  }
  el('plan').onchange=load;
  for(const id of ['group','channel','step','window','poly','incomplete'])el(id).onchange=process;
  el('image-channel').onchange=loadImage;
  el('slider').oninput=()=>{delayPlanView.slice=Number(el('slider').value);draw();};
  el('prev').onclick=()=>{delayPlanView.slice--;draw();};el('next').onclick=()=>{delayPlanView.slice++;draw();};
  el('all').onclick=()=>{for(const p of processed?.points||[])if(p.path)delayPlanView.selected.add(p.index);draw();};
  el('none').onclick=()=>{delayPlanView.selected.clear();draw();};
  el('fit').onclick=()=>{plotView=null;draw();};
  const mouse=(canvas,event)=>{const r=canvas.getBoundingClientRect();return {x:(event.clientX-r.left)*parseFloat(canvas.style.width)/r.width,y:(event.clientY-r.top)*parseFloat(canvas.style.height)/r.height};};
  el('map').onclick=event=>{const m=mouse(el('map'),event),p=hitMap.reduce((a,p)=>Math.hypot(p.x-m.x,p.y-m.y)<Math.hypot((a?.x??Infinity)-m.x,(a?.y??Infinity)-m.y)?p:a,null);if(p&&Math.hypot(p.x-m.x,p.y-m.y)<15)toggle(p.index);};
  el('slice').onclick=event=>{const m=mouse(el('slice'),event),p=hitSlice.find(p=>m.x>=p.x&&m.x<=p.x+p.w&&m.y>=p.y&&m.y<=p.y+p.h);if(p){if(p.slice!==null&&p.slice!==undefined)delayPlanView.slice=p.slice;toggle(p.index);}};
  el('slice').onmousemove=event=>{const m=mouse(el('slice'),event),p=hitSlice.find(p=>m.x>=p.x&&m.x<=p.x+p.w&&m.y>=p.y&&m.y<=p.y+p.h);el('slice').title=p?`Point ${p.index} · ${Number.isFinite(p.value)?p.value:'missing'}`:'';};
  el('curves').onmousemove=event=>{if(!plotGeometry)return;const m=mouse(el('curves'),event),g=plotGeometry;const x=g.xMin+(m.x-g.padding.left)/g.innerWidth*(g.xMax-g.xMin);el('hover').textContent=`Delay ${x.toFixed(4)} ps · click to select slice; scroll to zoom`;};
  el('curves').onclick=event=>{if(!plotGeometry||!processed.x.length)return;const m=mouse(el('curves'),event),g=plotGeometry,x=g.xMin+(m.x-g.padding.left)/g.innerWidth*(g.xMax-g.xMin);delayPlanView.slice=processed.x.reduce((best,t,i)=>Math.abs(t-x)<Math.abs(processed.x[best]-x)?i:best,0);draw();};
  el('curves').onwheel=event=>{if(!plotGeometry)return;event.preventDefault();const g=plotGeometry,f=event.deltaY>0?1.25:.8,mid=(g.xMin+g.xMax)/2;plotView={xMin:mid-(g.xMax-g.xMin)*f/2,xMax:mid+(g.xMax-g.xMin)*f/2,yMin:g.yMin,yMax:g.yMax};draw();};
  el('csv').onclick=()=>exportCsv(delayCsv(plan,processed,channel,options,delayPlanView.selected),'delay_curves.csv');
  el('slice-csv').onclick=()=>exportCsv(delaySliceCsv(plan,plan.groups.find(g=>g.index===groupIndex),processed,channel,delayPlanView.slice,options),'delay_grid_slice.csv');
  el('png').onclick=()=>{
    const output=document.createElement('canvas');output.width=1400;output.height=920;const c=output.getContext('2d');c.fillStyle='#142230';c.fillRect(0,0,1400,920);c.fillStyle='#def';c.font='18px sans-serif';
    c.fillText(`${plan.label} · ${channel} · ${el('delay-label').textContent}`,20,30);
    c.font='14px sans-serif';c.fillText(el('processing').textContent,20,56);c.fillText(el('color-scale').textContent,20,80);
    const fit=(source,x,y,w,h)=>{const r=fittedImageRect(source.width,source.height,w,h);c.drawImage(source,x+r.x,y+r.y,r.width,r.height);};
    fit(el('map'),15,100,680,320);fit(el('slice'),705,100,680,320);
    c.fillText(el('legend').textContent,20,454);fit(el('curves'),15,475,1370,420);
    downloadCanvasAsPng(output,'delay_plan.png');
  };
  el('spectra').onclick=()=>{
    if(!plan)return;
    state.selectedSpectra.clear();state.selectedSpectraOrder=[];
    for(const p of plan.points)if(p.path&&delayPlanView.selected.has(p.index))addSelectedSpectrum(p.path);
    syncCurveKind(run,'time_resolved');activeCurveSet=plan.path;setTab('spectra');
  };
  delayPlanView.redraw=draw;
  await load();
}
