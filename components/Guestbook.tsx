"use client";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check } from "lucide-react";
import { badges, type Feed, type Note } from "@/lib/shared";
import { useVisible } from "./timing";

function combined(first:Note[],second:Note[]) {
  return Array.from(new Map([...first,...second].map(n=>[n.id,n])).values());
}

export function Guestbook({initial}:{initial:Feed}) {
  const [feed,setFeed]=useState(initial);
  const [handle,setHandle]=useState(""), [message,setMessage]=useState("");
  const [badgeColor,setBadge]=useState<string>(badges[0]);
  const [pending,setPending]=useState<Note>();
  const [loading,setLoading]=useState(false);
  const [status,setStatus]=useState("");
  const ref=useRef<HTMLElement>(null);
  const visible=useVisible(ref);
  useEffect(()=>{
    if(!visible || pending)return;
    const abort=new AbortController();
    const refresh=async()=>{
      if(document.hidden)return;
      try {
        const res=await fetch("/api/guestbook",{signal:abort.signal});
        if(res.ok) {
          const data:Feed=await res.json();
          setFeed(f=>({entries:combined(data.entries,f.entries),more:f.more}));
        }
      } catch { /* Keep the last successful snapshot while disconnected. */ }
    };
    const id=setInterval(refresh,12000);
    void refresh();
    return ()=>{clearInterval(id);abort.abort();};
  },[visible,pending]);
  async function more(){
    setLoading(true);
    try {
      const res=await fetch("/api/guestbook?before="+feed.entries.at(-1)?.id);
      if(!res.ok)throw new Error();
      const page:Feed=await res.json();
      setFeed(prev=>({entries:combined(prev.entries,page.entries),more:page.more}));
    }catch{setStatus("Could not load earlier notes. Please try again.");}
    finally{setLoading(false);}
  }
  async function submit(e:React.FormEvent) {
    e.preventDefault();
    if(!message.trim() || !handle.trim() || pending)return;
    const input={handle:handle.trim(),message:message.trim(),badgeColor};
    setPending({...input,id:"pending",createdAt:new Date().toISOString()}); setStatus("Sending…");
    try {
      const res=await fetch("/api/guestbook",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
      const data=await res.json();
      if(!res.ok) {setStatus(data.error || "Please try again.");return;}
      setFeed(prev=>({...prev, entries:combined([data],prev.entries)}));setMessage("");setStatus("Mark added.");
    } catch {setStatus("Connection lost. Your draft is still here.");}
    finally{setPending(undefined);}
  }
  return <section id="guestbook" ref={ref} className="shell lower">
    <div className="section-tag mono"><i/> 04 / Guestbook</div>
    <h2>Leave your mark<span className="text-signal">.</span></h2>
    <div className="guest-grid">
      <form onSubmit={submit}>
        <label className="mono" htmlFor="handle">Handle</label>
        <div className="handle"><span>@</span><input id="handle" required value={handle} maxLength={24}
          placeholder="your.name" pattern="[\p{L}\p{M}\p{N}_.\-]+" title="Letters, numbers, dots, underscores or hyphens" onChange={e=>setHandle(e.target.value)}/></div>
        <label htmlFor="message" className="mono">Message <span>{message.length}/180</span></label>
        <textarea id="message" maxLength={180} placeholder="What caught your eye?" required value={message} onChange={e=>setMessage(e.target.value)}/>
        <fieldset><legend className="mono">Badge color</legend>
          <div className="flex gap-3">{badges.map((color,i)=><button type="button" key={color} aria-pressed={badgeColor===color}
            aria-label={["Cyan","Coral","Lilac","Amber","Mint"][i]} style={{background:color}} onClick={()=>setBadge(color)}>
              {badgeColor===color&&<Check size={15} strokeWidth={3}/>}</button>)}</div>
        </fieldset>
        <button className="primary" disabled={!!pending || !message.trim() || !handle.trim()}>Post mark <ArrowUpRight size={19}/></button>
        <div role="status">{status}</div>
      </form>
      <div className="feed">
        {(pending?[pending,...feed.entries]:feed.entries).map((note,i)=>
          <motion.article key={note.id} layout="position" initial={{opacity:0,y:14}} whileInView={{opacity:1,y:0}} viewport={{once:true}}
            transition={{duration:.34,delay:Math.min(i,4)*.045}}>
            <div className="mono"><b style={{color:note.badgeColor}}>@{note.handle}</b>
              <time dateTime={note.createdAt}>{note.id==="pending"?"Sending":new Date(note.createdAt).toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric",timeZone:"UTC"})}</time>
            </div><p>{note.message}</p></motion.article>)}
        {feed.more && <button className="chip" onClick={more} disabled={loading}>{loading?"Loading…":"Earlier notes"}</button>}
      </div>
    </div>
  </section>;
}
