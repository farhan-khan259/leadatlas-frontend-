import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, CircleAlert, LoaderCircle, X } from 'lucide-react';

export function Brand(){return <span className="brand"><img src="/logo.svg" alt="" width="35" height="35"/><span>Lead<span>Atlas</span></span></span>;}
export function Btn({icon:Icon,children,className='',busy=false,...rest}){
  return <button type="button" className={`btn ${className}`} {...rest} disabled={busy||rest.disabled}>{busy?<LoaderCircle size={17} className="spin"/>:Icon&&<Icon size={17}/>} {children}</button>;
}
export function IconBtn({icon:Icon,label,children,className='',...rest}){return <button type="button" aria-label={label} title={label} className={`icon-btn ${className}`} {...rest}>{Icon&&<Icon size={17}/>} {children}</button>;}
export function Badge({children,tone='gray'}){return <span className={`badge ${tone}`}><i/>{children}</span>;}
export function Heading({title,subtitle,children}){return <header className="page-head"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{children&&<div className="row-actions">{children}</div>}</header>;}
export function Empty({icon:Icon,title,text,children}){return <div className="empty">{Icon&&<span className="empty-icon"><Icon size={25}/></span>}<h3>{title}</h3>{text&&<p>{text}</p>}{children&&<div className="row-actions">{children}</div>}</div>;}
export function PanelTitle({title,subtitle,children}){return <div className="panel-title"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{children&&<div className="row-actions">{children}</div>}</div>;}
export function Toasts({items,dismiss}){return <div className="toasts" aria-live="polite">{items.map(item=><div className={'toast '+(item.error?'error':'')} key={item.id}>{item.error?<CircleAlert size={18}/>:<CheckCircle2 size={18}/>}<span>{item.text}</span><IconBtn icon={X} label="Dismiss notification" onClick={()=>dismiss(item.id)}/></div>)}</div>;}
export function Modal({title,subtitle,children,onClose,wide=false,drawer=false}){
  const ref=useRef(null);
  useEffect(()=>{const node=ref.current;node.showModal();return()=>node.close();},[]);
  return <dialog ref={ref} className={'modal '+(wide?'wide ':'')+(drawer?'drawer':'')} aria-label={title}
    onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}}>
    <div className="modal-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><IconBtn icon={X} label="Close" onClick={onClose}/></div>
    <div className="modal-body">{children}</div>
  </dialog>;
}
export function ErrorMessage({error}){return error?<p className="error-box" role="alert"><CircleAlert size={16}/>{error}</p>:null;}
export function useTask(){
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const run=async task=>{setBusy(true);setError('');try{return await task();}catch(e){setError(e.message);return undefined;}finally{setBusy(false);}};
  return {busy,error,setError,run};
}
export function External({href,children}){return <a className="external" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={14}/></a>;}
export function Go({children,to}){return <a className="text-link" href={'#'+to}>{children}<ArrowRight size={15}/></a>;}

export function useClock(){
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer);},[]);
  return now;
}
