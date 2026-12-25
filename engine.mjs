export const STAGES=["New","Qualified","Estimate scheduled","Proposal sent","Won","Lost"];
export const windows=["09:00–11:00","11:00–13:00","14:00–16:00"];
export function todayISO(now=new Date()){const offset=now.getTimezoneOffset()*60000;return new Date(now.getTime()-offset).toISOString().slice(0,10)}
export function validate(input,services,today=todayISO()){
 const errors={};
 if(String(input.name??"").trim().length<2) errors.name="Enter a name (at least two characters).";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(input.email??"").trim())) errors.email="Enter a valid email address.";
 if(!services.includes(input.service)) errors.service="Select a service.";
 if(!/^\d{4}-\d{2}-\d{2}$/.test(input.date??"")||input.date<today||Number.isNaN(Date.parse(input.date))) errors.date="Choose today or a future date.";
 if(!windows.includes(input.window)) errors.window="Choose an available time window.";
 if(String(input.notes??"").trim().length>1000) errors.notes="Keep details under 1,000 characters.";
 if(input.consent!==true) errors.consent="Confirm that you understand this is an interactive preview.";
 return errors;
}
export function makeRecord(input,niche,id,now=new Date().toISOString()){
 return {id,niche,name:input.name.trim(),email:input.email.trim().toLowerCase(),phone:String(input.phone??"").trim(),service:input.service,date:input.date,window:input.window,notes:String(input.notes??"").trim(),stage:"New",createdAt:now,events:[{type:"Lead captured",at:now,text:"Request stored on this browser only."},{type:"Follow-up prepared",at:now,text:"Simulated confirmation: no email or SMS sent."}]};
}
export function slotTaken(records,date,window,exceptId=null){return records.some(r=>r.id!==exceptId&&r.stage!=="Lost"&&r.date===date&&r.window===window)}
export function updateStage(record,stage,now=new Date().toISOString()){
 if(!STAGES.includes(stage))throw new Error("Invalid stage");
 if(record.stage===stage)return record;
 const event={type:"Stage changed",at:now,text:record.stage+" → "+stage};
 const extra=stage==="Estimate scheduled"?[{type:"Reminder prepared",at:now,text:"Simulated reminder for "+record.date+" "+record.window}]:[];
 return {...record,stage,events:[...record.events,event,...extra]};
}
export function exportCsv(records){
 const escape=v=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return [["id","name","email","service","date","window","stage","notes"],...records.map(r=>[r.id,r.name,r.email,r.service,r.date,r.window,r.stage,r.notes])].map(row=>row.map(escape).join(",")).join("\n");
}
