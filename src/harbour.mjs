// The harbour never moves in the file. Only the observer changes.
// Row-major slots as seen by the writer. Independent numeric IDs never
// appear on the board. Descriptions are always local to a person's seat.
export const landmarks = Object.freeze(['house', 'light', 'pines']);
export const seats = Object.freeze(['writer', 'reader']);
export const pieces = Object.freeze(['boat', 'buoy']);
export const cells = Object.freeze(Array.from({length:9}, (_,i) => i));
export const sea = (chart, cell) => cells.includes(cell) && !chart.includes(cell);
export const berths = chart => cells.filter(p => sea(chart,p));
export const row = p => Math.floor(p / 3);
export const col = p => p % 3;
export const opposite = p => 8-p;
export const orient = (p,seat) => seat==='reader' ? opposite(p) : p;
export const fromSeat = (chart,seat) => cells.map(local => {
  const cell = orient(local,seat);
  return {local,cell,landmark:landmarks[chart.indexOf(cell)]||null};
});
export function step(cell,dir,seat) {
  const local=orient(cell,seat);
  const [dr,dc]=({ArrowUp:[-1,0],ArrowDown:[1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]})[dir]??[0,0];
  const r=row(local)+dr,c=col(local)+dc;
  return Math.min(r,c)<0 || Math.max(r,c)>2 ? cell : orient(3*r+c,seat);
}
// One fixed landmark in each row and in each column. Reversing the
// board preserves intersections and flips relative left and right.
export function chartOK(chart) {
  return Array.isArray(chart) && chart.length===3 && chart.every(x=>cells.includes(x))
    && new Set(chart.map(col)).size===3 && new Set(chart.map(row)).size===3;
}
export const charts = Object.freeze(cells.flatMap(h=>cells.flatMap(l=>cells
  .map(p=>[h,l,p]).filter(chartOK).map(Object.freeze))));
export const first = Object.freeze({chart:Object.freeze([0,4,8]),goal:3,piece:'boat'});
export const next = Object.freeze({chart:Object.freeze([5,6,1]),goal:0,piece:'buoy'});
export const sameChart = (a,b) => a.length===b.length && a.every((e,i)=>b[i]===e);
export function drawChart(last,random=Math.random) {
  const choose = a=>a[Math.floor(random()*a.length)];
  const options=charts.filter(chart=>!last||chart.every((v,i)=>last[i]!==v));
  const chart=choose(options);
  return {chart,goal:choose(berths(chart))};
}
export function bearing(chart,goal) {
  return {across:landmarks[chart.findIndex(cell=>row(cell)===row(goal))],
          down:landmarks[chart.findIndex(cell=>col(cell)===col(goal))]};
}
export function intersection(chart,across,down) {
  const a=chart[landmarks.indexOf(across)], b=chart[landmarks.indexOf(down)];
  return a===undefined || b===undefined ? null : row(a)*3+col(b);
}
// Explicit readings of authored examples. Never apply these rules to prose.
export function readings(chart,{kind,across,down}) {
  const open=berths(chart),light=chart[1];
  function reading(seat) {
    if(kind==='left')return open.filter(p=>row(p)===row(light)
      && col(orient(p,seat))===col(orient(light,seat))-1);
    if(kind==='row')return open.filter(p=>row(p)===row(light));
    if(kind==='cross')return open.filter(p=>p===intersection(chart,across,down));
    throw new Error('Unsupported example');
  }
  return {writer:reading('writer'),reader:reading('reader')};
}
export const precise = (r,goal)=>seats.every(k=>r[k].length===1&&r[k][0]===goal);
export const repairs = Object.freeze([
  Object.freeze({kind:'row'}), Object.freeze({kind:'cross',across:'light',down:'house'}),
  Object.freeze({kind:'left'})
]);
export function describeResult(goal,answer) {
  if (answer.pick===goal) return answer.other===null?'match':'unsure';
  return answer.other===goal?'second':'apart';
}
export function wordRanges(text) {
  return Array.from(text.matchAll(/\S+/gu), m=>[m.index,m.index+m[0].length]);
}
export function excerpt(text,range) {
  if(range===null)return '';
  const offsets=wordRanges(text);
  const [a,b]=range;
  return text.slice(offsets[a][0],offsets[b][1]);
}
