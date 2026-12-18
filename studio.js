const $=id=>document.getElementById(id);
const token=()=>$('identity').value;
async function api(action,data){const res=await fetch('/api/studio/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:token(),...data})});const v=await res.json();if(!res.ok)throw Error(v.error);return v}
function el(tag,txt,parent){const n=document.createElement(tag);n.textContent=txt;parent.append(n);return n}
let current=null;
async function refresh(){if(!token()){$('runtime').replaceChildren();$('workspace').textContent='No protected workspace selected.';return}const w=await api('inspect',{});$('workspace').textContent=JSON.stringify(w,null,2);await runtime(w.fields)}
async function runtime(fields){
 $('runtime').replaceChildren();
 for(const f of fields){
  const section=el('div','',$('runtime'));section.className='skill';
  el('strong',f.labels.en,section);el('small',f.entity+' · '+f.type,section);
  const req={entity:f.entity,field:f.field,record:'Sample01'};
  const r=await api('record',{...req,operation:'read'});
  const input=el('input','',section);input.type=f.type==='integer'?'number':f.type==='boolean'?'checkbox':'text';
  if(f.type==='boolean')input.checked=r.value===true;else input.value=r.value??'';
  input.disabled=f.readonly||!token().endsWith('-engineer');
  const save=el('button','Save sample value',section);save.disabled=input.disabled;
  save.onclick=()=>run(async()=>{const value=f.type==='integer'?(input.value===''?null:Number(input.value)):f.type==='boolean'?input.checked:input.value;await api('record',{...req,operation:'write',value,revision:r.revision});await refresh()});
  if(!f.required){const del=el('button','Delete sample value',section);del.disabled=input.disabled||!r.present;del.onclick=()=>run(async()=>{await api('record',{...req,operation:'delete',revision:r.revision});await refresh()})}
 }
}
function render(r){current=r;$('output').replaceChildren();$('artifacts').replaceChildren();$('actions').replaceChildren();el('h3',r.state+' · '+r.tenant,$('output'));el('p','Selected skills: '+r.skills.join(' → '),$('output'));el('pre',JSON.stringify(r.review,null,2),$('output'));el('pre',JSON.stringify(r.coverage,null,2),$('artifacts'));for(const a of r.artifacts){const d=el('details','',$('artifacts'));el('summary',a.path,d);el('pre',a.content,d);el('small','SHA-256 '+a.hash,d)}if(r.id&&['built','reviewed'].includes(r.state)){const op=r.state==='built'?'review':'publish';const b=el('button',op==='review'?'Approve structural review':'Publish reviewed snapshot',$('actions'));b.onclick=()=>run(async()=>{render(await api('advance',{id:current.id,fingerprint:current.fingerprint,operation:op}));await refresh()})}}
async function run(fn){$('status').textContent='';try{await fn();$('status').textContent='Completed.'}catch(e){$('status').textContent=e.message}}
$('identity').onchange=()=>run(refresh);
$('decision').onsubmit=e=>{e.preventDefault();run(async()=>{$('context').textContent=JSON.stringify(await api('decide',{message:$('message').value}),null,2)})};
$('spec').onsubmit=e=>{e.preventDefault();run(async()=>{render(await api('propose',{spec:JSON.parse($('specification').value)}));await refresh()})};
const c=await (await fetch('/api/studio/catalog')).json();$('specification').value=JSON.stringify(c.example,null,2);for(const p of c.packs){const d=el('div','',$('packs'));d.className='skill';el('strong',p.name,d);el('small',p.rule,d)}
await refresh();
