import { useState } from 'react';
import { ArrowRight,ArrowUpRight,Bookmark,CalendarClock,Check,CloudUpload,Download,Folder,Globe2,LayoutGrid,Plus,Search,SlidersHorizontal,Target,Trash2 } from 'lucide-react';
import { api,csvDownload,date,dateLabel,fmt,isOpen,stageHue } from './lib';
import { Badge,Btn,Empty,ErrorMessage,Go,Heading,IconBtn,PanelTitle,useClock,useTask } from './ui';
import { Business,Results } from './Results';
import { SearchForm } from './Discovery';

export function Dashboard({work,runSearch,searchTask,openLead,importCsv,openSavedSearch}){
  const [quick,setQuick]=useState({locations:[{country:'GB',term:'',radius:0}],industries:['food'],mode:'free',limit:80,filters:{}});
  const now=useClock(),leads=work.leads,due=leads.filter(l=>isOpen(l)&&l.followUp&&+new Date(l.followUp)<=now).length;
  const stats=[
    ['Saved leads',leads.length,Bookmark,'blue','saved'],
    ['Qualified opportunities',leads.filter(x=>x.services.length&&isOpen(x)).length,Target,'violet','pipeline'],
    ['Follow-ups due',due,CalendarClock,'amber','followups'],
    ['Deals won',leads.filter(x=>x.stage==='Won').length,Check,'green','pipeline']
  ];
  return <>
    <Heading title={`Overview`} subtitle={dateLabel()}><Btn icon={CloudUpload} onClick={importCsv}>Import CSV</Btn><a className="btn primary" href="#discover"><Plus size={17}/> New search</a></Heading>
    <section className="hero"><div className="hero-orbits" aria-hidden="true"><i/><i/><i/><i/><i/></div><div className="hero-inner">
      <div className="hero-kicker"><Globe2 size={15}/> Business discovery</div><h2>Find your next client.</h2><p>Search public business sources and turn qualified leads into your next project.</p>
      <SearchForm compact model={quick} setModel={setQuick} catalog={work.catalog} onSearch={runSearch} busy={searchTask.busy}/>
    </div></section>
    <div className="metrics">{stats.map(([label,n,Icon,color,to])=><a className="panel metric" href={'#'+to} key={label}><span className={'metric-icon '+color}><Icon size={18}/></span><ArrowUpRight className="metric-arrow" size={15}/><strong>{fmt.format(n)}</strong><span>{label}</span></a>)}</div>
    <div className="dash-grid">
    <section className="panel"><PanelTitle title="Recently saved" subtitle="Latest additions to your workspace"><Go to="saved">View saved leads</Go></PanelTitle>
      {leads.length?<div className="table-scroll"><table><thead><tr><th>Business</th><th>Location</th><th>Stage</th><th><span className="sr">Open</span></th></tr></thead><tbody>{leads.slice(0,5).map((lead,index)=><tr key={lead.id}>
        <td><Business lead={lead} index={index} onClick={()=>openLead(lead)}/></td><td>{lead.location||'—'}</td><td><Badge tone={stageHue(lead.stage)}>{lead.stage}</Badge></td><td><IconBtn icon={ArrowUpRight} label={'Open '+lead.name} onClick={()=>openLead(lead)}/></td></tr>)}</tbody></table></div>:
        <Empty icon={Bookmark} title="Start your lead list" text="Save businesses from discovery or import a CSV to build your pipeline."><a className="btn" href="#discover">Discover leads <ArrowRight size={15}/></a></Empty>}</section>
    <section className="panel pipeline-summary"><PanelTitle title="Pipeline" subtitle="Lead stages"><Go to="pipeline">Open board</Go></PanelTitle>
      <div className="stage-progress">{work.catalog.stages.map(stage=>{
        const value=leads.filter(lead=>lead.stage===stage).length;
        return <div className={'progress-row '+stageHue(stage)} key={stage}><span>{stage}</span><progress aria-label={stage} value={value} max={Math.max(1,leads.length)}/><strong>{value}</strong></div>;
      })}</div></section>
    </div>
    <section className="panel"><PanelTitle title="Saved searches" subtitle="Return to a market you already explored"><Go to="searches">Manage searches</Go></PanelTitle>
      {work.savedSearches.length?<div className="history-list">{work.savedSearches.slice(0,4).map(s=><div className="history-entry" key={s.id}><span className="metric-icon blue"><Search size={17}/></span><div className="grow"><strong>{s.name}</strong><small>{s.input.locations.map(x=>x.term||x.country).join(', ')}</small></div><Btn icon={Search} onClick={()=>openSavedSearch(s.input)}>Rerun</Btn></div>)}</div>:<p className="padded muted">Saved searches appear here after you save a discovery query.</p>}</section>
  </>;
}

export function SavedLeads({work,filters,setFilters,selection,setSelection,openLead,openModal,exportLeads}){
  return <><Heading title="Saved leads" subtitle="Qualify businesses, build lists, and prepare outreach."><Btn icon={CloudUpload} onClick={()=>openModal({type:'import'})}>Import CSV</Btn>
    <Btn icon={Plus} className="primary" onClick={()=>openModal({type:'manual'})}>Add lead</Btn></Heading>
    <section className="panel"><PanelTitle title="Lead workspace" subtitle={`${work.leads.length} saved businesses`}/>
      {work.leads.length?<Results saved leads={work.leads} filters={filters} setFilters={setFilters} catalog={work.catalog} lists={work.lists} selection={selection} setSelection={setSelection}
          onOpen={openLead} onExport={exportLeads} onBulk={rows=>openModal({type:'bulk',rows})}/>:
        <Empty icon={Bookmark} title="No saved leads yet" text="Use discovery or bring in your existing lead spreadsheet."><a className="btn primary" href="#discover">Discover leads</a></Empty>}</section></>;
}

export function Pipeline({work,openLead,move}){
  const [drag,setDrag]=useState(null);
  return <><Heading title="Pipeline" subtitle="Move leads between stages as conversations progress."/>
    {work.leads.length?<div className="kanban" aria-label="Sales pipeline">{work.catalog.stages.map(stage=>{
      const members=work.leads.filter(x=>x.stage===stage);
      return <section className="kanban-col" key={stage} onDragOver={e=>{if(drag)e.preventDefault();}} onDrop={e=>{e.preventDefault();if(drag){move(drag,stage);setDrag(null);}}}>
        <header><Badge tone={stageHue(stage)}>{stage}</Badge><span>{members.length}</span></header>
        {members.length?members.map((lead,index)=><article key={lead.id} className="panel kanban-card" draggable onDragStart={()=>setDrag(lead.id)} onDragEnd={()=>setDrag(null)}>
          <Business lead={lead} index={index} onClick={()=>openLead(lead)}/><p className="hint">{lead.location||'Location unavailable'}</p>
          <div className="spread"><Badge tone={lead.priority==='High'?'violet':'gray'}>{lead.priority}</Badge>{lead.doNotContact&&<Badge tone="red">Do not contact</Badge>}</div>
          <label><span className="sr">{'Move '+lead.name+' to stage'}</span><select aria-label={'Move '+lead.name+' to stage'} value={stage} onChange={e=>move(lead.id,e.target.value)}>{work.catalog.stages.map(x=><option key={x}>{x}</option>)}</select></label>
        </article>):<div className="kanban-empty">No leads</div>}
      </section>;
    })}</div>:<section className="panel"><Empty icon={LayoutGrid} title="Your pipeline is empty" text="Saved leads appear here in the New stage."/><div className="empty-bottom"><a className="btn primary" href="#discover">Discover leads</a></div></section>}</>;
}

export function Followups({work,openLead,clear}){
  const [filter,setFilter]=useState('all'),now=useClock();
  const list=work.leads.filter(l=>l.followUp&&isOpen(l)).sort((a,b)=>a.followUp.localeCompare(b.followUp));
  const due=l=>+new Date(l.followUp)<=now;
  const shown=list.filter(l=>filter==='all'||(filter==='due')===due(l));
  return <><Heading title="Follow-ups" subtitle="Keep track of upcoming and overdue reminders."/><section className="panel">
    <PanelTitle title="Scheduled reminders" subtitle={`${list.filter(due).length} due · ${list.length-list.filter(due).length} upcoming`}>
      <select aria-label="Filter follow-ups" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All reminders</option><option value="due">Due</option><option value="next">Upcoming</option></select></PanelTitle>
    {shown.length?<div className="history-list">{shown.map((lead,i)=><div className="history-entry" key={lead.id}><div className="grow"><Business lead={lead} onClick={()=>openLead(lead)} index={i}/></div>
      <span className="muted">{date(lead.followUp,true)}</span><Badge tone={due(lead)?'amber':'blue'}>{due(lead)?'Due':'Upcoming'}</Badge>
      <Btn icon={Check} className="compact" onClick={()=>clear(lead.id)}>Mark done</Btn></div>)}</div>:<Empty icon={CalendarClock} title="No reminders to show" text="Set a reminder from a saved lead’s Qualification tab."/>}</section></>;
}

export function Lists({work,openModal,viewList}){
  return <><Heading title="Lead lists" subtitle="Organize your prospects by market, campaign, or service."><Btn icon={Plus} className="primary" onClick={()=>openModal({type:'list'})}>New list</Btn></Heading>
    {work.lists.length?<div className="card-grid">{work.lists.map(x=><article className="panel collection-card" key={x.id}><div className="spread"><span className="metric-icon blue"><Folder size={20}/></span>
      <div className="row-actions"><IconBtn icon={SlidersHorizontal} label={'Rename '+x.name} onClick={()=>openModal({type:'list',record:x})}/><IconBtn icon={Trash2} label={'Remove '+x.name} onClick={()=>openModal({type:'deleteList',record:x})}/></div></div>
      <h2>{x.name}</h2><p>{work.leads.filter(l=>l.listIds.includes(x.id)).length} saved leads</p><Btn icon={ArrowRight} onClick={()=>viewList(x.id)}>View leads</Btn></article>)}</div>:
      <section className="panel"><Empty icon={Folder} title="Create a lead list" text="Assign leads to one or more lists from the qualification panel."><Btn icon={Plus} className="primary" onClick={()=>openModal({type:'list'})}>New list</Btn></Empty></section>}</>;
}

export function ImportForm({onImport}){
  const task=useTask(),[csv,setCsv]=useState(''),[file,setFile]=useState(''),[preview,setPreview]=useState(null),[map,setMap]=useState({}),[mode,setMode]=useState('skip');
  const read=async selected=>{
    if(!selected)return;
    setPreview(null);
    await task.run(async()=>{
      if(selected.size>1_800_000)throw new Error('Choose a CSV smaller than 1.8 MB.');
      const text=await selected.text();
      const result=await api('/import/preview','POST',{csv:text});
      setCsv(text);setFile(selected.name);setPreview(result);setMap(result.mapping);
    });
  };
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{
    const result=await api('/import/commit','POST',{csv,mapping:map,mode});
    onImport(result);
  });}}>
    <label className="upload"><CloudUpload size={26}/><strong>Choose a CSV file</strong><small>{file||'Up to 1,000 business records'}</small><input type="file" accept=".csv,text/csv" onChange={e=>void read(e.target.files?.[0])}/></label>
    <ErrorMessage error={task.error}/>
    {preview&&<><h3>Map columns · {preview.total} rows</h3><div className="import-preview"><table><thead><tr>{preview.headers.map((v,i)=><th key={i}>{v}</th>)}</tr></thead><tbody>{preview.preview.map((cells,i)=><tr key={i}>{cells.map((value,j)=><td key={j}>{value}</td>)}</tr>)}</tbody></table></div>
      <div className="form-grid">{preview.fields.map(field=><label key={field}>{field==='name'?'Business name':field==='contactForm'?'Contact form':field}<select aria-label={'CSV '+field} value={map[field]??-1} onChange={e=>setMap(old=>({...old,[field]:Number(e.target.value)}))}><option value={-1}>Ignore</option>{preview.headers.map((v,i)=><option key={i} value={i}>{v}</option>)}</select></label>)}</div>
      <label>Duplicates<select value={mode} onChange={e=>setMode(e.target.value)}><option value="skip">Skip matching leads</option><option value="update">Update matching business details</option></select></label></>}
    <div className="modal-actions"><Btn icon={Download} onClick={()=>csvDownload([],true)}>Download template</Btn><Btn icon={Check} type="submit" className="primary" busy={task.busy} disabled={!preview||map.name<0}>Import leads</Btn></div>
  </form>;
}
