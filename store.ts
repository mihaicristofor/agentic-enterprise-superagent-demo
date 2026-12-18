import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';

type Row = Record<string, any>;
const hash = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export class DomainError extends Error {
  status: number;
  constructor(message:string,status=400){super(message);this.status=status}
}
function check(condition:unknown,message:string,status=400):asserts condition{
  if(!condition)throw new DomainError(message,status);
}
export function calculateQuote(items:{quantity:number;unitCents:number}[],discountBps:number) {
  check(Array.isArray(items)&&items.length>0&&items.length<=100,'Invalid quote lines');
  check(Number.isSafeInteger(discountBps)&&discountBps>=0&&discountBps<=3000,'Discount must be 0–30%');
  let gross=0;
  for(const i of items){
    check(i&&Number.isSafeInteger(i.quantity)&&i.quantity>0&&i.quantity<=10000,'Invalid quantity');
    check(Number.isSafeInteger(i.unitCents)&&i.unitCents>=0&&i.unitCents<=10000000,'Invalid unit price');
    gross+=i.quantity*i.unitCents;
  }
  check(Number.isSafeInteger(gross)&&gross<=1e11,'Quote too large');
  const discount=Math.round(gross*discountBps/10000);
  return {grossCents:gross,discountCents:discount,netCents:gross-discount};
}
export class EnterpriseStore {
  readonly db:DatabaseSync;
  constructor(path=':memory:'){
    this.db=new DatabaseSync(path);
    this.db.exec(`PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, subject TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('new','assigned','resolved')), priority TEXT NOT NULL CHECK(priority IN ('normal','high')), owner TEXT, revision INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id), body TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id), revision INTEGER NOT NULL, fingerprint TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','approved')), reason TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS outbox(id TEXT PRIMARY KEY, case_id TEXT NOT NULL REFERENCES cases(id), payload TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','retry','delivered','dead')), attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT);
      CREATE TRIGGER IF NOT EXISTS case_priority_outbox AFTER UPDATE OF priority ON cases
      WHEN OLD.priority <> NEW.priority AND NEW.priority = 'high'
      BEGIN
        INSERT INTO outbox(id,case_id,payload,status)
        VALUES(lower(hex(randomblob(16))),NEW.id,json_object('caseId',NEW.id,'priority',NEW.priority,'revision',NEW.revision),'pending');
      END;
      CREATE TABLE IF NOT EXISTS remote_cases(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, entity TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL);
    `);
    if(!(this.db.prepare('SELECT count(*) n FROM cases').get() as Row).n){
      const samples=[['C-101','Delayed delivery','new','normal',null],['C-102','Invoice mismatch','assigned','normal','Alex'],['C-103','Urgent equipment outage','new','normal',null],['C-104','Account access restored','resolved','normal','Sam'],['C-105','Contract renewal inquiry','assigned','normal','Sam']];
      this.tx(()=>{for(const [id,subject,state,priority,owner] of samples){
        this.db.prepare('INSERT INTO cases(id,subject,state,priority,owner) VALUES(?,?,?,?,?)').run(id,subject,state,priority,owner);
        this.db.prepare('INSERT INTO messages VALUES(?,?,?,?)').run(randomUUID(),id,'Synthetic inbound request: '+subject,new Date().toISOString());
      }});
    }
  }
  close(){this.db.close()}
  tx<T>(fn:()=>T):T{
    this.db.exec('BEGIN IMMEDIATE');
    try{const x=fn();this.db.exec('COMMIT');return x}
    catch(e){this.db.exec('ROLLBACK');throw e}
  }
  log(event:string,entity:string,detail:string){
    this.db.prepare('INSERT INTO audit(event,entity,detail,created_at) VALUES(?,?,?,?)').run(event,entity,detail,new Date().toISOString());
  }
  case(id:string):Row{
    const c=this.db.prepare('SELECT * FROM cases WHERE id=?').get(id) as Row|undefined;
    check(c,'Unknown case',404);return c;
  }
  snapshot(){
    return {
      cases:this.db.prepare('SELECT * FROM cases ORDER BY id').all(),
      proposals:this.db.prepare("SELECT * FROM proposals WHERE status='pending' ORDER BY rowid DESC").all(),
      jobs:this.db.prepare('SELECT id,case_id,status,attempts,last_error FROM outbox ORDER BY rowid DESC').all(),
      audit:this.db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 20').all(),
      metrics:this.db.prepare("SELECT COUNT(*) total, SUM(state='new') incoming, SUM(state='assigned') assigned, SUM(state='resolved') resolved, SUM(priority='high') escalated FROM cases").get()
    }
  }
  messages(id:string){this.case(id);return this.db.prepare('SELECT * FROM messages WHERE case_id=? ORDER BY created_at').all(id)}
  ingest(subject:string,body:string){
    check(typeof subject==='string'&&subject.trim().length>0&&subject.length<=120&&typeof body==='string'&&body.trim().length>0&&body.length<=2000,'Invalid message');
    return this.tx(()=>{
      const id='C-'+randomUUID().slice(0,8).toUpperCase();
      this.db.prepare("INSERT INTO cases(id,subject,state,priority) VALUES(?,?,'new','normal')").run(id,subject.trim());
      this.db.prepare('INSERT INTO messages VALUES(?,?,?,?)').run(randomUUID(),id,body.trim(),new Date().toISOString());
      this.log('message-received',id,'Synthetic channel');return this.case(id)
    })
  }
  assign(id:string,owner:string,revision:number){
    check(['Alex','Sam','Taylor'].includes(owner),'Unknown operator');
    return this.tx(()=>{
      const c=this.case(id);check(c.revision===revision,'Stale case revision',409);
      check(c.state!=='resolved','Resolved case cannot be assigned',409);
      this.db.prepare("UPDATE cases SET state='assigned',owner=?,revision=revision+1 WHERE id=?").run(owner,id);
      this.log('assigned',id,owner);return this.case(id);
    })
  }
  propose(id:string){
    return this.tx(()=>{
      const c=this.case(id);
      check(c.state!=='resolved'&&c.priority!=='high','Case is not eligible',409);
      const old=this.db.prepare("SELECT * FROM proposals WHERE case_id=? AND revision=? AND status='pending'").get(id,c.revision);
      if(old)return old;
      const proposalId=randomUUID();
      const reason='Operator-reviewed escalation: route to high-priority queue';
      const fingerprint=hash({id:proposalId,caseId:id,revision:c.revision,action:'escalate'});
      this.db.prepare("INSERT INTO proposals VALUES(?,?,?,?,'pending',?)").run(proposalId,id,c.revision,fingerprint,reason);
      this.log('proposal-created',id,'Validated deterministic proposal; human approval required');
      return this.db.prepare('SELECT * FROM proposals WHERE id=?').get(proposalId);
    })
  }
  approve(id:string,fingerprint:string){
    return this.tx(()=>{
      const p=this.db.prepare('SELECT * FROM proposals WHERE id=?').get(id) as Row|undefined;
      check(p,'Unknown proposal',404);
      check(p.fingerprint===fingerprint,'Approval mismatch',409);
      if(p.status==='approved')return this.case(p.case_id);
      const c=this.case(p.case_id);check(c.revision===p.revision&&c.state!=='resolved','Stale proposal',409);
      this.db.prepare("UPDATE cases SET priority='high',revision=revision+1 WHERE id=?").run(c.id);
      this.db.prepare("UPDATE proposals SET status='approved' WHERE id=?").run(id);
      this.log('approval-applied',c.id,'Change and trigger-produced outbox written atomically');return this.case(c.id);
    })
  }
  processSync(simulateFailure=false){
    return this.tx(()=>{
      const job=this.db.prepare("SELECT * FROM outbox WHERE status IN ('pending','retry') ORDER BY rowid LIMIT 1").get() as Row|undefined;
      if(!job)return null;
      const attempts=job.attempts+1;
      if(simulateFailure){
        const status=attempts>=3?'dead':'retry';
        this.db.prepare('UPDATE outbox SET status=?,attempts=?,last_error=? WHERE id=?').run(status,attempts,'Simulated unavailable adapter',job.id);
        this.log('sync-'+status,job.case_id,'Retry budget enforced');
      }else{
        this.db.prepare('INSERT INTO remote_cases VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload').run(job.case_id,job.payload);
        this.db.prepare("UPDATE outbox SET status='delivered',attempts=?,last_error=NULL WHERE id=?").run(attempts,job.id);
        this.log('sync-delivered',job.case_id,'Mock remote read-back');
        const remote=this.db.prepare('SELECT payload FROM remote_cases WHERE id=?').get(job.case_id) as Row;
        check(remote.payload===job.payload,'Remote read-back mismatch',500);
      }
      return this.db.prepare('SELECT id,case_id,status,attempts,last_error FROM outbox WHERE id=?').get(job.id);
    })
  }
}
