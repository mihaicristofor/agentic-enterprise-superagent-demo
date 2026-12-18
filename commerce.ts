import {EnterpriseStore,DomainError} from './store.ts';
import {randomUUID} from 'node:crypto';
const check=(x:unknown,m:string)=>{if(!x)throw new DomainError(m)};
export class Commerce{
 readonly store:EnterpriseStore;
 constructor(store:EnterpriseStore){this.store=store;store.db.exec(`
 CREATE TABLE IF NOT EXISTS demo_orders(id TEXT PRIMARY KEY, label TEXT NOT NULL, total_cents INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS demo_lines(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES demo_orders(id), qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 1000), unit_cents INTEGER NOT NULL CHECK(unit_cents BETWEEN 0 AND 10000000));
 CREATE TABLE IF NOT EXISTS demo_order_events(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL, total_cents INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
 CREATE TRIGGER IF NOT EXISTS demo_line_insert AFTER INSERT ON demo_lines BEGIN
 UPDATE demo_orders SET total_cents=COALESCE((SELECT SUM(qty*unit_cents) FROM demo_lines WHERE order_id=NEW.order_id),0) WHERE id=NEW.order_id;
 END;
 CREATE TRIGGER IF NOT EXISTS demo_line_update AFTER UPDATE ON demo_lines BEGIN
 UPDATE demo_orders SET total_cents=COALESCE((SELECT SUM(qty*unit_cents) FROM demo_lines WHERE order_id=OLD.order_id),0) WHERE id=OLD.order_id;
 UPDATE demo_orders SET total_cents=COALESCE((SELECT SUM(qty*unit_cents) FROM demo_lines WHERE order_id=NEW.order_id),0) WHERE id=NEW.order_id AND NEW.order_id<>OLD.order_id;
 END;
 CREATE TRIGGER IF NOT EXISTS demo_line_delete AFTER DELETE ON demo_lines BEGIN
 UPDATE demo_orders SET total_cents=COALESCE((SELECT SUM(qty*unit_cents) FROM demo_lines WHERE order_id=OLD.order_id),0) WHERE id=OLD.order_id;
 END;
 CREATE TRIGGER IF NOT EXISTS demo_order_total_event AFTER UPDATE OF total_cents ON demo_orders WHEN OLD.total_cents<>NEW.total_cents BEGIN
 INSERT INTO demo_order_events(order_id,total_cents) VALUES(NEW.id,NEW.total_cents);
 END;`)}
 create(label:string){check(typeof label==='string'&&label.trim()&&label.length<=100,'Invalid order label');const id=randomUUID();this.store.db.prepare('INSERT INTO demo_orders(id,label) VALUES(?,?)').run(id,label);return this.get(id)}
 get(id:string){const o=this.store.db.prepare('SELECT * FROM demo_orders WHERE id=?').get(id);if(!o)throw new DomainError('Unknown order',404);return {...o,lines:this.store.db.prepare('SELECT * FROM demo_lines WHERE order_id=? ORDER BY id').all(id),events:this.store.db.prepare('SELECT * FROM demo_order_events WHERE order_id=? ORDER BY id').all(id)}}
 add(id:string,qty:number,unitCents:number){this.get(id);this.validate(qty,unitCents);this.store.db.prepare('INSERT INTO demo_lines VALUES(?,?,?,?)').run(randomUUID(),id,qty,unitCents);return this.get(id)}
 change(line:string,order:string,qty:number,unitCents:number){this.get(order);this.validate(qty,unitCents);const r=this.store.db.prepare('UPDATE demo_lines SET order_id=?,qty=?,unit_cents=? WHERE id=?').run(order,qty,unitCents,line);check(r.changes===1,'Unknown line');return this.get(order)}
 remove(line:string){const old=this.store.db.prepare('SELECT order_id FROM demo_lines WHERE id=?').get(line);if(!old)throw new DomainError('Unknown line',404);this.store.db.prepare('DELETE FROM demo_lines WHERE id=?').run(line);return this.get(String(old.order_id))}
 private validate(q:number,p:number){check(Number.isInteger(q)&&q>=1&&q<=1000&&Number.isInteger(p)&&p>=0&&p<=10000000,'Invalid line values')}
}
