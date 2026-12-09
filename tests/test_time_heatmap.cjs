const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('viewer_static/app.js','utf8');
const c={activeCurveKind:'time_resolved',aligned:true,state:{spectraHeatmapTranspose:false,spectraHeatmapNormalizeAxis:'none',spectraViewMode:'heatmap',selectedSeriesName:'R'},
  usesCommonTimeGrid:()=>c.aligned,curveAxisLabel:()=> 'Delay (ps)',getSpectraStatusText:()=> 'Linear common grid',
  document:{getElementById:()=>({value:'0',textContent:'synthetic grid'})},sanitizeDownloadPart:()=> 'test',
  exportCsvLines:async lines=>{c.csv=Array.from(lines);}};
vm.createContext(c);
for(const [start,end] of [['function alignTimeBundles(','function saveCurveView('],['function getFiniteMinMax(','function getNestedFiniteMinMax('],['function normalizeHeatmapRows(','function getCurrentHyperLineGroups('],['function getSpectraHeatmapData(','function drawSpectraHeatmap('],['async function exportCurrentPlotCsv(','function toggleCheckAllRegularSpectra(']])
  vm.runInContext(source.slice(source.indexOf(start),source.indexOf(end)),c);
(async()=>{
const aligned=c.alignTimeBundles([{label:'short',x:[0,1,2],y:[10,NaN,30]},{label:'wide',x:[-1,0,1,2,3],y:[1,2,3,4,5]}]);
c.state.lastPlotExportBundles=aligned.bundles;
const m=c.getSpectraHeatmapData();
assert.deepEqual(Array.from(m.xValues),[-1,0,1,2,3]);
assert.deepEqual(Array.from(m.zRows[0]),[NaN,10,NaN,30,NaN]);
assert.deepEqual(Array.from(m.rowLabels),['short','wide']);
await c.exportCurrentPlotCsv();
assert.match(c.csv[0],/Delay \(ps\)/);
assert.ok(c.csv.includes('"short",,10,,30,'));assert.ok(!c.csv.join('\n').includes('NaN'));
c.state.spectraHeatmapNormalizeAxis='x';
assert.deepEqual(Array.from(c.getSpectraHeatmapData().zRows[0]),[NaN,0,NaN,1,NaN]);
c.state.spectraHeatmapNormalizeAxis='none';c.state.spectraHeatmapTranspose=true;
const transposed=c.getSpectraHeatmapData();assert.equal(transposed.yLabel,'Delay (ps)');
assert.deepEqual(Array.from(transposed.zRows[1]),[10,2]);
const precise=c.getSpectraHeatmapData([{label:'one',x:[0,.000123456789],y:[1,2]}]);
assert.equal(precise.rowLabels[1],'0.000123456789');
assert.ok(Number.isNaN(c.getSpectraHeatmapData([{label:'one',x:[0],y:[null]}]).zRows[0][0]));
c.aligned=false;assert.equal(c.getSpectraHeatmapData(),null);
c.activeCurveKind='force_distance';assert.equal(c.getSpectraHeatmapData(),null);
console.log('PASS: time heatmap union grid, missing cells, normalization, transpose precision and CSV blanks.');
})().catch(e=>{console.error(e);process.exit(1)});
