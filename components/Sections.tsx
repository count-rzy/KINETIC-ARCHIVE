import { useLocale } from "./Locale";
import { ArrowUpRight, Github, FolderGit2, Send } from "lucide-react";
import { local } from "@/lib/site";
import { useRef } from "react";
import { useVisible } from "./timing";
import { PracticeAccordion } from "./CraftMotion";
import { CraftIllustration } from "./CraftIllustration";
import { CraftCircuit } from "./CraftCircuit";
import { profile } from "@/data/profile";
import { projects, type Project, type ProjectId } from "@/data/projects";
import { Field } from "./Lab";
import { Outside } from "./UI";

const practices: { title: string; copy: string; project: ProjectId }[] = [
  {
    title: "Frontend engineering",
    copy: "I start with the smallest usable interaction. In Easy Learn, that means fitting the explanation, the editor and the check button into the same view so a beginner can try one change at a time.",
    project: "easy-learn",
  },
  {
    title: "Backend & data",
    copy: "I decide which state should survive a restart. In Last Train, a Django API keeps the diary and trip history in a local SQLite database so they’re available offline.",
    project: "last-train",
  },
  {
    title: "Creative engineering",
    copy: "I use geometry and light to guide attention. In DEAD SIGNAL, the relay tower gives players a landmark while the forest and fog limit what they can see on the way there.",
    project: "dead-signal",
  },
  {
    title: "AI engineering",
    copy: "I give models the constraints of a task, compare their approaches and review the code myself. For a renderer like this one, I can ask for failure cases, then simulate a lost WebGL context and check the result in a browser.",
    project: "kinetic",
  },
  {
    title: "Quality & security",
    copy: "I turn a requirement into a testable question. For a private chat, can a signed-in user see someone else’s conversation? The server has to enforce membership for both stored history and live events.",
    project: "devchat",
  },
];

export function Craft({ select, reduced }: { select: (item: Project) => void; reduced: boolean }) {
  const {t} = useLocale();
  const section=useRef<HTMLElement>(null);
  const visible=useVisible(section);
  return <section id="craft" ref={section} data-visible={visible} tabIndex={-1} aria-labelledby="craft-title">
    <CraftCircuit reduced={reduced} variant="bus"/>
    <div className="shell split">
      <div className="craft-intro">
        <span className="section-tag mono">{t("03 / Craft")}</span><h2 id="craft-title">{t("How I build")}</h2>
        <div className="craft-visual">
          <CraftCircuit reduced={reduced}/>
          <CraftIllustration reduced={reduced}/>
        </div>
      </div>
      <div className="practices">
        {practices.map(({ title, copy, project }, i) => {
          const item = projects.find(p => p.id === project)!;
          return <PracticeAccordion key={title} index={i} title={t(title)} reduced={reduced}>
            <div><p>{t(copy)}</p>
              <button className="text-link" onClick={() => select(item)} aria-haspopup="dialog">{item.name} <ArrowUpRight size={18}/></button>
            </div>
          </PracticeAccordion>;
        })}
      </div>
    </div>
  </section>;
}

export function LabPreview({ reduced }: { reduced: boolean }) {
  const {t} = useLocale();
  return <section id="lab" tabIndex={-1} aria-labelledby="lab-title">
    <div className="shell split">
      <div>
        <span className="section-tag mono">{t("04 / Lab")}</span>
        <h2 id="lab-title">{t("Motion lab")}</h2>
        <p>{t("Move through the magnetic field with a pointer or the arrow keys. Inside the archive, you can reshape type, play a synth and inspect six procedural prints.")}</p>
        <a className="chip" href={local("/archive/")}>{t("Open Kinetic Archive")} <ArrowUpRight size={18}/></a>
      </div>
      <div className="field-preview">
        <Field reduced={reduced}/>
        <span className="mono">{t("Magnetic field")}</span>
      </div>
    </div>
  </section>;
}

export function Contact() {
  const {t} = useLocale();
  return <section id="contact" tabIndex={-1} aria-labelledby="contact-title">
    <div className="shell">
      <span className="section-tag mono">{t("05 / Contact")}</span>
      <h2 id="contact-title">{t("Let’s talk")}<i aria-hidden/></h2>
      <p>{t("Have a project in mind or a question about the code?")}</p>
      <div className="actions">
        <Outside className="primary" href={profile.telegram}><Send size={17}/> Telegram <ArrowUpRight size={17}/></Outside>
        <Outside className="chip" href={profile.github}><Github size={17}/> GitHub <ArrowUpRight size={17}/></Outside>
        <Outside className="text-link" href={profile.github + "?tab=repositories"}><FolderGit2 size={18}/> {t("Repositories")} <ArrowUpRight size={16}/></Outside>
      </div>
    </div>
  </section>;
}
