import * as fs from 'node:fs';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {icon} from '../src/icons.mjs';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=f=>fs.readFileSync(f,'utf8');
const font=(family,style='normal')=>'data:font/woff2;base64,'+fs.readFileSync('node_modules/@fontsource-variable/'+family+'/files/'+family+'-latin-wght-'+style+'.woff2').toString('base64');
const face=(family,style)=>'@font-face{font-family:"'+family+'";src:url("'+font(family,style)+'") format("woff2");font-weight:100 900;font-style:'+style+';font-display:swap}';
const fonts=face('fraunces','normal')+face('fraunces','italic')+face('hanken-grotesk','normal');
const type='node_modules/@fontsource-variable/';
const notices=['Paper Bearings · EazyHood',read('LICENSE'),'Three.js',read('node_modules/three/LICENSE'),
  'Fraunces',read(type+'fraunces/LICENSE'),'Hanken Grotesk',read(type+'hanken-grotesk/LICENSE')].join('\n\n').replace(/[ \t]+(?=\r?$)/gm,'').replace(/\r\n/g,'\n');
const out=await build({entryPoints:['src/app.mjs'],bundle:true,minify:true,legalComments:'none',
  // Keep multiline shader strings escaped in the single-file HTML.
  supported:{'template-literal':false},charset:'utf8',target:['chrome114','firefox115','safari16.5'],platform:'browser',format:'iife',write:false});
const js=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const styles=fonts+['src/book.css','src/readings.css'].map(f=>read(f).replace(/\r\n/g,'\n')).join('\n');
const ico='data:image/svg+xml,'+encodeURIComponent(icon('mark').replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"'));
const sig=s=>createHash('sha256').update(s).digest('base64');
const csp="default-src 'none'; script-src 'sha256-"+sig(js)+"'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; media-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";
const page=read('src/shell.html').replace(/\r\n/g,'\n').replace('%%CSP%%',()=>csp).replace('%%STYLES%%',()=>styles)
  .replace('%%ICON%%',()=>ico).replace('%%LICENSES%%',()=>notices.replaceAll('&','&amp;').replaceAll('<','&lt;'))
  .replace('%%PDFEN%%',()=>fs.readFileSync('guide/paper-kit-en.pdf').toString('base64'))
  .replace('%%PDFES%%',()=>fs.readFileSync('guide/paper-kit-es.pdf').toString('base64'))
  .replace('%%JS%%',()=>js);
fs.writeFileSync('docs/index.html',page);
fs.writeFileSync('docs/.nojekyll','');
console.log('Paper Bearings',Buffer.byteLength(page),'bytes',createHash('sha256').update(page).digest('hex'));
