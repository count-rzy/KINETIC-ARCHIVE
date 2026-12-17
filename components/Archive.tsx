"use client";
import { useEffect, useState } from "react";
import { local } from "@/lib/site";
import { ArrowLeft } from "lucide-react";
import { MotionConfig } from "framer-motion";
import { ArchiveStage } from "./FourthForm";
import { Brand, Footer, SoundButton } from "./UI";
import { Lab } from "./Lab";
import { useSound } from "./Sound";
import { useMedia } from "./timing";
import { Studies } from "./Studies";

export default function Archive() {
  const sound = useSound();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [modal, setModal] = useState(false);
  useEffect(() => {
    if (!modal) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = prev; };
  }, [modal]);

  return <MotionConfig reducedMotion="user">
    <header><div className="shell topbar archive-header">
      <Brand href={local("/#home")}/>
      <div className="header-actions">
        <SoundButton sound={sound}/>
        <a className="chip" href={local("/#lab")}><ArrowLeft size={17}/> Portfolio</a>
      </div>
    </div></header>
    <main className="archive">
      <section className="hero" id="archive" aria-labelledby="archive-title">
        <div className="shell hero-layout">
          <div className="hero-copy">
            <div className="eyebrow mono"><i/>RZY / Experiments</div>
            <h1 id="archive-title">Kinetic<br/>Archive<i aria-hidden/></h1>
            <div className="actions"><a className="primary" href="#prints">View studies ↓</a>
              <a className="chip" href="#lab">Motion lab</a></div>
          </div>
          <ArchiveStage reduced={reduced} paused={modal}/>
        </div>
      </section>
      <Studies reduced={reduced} onModal={setModal}/>
      <Lab sound={sound} reduced={reduced}/>
    </main>
    <Footer href="#archive"/>
  </MotionConfig>;
}
