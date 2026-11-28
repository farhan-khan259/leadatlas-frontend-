import { useState } from 'react';
import { Bookmark,Check,Copy,FileText,History,Mail,Pencil,ScanSearch,Sparkles,Trash2 } from 'lucide-react';
import { api,contactFields,countryName,date,iso,localTime,stageHue,template,validLink } from './lib';
import { Business } from './Results';
import { Badge,Btn,Empty,ErrorMessage,External,Modal,useTask } from './ui';

const editable=[['name','Business name'],['category','Industry'],['country','Country code'],['location','City or region'],...contactFields];
const urlFields=['website','social','contactForm'];
export function BusinessForm({lead,onSave,submit='Save business',cancel}){
  const task=useTask();
  const [data,setData]=useState(()=>Object.fromEntries(editable.map(([key])=>[key,lead?.[key]||''])));
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(()=>onSave(data));}}>
    <div className="form-grid">{editable.map(([key,label])=><label key={key}>{label}<input value={data[key]} required={key==='name'} maxLength={key==='country'?2:220} onChange={e=>setData(old=>({...old,[key]:e.target.value}))}/></label>)}</div>
    <ErrorMessage error={task.error}/><div className="modal-actions">{cancel&&<Btn onClick={cancel}>Cancel</Btn>}<Btn type="submit" className="primary" icon={Check} busy={task.busy}>{submit}</Btn></div>
  </form>;
}

function fieldText(key,value){
  if(!value)return <span className="muted">Not listed</span>;
  if(urlFields.includes(key)&&validLink(value))return <External href={validLink(value)}>{key==='website'?new URL(validLink(value)).hostname:value}</External>;
  return <span>{value}</span>;
}

export function LeadDetails({lead,searchId,user,work,onClose,onSave,onUpdate,onResult,onRemove,onQuota,notify}){
  const [tab,setTab]=useState('business'),[editing,setEditing]=useState(false),[picks,setPicks]=useState({}),[confirm,setConfirm]=useState(false);
  const task=useTask();
  const persisted=Boolean(lead.id);
  const [qual,setQual]=useState(()=>({stage:lead.stage||'New',priority:lead.priority||'Normal',reason:lead.reason||'',notes:lead.notes||'',services:lead.services||[],
    listIds:lead.listIds||[],tags:(lead.tags||[]).join(', '),followUp:localTime(lead.followUp),doNotContact:!!lead.doNotContact}));
  const [draft,setDraft]=useState(()=>({subject:lead.subject||'',outreach:lead.outreach||'',proposal:lead.proposal||''}));
  const [enriched,setEnriched]=useState('');
  const set=(key,value)=>setQual(old=>({...old,[key]:value}));
  const update=async body=>{
    const {lead:updated}=await api('/leads/'+lead.id,'PATCH',body);
    onUpdate(updated);
    return updated;
  };
  const enrich=()=>task.run(async()=>{
    const data=persisted?await api('/leads/'+lead.id+'/enrich','POST',{}):await api('/search/'+searchId+'/enrich','POST',{key:lead.fingerprint});
    if(persisted)onUpdate(data.lead);else onResult(data.lead);
    setEnriched(data.count?`${data.count} contact values found across ${data.pages.length} page(s).`:'No public contact values were found on the pages checked.');
  });
  const saveDetails=async business=>{await update({business});setEditing(false);notify('Business details updated.');};
  const saveQual=e=>{
    e.preventDefault();
    task.run(async()=>{
      await update({...qual,followUp:iso(qual.followUp),tags:qual.tags.split(',').map(item=>item.trim()).filter(Boolean)});
      notify('Qualification saved.');
    });
  };
  const saveDrafts=e=>{e.preventDefault();task.run(async()=>{await update(draft);notify('Drafts saved.');});};
  const generate=(kind,withAI)=>task.run(async()=>{
    let text;
    if(withAI){
      const data=await api('/leads/'+lead.id+'/ai','POST',{kind});
      text=data.text;onQuota(data.quota);
    }else text=template(kind,{...lead,...qual},user);
    setDraft(old=>({...old,[kind]:text,subject:kind==='outreach'&&!old.subject?`Website or software ideas for ${lead.name}`.slice(0,220):old.subject}));
  });
  const copy=value=>task.run(async()=>{if(!value.trim())throw new Error('Add draft text before copying.');await navigator.clipboard.writeText(value);notify('Copied to clipboard.');});
  const checkValue=(key,value)=>{
    if(!persisted){setPicks(old=>({...old,[key]:value}));return;}
    task.run(async()=>{await update({business:{[key]:value}});notify('Preferred value saved.');});
  };
  const emailDraftLink=lead.email&&/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(lead.email)&&!lead.doNotContact?
    `mailto:${lead.email.split('@').map(encodeURIComponent).join('@')}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.outreach)}`:'';
  const canAI=work.enabled.ai&&work.quota.ai?.limit!==0;
  return <Modal title="Business record" subtitle={[lead.location,countryName(lead.country)].filter(Boolean).join(' · ')} drawer onClose={onClose}>
    <div className="detail-summary"><Business lead={lead}/>{persisted?<Badge tone={lead.doNotContact?'red':stageHue(lead.stage)}>{lead.doNotContact?'Do not contact':lead.stage}</Badge>:lead.savedId?<Badge tone="green">Saved</Badge>:<Badge tone="blue">Search result</Badge>}</div>
    {persisted&&<nav className="detail-tabs" aria-label="Lead sections">{[['business','Business'],['qual','Qualification'],['drafts','Drafts'],['activity','Activity']].map(([id,title])=>
      <button key={id} type="button" aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>{setTab(id);task.setError('');}}>{title}</button>)}</nav>}
    <ErrorMessage error={task.error}/>
    {tab==='business'&&<div className="detail-content">
      <div className="spread"><h3>Business details</h3>{persisted&&!editing&&<Btn icon={Pencil} className="compact" onClick={()=>setEditing(true)}>Edit details</Btn>}</div>
      {editing?<BusinessForm lead={lead} onSave={saveDetails} cancel={()=>setEditing(false)}/>:
      <dl className="facts">{contactFields.map(([key,label])=>{
        const choices=lead.evidence?.[key]||[];
        const groups=[...new Map(choices.map(x=>[x.value,x])).keys()];
        const value=picks[key]||lead[key];
        return <div key={key}><dt>{label}</dt><dd>{fieldText(key,value)}
          {!!choices.length&&<details className="source-choices"><summary>{groups.length>1?`${groups.length} source values`:`Source · ${choices[0].source}`}</summary>
            {choices.map((entry,i)=><div className="evidence-item" key={i}><div><strong>{entry.value}</strong><small>{validLink(entry.url)?<External href={validLink(entry.url)}>{entry.source}</External>:entry.source} · {date(entry.observedAt)}</small></div>
            {groups.length>1&&entry.value!==value&&<Btn className="compact" disabled={task.busy||(!persisted&&!!lead.savedId)} onClick={()=>checkValue(key,entry.value)}>Use value</Btn>}</div>)}</details>}
        </dd></div>;
      })}</dl>}
      {!editing&&<><div className="detail-source"><h3>Listing sources</h3><ul>{(lead.sources||[]).map((s,i)=><li key={i}>{validLink(s.url)?<External href={validLink(s.url)}>{s.source}</External>:s.source}<span className="muted">{s.recordLastEdited?'Map edit '+s.recordLastEdited:date(s.observedAt)}</span></li>)}</ul></div>
      <div className="row-actions detail-buttons">{lead.website&&(!lead.savedId||persisted)&&<Btn icon={ScanSearch} busy={task.busy} onClick={enrich}>Check website contacts</Btn>}
        {!persisted&&!lead.savedId&&<Btn icon={Bookmark} className="primary" busy={task.busy} onClick={()=>task.run(()=>onSave(lead,picks))}>Save lead</Btn>}</div>
        {enriched&&<p className="hint" role="status">{enriched}</p>}</>}
    </div>}
    {tab==='qual'&&<form className="detail-content stack-form" onSubmit={saveQual}>
      <div className="form-grid"><label>Stage<select aria-label="Stage" value={qual.stage} onChange={e=>set('stage',e.target.value)}>{work.catalog.stages.map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Priority<select aria-label="Priority" value={qual.priority} onChange={e=>set('priority',e.target.value)}>{work.catalog.priorities.map(value=><option key={value}>{value}</option>)}</select></label></div>
      <fieldset><legend>Services to pitch</legend><div className="choice-grid">{work.catalog.services.map(x=><label className="choice" key={x}><input type="checkbox" checked={qual.services.includes(x)} onChange={e=>set('services',e.target.checked?[...qual.services,x]:qual.services.filter(v=>v!==x))}/>{x}</label>)}</div></fieldset>
      <label>Why this lead is a fit<textarea value={qual.reason} onChange={e=>set('reason',e.target.value)} rows="3" maxLength="6000"/></label>
      <label>Private notes<textarea value={qual.notes} onChange={e=>set('notes',e.target.value)} rows="4" maxLength="15000"/></label>
      <div className="form-grid"><label>Follow-up time<input type="datetime-local" value={qual.followUp} onChange={e=>set('followUp',e.target.value)}/></label><label>Tags <small>Comma-separated</small><input value={qual.tags} onChange={e=>set('tags',e.target.value)}/></label></div>
      {work.lists.length>0&&<fieldset><legend>Lead lists</legend><div className="choice-grid">{work.lists.map(x=><label className="choice" key={x.id}><input type="checkbox" checked={qual.listIds.includes(x.id)} onChange={e=>set('listIds',e.target.checked?[...qual.listIds,x.id]:qual.listIds.filter(v=>v!==x.id))}/>{x.name}</label>)}</div></fieldset>}
      <label className="choice"><input type="checkbox" checked={qual.doNotContact} onChange={e=>set('doNotContact',e.target.checked)}/> Do not contact</label>
      <div className="row-actions"><Btn type="submit" className="primary" icon={Check} busy={task.busy}>Save qualification</Btn><Btn icon={Trash2} className="danger" onClick={()=>setConfirm(!confirm)}>Remove lead</Btn></div>
      {confirm&&<div className="confirm-inline"><span>Remove this lead and its private notes and drafts?</span><Btn icon={Trash2} className="danger" busy={task.busy} onClick={()=>task.run(onRemove)}>Remove permanently</Btn></div>}
    </form>}
    {tab==='drafts'&&<form className="detail-content stack-form" onSubmit={saveDrafts}>
      {canAI&&<p className="hint">AI drafts send the business name, industry, location, services, and saved qualification reason to the AI provider. {work.quota.ai?.remaining!=null?`${work.quota.ai.remaining} drafts left this month.`:''}</p>}
      <label>Email subject<input value={draft.subject} maxLength="240" onChange={e=>setDraft(old=>({...old,subject:e.target.value}))}/></label>
      {[['outreach','Outreach email',10000],['proposal','Proposal',18000]].map(([key,label,max])=><div className="draft-field" key={key}><div className="spread"><label htmlFor={'draft-'+key}>{label}</label><div className="row-actions">
        <Btn className="compact" icon={FileText} disabled={task.busy} onClick={()=>generate(key,false)}>Template</Btn>
        {canAI&&<Btn className="compact" icon={Sparkles} busy={task.busy} disabled={work.quota.ai?.remaining===0} onClick={()=>generate(key,true)}>AI draft</Btn>}
        <Btn className="compact" icon={Copy} disabled={task.busy} onClick={()=>copy(draft[key])}>Copy</Btn></div></div>
        <textarea rows={key==='outreach'?8:10} id={'draft-'+key} value={draft[key]} maxLength={max} onChange={e=>setDraft(old=>({...old,[key]:e.target.value}))}/></div>)}
      <div className="row-actions"><Btn type="submit" icon={Check} className="primary" busy={task.busy}>Save drafts</Btn>
      {emailDraftLink&&draft.outreach.trim()&&<a className="btn" href={emailDraftLink}><Mail size={17}/> Open email draft</a>}</div>
      {lead.doNotContact&&<p className="hint">This lead is marked Do not contact. Opening an email draft is disabled.</p>}
    </form>}
    {tab==='activity'&&<div className="detail-content">{lead.activity?.length?<ol className="activity">{[...lead.activity].reverse().map((e,index)=><li key={index}><span className="metric-icon blue"><History size={15}/></span><div><strong>{e.action}</strong><small>{e.detail}</small></div><span className="muted">{date(e.at,true)}</span></li>)}</ol>:<Empty icon={History} title="No activity yet"/>}</div>}
  </Modal>;
}
