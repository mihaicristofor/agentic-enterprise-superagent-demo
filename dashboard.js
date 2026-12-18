const $=id=>document.getElementById(id);
let state,selected=null;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const button=(text,action,cls)=>{const b=el('button',text,cls);b.addEventListener('click',()=>run(action));return b};
async function api(path,data){const res=await fetch('/api/'+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await res.json();if(!res.ok)throw Error(result.error||res.status);return result}
async function run(action){try{$('status').textContent='';await action()}catch(e){$('status').textContent=e.message}}
async function refresh(){state=await api('state');render();if(selected)await detail(selected)}
function render(){
  $('metrics').replaceChildren(...Object.entries(state.metrics).map(([k,v])=>{const d=el('div',undefined,'metric');d.append(el('small',k.replace(/^./,s=>s.toUpperCase())),el('strong',v??0));return d}));
  const q=$('filter').value.toLowerCase();$('board').replaceChildren(...['new','assigned','resolved'].map(status=>{
    const col=el('div',undefined,'column');const cases=state.cases.filter(c=>c.state===status&&[c.id,c.subject].join(' ').toLowerCase().includes(q));
    col.append(el('h3',status.toUpperCase()+' · '+cases.length));
    for(const c of cases){const b=button('',()=>detail(c.id),'case'+(selected===c.id?' selected':''));b.append(el('strong',c.subject),el('small',c.id+' · '+(c.owner||'Unassigned')),el('span',c.priority,c.priority==='high'?'high':''));col.append(b)}return col
  }));
  $('approvals').replaceChildren(...state.proposals.map(p=>{const d=el('div',undefined,'row');const i=el('div',p.case_id);i.append(el('small',p.reason));d.append(i,button('Approve',async()=>{await api('approve',{id:p.id,fingerprint:p.fingerprint});await refresh()}));return d}));
  if(!state.proposals.length)$('approvals').append(el('p','No pending approvals.'));
  $('jobs').replaceChildren(...state.jobs.map(j=>{const d=el('div',undefined,'row');const i=el('div',j.case_id);i.append(el('small','Attempts: '+j.attempts+(j.last_error?' · '+j.last_error:'')));d.append(i,el('span',j.status,'tag'));return d}));
  if(!state.jobs.length)$('jobs').append(el('p','No queued integrations.'));
  $('audit').replaceChildren(...state.audit.map(a=>{const d=el('div',undefined,'row');const i=el('div',a.event);i.append(el('small',a.entity+' · '+a.detail));d.append(i,el('small',a.created_at.slice(11,19)));return d}));
  if(!state.audit.length)$('audit').append(el('p','No activity yet.'));
}
async function detail(id){
  selected=id;render();const c=state.cases.find(x=>x.id===id);if(!c)return;
  const messages=await api('cases/'+encodeURIComponent(id)+'/messages');const target=$('detail');target.replaceChildren(el('strong',c.subject),el('p',c.id+' · '+c.priority+' · revision '+c.revision));
  for(const m of messages)target.append(el('div',m.body,'message'));
  if(c.state!=='resolved'){
    const sel=el('select');sel.setAttribute('aria-label','Assign operator');
    for(const a of ['Alex','Sam','Taylor']){const opt=el('option',a);opt.value=a;sel.append(opt)}sel.value=c.owner||'Alex';target.append(sel,button('Assign',async()=>{await api('assign',{id,owner:sel.value,revision:c.revision});await refresh()}));
    if(c.priority!=='high')target.append(button('Propose escalation',async()=>{await api('propose',{id});await refresh()},'secondary'));
  }
}
$('refresh').onclick=()=>run(refresh);$('filter').oninput=render;
$('sync').onclick=()=>run(async()=>{await api('sync',{simulateFailure:false});await refresh()});
$('fail').onclick=()=>run(async()=>{await api('sync',{simulateFailure:true});await refresh()});
$('ingest').onsubmit=e=>{e.preventDefault();run(async()=>{const f=new FormData(e.target);await api('ingest',{subject:f.get('subject'),body:f.get('body')});e.target.reset();await refresh()})};
$('quote').onsubmit=e=>{e.preventDefault();run(async()=>{const f=new FormData(e.target);const r=await api('quote',{items:[{quantity:Number(f.get('quantity')),unitCents:Math.round(Number(f.get('price'))*100)}],discountBps:Math.round(Number(f.get('discount'))*100)});$('quote-result').textContent='Net total: '+new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(r.netCents/100)})};
run(refresh);
