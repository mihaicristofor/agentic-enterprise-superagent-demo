export type Task={id:string;hours:number;dependsOn:string[];skills:string[];weight:number;notBefore?:number};
export type Resource={id:string;skills:string[];dailyHours:number;reserveHours:number};
export function schedule(tasks:Task[],resources:Resource[],horizon=80){
  if(!Number.isInteger(horizon)||horizon<1||horizon>365||!tasks.length||tasks.length>100||!resources.length)throw Error('Invalid schedule bounds');
  const ids=new Set(tasks.map(t=>t.id)), resourceIds=new Set(resources.map(r=>r.id));
  if(ids.size!==tasks.length||resourceIds.size!==resources.length)throw Error('Duplicate identifiers');
  for(const t of tasks)if(!Number.isInteger(t.hours)||t.hours<1||t.hours>500||!Number.isFinite(t.weight)||!Number.isInteger(t.notBefore??0)||(t.notBefore??0)<0||t.dependsOn.some(d=>!ids.has(d)))throw Error('Invalid task');
  for(const r of resources)if(!Number.isInteger(r.dailyHours)||!Number.isInteger(r.reserveHours)||r.dailyHours<1||r.dailyHours>24||r.reserveHours<0||r.reserveHours>=r.dailyHours)throw Error('Invalid capacity');
  const visiting=new Set<string>(),done=new Set<string>(),byId=new Map(tasks.map(t=>[t.id,t]));
  function visit(id:string){if(visiting.has(id))throw Error('Dependency cycle');if(done.has(id))return;visiting.add(id);for(const d of byId.get(id)!.dependsOn)visit(d);visiting.delete(id);done.add(id)}
  tasks.forEach(t=>visit(t.id));
  const remaining=new Map(tasks.map(t=>[t.id,t.hours])),end=new Map<string,number>(),ledger:{task:string;resource:string;day:number;hours:number}[]=[];
  for(let day=0;day<horizon&&end.size<tasks.length;day++){
    const eligible=tasks.filter(t=>remaining.get(t.id)!>0&&(t.notBefore??0)<=day&&t.dependsOn.every(d=>end.has(d)&&end.get(d)!<day)).sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id));
    for(const r of [...resources].sort((a,b)=>a.id.localeCompare(b.id))){
      let capacity=r.dailyHours-r.reserveHours;
      for(const t of eligible){if(!capacity||!t.skills.every(s=>r.skills.includes(s)))continue;const hours=Math.min(capacity,remaining.get(t.id)!);if(!hours)continue;
        ledger.push({task:t.id,resource:r.id,day,hours});capacity-=hours;remaining.set(t.id,remaining.get(t.id)!-hours);if(remaining.get(t.id)===0)end.set(t.id,day);
      }
    }
  }
  const complete=end.size===tasks.length,days=ledger.length?Math.max(...ledger.map(x=>x.day))+1:0;
  const allocated=ledger.reduce((n,x)=>n+x.hours,0),capacity=days*resources.reduce((n,r)=>n+r.dailyHours-r.reserveHours,0);
  return {complete,days,allocated,utilization:capacity?Math.round(100*allocated/capacity):0,unfinished:tasks.filter(t=>!end.has(t.id)).map(t=>t.id),ledger};
}
export function sampleForecast(){
  const tasks:Task[]=[
    {id:'design',hours:6,dependsOn:[],skills:['architecture'],weight:10},
    {id:'api',hours:16,dependsOn:['design'],skills:['backend'],weight:8},
    {id:'db',hours:12,dependsOn:['design'],skills:['sql'],weight:9},
    {id:'widget',hours:12,dependsOn:['api'],skills:['frontend'],weight:7},
    {id:'integration',hours:8,dependsOn:['api','db'],skills:['backend'],weight:8},
    {id:'validation',hours:8,dependsOn:['integration','widget'],skills:['qa'],weight:5}];
  const resources:Resource[]=[{id:'architect',skills:['architecture','qa'],dailyHours:8,reserveHours:2},{id:'engineer',skills:['backend','sql'],dailyHours:8,reserveHours:2},{id:'ui',skills:['frontend','qa'],dailyHours:8,reserveHours:2}];
  return {baseline:schedule(tasks,resources),expanded:schedule(tasks,[...resources,{id:'data',skills:['sql','backend'],dailyHours:8,reserveHours:2}]),cpm:criticalPath(tasks),deadline:deadlineScenario(tasks,resources,7),tasks,resources};
}
// CPM uses task effort as unconstrained duration in hours. Resource-levelled
// scheduling is a separate calculation; it can extend the critical-path lower bound.
export function criticalPath(tasks:Task[]){
  const map=new Map(tasks.map(t=>[t.id,t])),order:string[]=[],active=new Set<string>(),seen=new Set<string>();
  if(!tasks.length||map.size!==tasks.length)throw Error('Invalid network');
  function visit(id:string){if(active.has(id))throw Error('Dependency cycle');if(seen.has(id))return;const t=map.get(id);if(!t||!Number.isFinite(t.hours)||t.hours<=0)throw Error('Invalid task');active.add(id);t.dependsOn.forEach(visit);active.delete(id);seen.add(id);order.push(id)}
  tasks.forEach(t=>visit(t.id));
  const rows=new Map<string,{id:string;es:number;ef:number;ls:number;lf:number;slack:number}>();
  for(const id of order){const t=map.get(id)!;const es=Math.max(0,...t.dependsOn.map(d=>rows.get(d)!.ef));rows.set(id,{id,es,ef:es+t.hours,ls:0,lf:0,slack:0})}
  const duration=Math.max(...Array.from(rows.values(),r=>r.ef));
  for(const id of [...order].reverse()){const row=rows.get(id)!;const next=tasks.filter(t=>t.dependsOn.includes(id));row.lf=next.length?Math.min(...next.map(t=>rows.get(t.id)!.ls)):duration;row.ls=row.lf-map.get(id)!.hours;row.slack=row.ls-row.es}
  return {durationHours:duration,criticalTasks:order.filter(id=>rows.get(id)!.slack===0),tasks:order.map(id=>rows.get(id)!)};
}
export function deadlineScenario(tasks:Task[],resources:Resource[],deadlineDays:number){
  const result=schedule(tasks,resources,deadlineDays);
  return {...result,deadlineDays,feasible:result.complete};
}
