import {createHash,randomUUID} from 'node:crypto';
import {DomainError,EnterpriseStore} from './store.ts';
type Row=Record<string,any>;
const digest=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function requireThat(ok:unknown,msg:string,status=400):asserts ok {if(!ok)throw new DomainError(msg,status)}
const identifier=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(x);
const reserved=new Set(['id','tenant_id','revision','__proto__','constructor','prototype']);
export const packs=[
 ['scope','Project and target resolution','Confirm tenant, environment, source revision; never edit generated output.'],
 ['spec','Specification engineering','Normalize intent; reject missing values; trace requirements to artifacts.'],
 ['context','Selective context loading','Activate only knowledge appropriate to current state, access and requested capability.'],
 ['schema','Metadata and SQL discovery','Resolve known logical entities and field types; generate additive SQL migration.'],
 ['relationship','Relationship engineering','Resolve cardinality, object references and explicit linked creation.'],
 ['form','Declarative UI engineering','Compose form, group, field placement and action using typed symbols.'],
 ['validation','Validation and calculation','Generate required/read-only checks from declared specifications.'],
 ['locale','Localization','Validate each visible label in supported languages.'],
 ['widget','Component integration','Bind a typed data source and widget contract; choose host or API based on declared access.'],
 ['api','Integration services','Generate a scoped, typed query contract rather than allowing unrestricted access.'],
 ['broker','Asynchronous change capture','Generate event contract for insert, update and delete with before/after references.'],
 ['queue','Durable execution','Separate notification capture from idempotent downstream execution.'],
 ['build','Build and reference validation','Resolve generated artifact symbols and compile supported DSL.'],
 ['review','Independent structural review','Check coverage, permissions and immutable plan digest.'],
 ['release','Release and read-back','Authorize a versioned release; verify stored hashes and emit audit event.'],
 ['business','Business discovery','Resolve a problem into an approved capability before protected application access.']
].map(([id,name,rule])=>({id,name,rule}));
const catalog={
 Ticket:{table:'service_ticket',fields:{subject:'text',account_id:'integer',priority:'text'},relations:{account:'Account'}},
 Account:{table:'customer_account',fields:{name:'text',region:'text'},relations:{}},
 Asset:{table:'managed_asset',fields:{serial:'text',account_id:'integer'},relations:{account:'Account'}}
} as const;
type Entity=keyof typeof catalog;
type Spec={intent:'execute'|'diagnose'|'advice';environment:'test';entity:Entity;form:string;group:string;field:string;type:'text'|'integer'|'boolean';required:boolean;readonly:boolean;labels:{en:string;ro:string};relation:'none'|'account';widget:'none'|'host'|'api';async:boolean};
export const example:Spec={intent:'execute',environment:'test',entity:'Ticket',form:'Detail',group:'Operations',field:'risk_score',type:'integer',required:true,readonly:false,labels:{en:'Risk score',ro:'Scor de risc'},relation:'account',widget:'api',async:true};
const identities:Record<string,{tenant:string;role:'engineer'|'reviewer'}>={
 'north-engineer':{tenant:'north',role:'engineer'},'north-reviewer':{tenant:'north',role:'reviewer'},
 'south-engineer':{tenant:'south',role:'engineer'},'south-reviewer':{tenant:'south',role:'reviewer'}
};
function actor(token:unknown){requireThat(typeof token==='string'&&Object.hasOwn(identities,token),'Demo identity required',401);return {id:token,...identities[token]}}
const sqlTypes={text:'nvarchar(200)',integer:'int',boolean:'bit'};
function normalize(input:unknown):Spec {
 requireThat(input&&typeof input==='object'&&!Array.isArray(input),'Structured specification required');
 const s=input as Spec;
 requireThat(['execute','diagnose','advice'].includes(s.intent),'Explicit intent required');
 requireThat(s.environment==='test','Only confirmed test environment is available');
 requireThat(Object.hasOwn(catalog,s.entity),'Resolve canonical entity before proceeding');
 for(const k of ['form','group','field'] as const)requireThat(identifier(s[k])&&!reserved.has(s[k].toLowerCase()),'Invalid or missing '+k);
 requireThat(s.form==='Detail'&&['Operations','General'].includes(s.group),'Unknown form or group; clarify target');
 requireThat(Object.hasOwn(sqlTypes,s.type),'Unsupported or missing field type');
 requireThat(typeof s.required==='boolean'&&typeof s.readonly==='boolean'&&typeof s.async==='boolean','Explicit boolean rules required');
 requireThat(!(s.required&&s.readonly),'Required read-only field needs a proven population rule');
 requireThat(s.labels&&['en','ro'].every(k=>typeof s.labels[k as 'en'|'ro']==='string'&&s.labels[k as 'en'|'ro'].trim().length>0&&s.labels[k as 'en'|'ro'].length<=100),'Both locale labels required');
 requireThat(s.relation==='none'||s.relation==='account','Explicit relationship selection required');
 requireThat(s.relation==='none'||Object.hasOwn(catalog[s.entity].relations,'account'),'Unknown relationship');
 requireThat(['none','host','api'].includes(s.widget),'Explicit widget access mode required');
 requireThat(!Object.keys(catalog[s.entity].fields).some(f=>f.toLowerCase()===s.field.toLowerCase()),'Existing canonical field cannot be overwritten');
 return {intent:s.intent,environment:s.environment,entity:s.entity,form:s.form,group:s.group,field:s.field,type:s.type,required:s.required,readonly:s.readonly,labels:{en:s.labels.en,ro:s.labels.ro},relation:s.relation,widget:s.widget,async:s.async}
}
export function decide(message:unknown,token?:unknown){
 requireThat(typeof message==='string'&&message.trim().length>0&&message.length<=1000,'Bounded message required');
 const p=token?actor(token):null;
 if(/^(hi|hello|hey|salut|bună)[!. ]*$/i.test(message.trim()))return {state:'first-contact',role:'relationship',context:['identity-boundary'],applicationAccess:false,reply:'Hello. What would you like to improve in your operation?'};
 if(!p)return {state:'discovery',role:'business-consultant',context:['business'],applicationAccess:false,reply:'Describe the process and a concrete problem. Sign in to a demo workspace before requesting changes.'};
 return {state:'capability-mapping',role:'solution-architect',context:['business','scope','spec','context'],applicationAccess:true,reply:'Select a canonical entity and define the change in the structured specification.'};
}
type Artifact={path:string;kind:string;content:string;hash:string};
function compile(s:Spec) {
 const base='source/'+s.entity.toLowerCase()+'/'+s.field;
 const label='field.'+s.entity+'.'+s.field;
 const a:Artifact[]=[];const coverage:Record<string,string[]>={};
 const add=(name:string,kind:string,data:unknown,requirements:string[])=>{
  const content=typeof data==='string'?data:JSON.stringify(data,null,2);const path=base+'/'+name;
  a.push({path,kind,content,hash:digest(content)});for(const r of requirements)(coverage[r]??=[]).push(path);
 };
 const model=catalog[s.entity];
 add('migration.sql','sql-preview',`ALTER TABLE [${model.table}] ADD [${s.field}] ${sqlTypes[s.type]} NULL;\n-- Backfill and enforce required at the application layer; no database DDL is executed.`,['entity','field','type']);
 add('form.json','ui-dsl',{entity:s.entity,form:s.form,group:s.group,fields:[{symbol:s.field,type:s.type,label,required:s.required,readonly:s.readonly}],actions:s.relation==='account'?[{id:'openAccount',target:'Account',relation:'account'}]:[]},['form','group','field','required','readonly','relation']);
 add('labels.json','locale',{[label]:s.labels},['labels']);
 if(s.widget!=='none')add('widget.json','widget',{id:s.field+'Panel',entity:s.entity,fields:[s.field],mode:s.widget,source:s.widget==='api'?'query:'+s.field:'host:'+s.field},['widget']);
 else coverage.widget=['not-requested'];
 if(s.widget==='api')add('query.json','api-contract',{operation:'readField',entity:s.entity,projection:[s.field],authorization:'workspace-member',parameters:{id:'integer'},readOnly:true},['widget']);
 if(s.async)add('event.json','event-contract',{topic:s.entity+'.changed',operations:['insert','update','delete'],watch:[s.field],envelope:{id:'uuid',tenant:'workspace',before:'nullable-record',after:'nullable-record',revision:'integer'},consumer:{idempotencyKey:'id',retry:'bounded'}},['async']);
 else coverage.async=['not-requested'];
 const selected=['scope','spec','context','schema','form','validation','locale',...(s.relation==='account'?['relationship']:[]),...(s.widget!=='none'?['widget']:[]),...(s.widget==='api'?['api']:[]),...(s.async?['broker','queue']:[]),'build','review','release'];
 return {artifacts:a,coverage,skills:selected};
}
function critique(s:Spec,b:ReturnType<typeof compile>){
 const paths=new Set(b.artifacts.map(a=>a.path));
 const issues:string[]=[];
 for(const k of ['entity','field','type','form','group','required','readonly','relation','labels','widget','async'])if(!b.coverage[k]?.every(p=>paths.has(p)||p==='not-requested'))issues.push('Missing coverage: '+k);
 const get=(kind:string)=>b.artifacts.find(x=>x.kind===kind);
 const ui=JSON.parse(get('ui-dsl')!.content),labels=JSON.parse(get('locale')!.content),f=ui.fields[0];
 if(f.symbol!==s.field||f.type!==s.type||f.required!==s.required||f.readonly!==s.readonly||!labels[f.label]?.en||!labels[f.label]?.ro)issues.push('Invalid form symbols or locale');
 if((s.relation==='none')!==(!ui.actions.length))issues.push('Relationship mismatch');
 if(s.widget!=='none'&&JSON.parse(get('widget')!.content).fields[0]!==f.symbol)issues.push('Widget field not resolved');
 if(s.widget==='api'&&!get('api-contract'))issues.push('Missing API contract');
 if(s.async&&!get('event-contract'))issues.push('Missing event contract');
 if(b.artifacts.some(a=>a.hash!==digest(a.content)||!a.path.startsWith('source/')))issues.push('Artifact integrity failure');
 return {verdict:issues.length?'reject':'pass',issues,checks:['specification coverage','symbol and locale resolution','artifact integrity','cross-domain dependencies']};
}
export class CustomizationStudio {
 constructor(privateStore:EnterpriseStore){this.store=privateStore;this.store.db.exec(`
 CREATE TABLE IF NOT EXISTS studio_workspaces(tenant TEXT PRIMARY KEY,revision INTEGER NOT NULL);
 INSERT OR IGNORE INTO studio_workspaces VALUES('north',0),('south',0);
 CREATE TABLE IF NOT EXISTS studio_plans(id TEXT PRIMARY KEY,tenant TEXT NOT NULL,author TEXT NOT NULL,revision INTEGER NOT NULL, fingerprint TEXT NOT NULL,document TEXT NOT NULL,state TEXT NOT NULL,reviewer TEXT);
 CREATE TABLE IF NOT EXISTS studio_releases(tenant TEXT NOT NULL,revision INTEGER NOT NULL,plan TEXT NOT NULL,artifacts TEXT NOT NULL,PRIMARY KEY(tenant,revision));
 CREATE TABLE IF NOT EXISTS studio_events(id INTEGER PRIMARY KEY AUTOINCREMENT,tenant TEXT NOT NULL,revision INTEGER NOT NULL,kind TEXT NOT NULL,plan TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS studio_values(tenant TEXT NOT NULL,entity TEXT NOT NULL,field TEXT NOT NULL,record_id TEXT NOT NULL,value TEXT NOT NULL,revision INTEGER NOT NULL,notify INTEGER NOT NULL,PRIMARY KEY(tenant,entity,field,record_id));
 CREATE TABLE IF NOT EXISTS studio_value_versions(tenant TEXT NOT NULL,entity TEXT NOT NULL,field TEXT NOT NULL,record_id TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(tenant,entity,field,record_id));
 CREATE TABLE IF NOT EXISTS studio_change_queue(id INTEGER PRIMARY KEY AUTOINCREMENT,tenant TEXT NOT NULL,entity TEXT NOT NULL,field TEXT NOT NULL,record_id TEXT NOT NULL,operation TEXT NOT NULL,before_value TEXT,after_value TEXT,revision INTEGER NOT NULL);
 CREATE TRIGGER IF NOT EXISTS studio_value_i AFTER INSERT ON studio_values WHEN NEW.notify=1 BEGIN INSERT INTO studio_change_queue(tenant,entity,field,record_id,operation,before_value,after_value,revision) VALUES(NEW.tenant,NEW.entity,NEW.field,NEW.record_id,'insert',NULL,NEW.value,NEW.revision); END;
 CREATE TRIGGER IF NOT EXISTS studio_value_u AFTER UPDATE ON studio_values WHEN NEW.notify=1 AND NEW.value<>OLD.value BEGIN INSERT INTO studio_change_queue(tenant,entity,field,record_id,operation,before_value,after_value,revision) VALUES(NEW.tenant,NEW.entity,NEW.field,NEW.record_id,'update',OLD.value,NEW.value,NEW.revision); END;
 CREATE TRIGGER IF NOT EXISTS studio_value_d AFTER DELETE ON studio_values WHEN OLD.notify=1 BEGIN INSERT INTO studio_change_queue(tenant,entity,field,record_id,operation,before_value,after_value,revision) VALUES(OLD.tenant,OLD.entity,OLD.field,OLD.record_id,'delete',OLD.value,NULL,OLD.revision+1); END;
 CREATE TRIGGER IF NOT EXISTS studio_publish_event AFTER INSERT ON studio_releases BEGIN INSERT INTO studio_events(tenant,revision,kind,plan) VALUES(NEW.tenant,NEW.revision,'release.published',NEW.plan); END;
 `)}
 readonly store:EnterpriseStore;
 private released(tenant:string){return (this.store.db.prepare("SELECT document FROM studio_plans WHERE tenant=? AND state='published' ORDER BY rowid").all(tenant) as Row[]).map(r=>JSON.parse(r.document).spec as Spec)}
 private row(tenant:string,id:unknown){requireThat(typeof id==='string','Plan id required');const r=this.store.db.prepare('SELECT * FROM studio_plans WHERE tenant=? AND id=?').get(tenant,id) as Row;requireThat(r,'Plan not found in workspace',404);return r}
 private revision(tenant:string){return (this.store.db.prepare('SELECT revision FROM studio_workspaces WHERE tenant=?').get(tenant) as Row).revision as number}
 private view(r:Row){return {id:r.id,tenant:r.tenant,author:r.author,revision:r.revision,fingerprint:r.fingerprint,state:r.state,reviewer:r.reviewer,...JSON.parse(r.document)}}
 inspect(token:unknown){const p=actor(token);return {identity:p,revision:this.revision(p.tenant),fields:this.released(p.tenant),changes:this.store.db.prepare('SELECT * FROM studio_change_queue WHERE tenant=? ORDER BY id DESC LIMIT 20').all(p.tenant),plans:this.store.db.prepare('SELECT id,state,revision FROM studio_plans WHERE tenant=? ORDER BY rowid DESC').all(p.tenant),events:this.store.db.prepare('SELECT revision,kind,plan FROM studio_events WHERE tenant=? ORDER BY id DESC').all(p.tenant),releases:this.store.db.prepare('SELECT revision,plan,artifacts FROM studio_releases WHERE tenant=? ORDER BY revision DESC').all(p.tenant).map(r=>({revision:r.revision,plan:r.plan,artifacts:JSON.parse(String(r.artifacts)).map((a:Artifact)=>({path:a.path,hash:a.hash}))}))}}
 propose(token:unknown,input:unknown){
  const p=actor(token),s=normalize(input);
  const compiled=compile(s),review=critique(s,compiled);
  const document={spec:s,...compiled,review,mode:s.intent==='execute'?'review-required':'read-only'};
  requireThat(review.verdict==='pass','Structural rules failed');
  if(s.intent!=='execute')return {...document,tenant:p.tenant,state:'read-only'};
  requireThat(p.role==='engineer','Engineer role required',403);
  return this.store.tx(()=>{
   requireThat(!this.released(p.tenant).some(f=>f.entity===s.entity&&f.field.toLowerCase()===s.field.toLowerCase()),'Field already released',409);
   const revision=this.revision(p.tenant),id=randomUUID(),fingerprint=digest({id,tenant:p.tenant,revision,document});
   this.store.db.prepare('INSERT INTO studio_plans VALUES(?,?,?,?,?,?,?,NULL)').run(id,p.tenant,p.id,revision,fingerprint,JSON.stringify(document),'built');
   return this.view(this.row(p.tenant,id))
  })
 }
 record(token:unknown,input:Row){
  const p=actor(token);
  const s=this.released(p.tenant).find(f=>f.entity===input.entity&&f.field===input.field);
  requireThat(s,'Published field not found',404);
  requireThat(identifier(input.record),'Valid synthetic record id required');
  const args=[p.tenant,s.entity,s.field,input.record] as const;
  const read=()=>this.store.db.prepare('SELECT value,revision FROM studio_values WHERE tenant=? AND entity=? AND field=? AND record_id=?').get(...args) as Row|undefined;
  const version=()=> Number((this.store.db.prepare('SELECT revision FROM studio_value_versions WHERE tenant=? AND entity=? AND field=? AND record_id=?').get(...args) as Row|undefined)?.revision??read()?.revision??0);
  const output=()=>{const r=read();return {entity:s.entity,field:s.field,record:input.record,value:r?JSON.parse(r.value):null,present:!!r,revision:version()}};
  if(input.operation==='read')return output();
  requireThat(p.role==='engineer'&&!s.readonly,'Field is not writable by this identity',403);
  return this.store.tx(()=>{
   const old=read(),prior=version();requireThat(input.revision===prior,'Stale record revision',409);
   if(input.operation==='delete'){requireThat(old,'No field value to delete',404);requireThat(!s.required,'Required field cannot be deleted');this.store.db.prepare('DELETE FROM studio_values WHERE tenant=? AND entity=? AND field=? AND record_id=?').run(...args)}
   else if(input.operation==='write'){
    const v=input.value;requireThat(v===null?!s.required:s.type==='text'?typeof v==='string'&&v.length<=200&&(!s.required||v.trim().length>0):s.type==='integer'?Number.isSafeInteger(v):typeof v==='boolean','Field value violates type or required policy');
    this.store.db.prepare('INSERT INTO studio_values VALUES(?,?,?,?,?,?,?) ON CONFLICT(tenant,entity,field,record_id) DO UPDATE SET value=excluded.value,revision=excluded.revision').run(...args,JSON.stringify(v),prior+1,s.async?1:0)
   }else throw new DomainError('Unknown record operation');
   this.store.db.prepare('INSERT INTO studio_value_versions VALUES(?,?,?,?,?) ON CONFLICT(tenant,entity,field,record_id) DO UPDATE SET revision=excluded.revision').run(...args,prior+1);
   return output()
  })
 }
 get(token:unknown,id:unknown){const p=actor(token);return this.view(this.row(p.tenant,id))}
 advance(token:unknown,id:unknown,fingerprint:unknown,operation:unknown){
  const p=actor(token);requireThat(p.role==='reviewer','Separate reviewer role required',403);
  return this.store.tx(()=>{
   const r=this.row(p.tenant,id),doc=JSON.parse(r.document),expected=digest({id:r.id,tenant:p.tenant,revision:r.revision,document:doc});
   requireThat(expected===r.fingerprint&&fingerprint===expected,'Plan fingerprint mismatch',409);
   requireThat(r.author!==p.id,'Independent approval required',403);
   if(r.state==='published'&&operation==='publish')return this.view(r);
   requireThat(r.revision===this.revision(p.tenant),'Workspace changed; rebuild against current revision',409);
   const recompiled=compile(normalize(doc.spec));
   requireThat(digest(recompiled)===digest({artifacts:doc.artifacts,coverage:doc.coverage,skills:doc.skills})&&critique(doc.spec,recompiled).verdict==='pass','Build or critic mismatch',409);
   if(operation==='review'){
    requireThat(r.state==='built','Plan must be built before review',409);
    this.store.db.prepare("UPDATE studio_plans SET state='reviewed',reviewer=? WHERE id=?").run(p.id,r.id);
   }else if(operation==='publish'){
    requireThat(r.state==='reviewed'&&r.reviewer===p.id,'Explicit review required before publish',409);
    const revision=r.revision+1;
    this.store.db.prepare('INSERT INTO studio_releases VALUES(?,?,?,?)').run(p.tenant,revision,r.id,JSON.stringify(doc.artifacts));
    const readback=this.store.db.prepare('SELECT artifacts FROM studio_releases WHERE tenant=? AND revision=?').get(p.tenant,revision) as Row;
    requireThat(digest(JSON.parse(readback.artifacts))===digest(doc.artifacts),'Read-back failed',409);
    requireThat(this.store.db.prepare('SELECT id FROM studio_events WHERE tenant=? AND revision=? AND plan=?').get(p.tenant,revision,r.id),'Async release event absent',409);
    this.store.db.prepare('UPDATE studio_workspaces SET revision=? WHERE tenant=?').run(revision,p.tenant);
    this.store.db.prepare("UPDATE studio_plans SET state='published' WHERE id=?").run(r.id);
   }else throw new DomainError('Unknown transition');
   return this.view(this.row(p.tenant,id))
  })
 }
}
