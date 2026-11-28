import { useCallback,useEffect,useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell,Bookmark,CalendarClock,Check,ChevronRight,Compass,Folder,LayoutDashboard,LayoutGrid,LogOut,Menu,Moon,Plug,Search,Settings,Shield,Sun,Trash2 } from 'lucide-react';
import { api,baseFilters,csvDownload,date,initials,invalidateRequests,isOpen,leadKey,newSearch } from './lib';
import { Auth,PasswordForm } from './Auth';
import { Credentials,Integrations,MemberForm,Members,ResetForm } from './Admin';
import { Discovery,SearchLibrary } from './Discovery';
import { BusinessForm,LeadDetails } from './LeadDetails';
import { Dashboard,Followups,ImportForm,Lists,Pipeline,SavedLeads } from './Workflow';
import { Brand,Btn,ErrorMessage,Heading,IconBtn,Modal,PanelTitle,Toasts,useClock,useTask } from './ui';
import './style.css';

const navigation=[
  ['overview','Overview',LayoutDashboard],['discover','Discover leads',Compass],['searches','Saved searches',Search],
  ['saved','Saved leads',Bookmark],['pipeline','Pipeline',LayoutGrid],['lists','Lead lists',Folder],['followups','Follow-ups',CalendarClock]
];
const management=[['members','Account access',Shield],['integrations','Integrations',Plug]];
const route=()=>location.hash.slice(1)||'overview';
const go=page=>{location.hash=page;};
const combine=(old,items)=>{
  let records=[...old];
  for(const item of items){
    if(!item)continue;
    records=records.some(v=>v.id===item.id)?records.map(v=>v.id===item.id?item:v):[item,...records];
  }
  return records;
};

function useRoute(){
  const [page,setPage]=useState(route);
  useEffect(()=>{const navigate=()=>{setPage(route());window.scrollTo(0,0);};window.addEventListener('hashchange',navigate);return()=>window.removeEventListener('hashchange',navigate);},[]);
  return page;
}
function useTheme(mode){
  const [dark,setDark]=useState(false);
  useEffect(()=>{
    const media=matchMedia('(prefers-color-scheme: dark)');
    const apply=()=>{const value=mode==='dark'||(mode!=='light'&&media.matches);setDark(value);document.documentElement.dataset.theme=value?'dark':'light';};
    apply();media.addEventListener('change',apply);return()=>media.removeEventListener('change',apply);
  },[mode]);
  return dark;
}
function SidebarLink({entry,page,due,onClick}){
  const [key,label,Icon]=entry;
  return <a href={'#'+key} onClick={onClick} className={page===key?'active':''} aria-current={page===key?'page':undefined} aria-label={label}><Icon size={18}/><span>{label}</span>{key==='followups'&&due>0&&<b aria-hidden="true">{due}</b>}</a>;
}
function Shell({user,page,work,dark,theme,signOut,children}){
  const [menu,setMenu]=useState(false),current=useClock();
  useEffect(()=>{setMenu(false);},[page]);
  const due=work.leads.filter(lead=>isOpen(lead)&&lead.followUp&&+new Date(lead.followUp)<=current).length;
  const title=[...navigation,...management,['settings','Settings']].find(([id])=>page===id)?.[1]||'Overview';
  return <div className="shell">
    {menu&&<button type="button" className="nav-scrim" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={'side '+(menu?'is-open':'')} aria-label="Navigation">
      <a href="#overview" className="brand-link" onClick={()=>setMenu(false)}><Brand/></a>
      <div className="nav-scroll"><nav aria-label="Workspace"><p>Workspace</p>{navigation.map(entry=><SidebarLink entry={entry} key={entry[0]} page={page} due={due} onClick={()=>setMenu(false)}/>)}</nav>
      {user.role==='admin'&&<nav aria-label="Administration"><p>Administration</p>{management.map(entry=><SidebarLink entry={entry} key={entry[0]} page={page} onClick={()=>setMenu(false)}/>)}</nav>}
      <nav aria-label="Account"><SidebarLink entry={['settings','Settings',Settings]} page={page} onClick={()=>setMenu(false)}/></nav></div>
      <div className="side-account"><span className="avatar">{initials(user.name)}</span><span><strong>{user.name}</strong><small>{user.role==='admin'?'Administrator':'Member'}</small></span><IconBtn icon={LogOut} label="Sign out" onClick={signOut}/></div>
    </aside>
    <div className="shell-main"><header className="topbar"><div className="breadcrumb"><IconBtn className="menu-toggle" icon={Menu} label="Toggle navigation" onClick={()=>setMenu(!menu)}/><span>Workspace</span><ChevronRight size={16}/><strong>{title}</strong></div>
      <div className="top-actions"><IconBtn icon={dark?Sun:Moon} label={dark?'Switch to light theme':'Switch to dark theme'} onClick={()=>theme(dark?'light':'dark')}/>
        <a className="icon-btn notification" href="#followups" title="Follow-ups due" aria-label={`Follow-ups due: ${due}`}><Bell size={18}/>{due>0&&<i/>}</a>
        <a className="avatar top-avatar" href="#settings" title="Account settings" aria-label="Account settings">{initials(user.name)}</a></div></header>
      <main className="content" id="main-content">{children}</main>
    </div>
  </div>;
}

function SettingsPage({user,theme,onUser}){
  return <><Heading title="Settings" subtitle="Your profile, password, and appearance."/><div className="split">
    <section className="panel"><PanelTitle title="Your account"/><div className="padded stack-form"><dl className="profile-facts"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Role</dt><dd>{user.role==='admin'?'Administrator':'Member'}</dd>
      {user.validUntil&&<><dt>Valid until</dt><dd>{date(user.validUntil,true)}</dd></>}</dl>
      <label>Theme<select value={user.theme||'system'} onChange={e=>theme(e.target.value)}><option value="system">System preference</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div></section>
    <section className="panel"><PanelTitle title="Change password"/><div className="padded"><PasswordForm onSuccess={onUser}/></div></section></div></>;
}

function NameForm({initial='',label='Name',action='Save',onSave}){
  const [name,setName]=useState(initial),task=useTask();
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(()=>onSave(name));}}><label>{label}<input value={name} onChange={e=>setName(e.target.value)} required maxLength="90"/></label>
    <ErrorMessage error={task.error}/><div className="modal-actions"><Btn icon={Check} type="submit" className="primary" busy={task.busy}>{action}</Btn></div></form>;
}
function Confirm({onAction,description,close}){
  const task=useTask();
  return <div className="stack-form"><p>{description}</p><ErrorMessage error={task.error}/><div className="modal-actions"><Btn onClick={close}>Cancel</Btn>
    <Btn icon={Trash2} className="danger" busy={task.busy} onClick={()=>task.run(onAction)}>Remove</Btn></div></div>;
}
function Bulk({rows,catalog,onSave}){
  const [stage,setStage]=useState(''),[tag,setTag]=useState(''),task=useTask();
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(()=>onSave({ids:rows.map(r=>r.id),...(stage?{stage}:{}),...(tag.trim()?{tag:tag.trim()}:{})}));}}>
    <label>Pipeline stage<select aria-label="Pipeline stage" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Keep existing stages</option>{catalog.stages.map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Add tag<input value={tag} onChange={e=>setTag(e.target.value)} maxLength="35" placeholder="e.g. London campaign"/></label><ErrorMessage error={task.error}/>
    <div className="modal-actions"><Btn icon={Check} className="primary" type="submit" disabled={!stage&&!tag.trim()} busy={task.busy}>Update selected</Btn></div></form>;
}

function App(){
  const [user,setUser]=useState(null),[work,setWork]=useState(null),[starting,setStarting]=useState(true),[bootError,setBootError]=useState(''),[authReason,setAuthReason]=useState('');
  const [notices,setNotices]=useState([]),[modal,setModal]=useState(null),[members,setMembers]=useState([]);
  const [model,setModel]=useState(newSearch),[result,setResult]=useState(null),[resultInput,setResultInput]=useState(null);
  const [filters,setFilters]=useState({...baseFilters}),[savedFilters,setSavedFilters]=useState({...baseFilters});
  const [selection,setSelection]=useState([]),[savedSelection,setSavedSelection]=useState([]);
  const [saving,setSaving]=useState(false);
  const searchTask=useTask(), pageFromHash=useRoute(),dark=useTheme(user?.theme);
  const isAdmin=user?.role==='admin';
  const allowed=[...navigation.map(x=>x[0]),'settings',...(isAdmin?management.map(x=>x[0]):[])];
  const page=allowed.includes(pageFromHash)?pageFromHash:'overview';

  const dismiss=useCallback(id=>setNotices(items=>items.filter(x=>x.id!==id)),[]);
  const notify=(text,error=false)=>{
    const id=crypto.randomUUID();
    setNotices(items=>[...items.slice(-2),{id,text,error}]);setTimeout(()=>dismiss(id),4800);
  };
  const clearSession=useCallback(reason=>{
    invalidateRequests();
    setUser(null);setWork(null);setResult(null);setResultInput(null);setModel(newSearch());setModal(null);setMembers([]);setSelection([]);setSavedSelection([]);setFilters({...baseFilters});setSavedFilters({...baseFilters});setNotices([]);setAuthReason(reason||'');
  },[]);
  useEffect(()=>{let mounted=true;api('/session').then(data=>{if(mounted)setUser(data.user);}).catch(e=>{if(mounted&&e.status!==401)setAuthReason(e.message);}).finally(()=>{if(mounted)setStarting(false);});return()=>{mounted=false;};},[]);
  const reload=useCallback(async()=>{try{setWork(await api('/workspace'));setBootError('');}catch(e){if(e.status===401||e.status===403)clearSession(e.message);else setBootError(e.message);}},[clearSession]);
  useEffect(()=>{if(user?.id&&!user.mustChange)void reload();},[user?.id,user?.mustChange,reload]);
  useEffect(()=>{
    if(!user)return;
    const check=async()=>{try{
      const {user:current}=await api('/session');
      setUser(old=>old?.id===current.id&&old.validUntil!==current.validUntil?current:old);
    }catch(e){if(e.status===401||e.status===403)clearSession(e.message);}};
    const interval=setInterval(()=>{if(!document.hidden)void check();},25000);
    const deadline=user.validUntil?Math.max(10,Math.min(+new Date(user.validUntil)-Date.now()+80,2147483600)):null;
    const timer=deadline!==null?setTimeout(check,deadline):null;
    const visibility=()=>{if(!document.hidden)void check();};document.addEventListener('visibilitychange',visibility);
    return()=>{clearInterval(interval);clearTimeout(timer);document.removeEventListener('visibilitychange',visibility);};
  },[user?.id,user?.validUntil,user?.mustChange,clearSession]);
  const onUser=current=>{setUser(current);setAuthReason('');};
  const signOut=async()=>{try{await api('/session','DELETE');clearSession('');go('overview');}catch(e){notify(e.message,true);}};
  const theme=async value=>{try{const data=await api('/preferences','PATCH',{theme:value});setUser(current=>({...current,theme:data.theme}));}catch(e){notify(e.message,true);}};
  const close=()=>setModal(null);
  const updateWork=(key,value)=>setWork(old=>old&&({...old,[key]:typeof value==='function'?value(old[key]):value}));
  const upsertLeads=items=>updateWork('leads',old=>combine(old,items));
  const viewLead=lead=>setModal({type:'lead',id:lead.id||lead.savedId,key:lead.fingerprint, fallback:lead});
  const lead=modal?.type==='lead'?(work?.leads.find(l=>l.id===modal.id)||result?.leads.find(l=>l.fingerprint===modal.key)||modal.fallback):null;

  const runSearch=(input,approved=false)=>{
    if(searchTask.busy)return;
    if(input.mode==='paid'&&!approved){
      setModal({type:'paidSearch',input});
      return;
    }
    const values={...input,locations:input.locations.map(p=>({...p,term:p.term.trim()})),filters:{...baseFilters,...input.filters}};
    setModel(values);setResult(null);setSelection([]);setFilters(values.filters);go('discover');
    searchTask.run(async()=>{
      const data=await api('/search','POST',values);
      setResult(data);setResultInput(values);
      updateWork('history',old=>[data.history,...old].slice(0,30));updateWork('quota',data.quota);
    });
  };
  const reopen=s=>{
    go('discover');setModel({...s.input,filters:{...baseFilters,...s.input.filters}});setResult(null);setSelection([]);setFilters({...baseFilters,...s.input.filters});
    searchTask.run(async()=>{const data=await api('/search/'+s.id);setResult(data);setResultInput(s.input);});
  };
  const exportLeads=rows=>{csvDownload(rows);notify(`Exported ${rows.length} lead(s).`);};
  const save=async(rows,preferences={},open=false)=>{
    if(saving||!result?.searchId)return;
    setSaving(true);
    try{
      const {saved}=await api('/leads/save','POST',{searchId:result.searchId,keys:rows.map(row=>row.fingerprint),preferences});
      upsertLeads(saved.map(x=>x.lead));
      const byId=new Map(rows.map((row,i)=>[row.fingerprint,saved[i]?.lead.id]));
      setResult(old=>({...old,leads:old.leads.map(l=>byId.has(l.fingerprint)?{...l,savedId:byId.get(l.fingerprint)}:l)}));
      setSelection(old=>old.filter(id=>!byId.has(id)));
      if(open&&saved[0])viewLead(saved[0].lead);
      notify(`${saved.filter(row=>row.kind==='added').length} added · ${saved.filter(row=>row.kind==='skipped').length} already saved`);
    }catch(e){if(open)throw e;notify(e.message,true);}finally{setSaving(false);}
  };
  const changeLead=async(id,body)=>{try{const {lead}=await api('/leads/'+id,'PATCH',body);upsertLeads([lead]);notify('Lead updated.');}catch(e){notify(e.message,true);}};
  const accountSaved=(record,password)=>{
    setMembers(old=>combine(old,[record]));
    if(password)setModal({type:'credentials',record,password});else close();
    notify(password?'Temporary credentials are ready.':'Account access updated.');
  };
  if(starting)return <div className="loader"><Brand/><p>Loading your workspace…</p></div>;
  if(!user||user.mustChange)return <Auth user={user} onSuccess={onUser} onSignOut={signOut} reason={authReason}/>;
  if(!work)return <div className="loader"><Brand/><p>Loading your private workspace…</p><ErrorMessage error={bootError}/>{bootError&&<Btn onClick={reload}>Try again</Btn>}<Btn onClick={signOut}>Sign out</Btn></div>;

  let view;
  if(page==='overview')view=<Dashboard work={work} runSearch={runSearch} searchTask={searchTask} openLead={viewLead} importCsv={()=>setModal({type:'import'})} openSavedSearch={runSearch}/>;
  if(page==='discover')view=<Discovery work={work} model={model} setModel={setModel} runSearch={runSearch} searchTask={searchTask} result={result} filters={filters} setFilters={setFilters}
    selection={selection} setSelection={setSelection} openLead={viewLead} saveLeads={rows=>save(rows)} exportLeads={exportLeads} saveSearch={()=>setModal({type:'saveSearch'})}/>;
  if(page==='searches')view=<SearchLibrary work={work} onReplay={runSearch} onSnapshot={reopen} onDelete={record=>setModal({type:'deleteSearch',record})}
    onLoad={input=>{setModel({...input,filters:{...baseFilters,...input.filters}});setResult(null);setSelection([]);go('discover');}}/>;
  if(page==='saved')view=<SavedLeads work={work} filters={savedFilters} setFilters={setSavedFilters} selection={savedSelection} setSelection={setSavedSelection}
    openLead={viewLead} openModal={setModal} exportLeads={exportLeads}/>;
  if(page==='pipeline')view=<Pipeline work={work} openLead={viewLead} move={(id,stage)=>changeLead(id,{stage})}/>;
  if(page==='lists')view=<Lists work={work} openModal={setModal} viewList={id=>{setSavedFilters({...baseFilters,list:id});go('saved');}}/>;
  if(page==='followups')view=<Followups work={work} openLead={viewLead} clear={id=>changeLead(id,{followUp:null})}/>;
  if(page==='members')view=<Members users={members} setUsers={setMembers} openModal={setModal}/>;
  if(page==='integrations')view=<Integrations onChange={status=>updateWork('enabled',Object.fromEntries(Object.entries(status.providers).map(([key,v])=>[key,v.connected])))}/>;
  if(page==='settings')view=<SettingsPage user={user} theme={theme} onUser={u=>{onUser(u);notify('Password changed.');}}/>;
  return <><Shell user={user} page={page} work={work} dark={dark} theme={theme} signOut={signOut}>{view}</Shell>
    {lead&&<LeadDetails key={leadKey(lead)} lead={lead} searchId={result?.searchId} user={user} work={work} onClose={close} onSave={(row,picks)=>save([row],picks,true)}
      onUpdate={row=>upsertLeads([row])} onResult={row=>setResult(old=>({...old,leads:old.leads.map(l=>l.fingerprint===row.fingerprint?row:l)}))}
      onQuota={value=>updateWork('quota',value)} notify={notify} onRemove={async()=>{
        await api('/leads/'+lead.id,'DELETE');updateWork('leads',rows=>rows.filter(row=>row.id!==lead.id));setSavedSelection(ids=>ids.filter(id=>id!==lead.id));
        if(result)setResult(old=>({...old,leads:old.leads.map(row=>row.savedId===lead.id?{...row,savedId:null}:row)}));close();notify('Lead removed.');
      }}/>}
    {modal?.type==='paidSearch'&&<Modal title="Run a paid search?" subtitle="This uses one DataForSEO lookup." onClose={close}><div className="stack-form">
      <p className="hint">{modal.input.locations[0]?.term} · {work.catalog.industries.find(x=>x.id===modal.input.industries[0])?.name}{work.quota.paid?.remaining!=null?` · ${work.quota.paid.remaining} left this month`:''}</p>
      <div className="modal-actions"><Btn onClick={close}>Cancel</Btn><Btn className="primary" icon={Search} onClick={()=>{const input=modal.input;close();runSearch(input,true);}}>Run paid search</Btn></div></div></Modal>}
    {modal?.type==='import'&&<Modal title="Import leads" subtitle="Review and map columns before saving." wide onClose={close}><ImportForm onImport={data=>{
      upsertLeads(data.leads);setSavedFilters({...baseFilters});go('saved');close();notify(`${data.added} added · ${data.updated} updated · ${data.skipped} skipped${data.invalid.length?` · ${data.invalid.length} missing names`:''}`);
    }}/></Modal>}
    {modal?.type==='manual'&&<Modal title="Add a lead" subtitle="Save a business manually to your private workspace." onClose={close}><BusinessForm submit="Add lead" onSave={async business=>{
      const data=await api('/leads/manual','POST',business);upsertLeads([data.lead]);viewLead(data.lead);notify(data.kind==='skipped'?'This business is already saved.':'Lead added.');
    }}/></Modal>}
    {modal?.type==='bulk'&&<Modal title="Bulk edit leads" subtitle={`${modal.rows.length} selected`} onClose={close}><Bulk rows={modal.rows} catalog={work.catalog} onSave={async body=>{
      const {leads}=await api('/leads/bulk','POST',body);upsertLeads(leads);setSavedSelection([]);close();notify(`Updated ${leads.length} lead(s).`);
    }}/></Modal>}
    {modal?.type==='saveSearch'&&<Modal title="Save search" subtitle="Keep the locations, industries, and applied filters." onClose={close}><NameForm label="Search name" action="Save search" onSave={async name=>{
      const {search}=await api('/saved-searches','POST',{name,input:{...resultInput,filters}});updateWork('savedSearches',old=>[search,...old]);close();notify('Search saved.');
    }}/></Modal>}
    {modal?.type==='list'&&<Modal title={modal.record?'Rename lead list':'New lead list'} onClose={close}><NameForm initial={modal.record?.name} label="List name" action="Save list" onSave={async name=>{
      const id=modal.record?.id;const {list}=await api('/lists'+(id?'/'+id:''),id?'PATCH':'POST',{name});updateWork('lists',old=>combine(old,[list]));close();notify('List saved.');
    }}/></Modal>}
    {['deleteList','deleteSearch'].includes(modal?.type)&&<Modal title={modal.type==='deleteList'?'Remove lead list?':'Remove saved search?'} onClose={close}><Confirm close={close}
      description={modal.type==='deleteList'? 'The saved leads in this list will stay in your workspace.':'This removes the saved search and its filters.'}
      onAction={async()=>{const id=modal.record.id;const list=modal.type==='deleteList';await api((list?'/lists/':'/saved-searches/')+id,'DELETE');
        updateWork(list?'lists':'savedSearches',old=>old.filter(x=>x.id!==id));if(list){updateWork('leads',old=>old.map(l=>({...l,listIds:l.listIds.filter(x=>x!==id)})));setSavedFilters(old=>old.list===id?{...old,list:''}:old);}
        close();notify(list?'List removed.':'Saved search removed.');}}/></Modal>}
    {modal?.type==='member'&&<Modal title={modal.record?'Manage account':'Create member account'} onClose={close}><MemberForm record={modal.record} onSuccess={accountSaved}
      onReset={record=>setModal({type:'reset',record})}/></Modal>}
    {modal?.type==='reset'&&<Modal title="Reset temporary password" subtitle="Existing sessions will be revoked." onClose={close}><ResetForm record={modal.record} onSuccess={accountSaved}/></Modal>}
    {modal?.type==='credentials'&&<Modal title="Temporary credentials" subtitle="Share these directly with the member." onClose={close}><Credentials record={modal.record} password={modal.password} close={close} notify={notify}/></Modal>}
    <Toasts items={notices} dismiss={dismiss}/></>;
}
createRoot(document.getElementById('root')).render(<App/>);
