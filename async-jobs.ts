import {randomUUID,createHash} from 'node:crypto';
import {EnterpriseStore,DomainError} from './store.ts';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const assert=(x:unknown,m:string,status=400)=>{if(!x)throw new DomainError(m,status)};
type RequestPayload={operation:'refresh-kpi'|'sync-record';recordId:string};
type Clock=()=>number;
export class AsyncJobs{
 readonly store:EnterpriseStore;readonly now:Clock;
 constructor(store:EnterpriseStore,now:Clock=Date.now){this.store=store;this.now=now;store.db.exec(`CREATE TABLE IF NOT EXISTS async_jobs(id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE, payload TEXT NOT NULL, digest TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('pending','leased','retry','done','dead')), attempts INTEGER NOT NULL DEFAULT 0, available_at INTEGER NOT NULL, lease_until INTEGER, token TEXT, result TEXT, error TEXT);
 CREATE TABLE IF NOT EXISTS async_effects(job_id TEXT PRIMARY KEY REFERENCES async_jobs(id), payload TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS async_jobs_ready ON async_jobs(status,available_at,lease_until);`)}
 enqueue(key:string,payload:RequestPayload){
  assert(typeof key==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(key)&&payload&&['refresh-kpi','sync-record'].includes(payload.operation)&&typeof payload.recordId==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(payload.recordId),'Invalid job');
  const body={operation:payload.operation,recordId:payload.recordId};
  return this.store.tx(()=>{const old=this.store.db.prepare('SELECT * FROM async_jobs WHERE key=?').get(key);if(old){assert(old.digest===hash(body),'Idempotency key conflict',409);return this.publicRow(old)}const id=randomUUID();this.store.db.prepare("INSERT INTO async_jobs(id,key,payload,digest,status,available_at) VALUES(?,?,?,?,'pending',?)").run(id,key,JSON.stringify(body),hash(body),this.now());this.store.log('async-enqueued',id,body.operation);return this.get(id)});
 }
 private publicRow(row:any){const {token,...safe}=row;return safe}
 get(id:string){const r=this.store.db.prepare('SELECT * FROM async_jobs WHERE id=?').get(id);if(!r)throw new DomainError('Unknown job',404);return this.publicRow(r)}
 list(){return this.store.db.prepare('SELECT * FROM async_jobs ORDER BY rowid DESC LIMIT 50').all().map(row=>this.publicRow(row))}
 claim(leaseMs=30000){
  assert(Number.isInteger(leaseMs)&&leaseMs>=1&&leaseMs<=60000,'Invalid lease duration');
  return this.store.tx(()=>{const now=this.now();
   this.store.db.prepare("UPDATE async_jobs SET status='dead',token=NULL,lease_until=NULL,error='Lease expired after final attempt' WHERE status='leased' AND lease_until<=? AND attempts>=3").run(now);
   const row=this.store.db.prepare("SELECT * FROM async_jobs WHERE ((status IN ('pending','retry') AND available_at<=?) OR (status='leased' AND lease_until<=?)) AND attempts<3 ORDER BY rowid LIMIT 1").get(now,now);if(!row)return null;
   const token=randomUUID();this.store.db.prepare("UPDATE async_jobs SET status='leased',attempts=attempts+1,lease_until=?,token=? WHERE id=?").run(now+leaseMs,token,row.id);this.store.log('async-claimed',String(row.id),'Lease acquired');return {id:String(row.id),token,payload:JSON.parse(String(row.payload)) as RequestPayload,attempt:Number(row.attempts)+1};
  });
 }
 settle(id:string,token:string,fail=false){
  return this.store.tx(()=>{const row=this.store.db.prepare('SELECT * FROM async_jobs WHERE id=?').get(id);assert(row&&row.status==='leased'&&row.token===token&&Number(row.lease_until)>this.now(),'Lease stale or unknown',409);
   const r=row!;if(fail){const terminal=Number(r.attempts)>=3;this.store.db.prepare("UPDATE async_jobs SET status=?,available_at=?,lease_until=NULL,token=NULL,error=? WHERE id=?").run(terminal?'dead':'retry',this.now()+1000*2**(Number(r.attempts)-1),'Synthetic transient failure',id);this.store.log('async-'+(terminal?'dead':'retry'),id,'Bounded exponential backoff')}
   else{const result={operation:JSON.parse(String(r.payload)).operation,recordId:JSON.parse(String(r.payload)).recordId,verified:true};this.store.db.prepare('INSERT OR IGNORE INTO async_effects VALUES(?,?)').run(id,JSON.stringify(result));const persisted=this.store.db.prepare('SELECT payload FROM async_effects WHERE job_id=?').get(id);assert(persisted?.payload===JSON.stringify(result),'Effect verification failed',500);this.store.db.prepare("UPDATE async_jobs SET status='done',result=?,token=NULL,lease_until=NULL,error=NULL WHERE id=?").run(JSON.stringify(result),id);this.store.log('async-done',id,'Idempotent local effect committed')}
   return this.get(id);
  });
 }
 runOnce(fail=false){const claim=this.claim();return claim?this.settle(claim.id,claim.token,fail):null}
}
