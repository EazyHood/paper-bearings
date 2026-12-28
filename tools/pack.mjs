// Build the exact offline release. No directory traversal, globbing or
// untracked classroom files can enter the package. Node 22.2 or newer.
import './audit.mjs';
import {entry} from './desk.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {crc32,deflateRawSync,inflateRawSync} from 'node:zlib';
import {strict as assert} from 'node:assert';
import {sampleFiles} from './samples.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const dir='out';
mkdirSync(dir,{recursive:true});
const files=new Map();
function add(name,data){
 if(!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)?(?:\.[a-z0-9]+)?$/.test(name)||files.has(name))throw Error('Check entry '+name);
 files.set(name,Buffer.from(data));
}
add('START-HERE.txt',readFileSync('guide/start.txt'));
add('paper-bearings.html',readFileSync('docs/index.html'));
for(const lang of ['en','es']){
 add(...entry(lang));
 const pdf='paper-kit-'+lang+'.pdf';
 add(pdf,readFileSync('guide/'+pdf));
 for(const [name,data] of Object.entries(sampleFiles(lang)))add('example-'+lang+'/'+name,data);
}
add('LICENSE',readFileSync('LICENSE'));
add('SHA256SUMS.txt',Array.from(files,([name,data])=>sha(data)+'  '+name+'\n').join(''));
const u16=v=>{const x=Buffer.alloc(2);x.writeUInt16LE(v);return x};
const u32=v=>{const x=Buffer.alloc(4);x.writeUInt32LE(v);return x};
// Fixed ZIP32 metadata and entry order. Names are UTF-8. Extracted files
// have regular file permissions, with no symlinks or executable flags.
let offset=0;
const local=[],central=[];
for(const [path,bytes] of files){
 const name=Buffer.from(path),packed=deflateRawSync(bytes,{level:9});
 assert(inflateRawSync(packed).equals(bytes));
 const fields=Buffer.concat([u16(20),u16(0x800),u16(8),u16(0),u16((2026-1980)*512+12*32+27),
   u32(crc32(bytes)),u32(packed.length),u32(bytes.length),u16(name.length),u16(0)]);
 const item=Buffer.concat([u32(0x04034b50),fields,name,packed]);
 central.push(Buffer.concat([u32(0x02014b50),u16(0x0314),fields,u16(0),u16(0),u16(0),u32(0o100644*65536),u32(offset),name]));
 local.push(item);
 offset+=item.length;
}
const index=Buffer.concat(central);
const zip=Buffer.concat([...local,index,u32(0x06054b50),u16(0),u16(0),u16(files.size),u16(files.size),u32(index.length),u32(offset),u16(0)]);
const name='paper-bearings-kit.zip';
writeFileSync(dir+'/'+name,zip);
writeFileSync(dir+'/'+name.replace('.zip','.sha256'),sha(zip)+'  '+name+'\n');
console.log(name,files.size,'entries',zip.length,'bytes',sha(zip));
