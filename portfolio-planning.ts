import {criticalPath} from './planning.ts';
import {DomainError} from './store.ts';
export type PortfolioTask={id:string;project:string;hours:number;skills:string[];dependsOn:string[];priority:number;notBefore:number};
export type CalendarResource={id:string;skills:string[];dailyHours:number;reserveHours:number;unavailable:number[]};
export type Allocation={task:string;resource:string;day:number;hours:number;locked:boolean};
export type Scenario={tasks:PortfolioTask[];resources:CalendarResource[];horizon:number;locked:Allocation[];projectWeights:Record<string,number>};
const valid=(x:unknown,msg:string)=>{if(!x)throw new DomainError(msg)};
const integer=(n:unknown,min:number,max:number)=>Number.isInteger(n)&&Number(n)>=min&&Number(n)<=max;
const ident=(s:unknown)=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(s);
const strList=(x:unknown)=>Array.isArray(x)&&x.length<=40&&x.every(ident);
export function portfolioSchedule(s:Scenario){
 valid(s&&Array.isArray(s.tasks)&&s.tasks.length>0&&s.tasks.length<=100&&Array.isArray(s.resources)&&s.resources.length>0&&s.resources.length<=40&&integer(s.horizon,1,90)&&Array.isArray(s.locked)&&s.locked.length<=1000&&s.projectWeights&&typeof s.projectWeights==='object'&&!Array.isArray(s.projectWeights),'Invalid scenario structure');
 for(const t of s.tasks)valid(t&&ident(t.id)&&ident(t.project)&&integer(t.hours,1,500)&&strList(t.skills)&&strList(t.dependsOn)&&integer(t.priority,0,100)&&integer(t.notBefore,0,90),'Invalid task');
 for(const r of s.resources)valid(r&&ident(r.id)&&strList(r.skills)&&integer(r.dailyHours,1,24)&&integer(r.reserveHours,0,r.dailyHours-1)&&Array.isArray(r.unavailable)&&r.unavailable.every(d=>integer(d,0,s.horizon-1)),'Invalid resource');
 for(const [k,v] of Object.entries(s.projectWeights))valid(ident(k)&&integer(v,1,100),'Invalid project weight');
 const tasks=new Map(s.tasks.map(t=>[t.id,t])),resources=new Map(s.resources.map(r=>[r.id,r]));
 valid(tasks.size===s.tasks.length&&resources.size===s.resources.length,'Duplicate IDs');
 const cpm=criticalPath(s.tasks.map(t=>({...t,weight:t.priority})));
 const capacity=(r:CalendarResource,day:number)=>r.unavailable.includes(day)?0:r.dailyHours-r.reserveHours;
 const remaining=new Map(s.tasks.map(t=>[t.id,t.hours])),end=new Map<string,number>(),ledger:Allocation[]=[],used=new Map<string,number>();
 const key=(r:string,d:number)=>r+':'+d;
 // Reserve all fixed capacity up front and deduct future locked hours from available movable effort.
 const fixedByTask=new Map<string,number>();
 for(const a of s.locked){valid(a&&tasks.has(a.task)&&resources.has(a.resource)&&integer(a.day,0,s.horizon-1)&&integer(a.hours,1,24),'Invalid locked allocation');const t=tasks.get(a.task)!,r=resources.get(a.resource)!;valid(a.day>=t.notBefore&&t.skills.every(k=>r.skills.includes(k)),'Locked allocation violates task constraints');const k=key(r.id,a.day);used.set(k,(used.get(k)??0)+a.hours);valid(used.get(k)!<=capacity(r,a.day),'Locked allocation exceeds capacity');fixedByTask.set(t.id,(fixedByTask.get(t.id)??0)+a.hours);valid(fixedByTask.get(t.id)!<=t.hours,'Locked effort exceeds task effort')}
 const movable=new Map(s.tasks.map(t=>[t.id,t.hours-(fixedByTask.get(t.id)??0)]));
 for(let day=0;day<s.horizon;day++){
  for(const a of s.locked.filter(a=>a.day===day)){const t=tasks.get(a.task)!;valid(t.dependsOn.every(d=>end.has(d)&&end.get(d)!<day),'Locked allocation violates dependency');ledger.push({...a,locked:true});remaining.set(t.id,remaining.get(t.id)!-a.hours);if(remaining.get(t.id)===0)end.set(t.id,day)}
  const eligible=s.tasks.filter(t=>movable.get(t.id)!>0&&t.notBefore<=day&&t.dependsOn.every(d=>end.has(d)&&end.get(d)!<day)).sort((a,b)=>((Object.hasOwn(s.projectWeights,b.project)?s.projectWeights[b.project]:1)*b.priority)-((Object.hasOwn(s.projectWeights,a.project)?s.projectWeights[a.project]:1)*a.priority)||a.id.localeCompare(b.id));
  for(const r of [...s.resources].sort((a,b)=>a.id.localeCompare(b.id))){
   const k=key(r.id,day);let free=capacity(r,day)-(used.get(k)??0);
   for(const t of eligible){if(free<=0||!t.skills.every(x=>r.skills.includes(x)))continue;const hours=Math.min(free,movable.get(t.id)!);if(!hours)continue;ledger.push({task:t.id,resource:r.id,day,hours,locked:false});free-=hours;used.set(k,(used.get(k)??0)+hours);movable.set(t.id,movable.get(t.id)!-hours);remaining.set(t.id,remaining.get(t.id)!-hours);if(remaining.get(t.id)===0)end.set(t.id,day)}
  }
 }
 const projects=[...new Set(s.tasks.map(t=>t.project))].map(project=>{const ts=s.tasks.filter(t=>t.project===project);return {project,complete:ts.every(t=>end.has(t.id)),effort:ts.reduce((n,t)=>n+t.hours,0),remaining:ts.reduce((n,t)=>n+remaining.get(t.id)!,0),finish:ts.every(t=>end.has(t.id))?Math.max(...ts.map(t=>end.get(t.id)!))+1:null}});
 const totalHours=ledger.reduce((n,a)=>n+a.hours,0),capacityHours=s.resources.reduce((n,r)=>n+Array.from({length:s.horizon},(_,day)=>capacity(r,day)).reduce((a,b)=>a+b,0),0);
 return {complete:end.size===s.tasks.length,projects,cpm,ledger,remaining:[...remaining].filter(([,n])=>n>0).map(([task,hours])=>({task,hours})),kpis:{totalHours,capacityHours,utilization:capacityHours?Math.round(totalHours/capacityHours*100):0,lockedHours:ledger.filter(a=>a.locked).reduce((n,a)=>n+a.hours,0)}};
}
export function portfolioExample():Scenario{return {horizon:8,projectWeights:{alpha:3,beta:1},tasks:[
 {id:'design',project:'alpha',hours:6,skills:['arch'],dependsOn:[],priority:10,notBefore:0},
 {id:'api',project:'alpha',hours:12,skills:['dev'],dependsOn:['design'],priority:9,notBefore:0},
 {id:'qa',project:'alpha',hours:6,skills:['qa'],dependsOn:['api'],priority:8,notBefore:0},
 {id:'report',project:'beta',hours:12,skills:['dev'],dependsOn:[],priority:7,notBefore:0},
 {id:'review',project:'beta',hours:6,skills:['qa'],dependsOn:['report'],priority:5,notBefore:0}],resources:[
 {id:'architect',skills:['arch','qa'],dailyHours:8,reserveHours:2,unavailable:[3]},
 {id:'developer',skills:['dev'],dailyHours:8,reserveHours:2,unavailable:[2]}],locked:[{task:'design',resource:'architect',day:0,hours:6,locked:true}]}};
