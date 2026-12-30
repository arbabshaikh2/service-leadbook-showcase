import {niches} from "./data.mjs";
import {STAGES,windows,todayISO,validate,makeRecord,slotTaken,updateStage,exportCsv} from "./engine.mjs";
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const key=id=>"leadbook:v1:"+id;
function load(id){try{const val=JSON.parse(localStorage.getItem(key(id))||"[]");return Array.isArray(val)?val:[]}catch{return []}}
function save(id,records){localStorage.setItem(key(id),JSON.stringify(records))}
const form=$("requestForm");
if(form){
 const n=niches.find(n=>n.id===document.body.dataset.niche);
 $("date").min=todayISO();$("date").value=todayISO();
 function slots(){const date=$("date").value;const previous=$("window").value;$("window").replaceChildren(new Option("Select a time window",""));for(const w of windows){const taken=slotTaken(load(n.id),date,w);const o=new Option(w+(taken?" (reserved)":""),w);o.disabled=taken;$("window").append(o)}if([...$("window").options].some(o=>o.value===previous&&!o.disabled))$("window").value=previous}
 slots();$("date").addEventListener("change",slots);
 form.addEventListener("submit",e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(form));data.consent=$("consent").checked;
  const errors=validate(data,n.services);let records=load(n.id);if(slotTaken(records,data.date,data.window))errors.window="That window is reserved. Choose another.";
  for(const f of ["name","email","service","date","window","notes","consent"]){$("err-"+f).textContent=errors[f]||"";$(f).setAttribute("aria-invalid",!!errors[f]);$(f).setAttribute("aria-describedby","err-"+f)}
  if(Object.keys(errors).length){$("feedback").textContent="Please fix the highlighted fields.";$(Object.keys(errors)[0]).focus();return}
  try{const r=makeRecord(data,n.id,crypto.randomUUID());save(n.id,[...records,r]);form.reset();$("date").value=todayISO();slots();$("feedback").replaceChildren(el("span","Request saved. View it in the "),Object.assign(el("a","owner workspace ↗"),{href:"dashboard.html?niche="+n.id}));}catch{$("feedback").textContent="Local storage is unavailable; request not saved."}
 });
}
if($("board")){
 const selected=new URLSearchParams(location.search).get("niche");let niche=niches.find(n=>n.id===selected)||niches[0];
 for(const n of niches)$("niche").add(new Option(n.brand,n.id));$("niche").value=niche.id;
 let lastFocus=null;
 function details(r){lastFocus=document.activeElement;$("modal").hidden=false;document.querySelector(".wrap").inert=true;$("detail").replaceChildren(el("h3",r.name),el("p",r.email+" · "+(r.phone||"No phone entered")),el("p",r.service+" · "+r.date+" · "+r.window),el("p",r.notes||"No notes"),el("h3","Workflow log"));for(const e of r.events){const box=el("div",undefined,"event");box.append(el("b",e.type),el("p",e.text),el("small",new Date(e.at).toLocaleString(),"fine"));$("detail").append(box)}$("close").focus()}
 function close(){$("modal").hidden=true;document.querySelector(".wrap").inert=false;if(lastFocus?.isConnected)lastFocus.focus();else $("niche").focus();lastFocus=null}
 $("close").addEventListener("click",close);$("modal").addEventListener("click",e=>{if(e.target===$("modal"))close()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("modal").hidden)close();if(e.key==="Tab"&&!$("modal").hidden){e.preventDefault();$("close").focus()}});
 function render(focusId=null){
  let replacement=null;
  document.body.style.setProperty("--accent",niche.theme);document.body.style.setProperty("--light",niche.light);document.body.style.setProperty("--dark",niche.dark);
  $("dash-title").textContent=niche.brand+" / Leads";$("customer-link").href=niche.id+".html";
  const records=load(niche.id);$("stats").replaceChildren();for(const [label,v] of [["Total requests",records.length],["New",records.filter(r=>r.stage==="New").length],["Scheduled",records.filter(r=>r.stage==="Estimate scheduled").length],["Won",records.filter(r=>r.stage==="Won").length]]){const s=el("div",undefined,"stat");s.append(el("strong",v),el("small",label));$("stats").append(s)}
  $("board").replaceChildren();
  for(const stage of STAGES){const col=el("section",undefined,"column");const members=records.filter(r=>r.stage===stage);const heading=el("div",undefined,"coltitle");heading.append(el("span",stage),el("span",members.length));col.append(heading);if(!members.length)col.append(el("p","No records","fine"));for(const r of members){const card=el("article",undefined,"record");card.append(el("b",r.name),el("small",r.service),el("small",r.date+" · "+r.window));const s=el("select");s.setAttribute("aria-label","Stage for "+r.name);for(const opt of STAGES)s.add(new Option(opt,opt));s.value=r.stage;if(r.id===focusId)replacement=s;s.addEventListener("change",()=>{
   const desired=s.value,announce=message=>{$("pipeline-status").textContent=message};
   try{const list=load(niche.id),current=list.find(x=>x.id===r.id);
    if(!current){render(r.id);announce("Request no longer exists in this browser.");return}
    if(desired!=="Lost"&&slotTaken(list,current.date,current.window,current.id)){render(r.id);announce("Another request already holds that time window. Stage unchanged.");return}
    save(niche.id,list.map(x=>x.id===r.id?updateStage(x,desired):x));render(r.id);announce(current.name+" moved to "+desired+".");
   }catch{render(r.id);announce("Could not save the stage change. Please try again.")}
  });const btn=el("button","View request & log");btn.addEventListener("click",()=>details(r));card.append(s,btn);col.append(card)}$("board").append(col)}
  if(focusId){const target=replacement||$("niche");target.focus({preventScroll:true});target.scrollIntoView({block:"nearest",inline:"nearest"})}
  $("events").replaceChildren();const logs=records.flatMap(r=>r.events.map(e=>({...e,name:r.name}))).sort((a,b)=>b.at.localeCompare(a.at));if(!logs.length)$("events").append(el("p","No events yet. Submit a request on the customer page.","fine"));for(const e of logs.slice(0,20)){const div=el("div",undefined,"event");div.append(el("b",e.type+" · "+e.name),el("p",e.text),el("small",new Date(e.at).toLocaleString(),"fine"));$("events").append(div)}
 }
 $("niche").addEventListener("change",()=>{niche=niches.find(n=>n.id===$("niche").value);history.replaceState(null,"","?niche="+niche.id);$("pipeline-status").textContent="";render()});
 $("reset").addEventListener("click",()=>{if(confirm("Clear all local records for "+niche.brand+"?")){localStorage.removeItem(key(niche.id));render()}});
 $("export").addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([exportCsv(load(niche.id))],{type:"text/csv;charset=utf-8"}));const a=el("a");a.href=url;a.download=niche.id+"-requests.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 render();
}
