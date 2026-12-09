const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c={};vm.createContext(c);
const app=fs.readFileSync('viewer_static/app.js','utf8');
vm.runInContext(app.slice(app.indexOf('function alignTimeBundles('),app.indexOf('function saveCurveView(')),c);
vm.runInContext(fs.readFileSync('viewer_static/delay_plan.js','utf8'),c);
const group={index:0,kind:'grid',nx:3,ny:2,a:{u:.25,v:.25},b:{u:.75,v:.75}};
const points=[[0,0],[0,1],[0,2],[1,2],[1,1],[1,0]].map(([row,col],i)=>({
  index:i+1,shape:0,row,col,status:i===5?'missing':i===4?'incomplete':'saved',incomplete:i===4,
  path:i===5?null:`point${i+1}.txt`,
  data:i===5?null:{rows:[0,1,1,2,3].map(t=>[t]),series:[{name:'R',values:[0,1,1,2,3].map(t=>i+1+2*t),valid:[true,i!==2,i!==2,true,true]}]},
}));
const plan={path:'synthetic/plan.json',geometry:{},groups:[group],points};
const r=c.prepareDelayPlan(plan,'R',0,{step:.5});
assert.equal(r.bundles.length,4);assert.equal(r.x.length,7);
const grid=c.delayGridValues(group,r.points,r.bundles,2);
assert.deepEqual(Array.from(grid.indices),[1,2,3,6,5,4]);
assert.deepEqual(Array.from(grid.values),[3,4,NaN,NaN,NaN,6]);
const included=c.prepareDelayPlan(plan,'R',0,{includeIncomplete:true});assert.equal(included.bundles.length,5);
assert.throws(()=>c.prepareDelayPlan(plan,'R',0,{smooth:true,window:3,poly:3}),/SavGol/);
assert.throws(()=>c.prepareDelayPlan(plan,'R',0,{smooth:true,window:0,poly:1}),/SavGol/);
let calls=0;c.savitzkyGolay=values=>{calls++;return values.map(v=>v+10);};
const smooth=c.prepareDelayPlan(plan,'R',0,{smooth:true,window:3,poly:1});
assert.equal(smooth.bundles[0].y[0],11);assert.ok(Number.isNaN(smooth.bundles[2].y[1]));assert.equal(smooth.bundles[2].y[2],7);
assert.equal(calls,3); // invalid gap splits point 3 into segments too short to smooth
const csv=c.delayCsv(plan,r,'R',{step:.5});
const rows=csv.trim().split('\n').filter(s=>!s.startsWith('#')).map(s=>s.split(','));
assert.equal(rows[0][0],'time_ps');assert.equal(rows.length,8);
assert.deepEqual(rows[3],['1','3','4','','6']);
const slice=c.delaySliceCsv(plan,group,r,'R',2,{}).trim().split('\n').filter(s=>!s.startsWith('#')).map(s=>s.split(','));
assert.deepEqual(slice,[['y_grid / x_grid','0','1','2'],['0','3','4',''],['1','','','6']]);
const selected=c.delayCsv(plan,r,'R',{},new Set([4]));assert.ok(selected.includes('time_ps,"Point 4"'));
assert.equal(points[0].data.rows.length,5); // processing has not rewritten raw repeats
const repeatedPoints=points.map(p=>({...p,index:p.index+6,point_index:p.index,repeat_index:2,
  shape:1,label:`Point ${p.index} · Repeat 2`,data:p.data?{...p.data,series:p.data.series.map(s=>({...s,values:s.values.map(v=>v+100)}))}:null}));
const repeatedPlan={...plan,groups:[group,{...group,index:1}],points:[...points,...repeatedPoints]};
const repeatTwo=c.prepareDelayPlan(repeatedPlan,'R',1,{step:.5});
assert.equal(repeatTwo.bundles[0].label,'Point 1 · Repeat 2');
assert.equal(repeatTwo.bundles[0].y[0],101);
assert.deepEqual(Array.from(c.delayGridValues({...group,index:1},repeatTwo.points,repeatTwo.bundles,2).values),[103,104,NaN,NaN,NaN,106]);
assert.ok(c.delayCsv(repeatedPlan,repeatTwo,'R',{}).includes('Point 1 · Repeat 2'));
console.log('PASS: serpentine grid, missing/incomplete/invalid cells, shared processing, segmented SavGol, curve and matrix CSV');
