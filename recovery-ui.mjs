import {CONTACTS,STAFF,fresh,transition,report} from './recovery-engine.mjs';
const key='leadbook-recovery-v1';
const $=id=>document.getElementById(id);
const el=(tag,text,klass)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(klass)n.className=klass;return n;};
let persisted;
try {const v=JSON.parse(localStorage.getItem(key));if(v?.state?.version===1)persisted=v;} catch {}
let state=persisted?.state||fresh(), selected=persisted?.selected||"", last=persisted?.last||null, counter=persisted?.counter||0;
const time=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const save=()=>{try{localStorage.setItem(key,JSON.stringify({state,selected,last,counter}));return true;}catch{return false;}};
function apply(type, fields={}, event=null) {
  try {
    const e=event||{id:'E-'+(++counter),type,...fields}, before=state, next=transition(state,e);
    state=next;
    if(type==='intake' && next!==before){last=e;selected=state.inquiries.at(-1).id;$('consent').checked=false;$('urgent').checked=false;}
    const persistedOK=save();
    render();
    $('feedback').textContent=(next===before?'Replay ignored — no duplicate enquiry or action.':state.audit.at(-1)?.message||'Updated.')+(persistedOK?'':' Storage unavailable; changes exist only in this tab.');
  } catch(err){$('feedback').textContent=err.message;}
}
function render(){
  $('clock').textContent=time(state.now);
  $('worker-status').textContent=state.paused?'Worker paused':'Worker ready';
  $('pause').textContent=state.paused?'Resume worker':'Pause worker';$('pause').setAttribute('aria-pressed',String(state.paused));
  const r=report(state);
  $('metrics').replaceChildren(...[[r.inquiries,'Enquiries'],[r.contacts,'Unique contacts'],[r.queued,'Actions queued'],[r.prevented,'Stale actions prevented'],[r.simulated,'Simulated actions']].map(([num,label])=>{const d=el('div',null,'stat');d.append(el('strong',num),el('small',label));return d;}));
  if(!state.inquiries.some(q=>q.id===selected))selected=state.inquiries.at(-1)?.id||"";
  $('selected').replaceChildren(...(state.inquiries.length?state.inquiries.map(q=>{const opt=el('option',q.id+' · '+CONTACTS[q.contact]+' · '+q.status);opt.value=q.id;return opt;}):[el('option','No enquiries yet')]));
  $('selected').disabled=!selected;$('selected').value=selected;$('replay').disabled=!last;
  const q=state.inquiries.find(q=>q.id===selected);
  for(const k of ['missed','reply','handled','optout'])$(k).disabled=!q;
  if(q){$('detail').replaceChildren(el('b',q.id+' · '+q.status),el('span','Owner: '+(q.owner||'Unassigned')),el('small','Permission: '+(q.consent?'granted':'not granted')+' · '+(state.suppressed.includes(q.contact)?'Contact opted out':'Not suppressed')+(q.urgent?' · Urgent':'') ));}
  else $('detail').textContent='Capture a sample enquiry to begin.';
  const queue=$('queue');
  if(!state.actions.length)queue.replaceChildren(el('p','No follow-ups queued yet.','empty'));
  else {
    const t=el('table'), head=el('thead'), tr=el('tr');
    for(const h of ['Enquiry','Due','Status','Audit reason'])tr.append(el('th',h));head.append(tr);t.append(head);
    const tb=el('tbody');for(const a of state.actions){const row=el('tr');const status=el('td');status.append(el('span',a.status,'pill '+a.status.toLowerCase()));row.append(el('td',a.inquiryId),el('td',time(a.due)),status,el('td',a.reason||'Awaiting due time'));tb.append(row);}t.append(tb);queue.replaceChildren(t);
  }
  const audit=$('audit');audit.replaceChildren(...state.audit.slice().reverse().map(a=>{const li=el('li');li.append(el('time',time(a.at)),el('b',a.kind),el('div',(a.inquiryId?a.inquiryId+' · ':'')+a.message));return li;}));
  if(!state.audit.length)audit.append(el('li','No events yet.','empty'));
}
$('intake').addEventListener('submit',e=>{e.preventDefault();apply('intake',{contact:$('contact').value,consent:$('consent').checked,urgent:$('urgent').checked});});
$('replay').onclick=()=>last&&apply('intake',{},last);
$('selected').onchange=()=>{selected=$('selected').value;save();render();};
$('advance').onclick=()=>apply('advance',{minutes:15});$('run').onclick=()=>apply('worker');$('pause').onclick=()=>apply('pause');
$('missed').onclick=()=>apply('missed',{inquiryId:selected});$('reply').onclick=()=>apply('reply',{inquiryId:selected});$('handled').onclick=()=>apply('handled',{inquiryId:selected,owner:$('owner').value});$('optout').onclick=()=>apply('optout',{inquiryId:selected});
$('reset').onclick=()=>{if(!confirm('Clear only this fictional callback workflow?'))return;state=fresh();selected='';last=null;counter=0;save();render();$('feedback').textContent='Sample workflow reset.';};
$('download').onclick=()=>{const blob=new Blob([JSON.stringify({scope:'fictional browser-only simulation',...state},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='airward-callback-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
render();
