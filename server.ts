import { createServer } from 'node:http';
import type { IncomingMessage,ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EnterpriseStore, DomainError, calculateQuote } from './store.ts';
import { Platform, configuredAdvisor } from './agent-platform.ts';
const assets:Record<string,[string,string]>={
  '/':['platform.html','text/html; charset=utf-8'],
  '/platform.js':['platform.js','text/javascript; charset=utf-8'],
  '/platform.css':['platform.css','text/css; charset=utf-8'],
  '/operations':['dashboard.html','text/html; charset=utf-8'],
  '/dashboard.js':['dashboard.js','text/javascript; charset=utf-8'],
  '/dashboard.css':['dashboard.css','text/css; charset=utf-8']
};
async function body(req:IncomingMessage){
  let s=''; for await(const b of req){s+=String(b);if(s.length>16000)throw new DomainError('Request too large',413)}
  try{const parsed=JSON.parse(s||'{}');if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error();return parsed}
  catch{throw new DomainError('Invalid JSON')}
}
function json(res:ServerResponse,status:number,value:unknown){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
export function createApp(store=new EnterpriseStore()){
  const platform=new Platform(store,configuredAdvisor());
  return createServer(async(req,res)=>{
    const path=new URL(req.url||'/','http://localhost').pathname;
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'");
    try{
      if(req.method==='GET'&&assets[path]){
        const [file,mime]=assets[path];res.writeHead(200,{'Content-Type':mime});return res.end(readFileSync(new URL('./'+file,import.meta.url)));
      }
      if(req.method==='GET'&&path==='/api/platform/catalog')return json(res,200,platform.catalog());
      if(req.method==='GET'&&path==='/api/platform/runs')return json(res,200,platform.runs());
      if(req.method==='GET'&&path.startsWith('/api/platform/runs/'))return json(res,200,platform.get(path.split('/').pop()!));
      if(req.method==='GET'&&path==='/api/state')return json(res,200,store.snapshot());
      const m=/^\/api\/cases\/([^/]+)\/messages$/.exec(path);
      if(req.method==='GET'&&m)return json(res,200,store.messages(m[1]));
      if(req.method!=='POST')return json(res,404,{error:'Not found'});
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return json(res,415,{error:'JSON required'});
      const b=await body(req);
      if(path==='/api/platform/propose')return json(res,201,await platform.propose(b.request));
      if(path==='/api/platform/approve')return json(res,200,platform.approve(b.id,b.fingerprint));
      if(path==='/api/ingest')return json(res,201,store.ingest(b.subject,b.body));
      if(path==='/api/assign')return json(res,200,store.assign(b.id,b.owner,b.revision));
      if(path==='/api/propose')return json(res,201,store.propose(b.id));
      if(path==='/api/approve')return json(res,200,store.approve(b.id,b.fingerprint));
      if(path==='/api/sync')return json(res,200,store.processSync(b.simulateFailure===true));
      if(path==='/api/quote')return json(res,200,calculateQuote(b.items,b.discountBps));
      return json(res,404,{error:'Not found'});
    }catch(e){if(e instanceof DomainError)return json(res,e.status,{error:e.message});console.error('Demo error:',e);return json(res,500,{error:'Unexpected demo failure'})}
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const store=new EnterpriseStore(process.env.DEMO_DB||'enterprise-demo.sqlite');
  const server=createApp(store);server.listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('Demo: http://127.0.0.1:'+((server.address() as {port:number}).port)));
  process.on('SIGINT',()=>server.close(()=>{store.close();process.exit(0)}));
}
