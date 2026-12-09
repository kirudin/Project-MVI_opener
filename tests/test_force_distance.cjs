const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('viewer_static/app.js','utf8');
const c={els:{offsetRange:{value:'100'}}};vm.createContext(c);
vm.runInContext(source.slice(source.indexOf('function alignTimeBundles('),source.indexOf('function saveCurveView(')),c);
vm.runInContext(source.slice(source.indexOf('function buildOffsetPlotBundles('),source.indexOf('function updateSpectraViewControls(')),c);
const record={name:'synthetic.txt',path:'synthetic.txt'};
const data={x_index:1,rows:[[0,0],[1,1],[2,2],[3,2],[4,1],[5,0]],fd_segments:[
  {start:0,end:3,region:-1,direction:'increasing'},
  {start:3,end:6,region:0,direction:'decreasing'}]};
const signal={name:'R (V)',values:[0,2,4,10,8,6],valid:[true,true,true,true,true,true]};
const result=c.prepareForceDistanceBundles(record,data,signal,{window:0},1);
assert.deepEqual(Array.from(result[0].x),[0,1,2]);
assert.deepEqual(Array.from(result[1].x),[2,1,0]);
assert.deepEqual(Array.from(result[1].y),[10,8,6]);
assert.equal(result[1].sampleStart,3);
assert.match(result[1].label,/Region 0.*decreasing/);
const display=c.buildOffsetPlotBundles(result);
assert.deepEqual(Array.from(display[0].y),[10,12,14]);
assert.deepEqual(Array.from(display[1].y),[20,18,16]); // same offset for both branches
const normalized=c.prepareForceDistanceBundles(record,data,signal,{window:0,normalize:true});
assert.deepEqual(Array.from(normalized[0].y),[0,.2,.4]);
assert.deepEqual(Array.from(normalized[1].y),[1,.8,.6]); // normalize once across the file
let calls=[];c.savitzkyGolay=(values)=>{calls.push([...values]);return values.map(v=>v+1)};
c.prepareForceDistanceBundles(record,data,signal,{window:3,poly:1});
assert.deepEqual(calls,[[0,2,4],[10,8,6]]);
const invalid=c.prepareForceDistanceBundles(record,data,{...signal,valid:[true,false,true,true,true,true]},{window:3,poly:1});
assert.ok(Number.isNaN(invalid[0].y[1]));
const csv=c.forceDistanceCsv(result,signal.name,'Scanner-Z (nm)','Raw');
const rows=Array.from(csv).filter(s=>!s.startsWith('#')).slice(1).map(s=>s.split(','));
assert.equal(rows.length,6);
assert.deepEqual(rows.map(r=>Number(r[1])),[1,2,3,4,5,6]);
assert.deepEqual(rows.map(r=>Number(r[5])),[0,1,2,2,1,0]);
assert.deepEqual(rows.map(r=>Number(r[6])),signal.values);
console.log('PASS: F-D acquisition order, separate segments, sample-domain smoothing, shared normalization/offset and CSV row identity.');
