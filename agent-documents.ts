import {createHash} from 'node:crypto';
import {EnterpriseStore,DomainError} from './store.ts';
import {keywords,skills,tokenize,terms} from './agent-knowledge.ts';
import type {Embed} from './agent-knowledge.ts';
const hash=(v:string)=>createHash('sha256').update(v).digest('hex');
function check(x:unknown,m:string):asserts x {if(!x)throw new DomainError(m)}
export function chunkText(text:string){
 const normalized=text.replace(/\r\n/g,'\n').trim().replace(/[\t ]+/g,' ');const chunks:{start:number;end:number;text:string}[]=[];
 let start=0;while(start<normalized.length){let end=Math.min(start+700,normalized.length);if(end<normalized.length){const boundary=normalized.lastIndexOf(' ',end);if(boundary>start+450)end=boundary}chunks.push({start,end,text:normalized.slice(start,end)});if(end===normalized.length)break;start=end-80}return chunks
}
export class DocumentLibrary{
 readonly store:EnterpriseStore;readonly embed?:Embed;
 constructor(store:EnterpriseStore,embed?:Embed){this.store=store;this.embed=embed;store.db.exec(`
 CREATE TABLE IF NOT EXISTS ai_documents(workspace TEXT NOT NULL,name TEXT NOT NULL,version INTEGER NOT NULL,skill TEXT NOT NULL,sha TEXT NOT NULL,PRIMARY KEY(workspace,name,version));
 CREATE TABLE IF NOT EXISTS ai_chunks(id TEXT NOT NULL,workspace TEXT NOT NULL,name TEXT NOT NULL,version INTEGER NOT NULL,position INTEGER NOT NULL,start INTEGER NOT NULL,end INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(workspace,id));
 `)}
 add(w:string,input:any){
  check(typeof input?.name==='string'&&/^[a-zA-Z0-9 _.-]{1,70}$/.test(input.name),'Valid document title required');
  check(typeof input.text==='string'&&input.text.trim().length>=20&&input.text.length<=8000,'Document must have 20–8000 characters');
  check(skills.some(s=>s.id===input.skill),'Select an existing skill domain');
  const checksum=hash(input.text);return this.store.tx(()=>{const last=this.store.db.prepare('SELECT version,sha,skill FROM ai_documents WHERE workspace=? AND name=? ORDER BY version DESC LIMIT 1').get(w,input.name);if(last?.sha===checksum&&last.skill===input.skill)return {name:input.name,version:last.version,unchanged:true};const version=Number(last?.version??0)+1;check(version<=20,'Version limit reached');const count=this.store.db.prepare('SELECT count(*) n FROM ai_documents WHERE workspace=?').get(w);check(Number(count?.n??0)<60,'Document library limit reached');const chunks=chunkText(input.text);
   this.store.db.prepare('INSERT INTO ai_documents VALUES(?,?,?,?,?)').run(w,input.name,version,input.skill,checksum);for(const [i,c] of chunks.entries()){const id='DOC-'+hash(JSON.stringify([w,input.name,version,i,c.text])).slice(0,20);this.store.db.prepare('INSERT INTO ai_chunks VALUES(?,?,?,?,?,?,?,?)').run(id,w,input.name,version,i,c.start,c.end,c.text)}
   this.store.db.prepare('UPDATE ai_workspace SET revision=revision+1 WHERE id=?').run(w);return {name:input.name,version,checksum,chunks:chunks.length,unchanged:false}})
 }
 list(w:string){return this.store.db.prepare('SELECT name,version,skill,sha FROM ai_documents WHERE workspace=? ORDER BY name,version DESC').all(w)}
 async search(w:string,query:string,skill?:string){
  const original=keywords(query),words=[...new Set([...original,...original.flatMap(w=>terms[w]||[])])];if(!words.length)return [];
  const rows=this.store.db.prepare(`SELECT c.id,c.name,c.version,c.position,c.start,c.end,c.body,d.skill,d.sha FROM ai_chunks c JOIN ai_documents d ON c.workspace=d.workspace AND c.name=d.name AND c.version=d.version WHERE c.workspace=? AND d.version=(SELECT max(x.version) FROM ai_documents x WHERE x.workspace=d.workspace AND x.name=d.name) ORDER BY c.name,c.position`).all(w).filter(r=>!skill||r.skill===skill);
  let vectors:number[][]|undefined,qv:number[]|undefined;
  if(this.embed&&rows.length){const v=await this.embed([query,...rows.map(r=>String(r.body))]);check(v.length===rows.length+1&&v[0]?.length&&v.every(x=>x.length===v[0].length&&x.every(Number.isFinite)),'Invalid document embeddings');[qv,...vectors]=v}
  const docs=rows.map(r=>tokenize(String(r.body)+' '+r.name));const avg=docs.reduce((n,d)=>n+d.length,0)/Math.max(1,docs.length);
  const hits=rows.map((r,i)=>{const d=docs[i];let lexical=0;for(const k of words){const df=docs.filter(x=>x.includes(k)).length,tf=d.filter(x=>x===k).length;lexical+=(original.includes(k)?1:.45)*Math.log(1+(docs.length-df+.5)/(df+.5))*tf*2.2/(tf+1.2*(.25+.75*d.length/(avg||1)))}const v=vectors?.[i];const semantic=v&&qv?Math.max(0,v.reduce((sum,n,j)=>sum+n*qv![j],0)/(Math.sqrt(v.reduce((a,b)=>a+b*b,0)*qv.reduce((a,b)=>a+b*b,0))||1)):0;return {...r,score:lexical+semantic*3,lexical,semantic,authority:'workspace-reference-only'}}).filter(r=>r.lexical>.15||r.semantic>.55).sort((a,b)=>b.score-a.score).slice(0,5);
  return hits
 }
}
