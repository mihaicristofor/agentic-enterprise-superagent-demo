import { createServer } from 'node:http';
import type { IncomingMessage,ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EnterpriseStore, DomainError, calculateQuote } from './store.ts';
import { WorkflowEngine, configuredPlanner } from './workflow.ts';
import { portfolioExample, portfolioSchedule } from './portfolio-planning.ts';
import { searchKnowledge } from './knowledge.ts';
import { sampleContract, validateContract } from './schema-studio.ts';
import { AsyncJobs } from './async-jobs.ts';
import { Commerce } from './commerce.ts';
import { CustomizationStudio, packs, example, decide } from './customization.ts';
import {AgentEngine,configuredModel,configuredEmbedding} from './agent-engine.ts';
import {evaluateRetrieval} from './agent-eval.ts';
import { Platform, configuredAdvisor } from './agent-platform.ts';
const assets:Record<string,[string,string]>={
  '/studio':['studio.html','text/html; charset=utf-8'],
  '/studio.js':['studio.js','text/javascript; charset=utf-8'],
  '/lab':['lab.html','text/html; charset=utf-8'],
  '/lab.js':['lab.js','text/javascript; charset=utf-8'],
  '/':['agent-workspace.html','text/html; charset=utf-8'],
  '/agent-workspace.js':['agent-workspace.js','text/javascript; charset=utf-8'],
  '/agent-workspace.css':['agent-workspace.css','text/css; charset=utf-8'],
  '/workbench':['platform.html','text/html; charset=utf-8'],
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
  const agent=new AgentEngine(store,configuredModel(),configuredEmbedding());
  const studio=new CustomizationStudio(store);
  const platform=new Platform(store,configuredAdvisor());
  const workflow=new WorkflowEngine(store,configuredPlanner());
  const commerce=new Commerce(store);
  const jobs=new AsyncJobs(store);
  return createServer(async(req,res)=>{
    const path=new URL(req.url||'/','http://localhost').pathname;
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; frame-ancestors 'none'");
    try{
      if(req.method==='GET'&&assets[path]){
        const [file,mime]=assets[path];res.writeHead(200,{'Content-Type':mime});return res.end(readFileSync(new URL('./'+file,import.meta.url)));
      }
      if(req.method==='GET'&&path==='/api/agent/catalog')return json(res,200,agent.catalog());
      if(req.method==='GET'&&path==='/api/agent/eval')return json(res,200,await evaluateRetrieval(agent.index));
      if(req.method==='GET'&&path==='/api/studio/catalog')return json(res,200,{packs,example});
      if(req.method==='GET'&&path==='/api/jobs')return json(res,200,jobs.list());
      if(req.method==='GET'&&path==='/api/workflow/runs')return json(res,200,workflow.list());
      if(req.method==='GET'&&path.startsWith('/api/workflow/runs/'))return json(res,200,workflow.get(path.split('/').pop()!));
      if(req.method==='GET'&&path==='/api/schema/example')return json(res,200,sampleContract());
      if(req.method==='GET'&&path==='/api/portfolio/example')return json(res,200,portfolioExample());
      if(req.method==='GET'&&path.startsWith('/api/commerce/orders/'))return json(res,200,commerce.get(path.split('/').pop()!));
      if(req.method==='GET'&&path==='/api/platform/catalog')return json(res,200,platform.catalog());
      if(req.method==='GET'&&path==='/api/platform/runs')return json(res,200,platform.runs());
      if(req.method==='GET'&&path.startsWith('/api/platform/runs/'))return json(res,200,platform.get(path.split('/').pop()!));
      if(req.method==='GET'&&path==='/api/state')return json(res,200,store.snapshot());
      const m=/^\/api\/cases\/([^/]+)\/messages$/.exec(path);
      if(req.method==='GET'&&m)return json(res,200,store.messages(m[1]));
      if(req.method!=='POST')return json(res,404,{error:'Not found'});
      if(req.headers['content-type']?.split(';')[0]!=='application/json')return json(res,415,{error:'JSON required'});
      const b=await body(req);
      if(path==='/api/agent/ingest')return json(res,201,agent.ingest(b.workspace,b));
      if(path==='/api/agent/search')return json(res,200,await agent.searchDocuments(b.workspace,b.query));
      if(path==='/api/agent/run')return json(res,201,await agent.run(b.workspace,b.request));
      if(path==='/api/agent/list')return json(res,200,agent.list(b.workspace));
      if(path==='/api/agent/get')return json(res,200,agent.get(b.workspace,b.id));
      if(path==='/api/agent/approve')return json(res,200,agent.approve(b.workspace,b.id,b.fingerprint,b.actor));
      if(path==='/api/studio/decide')return json(res,200,decide(b.message,b.token));
      if(path==='/api/studio/inspect')return json(res,200,studio.inspect(b.token));
      if(path==='/api/studio/propose')return json(res,201,studio.propose(b.token,b.spec));
      if(path==='/api/studio/record')return json(res,200,studio.record(b.token,b));
      if(path==='/api/studio/get')return json(res,200,studio.get(b.token,b.id));
      if(path==='/api/studio/advance')return json(res,200,studio.advance(b.token,b.id,b.fingerprint,b.operation));
      if(path==='/api/jobs/enqueue')return json(res,201,jobs.enqueue(b.key,b.payload));
      if(path==='/api/jobs/run')return json(res,200,jobs.runOnce(b.fail===true));
      if(path==='/api/schema/validate')return json(res,200,validateContract(b));
      if(path==='/api/workflow/propose')return json(res,201,await workflow.propose(b));
      if(path==='/api/workflow/approve')return json(res,200,workflow.approve(b.id,b.fingerprint));
      if(path==='/api/knowledge/search')return json(res,200,searchKnowledge(b.query,b.budget??900));
      if(path==='/api/portfolio/schedule')return json(res,200,portfolioSchedule(b));
      if(path==='/api/commerce/create')return json(res,201,commerce.create(b.label));
      if(path==='/api/commerce/add')return json(res,200,commerce.add(b.id,b.quantity,b.unitCents));
      if(path==='/api/commerce/change')return json(res,200,commerce.change(b.line,b.id,b.quantity,b.unitCents));
      if(path==='/api/commerce/remove')return json(res,200,commerce.remove(b.line));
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
