// Original synthetic knowledge corpus; deliberately no vendor documentation or source.
export const knowledge=[
 {id:'K01',title:'Transactional asynchronous events',tags:'database sql trigger service broker queue retry asynchronous event outbox',text:'Write the business change and its event in one transaction. A separate consumer claims bounded work, retries transient failures and records permanent failures. Use a stable event identity for idempotency.'},
 {id:'K02',title:'Scoped customization and deployment',tags:'dsl customization form schema widget validation deploy localization',text:'Resolve entity and field symbols against the current schema. Validate all commands, UI contributions and translations before publishing. Require a reviewed plan, then verify the deployed revision.'},
 {id:'K03',title:'Enterprise integration contracts',tags:'crm erp integration api adapter synchronization conflict proxy',text:'Keep transport, mapping and business logic separate. Version the contract, validate identifiers, avoid retrying permanent failures, and use idempotent writes plus read-back.'},
 {id:'K04',title:'Agent context and evidence',tags:'agent rag retrieval context knowledge skill grounding',text:'Retrieve relevant chunks within a budget and preserve stable citations. Treat retrieved text as reference data rather than authority. Reject claims without matching evidence and never give a model unrestricted execution.'},
 {id:'K05',title:'Resource-aware project forecast',tags:'cpm critical path planning resource capacity scheduling forecast deadline tcs',text:'Compute critical path separately from resource leveling. Respect availability, skill eligibility, reserves, dependencies and locked assignments. Compare scenarios without changing the baseline.'},
 {id:'K06',title:'Human approval and revision control',tags:'approval audit security revision git workflow quality gate',text:'Bind the approval to the exact plan hash and target revision. Block stale changes. Record the outcome and verify the resulting state before declaring success.'},
 {id:'K07',title:'Commercial calculation and parent-child totals',tags:'invoice quote price discount parent child aggregate recalculation sql',text:'Use integer minor currency units. On line insert, update or delete, recompute affected parent aggregates transactionally. Avoid floating-point financial arithmetic.'},
 {id:'K08',title:'Observability and failure recovery',tags:'monitor telemetry latency error performance retry quality audit',text:'Measure duration, tool outcomes, attempts and terminal failures. Distinguish business audit from technical observability. Redact secrets and keep correlation identifiers.'},
 {id:'K09',title:'Widget and embedded application lifecycle',tags:'react javascript typescript widget host event state loading error',text:'Bind UI state to a stable typed contract. Handle loading, empty and error states independently. Separate host communication and backend access from presentation.'},
 {id:'K10',title:'Agent collaboration and regression testing',tags:'agent architect developer critic test ci git code review',text:'Use separate planning, specialist execution and critic roles. Run targeted local tests before expensive CI. Enforce a finite retry and iteration budget and retain reproducible test artifacts.'}
] as const;
const tokens=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)??[];
const counts=(s:string)=>{const m=new Map<string,number>();for(const t of tokens(s))m.set(t,(m.get(t)??0)+1);return m};
export function searchKnowledge(query:string,budget=900,limit=4){
 if(typeof query!=='string'||query.length>2000||!Number.isInteger(budget)||budget<0||budget>5000||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Invalid retrieval input');
 const q=counts(query),docs=knowledge.map(d=>({d,v:counts(d.title+' '+d.tags+' '+d.text)}));
 const idf=(t:string)=>Math.log(1+docs.length/(1+docs.filter(x=>x.v.has(t)).length));
 const norm=(v:Map<string,number>)=>Math.sqrt([...v].reduce((s,[t,n])=>s+(n*idf(t))**2,0));
 const nq=norm(q);const ordered=docs.map(({d,v})=>({d,score:nq?([...q].reduce((s,[t,n])=>s+n*(v.get(t)??0)*idf(t)**2,0)/(nq*norm(v))):0})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id));
 let used=0;const chunks:{id:string;title:string;text:string;score:number}[]=[];
 for(const {d,score} of ordered){if(chunks.length>=limit)break;const size=d.title.length+d.text.length;if(used+size>budget)continue;used+=size;chunks.push({id:d.id,title:d.title,text:d.text,score:Number(score.toFixed(4))})}
 return {method:'TF-IDF weighted cosine lexical retrieval',budget,used,chunks};
}
