// Use the same marks and chart orientation as in the digital activity.
import {icon} from '../src/icons.mjs';
import * as H from '../src/harbour.mjs';
import {strict as assert} from 'node:assert';
const layouts={example:H.first.chart,A:[2,6,4],B:[7,0,5]};
const charts={};
for(const [key,chart] of Object.entries(layouts)){
 assert(H.chartOK(chart));
 const view=s=>H.fromSeat(chart,s).map(k=>k.landmark||'water');
 charts[key]={writer:view('writer'),reader:view('reader')};
 assert.deepEqual(charts[key].reader,[...charts[key].writer].reverse());
}
const art=Object.fromEntries([...H.pieces,...H.landmarks,'water','mark','other','aim','turn','pair','edit','viable'].map(k=>[k,icon(k)]));
process.stdout.write(JSON.stringify({charts,art}));
