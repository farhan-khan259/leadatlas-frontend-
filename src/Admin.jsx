import { useEffect,useState } from 'react';
import { Check,ClipboardCopy,Database,KeyRound,Plug,Plus,RefreshCw,Shield,Users } from 'lucide-react';
import { api,date,iso,localTime,makePassword } from './lib';
import { Badge,Btn,Empty,ErrorMessage,Heading,PanelTitle,useTask } from './ui';

const statusTone={Active:'green',Expired:'amber',Disabled:'red','Pending setup':'blue'};
export function Members({openModal,users,setUsers}){
  const task=useTask();
  const refresh=()=>task.run(async()=>setUsers((await api('/admin/users')).users));
  useEffect(()=>{void refresh();},[]);
  return <><Heading title="Account access" subtitle="Create private member accounts and manage access limits."><Btn icon={Plus} className="primary" onClick={()=>openModal({type:'member'})}>Create account</Btn></Heading>
    <div className="metrics admin-metrics">{[['Members',users.length,'blue'],['Active',users.filter(u=>u.status==='Active').length,'green'],['Pending setup',users.filter(u=>u.status==='Pending setup').length,'violet'],
      ['Expired or disabled',users.filter(u=>['Expired','Disabled'].includes(u.status)).length,'amber']].map(([label,v,color])=><div className="panel metric" key={label}><span className={'metric-icon '+color}><Users size={18}/></span><strong>{v}</strong><span>{label}</span></div>)}</div>
    <section className="panel"><PanelTitle title="Members" subtitle="Activity totals and local expiry times"><Btn icon={RefreshCw} busy={task.busy} onClick={refresh}>Refresh</Btn></PanelTitle><ErrorMessage error={task.error}/>
    {users.length?<div className="table-scroll"><table><thead><tr><th>Member</th><th>Valid until</th><th>Status</th><th>Last sign-in</th><th>Searches</th><th>Saved leads</th><th>Manage</th></tr></thead>
      <tbody>{users.map(u=><tr key={u.id}><td><div className="business-text"><strong>{u.name}</strong><small>{u.email} · {u.phone}</small></div></td><td>{date(u.validUntil,true)}</td>
        <td><Badge tone={statusTone[u.status]}>{u.status}</Badge></td><td>{date(u.lastLogin,true)}</td><td>{u.searches}</td><td>{u.leads}</td>
        <td><Btn className="compact" icon={Shield} onClick={()=>openModal({type:'member',record:u})}>Manage</Btn></td></tr>)}</tbody></table></div>:
      <Empty icon={Users} title={task.busy?'Loading members':'No member accounts'} text="Create an account and share its temporary credentials directly."/>}</section></>;
}

export function MemberForm({record,onSuccess,onReset}){
  const task=useTask(),[form,setForm]=useState(()=>({
    name:record?.name||'',email:record?.email||'',phone:record?.phone||'',password:record?'':makePassword(),
    validUntil:localTime(record?.validUntil||new Date(Date.now()+30*86400_000)),paidLimit:record?.paidLimit||0,aiLimit:record?.aiLimit||0,disabled:record?.disabled||false
  }));
  const set=(key,v)=>setForm(old=>({...old,[key]:v}));
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{
    const input={...form,validUntil:iso(form.validUntil)};
    if(record && form.validUntil===localTime(record.validUntil))delete input.validUntil;
    const {user}=await api('/admin/users'+(record?'/'+record.id:''),record?'PATCH':'POST',input);
    onSuccess(user,record?null:form.password);
  });}}>
    <div className="form-grid"><label>Full name<input value={form.name} required minLength="2" maxLength="120" onChange={e=>set('name',e.target.value)}/></label>
      <label>Email address<input type="email" value={form.email} required disabled={!!record} onChange={e=>set('email',e.target.value)}/></label>
      <label>Phone number<input type="tel" value={form.phone} required minLength="3" maxLength="60" onChange={e=>set('phone',e.target.value)}/></label>
      <label>Valid until <small>Local time</small><input type="datetime-local" value={form.validUntil} required onChange={e=>set('validUntil',e.target.value)}/></label></div>
    {!record&&<div><label htmlFor="temporary-password">Temporary password</label><div className="row-actions password-row"><input id="temporary-password" type="text" value={form.password} minLength="12" maxLength="128" required autoComplete="off" onChange={e=>set('password',e.target.value)}/><Btn icon={KeyRound} onClick={()=>set('password',makePassword())}>Generate</Btn></div></div>}
    <fieldset><legend>Monthly allowances</legend><div className="form-grid"><label>Paid searches<input type="number" value={form.paidLimit} required min="0" max="10000" onChange={e=>set('paidLimit',Number(e.target.value))}/></label>
      <label>AI drafts<input type="number" value={form.aiLimit} required min="0" max="10000" onChange={e=>set('aiLimit',Number(e.target.value))}/></label></div>
      <p className="hint">A limit of 0 disables that feature for this member. Allowances reset monthly in UTC.</p></fieldset>
    {record&&<label className="choice"><input type="checkbox" checked={form.disabled} onChange={e=>set('disabled',e.target.checked)}/> Disable login and revoke active sessions</label>}
    <ErrorMessage error={task.error}/><div className="modal-actions">{record&&<Btn icon={KeyRound} onClick={()=>onReset(record)}>Reset password</Btn>}
      <Btn icon={Check} type="submit" className="primary" busy={task.busy}>{record?'Save access':'Create account'}</Btn></div>
  </form>;
}
export function ResetForm({record,onSuccess}){
  const task=useTask(),[password,setPassword]=useState(makePassword);
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{const {user}=await api('/admin/users/'+record.id+'/reset','POST',{password});onSuccess(user,password);});}}>
    <label htmlFor="reset-password">Temporary password</label><div className="row-actions password-row"><input id="reset-password" type="text" value={password} minLength="12" maxLength="128" required onChange={e=>setPassword(e.target.value)}/>
    <Btn icon={KeyRound} onClick={()=>setPassword(makePassword())}>Generate</Btn></div><ErrorMessage error={task.error}/>
    <div className="modal-actions"><Btn icon={Check} type="submit" className="primary" busy={task.busy}>Reset password</Btn></div>
  </form>;
}
export function Credentials({record,password,close,notify}){
  const task=useTask();
  const text=`LeadAtlas: ${location.origin}\nEmail: ${record.email}\nTemporary password: ${password}\nValid until: ${date(record.validUntil,true)}\nYou must set a new password when you first sign in.`;
  return <div className="stack-form"><div className="credential-box"><span>Email</span><strong>{record.email}</strong><span>Temporary password</span><code>{password}</code><span>Valid until</span><strong>{date(record.validUntil,true)}</strong></div>
    <ErrorMessage error={task.error}/><div className="modal-actions"><Btn onClick={close}>Done</Btn><Btn icon={ClipboardCopy} className="primary" onClick={()=>task.run(async()=>{await navigator.clipboard.writeText(text);notify('Credentials copied.');})}>Copy credentials</Btn></div></div>;
}

const providerDetails=[
  ['geo','Geoapify','Free-tier business and location lookup','https://myprojects.geoapify.com/'],
  ['paid','DataForSEO','Optional paid business listings','https://dataforseo.com/'],
  ['ai','OpenAI','Optional editable outreach and proposal drafts','https://platform.openai.com/api-keys']
];
export function Integrations({onChange}){
  const load=useTask(),[status,setStatus]=useState(null),[edit,setEdit]=useState(''),[form,setForm]=useState({}),[saved,setSaved]=useState('');
  const task=useTask();
  const refresh=()=>load.run(async()=>setStatus(await api('/admin/integrations')));
  useEffect(()=>{void refresh();},[]);
  const start=id=>{setEdit(id);setForm(id==='ai'?{model:'gpt-4.1-mini'}:{});setSaved('');task.setError('');};
  const field=(key,label,type='password')=><label>{label}<input required type={type} value={form[key]||''} onChange={e=>setForm(old=>({...old,[key]:e.target.value}))} autoComplete="off"/></label>;
  return <><Heading title="Integrations" subtitle="Manage data access and optional AI from the Express backend."/>
    <ErrorMessage error={load.error}/>
    {status&&!status.canManage&&<p className="notice">To manage credentials here, set an INTEGRATION_SECRET on the backend. Environment-configured integrations are also supported.</p>}
    {saved&&<p className="notice" role="status">{saved}</p>}
    <div className="card-grid">{providerDetails.map(([id,name,description,url])=>{
      const enabled=status?.providers?.[id];
      return <article className="panel collection-card provider-card" key={id}><div className="spread"><span className="metric-icon blue"><Plug size={19}/></span>
        <Badge tone={enabled?.connected?'green':'gray'}>{enabled?.connected?'Configured':'Not configured'}</Badge></div>
        <h2>{name}</h2><p>{description}</p><a className="text-link" href={url} target="_blank" rel="noreferrer">Provider account</a>
        {edit===id?<form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{
          const result=await api('/admin/integrations','PUT',{provider:id,...form});setStatus(result);setEdit('');setForm({});onChange(result);setSaved(name+' settings saved.');
        });}}>
          {id==='paid'?<>{field('login','API login','text')}{field('password','API password')}</>:field('key','API key')}
          {id==='ai'&&field('model','Model','text')}<ErrorMessage error={task.error}/>
          <div className="row-actions"><Btn onClick={()=>{setEdit('');setForm({});}}>Cancel</Btn><Btn className="primary" type="submit" busy={task.busy}>Save credentials</Btn></div></form>:
          <div className="row-actions provider-actions"><Btn icon={KeyRound} disabled={!status?.canManage} onClick={()=>start(id)}>{enabled?.connected?'Replace key':'Connect'}</Btn>
            {enabled?.managed&&<Btn className="danger" busy={task.busy} onClick={()=>task.run(async()=>{
              const result=await api('/admin/integrations/'+id,'DELETE');setStatus(result);onChange(result);setSaved(name+' settings updated.');
            })}>Remove</Btn>}</div>}
        {enabled?.fromEnvironment&&!enabled?.managed&&<p className="hint">Configured through backend environment variables.</p>}</article>;
    })}</div>
    {edit===''&&<ErrorMessage error={task.error}/>}
    <section className="panel"><PanelTitle title="Included public sources" subtitle="Availability varies by area and industry"/><div className="public-sources">
      {['OpenStreetMap','OpenStreetMap published extracts','UK Food Standards Agency','NYC Restaurant Registry','NYC Business Licenses','Toronto DineSafe','Toronto Business Licenses','French Business Registry'].map(name=><span key={name}><Database size={15}/>{name}</span>)}
    </div></section></>;
}
