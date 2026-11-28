export class ApiError extends Error {
  constructor(status,message){super(message);this.status=status;}
}
let sessionEpoch=0;
export const invalidateRequests=()=>{sessionEpoch++;};
export async function api(path,method='GET',body){
  const requestEpoch=sessionEpoch;
  let response;
  try {response=await fetch('/api'+path,{method,headers:body!==undefined?{'Content-Type':'application/json'}:{},body:body!==undefined?JSON.stringify(body):undefined});}
  catch {throw new ApiError(0,'Could not reach LeadAtlas. Check the connection and try again.');}
  const result=await response.json().catch(()=>({}));
  if(requestEpoch!==sessionEpoch)throw new ApiError(409,'The active account changed. Try again.');
  if(!response.ok)throw new ApiError(response.status,result.error||'The request could not be completed.');
  return result;
}
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const names=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});
const exclusions=new Set(['AC','CP','DG','EA','EU','EZ','IC','QO','TA','UN','ZZ']);
export const countryName=code=>/^[A-Z]{2}$/.test(code||'')?names.of(code)||code:code||'';
export const countries=[...letters].flatMap(a=>[...letters].map(b=>a+b)).filter(code=>names.of(code)&&!exclusions.has(code))
  .map(code=>[code,names.of(code)]).sort((a,b)=>a[1].localeCompare(b[1]));
export const contactFields=[['address','Address'],['phone','Business phone'],['email','Business email'],['website','Website'],['contactForm','Contact form'],['social','Social profile']];
export const contactCount=lead=>contactFields.filter(([key])=>key!=='address'&&lead[key]).length;
export const fmt=new Intl.NumberFormat();
export const date=(v,time=false)=>v?new Intl.DateTimeFormat(undefined,time?{dateStyle:'medium',timeStyle:'short'}:{dateStyle:'medium'}).format(new Date(v)):'—';
export const localTime=value=>{if(!value)return '';const d=new Date(value);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
export const iso=value=>value?new Date(value).toISOString():null;
export const initials=name=>String(name||'').trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()||'LA';
export const leadKey=lead=>lead.id||lead.fingerprint;
export const baseFilters={search:'',website:'',contact:'',saved:'',stage:'',priority:'',list:'',tag:''};
export const newSearch=()=>({locations:[{country:'GB',term:'',radius:0}],industries:['food'],mode:'free',limit:80,filters:{...baseFilters}});
export const leadMatches=(lead,f)=>{
  if(f.search&&!([lead.name,lead.location,lead.category,lead.address,lead.phone,lead.email,...(lead.tags||[])].join(' ').toLowerCase().includes(f.search.trim().toLowerCase())))return false;
  if(f.website&&(f.website==='listed')!==Boolean(lead.website))return false;
  if(f.contact&&(f.contact==='any'?!contactCount(lead):f.contact==='none'?contactCount(lead)>0:!lead[f.contact]))return false;
  if(f.saved&&(f.saved==='yes')!==Boolean(lead.savedId))return false;
  if(f.stage&&f.stage!==lead.stage)return false;
  if(f.priority&&f.priority!==lead.priority)return false;
  if(f.list&&!lead.listIds?.includes(f.list))return false;
  return !f.tag||lead.tags?.includes(f.tag);
};
export const validLink=value=>{try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return '';}};
export const makePassword=()=> Array.from(crypto.getRandomValues(new Uint8Array(20)),v=>v.toString(16).padStart(2,'0')).join('');
export function csvDownload(leads,template=false){
  const fields=['name','category','country','location','address','website','email','phone','contactForm','social'];
  if(!template)fields.push('stage','priority','services','tags','followUp','reason','notes','doNotContact','sources','attribution');
  const quote=value=>{
    let v=String(value??'');
    if(/^[\s\uFEFF]*[=+\-@\t\r]/.test(v))v="'"+v;
    return '"'+v.replaceAll('"','""')+'"';
  };
  const text=[fields.join(','),...leads.map(lead=>{
    const sources=lead.sources||[];
    const row={...lead,services:lead.services?.join(' | '),tags:lead.tags?.join(' | '),sources:sources.map(x=>`${x.source}${x.url?' · '+x.url:''}`).join(' | '),
      attribution:sources.some(x=>x.source.startsWith('OpenStreetMap')||x.source==='Geoapify')?'© OpenStreetMap contributors · ODbL · https://www.openstreetmap.org/copyright':''};
    return fields.map(key=>quote(row[key])).join(',');
  })].join('\r\n')+'\r\n';
  const href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=href;a.download=template?'leadatlas-template.csv':'leadatlas-leads.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),5000);
}
export function dateLabel(d=new Date()){return new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(d);}
export const isOpen=lead=>!['Won','Lost'].includes(lead.stage)&&!lead.doNotContact;
export const stageHue=stage=>({New:'gray',Qualified:'blue',Contacted:'cyan','In Discussion':'violet','Proposal Sent':'amber',Won:'green',Lost:'red'}[stage]||'gray');
export function template(kind,lead,user) {
  const scope=lead.services?.join(', ')||'improvements to your online presence';
  const note=lead.reason?.trim() || 'I would like to learn more about your current setup and what you want it to do for customers.';
  if(kind==='outreach')return `Hi ${lead.name} team,\n\nI’m ${user.name}. I help businesses with ${scope}.\n\n${note}\n\nWould you be open to a short call to see what might be useful for your team?\n\nBest,\n${user.name}`;
  return `Website and software proposal for ${lead.name}\nPrepared by ${user.name}\n\nOpportunity\n${note}\n\nProposed scope\n${scope}\n\nDeliverables\n• Discovery and requirements\n• Design, implementation, and review\n• Testing, launch, and handover\n\nTimeline\n[Agree on milestones after discovery.]\n\nBudget\n[Confirm scope and pricing with the client.]\n\nNext step\nSchedule a discovery call.`;
}
