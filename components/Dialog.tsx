"use client";
import { useLocale } from "./Locale";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";

export function Dialog({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  const {t} = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current!;
    const origin = document.activeElement;
    el.showModal();
    el.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      el.close();
      if (origin instanceof HTMLElement) origin.focus({ preventScroll: true });
    };
  }, []);

  return <dialog ref={dialog} aria-labelledby="dialog-title" data-lenis-prevent
    onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === dialog.current) close(); }}
    onKeyDown={e => {
      if (e.key !== "Tab") return;
      const links = e.currentTarget.querySelectorAll<HTMLElement>("button:enabled, a[href]");
      const first = links[0], last = links[links.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }}>
    <motion.article initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: .24 }}>
      <div className="dialog-head"><span className="mono">{label}</span>
        <button aria-label={t("Close details")} className="round" onClick={close}><X/></button>
      </div>
      {children}
    </motion.article>
  </dialog>;
}
