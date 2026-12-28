// The kit has two compact, printable entry pages. All links stay in this
// tab. The classroom route reaches the reading table without loading WebGL.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { icon } from '../src/icons.mjs';

const style = `*{box-sizing:border-box}
:root{font:100%/1.48 'Segoe UI',system-ui,sans-serif;color:#153746;background:#fffdf4;--dark:#093b46;--h:Georgia,'Times New Roman',serif}
body{margin:0}main,header,footer{margin:0 auto;width:min(72rem,89%)}
header,footer,header strong,.actions,.actions a{display:flex;align-items:center}
header,footer{justify-content:space-between;gap:1rem;padding:1.25rem 0}
header strong{font:bold 1.36rem var(--h);letter-spacing:-.05em;gap:.52rem}
header strong svg{width:2.25rem}
header a,footer a{font-weight:680;color:#095953;text-decoration-thickness:.08em;text-underline-offset:.24em}
header a{padding:.68rem .32rem}
a:focus-visible{outline:3px solid #b53b23;outline-offset:4px}
.cover{isolation:isolate;display:grid;grid-template-columns:1.17fr 1fr;overflow:hidden;background:#0b4247;color:#fffbed;border-radius:.75rem}
.cover>div{padding:clamp(1.6rem,4vw,3.65rem);align-self:center}
h1,h2,p{margin:0;text-wrap:pretty}
h1{font:580 clamp(3rem,5vw,5rem)/.98 var(--h);letter-spacing:-.065em;max-width:10ch;text-wrap:balance}
.cover p{margin-top:1.2em;font-size:clamp(1.022rem,1.6vw,1.23rem);line-height:1.36;max-width:36ch;color:#e1f3eb}
.actions{flex-wrap:wrap;margin-top:1.65rem;gap:.85rem}
.actions a{justify-content:center;text-align:center;gap:.6rem;border-radius:.45rem;min-height:3rem;line-height:1.22;font-size:.977rem;font-weight:700;text-decoration:none;color:inherit;padding:.75rem 1rem;border:1px solid #b4d8cb}
.actions a:first-child{background:#ffda8a;color:#113847;border:none;box-shadow:0 .19em #b77930}
.actions a:hover{background:#236768}
.actions a:first-child:hover{background:#ffecb5}
.actions a:focus-visible{outline-color:#ffedc9}
.actions a svg{flex:none;width:1.27rem}
.chart{display:grid;place-items:center;background:linear-gradient(153deg,#185461,#0d3947);min-width:0;overflow:hidden}
.chart>svg{width:100%;height:auto;max-height:27rem}
.steps{display:grid;grid-template-columns:1fr 1fr;column-gap:clamp(2rem,5vw,4.22rem);margin:1rem .3rem 0;counter-reset:s}
article{position:relative;padding:1.8rem 0 1.9rem 3rem;border-bottom:1px solid #bbc7b8;counter-increment:s}
article:before{content:counter(s);position:absolute;left:0;top:1.88rem;font:bold 1.14rem/1 var(--h);display:grid;place-items:center;width:2.06rem;height:2.06rem;border-radius:50%;background:#dcebe0;color:#09544e}
article h2{font:610 clamp(1.43rem,2.25vw,1.83rem)/1.12 var(--h);letter-spacing:-.05em}
article p{line-height:1.54;margin-top:.83rem;max-width:55ch;color:#304e53;overflow-wrap:anywhere}
footer{padding:1.52rem .3rem 2.2rem;font-size:.92rem;color:#31595b;flex-wrap:wrap}
@media(prefers-reduced-motion:no-preference){.actions a{transition:background-color .16s}.actions a svg{transition:transform .22s ease}.actions a:first-child:hover svg{transform:translateX(.18rem)}}
@media screen and (max-width:930px){main,header,footer{width:91%}.cover{grid-template-columns:1.23fr 1fr}.steps{gap:0 1.8rem}article{padding-left:2.8rem}}
@media screen and (max-width:770px){.cover,.steps{grid-template-columns:1fr}.chart{grid-row:1}.chart>svg{width:100%;max-height:13rem}.cover>div{padding:1.6rem}.cover p{max-width:46ch}.cover h1{font-size:clamp(2.65rem,9vw,3.6rem);max-width:none}.steps{margin:.5rem .15rem 0}article p{max-width:60ch}.actions{gap:.8rem}.actions a{padding-inline:.85rem}article{padding-block:1.45rem}article:before{top:1.36rem}}
@media screen and (max-width:475px){header strong{font-size:1.12rem;gap:.38rem}header strong svg{width:1.76rem}header{padding-block:.65rem}header a{font-size:.9rem}.cover>div{padding:1.3rem 1.16rem 1.5rem}.actions{margin-top:1.25rem;display:grid;grid-template-columns:1fr 1fr}.actions a:first-child{grid-column:1/-1}.actions a{font-size:.916rem}.chart>svg{max-height:11rem}article{padding-left:0}article h2{padding-left:2.36rem;min-height:1.8rem}article:before{width:1.74rem;height:1.74rem}footer{padding-bottom:1.4rem}}
@media print{
 @page{margin:13mm}
 :root,body{background:white;color:#111;font-size:10.3pt}
 main,header,footer{width:100%}header{padding:0 0 .8rem;border-bottom:1pt solid #1f5960}
 .cover{display:block;background:white;color:#071b26}.cover>div{padding:1.45rem 0 .7rem}
 .chart,header a,.actions,footer a{display:none}
 .cover h1{font-size:2.5rem;max-width:none}
 .cover p{color:#203b44;max-width:none;font-size:1.1rem;margin-top:.8rem}
 .steps{margin:0;gap:0;display:block}article{padding:1rem 0 1rem 2.8rem;break-inside:avoid}
 article:before{top:.85rem;border:1px solid #53847a}article h2{font-size:1.34rem}
 article p{line-height:1.29;color:#172833;max-width:none;margin-top:.42rem}
 footer{padding:.9rem 0 0}
}`;
const place = (piece, x, y, w) =>
  icon(piece).replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w}" `);
const picture = `<svg viewBox="0 0 440 350" aria-hidden="true" focusable="false">
<defs>
 <pattern id="waves" width="52" height="38" patternUnits="userSpaceOnUse"><path d="M9 11q5-4 10 0t10 0" fill="none" stroke="#98ced1" stroke-width="1.55"/></pattern>
 <linearGradient id="sea" x2=".9" y2=".8"><stop stop-color="#b7e1d0"/><stop offset="1" stop-color="#84c5c5"/></linearGradient>
</defs>
<rect x="-100" width="660" height="350" fill="url(#waves)" opacity=".27"/>
<g fill="none" stroke="#95d1cc" opacity=".24">
 <circle cx="223" cy="173" r="168" stroke-dasharray="1 3" stroke-width="5"/>
 <circle cx="223" cy="173" r="157"/>
 <circle cx="223" cy="173" r="188"/>
</g>
<g transform="rotate(-8 214 155)">
 <path d="M62 52l132 3 50 12 121-4v247l-121 4-50-12-132-3z" fill="#041d26" opacity=".38"/>
 <path d="M62 41l132 3 50 12 121-4v247l-121 4-50-12-132-3z" fill="#fff6de"/>
 <path d="M74 54l120 2 50 12 109-4v223l-109 4-50-12-120-2z" fill="url(#sea)"/>
 <path d="M74 54l120 2 50 12 109-4v223l-109 4-50-12-120-2z" fill="url(#waves)" opacity=".58"/>
 <path d="M194 44l50 12v247l-50-12z" fill="#073446" opacity=".12"/>
 <path d="M244 57v245" stroke="white" stroke-width="1.5" opacity=".8"/>
 <g stroke="#225852" fill="none" stroke-dasharray="2 5" stroke-width="1.3" opacity=".58">
  <path d="M167 56v223M261 67v223M74 128l120 2 50 12 109-4M74 202l120 2 50 12 109-4"/>
 </g>
 <path d="M209 186C210 148 227 103 280 102" fill="none" stroke="#123f4e" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="4 8"/>
 <g stroke="#123e4b" fill="none" stroke-width="2.5">
  <circle cx="119" cy="165" r="14" stroke-dasharray="3 4"/>
  <circle cx="308" cy="102" r="16.5"/>
 </g>
 <circle cx="308" cy="102" r="7" fill="#b7371c" stroke="#fff2d4" stroke-width="3"/>
 ${place('house', 185, 69, 57)}
 ${place('light', 277, 143, 63)}
 ${place('pines', 89, 210, 58)}
</g>
<g transform="translate(207,184) rotate(4)">
 <ellipse cx="3" cy="55" rx="58" ry="8" fill="#134458" opacity=".22"/>
 ${place('boat', -52, -54, 106)}
</g>
</svg>`;
const text = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export function entry(lang) {
  assert(['en', 'es'].includes(lang));
  const es = lang === 'es';
  const messages = readFileSync(new URL('../guide/readings.md', import.meta.url), 'utf8')
    .trim()
    .replaceAll('\r', '')
    .split(/\n\n(?=# )/g);
  assert.equal(messages.length, 2);
  const [name, lead, ...parts] = messages[es ? 1 : 0].split('\n\n');
  assert.equal(parts.length, 8);
  assert.match(name, /^# [^#]/);
  const cards = [];
  for (let i = 0; i < parts.length; i += 2) {
    assert.match(parts[i], /^## [^#]/);
    cards.push(`<article><h2>${text(parts[i].slice(3))}</h2><p>${text(parts[i + 1])}</p></article>`);
  }
  const names = es
    ? ['CLASE-ES.html', 'CLASS-EN.html', 'English', 'en']
    : ['CLASS-EN.html', 'CLASE-ES.html', 'Español', 'es'];
  const route = (mode) => `paper-bearings.html?mode=${mode}&amp;lang=${lang}`;
  const title = text(name.slice(2));
  const file = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<title>Paper Bearings · ${title}</title><style>${style}</style></head>
<body>
<header><strong>${icon('mark')}Paper Bearings</strong><a href="${names[1]}" lang="${names[3]}" hreflang="${names[3]}">${names[2]}</a></header>
<main>
<section class="cover">
<div>
<h1>${title}</h1>
<p>${text(lead)}</p>
<nav class="actions" aria-label="${es ? 'Actividad' : 'Activity'}">
 <a href="${route('readings')}">${es ? 'Abrir mesa de lectura' : 'Open reading table'}${icon('arrow')}</a>
 <a href="${route('pair')}">${icon('pair')}${es ? 'En pareja' : 'In pairs'}</a>
 <a href="paper-kit-${lang}.pdf">${icon('print')}${es ? 'Fichas' : 'Slips'}</a>
</nav></div>
<figure class="chart" style="margin:0" aria-hidden="true">${picture}</figure>
</section>
<div class="steps">${cards.join('\n')}</div>
</main>
<footer><span>Paper Bearings · 1.1.0 · EazyHood</span><a href="${route('teacher')}">${es ? 'Guía de 20 minutos' : '20-minute lesson'}</a></footer>
</body></html>`;
  assert.doesNotMatch(
    file,
    /<(?:script|iframe|input|object|form|embed|base|video|audio|img)\b|target=|(?:href|src)="(?:https?:|\/\/|javascript:|data:)/i,
  );
  assert.equal((file.match(/<a href=/g) || []).length, 5);
  return [names[0], file.replaceAll('\r', '') + '\n'];
}
