/** Deterministic, provider-neutral callback workflow. No network or real delivery. */
export const CONTACTS = { "C-01": "Sample household A", "C-02": "Sample household B" };
export const STAFF = ["Alex · Dispatch", "Morgan · Service desk"];
export const fresh = () => ({ version: 1, now: 0, paused: false, inquiries: [], actions: [], events: {}, suppressed: [], audit: [], seq: 0 });
const record = (s, kind, message, inquiryId = null) => s.audit.push({ at:s.now, kind, inquiryId, message });
const valid = (condition, message) => { if (!condition) throw Error(message); };
export function transition(previous, event) {
  const s=structuredClone(previous);
  valid(event && typeof event.id==="string" && /^[a-zA-Z0-9_-]{1,80}$/.test(event.id), "Invalid event ID");
  const signature=JSON.stringify(Object.keys(event).sort().map(k=>[k,event[k]]));
  if(Object.hasOwn(s.events,event.id)) {
    valid(s.events[event.id]===signature,"Conflicting replay: same event ID, different payload");
    return previous;
  }
  const inquiry=()=>{const q=s.inquiries.find(x=>x.id===event.inquiryId);valid(q,"Select an existing inquiry");return q;};
  const pending=(q, reason)=>{
    for(const job of s.actions.filter(a=>a.inquiryId===q.id && a.status==="Queued")){
      job.status="Cancelled";job.reason=reason;
      record(s,"cancelled",reason,q.id);
    }
  };
  const eligible=q=>q.consent && !s.suppressed.includes(q.contact) && !q.urgent && q.status==="Waiting";
  switch(event.type) {
    case "intake": {
      valid(Object.hasOwn(CONTACTS,event.contact),"Select a sample contact");
      valid(typeof event.consent==="boolean" && typeof event.urgent==="boolean","Explicit permission and urgency required");
      const q={id:"INQ-"+(++s.seq), contact:event.contact, consent:event.consent, urgent:event.urgent, status:event.urgent?"Escalated":"Waiting", owner:event.urgent?STAFF[0]:null, opened:s.now};
      s.inquiries.push(q);
      record(s,"captured","Inquiry captured for "+CONTACTS[q.contact],q.id);
      if(q.urgent)record(s,"escalated","Urgent inquiry: dispatch owner assigned; no automated follow-up.",q.id);
      else if(!q.consent || s.suppressed.includes(q.contact))record(s,"blocked","No eligible permission; keep in human queue.",q.id);
      break;
    }
    case "missed": {
      const q=inquiry();
      if(!eligible(q)){ record(s,"blocked","Callback follow-up blocked: permission, urgency or inquiry state.",q.id);break; }
      if(s.actions.some(a=>a.inquiryId===q.id)){record(s,"duplicate","A follow-up already exists for this inquiry.",q.id);break;}
      s.actions.push({id:"JOB-"+q.id,inquiryId:q.id,due:s.now+15,status:"Queued",reason:null,checked:false});
      record(s,"queued","Unanswered callback: one simulated follow-up due in 15 minutes.",q.id);
      break;
    }
    case "reply": {
      const q=inquiry();
      if(q.status==="Handled"){record(s,"reply","Reply on handled inquiry; no reminder rearmed.",q.id);break;}
      q.status="Replied";q.owner=q.owner||STAFF[0];pending(q,"Customer replied; transferred to "+q.owner+".");
      record(s,"handoff","Customer replied; assigned to "+q.owner+".",q.id);break;
    }
    case "handled": {
      const q=inquiry();valid(STAFF.includes(event.owner),"Select a staff owner");
      q.status="Handled";q.owner=event.owner;pending(q,"Staff marked exact inquiry handled by "+q.owner+".");
      record(s,"handoff","Staff marked handled; owner "+q.owner+".",q.id);break;
    }
    case "optout": {
      const q=inquiry();if(!s.suppressed.includes(q.contact))s.suppressed.push(q.contact);
      for(const related of s.inquiries.filter(x=>x.contact===q.contact))pending(related,"Contact opted out; all pending follow-ups cancelled.");
      record(s,"optout","Contact suppressed for all existing and future inquiries.",q.id);break;
    }
    case "pause": s.paused=!s.paused;record(s,"control",s.paused?"Worker paused.":"Worker resumed.");break;
    case "advance": valid(Number.isInteger(event.minutes)&&event.minutes>0&&event.minutes<=1440,"Invalid time advance");s.now+=event.minutes;record(s,"clock","Simulation clock advanced "+event.minutes+" minutes.");break;
    case "worker": {
      if(s.paused){record(s,"worker","Worker paused; no actions executed.");break;}
      let count=0;
      for(const a of s.actions.filter(x=>x.due<=s.now&&!x.checked)){
        const q=s.inquiries.find(x=>x.id===a.inquiryId);
        if(a.status==="Cancelled"||!eligible(q)){
          a.status="Skipped";a.reason=a.reason||"Eligibility changed before execution.";a.checked=true;
          record(s,"skipped",a.reason+(q.owner?" Owner: "+q.owner+".":""),q.id);count++;continue;
        }
        if(a.status==="Queued"){a.status="Simulated";a.checked=true;a.reason="Eligible at execution time (no actual message).";record(s,"simulated","Simulated follow-up recorded; no message sent.",q.id);count++;}
      }
      record(s,"worker",count?count+" due action(s) evaluated.":"No due actions.");break;
    }
    default: throw Error("Unknown event type");
  }
  Object.defineProperty(s.events,event.id,{value:signature,enumerable:true,configurable:true,writable:true});
  return s;
}
export function report(s){
  return { inquiries:s.inquiries.length, contacts:new Set(s.inquiries.map(q=>q.contact)).size, queued:s.actions.filter(a=>a.status==="Queued").length, prevented:s.actions.filter(a=>["Cancelled","Skipped"].includes(a.status)).length, simulated:s.actions.filter(a=>a.status==="Simulated").length };
}
