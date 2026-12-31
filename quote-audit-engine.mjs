// Independent, provider-neutral quote-line allocation review. No network APIs.
export const QUOTE_COLUMNS=['quote_id','line_id','item','quantity','status'];
export const JOB_COLUMNS=['job_id','allocation_id','quote_id','line_id','quantity','status'];
const QSTATUS=new Set(['approved','converted','draft','declined']);
const JSTATUS=new Set(['scheduled','unscheduled','completed','canceled']);
const MAX_ROWS=5000, MAX_TEXT=2_000_000;
function fail(label,row,message){throw new Error(label+(row?' row '+row:'')+': '+message)}
export function parseCSV(text,label,columns){
 if(typeof text!=='string'||text.length>MAX_TEXT)fail(label,0,'file must be text under 2 MB');
 text=text.replace(/^\uFEFF/,'');const records=[];let row=[],field='',quoted=false,afterQuote=false;
 function push(){row.push(field);field='';afterQuote=false}
 function finish(){push();if(row.some(v=>v.trim()!==''))records.push(row);row=[];if(records.length>MAX_ROWS+1)fail(label,records.length,'too many rows')}
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;afterQuote=true;}}else field+=ch;continue;}
  if(afterQuote&&!['\r','\n',','].includes(ch))fail(label,records.length+1,'unexpected character after closing quote');
  if(ch==='"'){if(field)fail(label,records.length+1,'quote inside unquoted field');quoted=true;}
  else if(ch===',')push();
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;finish();}
  else field+=ch;
 }
 if(quoted)fail(label,records.length+1,'unclosed quoted field');
 if(row.length||field||afterQuote)finish();
 if(!records.length)fail(label,0,'header required');
 const header=records.shift().map(x=>x.trim());if(header.length!==columns.length||new Set(header).size!==columns.length||columns.some(c=>!header.includes(c)))fail(label,1,'expected exactly '+columns.join(', '));
 return records.map((r,i)=>{if(r.length!==header.length)fail(label,i+2,'unexpected number of fields');return Object.fromEntries(header.map((h,j)=>[h,r[j].trim()]));});
}
function token(value,label,row,name){if(!value||value.length>120||/[\r\n\x00-\x1f]/.test(value))fail(label,row,name+' must be 1–120 characters');return value}
function quantity(value,label,row){
 if(!/^\d{1,7}(?:\.\d{1,3})?$/.test(value))fail(label,row,'quantity must be a positive decimal with at most 3 decimals');
 const [w,f='']=value.split('.'),v=Number(w)*1000+Number(f.padEnd(3,'0'));
 if(v<=0||v>1_000_000_000)fail(label,row,'quantity must be between 0.001 and 1,000,000');return v;
}
const key=(...parts)=>JSON.stringify(parts);
const display=n=>n/1000;
function validate(rows,label,type){
 const uniq=new Set(),quoteStatuses=new Map();
 return rows.map((r,i)=>{
  const n=i+2;let out={...r};
  for(const id of(type==='quote'?['quote_id','line_id']:['job_id','allocation_id','quote_id','line_id']))out[id]=token(r[id],label,n,id);
  if(type==='quote'){out.item=token(r.item,label,n,'item');if(!QSTATUS.has(r.status))fail(label,n,'unknown quote status');const prior=quoteStatuses.get(r.quote_id);if(prior&&prior!==r.status)fail(label,n,'quote status inconsistent across lines');quoteStatuses.set(r.quote_id,r.status);}
  else if(!JSTATUS.has(r.status))fail(label,n,'unknown job status');
  out.units=quantity(r.quantity,label,n);
  const id=type==='quote'?key(r.quote_id,r.line_id):key(r.job_id,r.allocation_id);
  if(uniq.has(id))fail(label,n,'duplicate '+(type==='quote'?'quote/line ID':'job/allocation ID')+'; fix source data before auditing');uniq.add(id);
  return out;
 });
}
function issue(code,severity,q,line,item,approved,allocated,jobs,detail){
 return {code,severity,quote_id:q,line_id:line,item,approved,allocated,job_ids:[...new Set(jobs)].join(' · '),detail};
}
export function audit(quoteText,jobText){
 const quotes=validate(parseCSV(quoteText,'Quotes',QUOTE_COLUMNS),'Quotes','quote'),jobs=validate(parseCSV(jobText,'Jobs',JOB_COLUMNS),'Jobs','job');
 const quoteMap=new Map(quotes.map(q=>[key(q.quote_id,q.line_id),q])),groups=new Map(),issues=[];
 for(const j of jobs){
  if(j.status==='canceled')continue;
  const k=key(j.quote_id,j.line_id),q=quoteMap.get(k);
  if(!q){issues.push(issue('UNKNOWN_REFERENCE','review',j.quote_id,j.line_id,'Unknown quoted item',null,display(j.units),[j.job_id],'Active allocation points to a quote line absent from the supplied snapshot. Verify the reference.'));continue;}
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(j);
 }
 const summary={quoteLines:quotes.length,activeAllocations:jobs.filter(j=>j.status!=='canceled').length,canceledAllocations:jobs.filter(j=>j.status==='canceled').length,balanced:0,exceptions:0,review:0,legitimateSplits:0};
 const lines=[];
 for(const q of quotes){
  const linked=groups.get(key(q.quote_id,q.line_id))||[],total=linked.reduce((n,j)=>n+j.units,0),ids=linked.map(j=>j.job_id),uniqueJobs=[...new Set(ids)],approved=display(q.units),allocated=display(total);
  const add=(code,severity,detail)=>issues.push(issue(code,severity,q.quote_id,q.line_id,q.item,approved,allocated,ids,detail));
  let label='Not approved';
  if(!['approved','converted'].includes(q.status)){
   if(total>0){label='Review';add('NOT_APPROVED','review','Active work is linked to a draft or declined quote. Confirm authorization; do not cancel automatically.');}
  }else if(total>q.units){label='Overallocated';add('OVERALLOCATED','exception','Active allocations exceed the approved line quantity. Review overlapping work before scheduling or billing.');}
  else if(total===0){label='Unallocated';add(q.status==='converted'?'CONVERTED_NO_ACTIVE_JOB':'APPROVED_UNALLOCATED','review',q.status==='converted'?'No active linked allocation appears in this snapshot. Converted status alone does not establish a current job.':'Approved line has no active linked allocation; confirm whether scheduling is pending.');}
  else if(total<q.units){label='Partial';add('PARTIAL_ALLOCATION','review','Only part of the approved quantity is allocated. Check remaining work or intentional partial delivery.');}
  else {label=uniqueJobs.length>1?'Balanced split':'Balanced';summary.balanced++;if(uniqueJobs.length>1)summary.legitimateSplits++;}
  if(linked.some(j=>j.status==='unscheduled'))add('UNSCHEDULED_ALLOCATION','review','A linked allocation is unscheduled; quantity matching does not confirm visit booking.');
  lines.push({quote_id:q.quote_id,line_id:q.line_id,item:q.item,status:q.status,approved,allocated,delta:display(q.units-total),jobs:uniqueJobs.join(' · '),label});
 }
 summary.exceptions=issues.filter(x=>x.severity==='exception').length;summary.review=issues.length-summary.exceptions;
 issues.sort((a,b)=>(a.severity==='exception'?0:1)-(b.severity==='exception'?0:1)||a.quote_id.localeCompare(b.quote_id)||a.line_id.localeCompare(b.line_id)||a.code.localeCompare(b.code));
 return {summary,lines,issues};
}
const escape=v=>{let s=v==null?'':String(v);if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
export function exportIssues(result){
 const columns=['severity','code','quote_id','line_id','item','approved','allocated','job_ids','detail'];
 return [columns.join(','),...result.issues.map(r=>columns.map(c=>escape(r[c])).join(','))].join('\r\n')+'\r\n';
}
export const SAMPLE_QUOTES=`quote_id,line_id,item,quantity,status
Q-101,L1,Spring pruning,2,converted
Q-101,L2,Soil treatment,4,converted
Q-102,L1,Quarterly maintenance visit,4,converted
Q-103,L1,HVAC inspection,1,converted
Q-104,L1,Kitchen consultation,1,approved
Q-105,L1,Drain clearance,2,approved
Q-106,L1,Roof inspection,1,draft
Q-107,L1,Plant health check,3,converted`;
export const SAMPLE_JOBS=`job_id,allocation_id,quote_id,line_id,quantity,status
J-201,A1,Q-101,L1,2,scheduled
J-202,A1,Q-101,L1,2,scheduled
J-203,A1,Q-101,L2,2,scheduled
J-204,A1,Q-101,L2,2,scheduled
J-205,A1,Q-102,L1,2,completed
J-206,A1,Q-102,L1,1,scheduled
J-207,A1,Q-103,L1,1,canceled
J-208,A1,Q-105,L1,2,unscheduled
J-209,A1,Q-106,L1,1,scheduled
J-210,A1,Q-107,L1,3,completed
J-211,A1,Q-999,L1,1,scheduled`;
