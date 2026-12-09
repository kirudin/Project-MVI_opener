const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('viewer_static/app.js', 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source.slice(source.indexOf('function fittedImageRect('), source.indexOf('function renderHeatmapToCanvas(')), context);
const rect = context.fittedImageRect(200, 20, 220, 140);
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10);
for (const [key,value] of Object.entries({x:0,y:59,width:220,height:22})) near(rect[key],value);
const point = context.markerPointInImage({norm_x:.75,norm_y:.25}, rect);
near(point.x,165);
assert.equal(point.y,64.5); // old full-canvas mapping incorrectly gave 35
const portrait = context.fittedImageRect(20,200,140,220);
assert.equal(portrait.x,59);
assert.equal(context.markerPointInImage({norm_x:0,norm_y:0},portrait).x,59);
const doubled = context.fittedImageRect(200,20,440,280);
const pngPoint = context.markerPointInImage({norm_x:.75,norm_y:.25},doubled);
assert.equal(pngPoint.x,point.x*2);
assert.equal(pngPoint.y,point.y*2);
console.log('PASS: wide/tall image padding and scaled PNG marker coordinates');

// Exercise the real PNG export path with a recording canvas at 2x pixel density.
const arcs = [];
const drawing = {drawImage(){},save(){},restore(){},beginPath(){},fill(){},stroke(){},fillText(){},arc(x,y){arcs.push([x,y]);}};
const exportedCanvas = {getContext:()=>drawing};
const record = {path:'curve',position:{norm_x:.75,norm_y:.25}};
Object.assign(context, {
  state:{currentMarkerPreview:{width:200,height:20},currentMarkerImageRecord:{}},
  els:{markerView:{querySelector:()=>({width:440,height:280,style:{width:'220px',height:'140px'}})}},
  document:{createElement:()=>exportedCanvas},
  getSelectedRun:()=>({spectra:[record,{path:'other-kind',position:{norm_x:0,norm_y:0}}]}),
  curveRecords:()=>[record],getActiveSpectrumRecords:()=>[record],getPlotColors:()=>['red'],
});
vm.runInContext(source.slice(source.indexOf('function createMarkerExportCanvas('),source.indexOf('async function exportMarkerImageCsv(')),context);
context.createMarkerExportCanvas();
assert.equal(arcs.length,1);
near(arcs[0][0],330);
near(arcs[0][1],129);
console.log('PASS: actual PNG export uses the image rectangle and active curve kind');
