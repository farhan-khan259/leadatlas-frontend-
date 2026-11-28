import { useState } from 'react';
import { ArrowRight,KeyRound,ShieldCheck } from 'lucide-react';
import { api } from './lib';
import { Brand,Btn,ErrorMessage,useTask } from './ui';
export function PasswordForm({first,onSuccess}){
  const task=useTask(),[form,setForm]=useState({current:'',next:'',confirm:''});
  return <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{
    if(form.next!==form.confirm)throw new Error('The new passwords do not match.');
    const {user}=await api('/password','POST',{current:form.current,next:form.next});onSuccess(user);
  });}}>
    {[['current',first?'Temporary password':'Current password'],['next','New password'],['confirm','Confirm new password']].map(([key,label])=><label key={key}>{label}
      <input type="password" autoComplete={key==='current'?'current-password':'new-password'} value={form[key]} minLength={key==='current'?undefined:12} maxLength="128" required onChange={e=>setForm(old=>({...old,[key]:e.target.value}))}/></label>)}
    <ErrorMessage error={task.error}/><Btn className="primary" icon={KeyRound} type="submit" busy={task.busy}>{first?'Set password and continue':'Change password'}</Btn>
  </form>;
}
export function Auth({user,onSuccess,onSignOut,reason}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState('');
  const task=useTask(),first=user?.mustChange;
  return <main className="auth-layout">
    <aside className="auth-brand"><Brand/><div className="hero-orbits" aria-hidden="true"><i/><i/><i/><i/><i/></div><div className="auth-copy"><h2>Good prospects.<br/>Better conversations.</h2><p>Find businesses worth reaching out to, then manage the work that turns them into clients.</p></div></aside>
    <section className="auth-form"><div className="auth-card"><span className="mobile-brand"><Brand/></span>
      <span className="metric-icon blue"><ShieldCheck size={22}/></span>
      <h1>{first?'Set your password':'Sign in to LeadAtlas'}</h1>
      <p>{first?'Choose a password before opening your private workspace.':'Use the credentials provided by your administrator.'}</p>
      <ErrorMessage error={reason}/>
      {first?<><PasswordForm first onSuccess={onSuccess}/><Btn className="subtle-button" onClick={onSignOut}>Sign out</Btn></>:
        <form className="stack-form" onSubmit={e=>{e.preventDefault();task.run(async()=>{const {user}=await api('/login','POST',{email,password});onSuccess(user);});}}>
          <label>Email address<input type="email" required autoComplete="username" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
          <ErrorMessage error={task.error}/><Btn className="primary auth-submit" type="submit" busy={task.busy}>Sign in <ArrowRight size={17}/></Btn>
        </form>}
    </div></section>
  </main>;
}
