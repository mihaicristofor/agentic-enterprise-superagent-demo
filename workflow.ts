import {randomUUID,createHash} from 'node:crypto';
import {EnterpriseStore,DomainError,calculateQuote} from './store.ts';
import {searchKnowledge} from './knowledge.ts';
import {sampleForecast} from './planning.ts';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const check=(x:unknown,msg:string,status=400)=>{if(!x)throw new DomainError(msg,status)};
type Role='architect'|'knowledge'|'operations'|'planning'|'commercial'|'critic';
type Tool='retrieve'|'case_read'|'forecast'|'quote';
type Step={role:Role;tool:Tool};
type PlanInput={request:string;caseId?:string;escalate?:boolean};
type ToolTrace={role:Role;tool:string;elapsedMs:number;status:'ok';result:unknown};
type Planner=(request:string,available:Tool[])=>Promise<Step[]>;
const roles:Record<Tool,Role>={retrieve:'knowledge',case_read:'operations',forecast:'planning',quote:'commercial'};
export function selectSteps(request:string,caseId?:string):Step[]{
 const steps:Step[]=[{role:'knowledge',tool:'retrieve'}];
 if(caseId)steps.push({role:'operations',tool:'case_read'});
 if(/\b(cpm|tcs|planning|forecast|schedule|capacity|resource|deadline)\b/i.test(request))steps.push({role:'planning',tool:'forecast'});
 if(/\b(quote|price|discount|invoice|commercial)\b/i.test(request))steps.push({role:'commercial',tool:'quote'});
 return steps;
}
export class WorkflowEngine{
 readonly store:EnterpriseStore;readonly planner?:Planner;
 constructor(store:EnterpriseStore,planner?:Planner){this.store=store;this.planner=planner;store.db.exec(`CREATE TABLE IF NOT EXISTS workflow_runs(id TEXT PRIMARY KEY,plan TEXT NOT NULL,fingerprint TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL,result TEXT);
 CREATE TABLE IF NOT EXISTS workflow_trace(seq INTEGER PRIMARY KEY AUTOINCREMENT,run_id TEXT NOT NULL REFERENCES workflow_runs(id),stage TEXT NOT NULL,data TEXT NOT NULL);`)}
 private trace(id:string,stage:string,data:unknown){this.store.db.prepare('INSERT INTO workflow_trace(run_id,stage,data) VALUES(?,?,?)').run(id,stage,JSON.stringify(data))}
 list(){return this.store.db.prepare('SELECT id,status,created_at FROM workflow_runs ORDER BY created_at DESC LIMIT 50').all()}
 get(id:string){const row=this.store.db.prepare('SELECT * FROM workflow_runs WHERE id=?').get(id);if(!row)throw new DomainError('Unknown workflow',404);const trace=this.store.db.prepare('SELECT stage,data FROM workflow_trace WHERE run_id=? ORDER BY seq').all(id).map(r=>({stage:r.stage,data:JSON.parse(String(r.data))}));return {id:String(row.id),status:String(row.status),fingerprint:String(row.fingerprint),plan:JSON.parse(String(row.plan)),result:row.result?JSON.parse(String(row.result)):null,trace}}
 async propose(input:PlanInput){
  check(input&&typeof input.request==='string'&&input.request.trim().length>0&&input.request.length<=2000,'Invalid requirement');
  check(input.caseId===undefined||typeof input.caseId==='string'&&/^C-[A-Z0-9]+$/.test(input.caseId),'Invalid case ID');
  check(input.escalate===undefined||typeof input.escalate==='boolean','Invalid escalation selection');
  check(!input.escalate||input.caseId,'Escalation requires an explicit case');
  const id=randomUUID(),available:Tool[]=['retrieve','forecast','quote',...(input.caseId?['case_read' as const]:[])];
  const baseline=selectSteps(input.request,input.caseId);
  let steps=baseline;
  if(this.planner){
   const suggested=await this.planner(input.request,available);
   check(Array.isArray(suggested)&&suggested.length<=4,'Invalid model plan',422);
   for(const s of suggested)check(s&&Object.hasOwn(roles,s.tool)&&available.includes(s.tool)&&s.role===roles[s.tool],'Unauthorized model step',422);
   steps=[...baseline,...suggested.filter(s=>!baseline.some(b=>b.tool===s.tool))];
  }
  steps=steps.filter((s,i)=>steps.findIndex(x=>x.tool===s.tool)===i);
  check(steps.length<=4,'Tool budget exceeded',422);
  const traces:ToolTrace[]=[];let caseData:any=null;
  for(const s of steps){const start=performance.now();let result:unknown;
   if(s.tool==='retrieve')result=searchKnowledge(input.request);
   else if(s.tool==='case_read'){const c=this.store.case(input.caseId!);caseData={id:c.id,revision:c.revision,priority:c.priority,state:c.state};result=caseData}
   else if(s.tool==='forecast')result=sampleForecast();
   else if(s.tool==='quote')result={synthetic:true,...calculateQuote([{quantity:2,unitCents:12500}],1000)};
   traces.push({role:s.role,tool:s.tool,elapsedMs:Math.round((performance.now()-start)*100)/100,status:'ok',result});
  }
  check(!input.escalate||caseData&&caseData.state!=='resolved'&&caseData.priority!=='high','Case is ineligible',409);
  const action=input.escalate?{type:'escalate',caseId:caseData.id,revision:caseData.revision}:null;
  const citations=(traces.find(t=>t.tool==='retrieve')!.result as ReturnType<typeof searchKnowledge>).chunks.map(c=>c.id);
  const review={passed:traces.length===steps.length&&traces.every(t=>t.status==='ok'),checks:['Tool allowlist','Bounded call count','Explicit write intent','Captured case revision','Evidence references retained']};
  const plan={request:input.request,steps,action,citations,review,mode:this.planner?'model-assisted':'deterministic'};
  const fingerprint=hash({id,plan,traces});
  this.store.tx(()=>{this.store.db.prepare("INSERT INTO workflow_runs VALUES(?,?,?,'pending',?,NULL)").run(id,JSON.stringify({plan,traces}),fingerprint,new Date().toISOString());this.trace(id,'architect',{steps,mode:plan.mode});for(const t of traces)this.trace(id,'tool',t);this.trace(id,'critic',review);this.store.log('workflow-proposed',id,'Read-only specialist execution; exact approval required')});
  return this.get(id);
 }
 approve(id:string,fingerprint:string){
  return this.store.tx(()=>{
   const row=this.get(id),{plan,traces}=row.plan;
   check(row.fingerprint===fingerprint&&hash({id,plan,traces})===fingerprint,'Exact approval required',409);
   if(row.status==='executed')return row;
   check(row.status==='pending'&&plan.review.passed,'Invalid workflow state',409);
   let outcome:unknown={mode:'read-only',verified:true};
   if(plan.action){
    const a=plan.action;check(a.type==='escalate','Unknown action',422);
    const c=this.store.case(a.caseId);check(c.revision===a.revision&&c.state!=='resolved'&&c.priority!=='high','Case revision changed; propose again',409);
    this.store.db.prepare("UPDATE cases SET priority='high',revision=revision+1 WHERE id=? AND revision=?").run(a.caseId,a.revision);
    const after=this.store.case(a.caseId);check(after.priority==='high'&&after.revision===a.revision+1,'Read-back failed',500);
    const queued=this.store.db.prepare('SELECT id FROM outbox WHERE case_id=? AND json_extract(payload,\'$.revision\')=?').get(a.caseId,after.revision);
    check(queued,'Missing trigger-produced outbox',500);
    outcome={mode:'approved-write',caseId:after.id,revision:after.revision,priority:after.priority,outboxId:queued!.id,verified:true};
   }
   this.store.db.prepare("UPDATE workflow_runs SET status='executed',result=? WHERE id=?").run(JSON.stringify(outcome),id);this.trace(id,'approval',{fingerprint});this.trace(id,'read-back',outcome);this.store.log('workflow-executed',id,'Approved action and verification');return this.get(id);
  });
 }
}
export function configuredPlanner():Planner|undefined{
 // Explicit opt-in; no outbound calls by default. LLM can only suggest read tools.
 if(process.env.LLM_WORKFLOW!=='1')return undefined;
 const endpoint=process.env.LLM_ENDPOINT,model=process.env.LLM_MODEL;
 if(!endpoint||!model)throw Error('LLM_WORKFLOW requires LLM_ENDPOINT and LLM_MODEL');
 const url=new URL(endpoint);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))throw Error('Invalid model endpoint');
 return async(request,available)=>{
  const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json',...(process.env.LLM_API_KEY?{Authorization:'Bearer '+process.env.LLM_API_KEY}:{})},body:JSON.stringify({model,messages:[{role:'system',content:'Suggest read-only tools for a fictional demo. Return JSON array of objects with role and tool. Allowed mappings: '+JSON.stringify(roles)+'. No actions or code.'},{role:'user',content:JSON.stringify({request,available})}],max_tokens:300})});
  if(!response.ok)throw new DomainError('Model planner unavailable',502);
  const content=(await response.json()).choices?.[0]?.message?.content;
  if(typeof content!=='string'||content.length>4000)throw new DomainError('Invalid model planner response',502);
  try{return JSON.parse(content)}catch{throw new DomainError('Model plan must be JSON',422)}
 };
}
