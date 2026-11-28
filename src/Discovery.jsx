import { useState } from 'react';
import { ArrowRight,Bookmark,Check,ChevronDown,Clock3,Database,Globe2,History,MapPin,Plus,Search,SlidersHorizontal,Trash2,X } from 'lucide-react';
import { api,countries,date,fmt } from './lib';
import { Badge,Btn,Empty,ErrorMessage,Heading,IconBtn,PanelTitle } from './ui';
import { Results } from './Results';

export function SearchForm({model,setModel,catalog,enabled,quota,onSearch,busy,compact=false}){
  const [matches,setMatches]=useState({}),[resolving,setResolving]=useState(-1),[resolveError,setResolveError]=useState('');
  const location=(index,patch)=>setModel(value=>({...value,locations:value.locations.map((p,i)=>i===index?{...p,...patch}:p)}));
  const geo=(index,patch)=>{setMatches({});setResolveError('');location(index,{...patch,choice:'',label:''});};
  async function resolve(index){
    setResolving(index);setResolveError('');
    try {
      const {places}=await api('/places','POST',model.locations[index]);
      setMatches({[index]:places});
      if(!places.length)setResolveError('No matching location was found. Try a city name with its state or use a postcode.');
    }catch(error){setResolveError(error.message);}finally{setResolving(-1);}
  }
  const update=(key,value)=>setModel(old=>({...old,[key]:value}));
  const chosen=catalog.industries.filter(x=>model.industries.includes(x.id));
  const showPaid=enabled?.paid && quota?.paid?.limit!==0;
  function selectIndustry(id){
    const set=model.industries;
    if(set.includes(id)) {if(set.length>1)update('industries',set.filter(v=>v!==id));}
    else if(set.length<4)update('industries',[...set,id]);
  }
  return <form className={'search-form '+(compact?'compact-search':'')} onSubmit={e=>{e.preventDefault();onSearch(model);}}>
    {model.locations.map((place,index)=><div className="location-search" key={index}>
      <label>Country<select aria-label={`Country ${index+1}`} value={place.country} onChange={e=>geo(index,{country:e.target.value})}>{countries.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
      <label className="where">City, state or postcode <small>Optional</small><input aria-label={`Location ${index+1}`} placeholder="e.g. Manchester" value={place.term} onChange={e=>geo(index,{term:e.target.value})} maxLength={120}/></label>
      {!compact&&<><label>Radius <small>km</small><input aria-label={`Radius ${index+1}`} type="number" min="0" max="100" value={place.radius||''} placeholder="Area" onChange={e=>location(index,{radius:Number(e.target.value)})}/></label>
        <Btn icon={MapPin} disabled={place.term.trim().length<2} busy={resolving===index} onClick={()=>resolve(index)}>Find location</Btn>
        {model.locations.length>1&&<IconBtn icon={X} label={`Remove location ${index+1}`} onClick={()=>{setMatches({});update('locations',model.locations.filter((_,i)=>i!==index));}}/>}</>}
      {place.label&&<p className="chosen-location"><Check size={14}/> {place.label}</p>}
      {matches[index]?.length>0&&<div className="match-list">{matches[index].map((p,i)=><button type="button" key={p.choice+i} onClick={()=>{location(index,{choice:p.choice,label:p.label});setMatches({});}}><MapPin size={15}/>{p.label} <small>{p.type}</small></button>)}</div>}
    </div>)}
    {resolveError&&<ErrorMessage error={resolveError}/>}
    {!compact&&model.locations.length<4&&<Btn icon={Plus} className="subtle-button" onClick={()=>update('locations',[...model.locations,{country:model.locations[0].country,term:'',radius:0}])}>Add location</Btn>}
    <div className="search-bottom">
      <label className="industry-field"><span>Industries <small>Up to 4</small></span>
        <details className="industry-menu"><summary aria-label="Choose industries"><span>{chosen.length===1?chosen[0].name:`${chosen.length} industries`}</span><ChevronDown size={16}/></summary>
          <div className="industry-options">{catalog.industries.map(x=><label key={x.id}><input type="checkbox" checked={model.industries.includes(x.id)} disabled={model.industries.includes(x.id)?model.industries.length===1:model.industries.length===4} onChange={()=>selectIndustry(x.id)}/>{x.name}</label>)}</div>
        </details></label>
      {!compact&&<label>Result limit<select aria-label="Result limit" value={model.limit} onChange={e=>update('limit',Number(e.target.value))}><option value={40}>40</option><option value={80}>80</option><option value={120}>120</option><option value={180}>180</option></select></label>}
      {!compact&&showPaid&&<label>Data sources<select aria-label="Data sources" value={model.mode} onChange={e=>update('mode',e.target.value)}><option value="free">Free sources</option><option value="paid" disabled={quota?.paid?.remaining===0}>DataForSEO (paid)</option></select></label>}
      <Btn icon={Search} type="submit" className="primary" busy={busy}>{busy?'Searching…':!compact&&model.mode==='paid'?'Review paid search':'Search businesses'}</Btn>
    </div>
    {!compact&&model.mode==='paid'&&<p className="hint">This uses one paid lookup for one resolved location and industry. {quota?.paid?.remaining!=null?`${quota.paid.remaining} left this month.`:''}</p>}
  </form>;
}

function Coverage({result,catalog}){
  const failures=result.reports.filter(x=>['limited','unavailable'].includes(x.state));
  const industry=key=>catalog.industries.find(x=>x.id===key)?.name||key;
  return <details className={'coverage '+(failures.length?'coverage-partial':'')}>
    <summary><Database size={16}/><strong>Source coverage</strong><span>{failures.length?`${failures.length} limited or unavailable`:result.capped?'Result limits applied':'All requested sources responded'}</span><ChevronDown size={15}/></summary>
    <div className="coverage-body">{result.reports.map((r,i)=><div className="coverage-row" key={i}><div><strong>{r.source}</strong><small>{r.area} · {industry(r.industry)}</small></div><Badge tone={r.state==='ok'?'green':r.state==='unavailable'?'red':'amber'}>{r.state==='ok'?'Responded':r.state==='capped'?'Capped':r.state}</Badge><span>{r.count} records{r.available!=null?` / ${fmt.format(r.available)} reported`:''}{r.message?` · ${r.message}`:''}</span></div>)}
      <p className="hint">Counts can overlap by source. Check the individual business listing for its source and contact details.</p></div>
  </details>;
}

export function Discovery({work,model,setModel,runSearch,result,searchTask,filters,setFilters,selection,setSelection,openLead,saveLeads,exportLeads,saveSearch}){
  return <>
    <Heading title="Discover leads" subtitle="Search live business directories and public registers."/>
    <section className="panel search-panel"><PanelTitle title="Business search" subtitle="Find businesses by market and industry."/><div className="search-padding">
      <SearchForm model={model} setModel={setModel} catalog={work.catalog} enabled={work.enabled} quota={work.quota} onSearch={runSearch} busy={searchTask.busy}/></div></section>
    <ErrorMessage error={searchTask.error}/>
    {result?<section className="panel"><PanelTitle title="Search results" subtitle={result.locations.map(p=>p.label).join(' · ')}><Btn icon={Bookmark} onClick={saveSearch}>Save search</Btn></PanelTitle>
      <Coverage result={result} catalog={work.catalog}/>
      {result.leads.length?<Results leads={result.leads} filters={filters} setFilters={setFilters} catalog={work.catalog} selection={selection} setSelection={setSelection}
        onOpen={openLead} onSave={saveLeads} onExport={exportLeads}/>:<Empty icon={Globe2} title="This search returned no records" text="Check source coverage above, then try another industry, a nearby city, or a connected provider."/>}
      <p className="attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap data © contributors · ODbL</a> · Published ODbL extracts by <a href="https://getalistof.com/free-business-lists-csv/" target="_blank" rel="noreferrer">GetAListOf</a></p>
    </section>:<section className="panel"><Empty icon={Search} title={searchTask.busy?'Checking live sources':'Start with a market'} text={searchTask.busy?'LeadAtlas is checking available providers and combining duplicate listings.':'Choose a country, enter a city or postcode, and select the business types you want to explore.'}/></section>}
  </>;
}

export function SearchLibrary({work,onReplay,onSnapshot,onDelete,onLoad}){
  const cards=work.savedSearches;
  const label=input=>input.locations.map(x=>x.term||countries.find(([code])=>code===x.country)?.[1]).join(', ');
  const industry=input=>input.industries.map(v=>work.catalog.industries.find(x=>x.id===v)?.name||v).join(', ');
  return <><Heading title="Saved searches" subtitle="Revisit markets and filters you use regularly."/>
    {cards.length?<div className="card-grid">{cards.map(s=><article className="panel collection-card" key={s.id}><div className="spread"><span className="metric-icon blue"><Bookmark size={19}/></span><IconBtn icon={Trash2} label={'Delete '+s.name} onClick={()=>onDelete(s)}/></div><h2>{s.name}</h2><p>{label(s.input)} · {industry(s.input)}</p>
      <div className="row-actions"><Btn icon={Search} onClick={()=>onReplay(s.input)}>Rerun</Btn><Btn icon={SlidersHorizontal} onClick={()=>onLoad(s.input)}>Use settings</Btn></div></article>)}</div>:
      <section className="panel"><Empty icon={Bookmark} title="No saved searches" text="Run a business search and save its locations, industries, and filters."/><div className="empty-bottom"><a className="btn primary" href="#discover">Discover leads <ArrowRight size={15}/></a></div></section>}
    <section className="panel"><PanelTitle title="Search history" subtitle="Open a recent snapshot or run a fresh search."/>
      {work.history.length?<div className="history-list">{work.history.map(s=><div className="history-entry" key={s.id}><span className="metric-icon blue"><Clock3 size={17}/></span><div className="grow"><strong>{label(s.input)}</strong><small>{industry(s.input)} · {date(s.createdAt,true)}</small></div>
        <Badge tone={s.partial?'amber':'green'}>{s.count} results</Badge><Btn className="compact" icon={History} onClick={()=>onSnapshot(s)}>Open</Btn><Btn className="compact" icon={Search} onClick={()=>onReplay(s.input)}>Rerun</Btn></div>)}</div>:<Empty icon={History} title="No recent searches"/>}</section>
  </>;
}
