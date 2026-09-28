const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('viewer_static/app.js', 'utf8');
const start = source.indexOf('async function exportCurrentPlotCsv(');
const end = source.indexOf('\nfunction toggleCheckAllRegularSpectra', start);
let exported;
const context = {
  state: { spectraViewMode: 'spectra', lastPlotExportBundles: [
    {label:'a',x:[2,0,0],y:[4,NaN,8]},
    {label:'b',x:[2.1,-0.2],y:[7,9]},
  ],lastPlotSeriesName:'GenLockin R',selectedRunId:'test'},
  activeCurveKind:'time_resolved',curveAxisLabel:()=> 'Delay (ps)',
  sanitizeDownloadPart:x=>x,exportCsvLines:async(lines)=>{exported=lines;},
};
vm.createContext(context);
vm.runInContext(source.slice(start,end),context);
(async()=>{
 await context.exportCurrentPlotCsv();
 assert.equal(exported[0], '"time (ps)","a","b"');
 assert.deepEqual(Array.from(exported.slice(1)), ['-0.2,,9', '0,,', '0,8,', '2,4,', '2.1,,7']);
 context.state.lastPlotExportBundles = [{label:'a',x:[1,1,2],y:[3,4,5]}, {label:'b',x:[1,2],y:[6,7]}];
 await context.exportCurrentPlotCsv();
 assert.deepEqual(Array.from(exported.slice(1)), ['1,3,6', '1,4,', '2,5,7']);
 console.log('Dataframe CSV aligns exact times and preserves duplicate samples, missing values, and unequal grids.');
})().catch(error=>{console.error(error);process.exitCode=1;});
