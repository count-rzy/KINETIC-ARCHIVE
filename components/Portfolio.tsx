"use client";

import { useState } from "react";
import { MotionConfig } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { profile } from "@/data/profile";
import type { Project } from "@/data/projects";
import { useSound } from "./Sound";
import { useMedia } from "./timing";
import { Hero } from "./Hero";
import { JourneyMap } from "./JourneyMap";
import { Manifesto, useScroll } from "./Motion";
import { Gallery, ProjectDetails } from "./Gallery";
import { Craft, LabPreview, Contact } from "./Sections";
import { Brand, Footer, SoundButton } from "./UI";

export default function Portfolio() {
  const sound = useSound();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const desktop = useMedia("(min-width: 901px) and (hover: hover) and (pointer: fine)");
  const native = !desktop || reduced;
  const [project, select] = useState<Project>();
  const navigate = useScroll(reduced, native, !!project);

  return <MotionConfig reducedMotion="user">
    <a className="skip" href="#work">Skip to projects</a>
    <header>
      <div className="shell topbar">
        <Brand/>
        <JourneyMap/>
        <div className="header-actions">
          <SoundButton sound={sound}/>
          <a className="chip reach" href="#contact">Get in touch <ArrowUpRight size={17}/></a>
        </div>
      </div>
    </header>
    <main aria-label={profile.name + " portfolio"}>
      <Hero reduced={reduced} paused={!!project} sound={sound}/>
      <Manifesto/>
      <Gallery native={native} reduced={reduced} select={select} navigate={navigate}/>
      <Craft select={select}/>
      <LabPreview reduced={reduced}/>
      <Contact/>
    </main>
    <Footer/>
    {project && <ProjectDetails item={project} close={() => select(undefined)}/>}
  </MotionConfig>;
}
