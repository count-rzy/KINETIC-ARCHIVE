"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { translate, type Language } from "@/data/locale";

const context = createContext<{language: Language; setLanguage: (language: Language) => void; t: (text: string) => string}>({
  language: "en", setLanguage: () => {}, t: text => text,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState<Language>("en");
  useEffect(() => {
    try { if (localStorage.getItem("rzy:language") === "ru") setState("ru"); } catch {}
    return () => { document.documentElement.lang = "en"; };
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const setLanguage = useCallback((next: Language) => {
    setState(next);
    try { localStorage.setItem("rzy:language", next); } catch {}
  }, []);
  const t = useCallback((text: string) => translate(language, text), [language]);
  return <context.Provider value={{language, setLanguage, t}}>{children}</context.Provider>;
}

export const useLocale = () => useContext(context);

function Flag({ language }: { language: Language }) {
  return <svg viewBox="0 0 28 18" className="language-flag" aria-hidden="true" focusable="false">
    {language === "ru" ? <>
      <path fill="#fff" d="M0 0h28v6H0z"/>
      <path fill="#2555be" d="M0 6h28v6H0z"/>
      <path fill="#df3d42" d="M0 12h28v6H0z"/>
    </> : <>
      <path fill="#fff" d="M0 0h28v18H0z"/>
      {Array.from({length:7},(_,i)=><rect key={i} x="0" y={i*18*2/13} width="28" height={18/13} fill="#bb3145"/>)}
      <path fill="#263b70" d="M0 0h11.5v9.7H0z"/>
      {Array.from({length:9},(_,row)=>Array.from({length:row%2 ? 5 : 6},(_,col)=><circle key={row+"-"+col} cx={.9+col*1.85+(row%2?.93:0)} cy={.6+row*1.06} r=".31" fill="#fff"/>))}
    </>}
  </svg>;
}

export function LanguageSwitch() {
  const { language, setLanguage } = useLocale();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return <div className="language-switch" ref={root}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onKeyDown={e => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); trigger.current?.focus(); } }}>
    <button type="button" ref={trigger} className="language-trigger" aria-expanded={open} aria-controls="locale-options"
      aria-label={language === "ru" ? "Язык: русский. Выбрать язык" : "Language: English. Choose language"}
      onClick={()=>setOpen(v=>!v)}>
      <Flag language={language}/><span className="mono">{language.toUpperCase()}</span><ChevronDown size={12} aria-hidden="true"/>
    </button>
    {open && <div className="language-options" id="locale-options" role="group" aria-label={language === "ru" ? "Выбрать язык" : "Choose language"}>
      {(["ru","en"] as const).map(value=><button type="button" key={value} lang={value} aria-pressed={language===value}
        onClick={()=>{setLanguage(value);setOpen(false);trigger.current?.focus();}}>
        <Flag language={value}/><span>{value==="ru" ? "Русский" : "English"}</span>
        {language===value && <Check size={15} aria-hidden="true"/>}
      </button>)}
    </div>}
  </div>;
}
