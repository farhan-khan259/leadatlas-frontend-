import { useEffect,useMemo,useState,lazy,Suspense } from 'react';
import { ArrowUpRight,Bookmark,ChevronLeft,ChevronRight,Download,Globe2,LayoutList,Link2,Mail,Map,MapPin,Phone,Search,X,SlidersHorizontal } from 'lucide-react';
import { Badge,Btn,Empty,IconBtn } from './ui';
import { countryName,contactCount,fmt,leadKey,leadMatches,stageHue,validLink } from './lib';
const LeadMap=lazy(()=>import('./Map'));
const limit=12;

export function Business({lead,index=0,onClick}){
  const content=<><span className={'business-icon business-'+index%5}>{lead.name.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()}</span>
    <span className="business-text"><strong>{lead.name}</strong><small>{lead.category||'Business'}{lead.tags?.length?' · '+lead.tags.slice(0,2).join(', '):''}</small></span></>;
  return onClick?<button type="button" className="business link-plain" onClick={onClick}>{content}</button>:<div className="business">{content}</div>;
}

export function Results({leads,filters,setFilters,catalog,lists=[],saved=false,selection,setSelection,onOpen,onSave,onExport,onBulk}){
  const [page,setPage]=useState(1),[view,setView]=useState('table'),[sort,setSort]=useState('');
  const tags=useMemo(()=>[...new Set(leads.flatMap(x=>x.tags||[]))].sort(),[leads]);
  const filtered=useMemo(()=>{
    const records=leads.filter(lead=>leadMatches(lead,filters));
    if(sort==='name')records.sort((a,b)=>a.name.localeCompare(b.name));
    if(sort==='contact')records.sort((a,b)=>contactCount(b)-contactCount(a));
    if(sort==='priority')records.sort((a,b)=>['High','Normal','Low'].indexOf(a.priority)-['High','Normal','Low'].indexOf(b.priority));
    return records;
  },[leads,filters,sort]);
  useEffect(()=>setPage(1),[filters,sort]);
  const count=Math.max(1,Math.ceil(filtered.length/limit)),active=Math.min(count,page);
  const shown=filtered.slice((active-1)*limit,active*limit);
  const set=(field,value)=>setFilters(f=>({...f,[field]:value}));
  const toggle=key=>setSelection(items=>items.includes(key)?items.filter(v=>v!==key):[...items,key]);
  const checked=shown.length>0&&shown.every(lead=>selection.includes(leadKey(lead)));
  const checkedLeads=leads.filter(lead=>selection.includes(leadKey(lead)));
  const savable=checkedLeads.filter(lead=>!lead.savedId);
  function selectPage(){
    const keys=shown.map(leadKey);
    setSelection(items=>checked?items.filter(key=>!keys.includes(key)):[...new Set([...items,...keys])]);
  }
  const options=(field,label,values)=><label className="select-wrap"><span className="sr">{label}</span><select aria-label={label} value={filters[field]||''} onChange={e=>set(field,e.target.value)}>
    <option value="">{label}</option>{values.map(([value,title])=><option value={value} key={value}>{title}</option>)}</select></label>;
  return <>
    <div className="result-filters">
      <label className="input-icon"><Search size={17}/><span className="sr">Filter businesses</span><input type="search" placeholder="Filter businesses" value={filters.search||''} onChange={e=>set('search',e.target.value)}/></label>
      {options('website','Website status',[['listed','Website listed'],['missing','No website listed']])}
      {options('contact','Contact details',[['any','Any contact available'],['none','No contacts listed'],['email','Has email'],['phone','Has phone'],['contactForm','Has contact form'],['social','Has social profile']])}
      {saved?<>{options('stage','All stages',catalog.stages.map(x=>[x,x]))}{options('priority','All priorities',catalog.priorities.map(x=>[x,x]))}{options('list','All lists',lists.map(x=>[x.id,x.name]))}{tags.length>0&&options('tag','All tags',tags.map(x=>[x,x]))}</>:options('saved','Saved status',[['yes','Already saved'],['no','Unsaved leads']])}
      <label className="select-wrap"><span className="sr">Sort results</span><select aria-label="Sort results" value={sort} onChange={e=>setSort(e.target.value)}><option value="">Sort results</option><option value="name">Business name</option><option value="contact">Most contact details</option>{saved&&<option value="priority">Highest priority</option>}</select></label>
    </div>
    <div className="result-tools">
      <div className="segmented" aria-label="Result view"><button aria-pressed={view==='table'} onClick={()=>setView('table')}><LayoutList size={15}/> Table</button>
        <button aria-pressed={view==='map'} onClick={()=>setView('map')}><Map size={15}/> Map</button></div>
      <span className="muted result-total">{fmt.format(filtered.length)} {filtered.length===1?'business':'businesses'}</span>
      {selection.length>0&&<Btn icon={X} className="compact" onClick={()=>setSelection([])}>{selection.length} selected</Btn>}
      <div className="row-actions push">
        {saved&&onBulk&&<Btn icon={SlidersHorizontal} disabled={!checkedLeads.length} onClick={()=>onBulk(checkedLeads)}>Bulk edit</Btn>}
        {!saved&&<Btn icon={Bookmark} className="primary" disabled={!savable.length} onClick={()=>onSave(savable)}>Save selected</Btn>}
        <Btn icon={Download} disabled={!(selection.length?checkedLeads.length:filtered.length)} onClick={()=>onExport(selection.length?checkedLeads:filtered)}>Export CSV</Btn>
      </div>
    </div>
    {!filtered.length?<Empty icon={Search} title="No businesses match" text="Change a filter or search a different area."/>:view==='map'?
      <Suspense fallback={<p className="padded muted">Loading map…</p>}><LeadMap leads={filtered} onOpen={onOpen}/></Suspense>:
      <><div className="table-scroll"><table><thead><tr>
        <th className="check-cell"><input type="checkbox" aria-label="Select this page" checked={checked} onChange={selectPage}/></th>
        <th>Business</th><th>Location</th><th>Website</th><th>{saved?'Pipeline':'Contact options'}</th><th><span className="sr">Actions</span></th></tr></thead>
      <tbody>{shown.map((lead,index)=><tr key={leadKey(lead)}><td className="check-cell"><input type="checkbox" aria-label={'Select '+lead.name} checked={selection.includes(leadKey(lead))} onChange={()=>toggle(leadKey(lead))}/></td>
        <td><Business lead={lead} index={index} onClick={()=>onOpen(lead)}/></td><td><span className="location-cell"><MapPin size={14}/>{[lead.location,countryName(lead.country)].filter(Boolean).filter((v,i,a)=>i===a.indexOf(v)).join(', ')||'—'}</span></td>
        <td>{validLink(lead.website)?<a className="mini-link" href={validLink(lead.website)} target="_blank" rel="noreferrer"><Globe2 size={14}/> {new URL(validLink(lead.website)).hostname.replace(/^www\./,'')}</a>:<Badge tone="amber">No site listed</Badge>}</td>
        <td>{saved?<Badge tone={lead.doNotContact?'red':stageHue(lead.stage)}>{lead.doNotContact?'Do not contact':lead.stage}</Badge>:
          <span className="contact-icons">{lead.phone&&<span title="Business phone"><Phone size={15}/></span>}{lead.email&&<span title="Business email"><Mail size={15}/></span>}{(lead.contactForm||lead.social)&&<span title="Contact link"><Link2 size={15}/></span>}{!(lead.phone||lead.email||lead.contactForm||lead.social)&&<span className="muted">—</span>}</span>}</td>
        <td><span className="row-actions no-wrap">{!saved&&(lead.savedId?<Badge tone="green">Saved</Badge>:<IconBtn icon={Bookmark} label={'Save '+lead.name} onClick={()=>onSave([lead])}/>)}<IconBtn icon={ArrowUpRight} label={'Open '+lead.name} onClick={()=>onOpen(lead)}/></span></td></tr>)}</tbody></table></div>
      <div className="pagination"><span className="muted">Showing {(active-1)*limit+1}–{(active-1)*limit+shown.length} of {filtered.length}</span>
        <div className="row-actions"><IconBtn icon={ChevronLeft} label="Previous page" disabled={active===1} onClick={()=>setPage(active-1)}/><span>{active} / {count}</span><IconBtn icon={ChevronRight} label="Next page" disabled={active===count} onClick={()=>setPage(active+1)}/></div></div></>}
  </>;
}
