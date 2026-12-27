import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const root=new URL('../docs/index.html',import.meta.url);
const p=Number(process.env.PORT||4924);
const host='127.0.0.1:'+p;
const server=createServer((req,res)=>{
  if(req.headers.host!==host||req.method!=='GET'){res.writeHead(403);return res.end()}
  const path=new URL(req.url,'http://'+host).pathname;
  if(path==='/stop'&&process.env.BEARINGS_DEV==='1'){
    res.end('Stopped');server.close();return;
  }
  if(!['/','/index.html','/paper-bearings/','/paper-bearings.html'].includes(path)){
    res.writeHead(404);return res.end();
  }
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
  res.end(readFileSync(root));
});
server.listen(p,'127.0.0.1',()=>console.log('Open http://'+host+'/ in your browser. Press Ctrl+C to stop.'));
