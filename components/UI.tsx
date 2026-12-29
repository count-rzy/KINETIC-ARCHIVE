import { useLocale } from "./Locale";
import type { ComponentProps } from "react";
import { ArrowUpRight } from "lucide-react";
import { profile } from "@/data/profile";
import type { Sound } from "./Sound";

export function Brand({ href = "#home" }: { href?: string }) {
  const {t} = useLocale();
  return <a className="brand" href={href} aria-label={t("RZY home")}>
    <svg aria-hidden viewBox="0 0 113 32" fill="currentColor">
      <path d="M0 31 6 1h24q9 0 7 10-1.5 7-10 8l7 12H23L12 13h13q3 0 3-5H14L9.5 31Z"/>
      <path d="M42 1h32l-1 6-21 17h17l-1.5 7H36l1-6 21-17H40.5ZM76 1h10l5 11L101 1h12L94 21l-2 10h-9.5l2.2-11Z"/>
    </svg>
    <i aria-hidden />
  </a>;
}

export function Outside({ children, ...props }: ComponentProps<"a">) {
  return <a {...props} target="_blank" rel="noopener noreferrer">{children}</a>;
}

export function SoundButton({ sound }: { sound: Sound }) {
  const {t} = useLocale();
  return <button className="sound" aria-label={t("Ambient sound")} aria-pressed={sound.playing}
    title={t(sound.playing ? "Mute ambient sound" : "Play ambient sound")} onClick={sound.toggle}>
    <span className="bars" aria-hidden><i/><i/><i/><i/><i/></span>
    <span>{t(sound.failed ? "Unavailable" : sound.playing ? "Sound on" : "Sound off")}</span>
  </button>;
}

export function Footer({ href = "#home" }: { href?: string }) {
  const {t, language} = useLocale();
  return <footer className="shell">
    <Brand href={href}/>
    <span>© {new Date().getFullYear()} {language === "ru" ? "Сурен Айвазян" : profile.name} / RZY</span>
    <Outside href={profile.github}>GitHub <ArrowUpRight size={15}/></Outside>
    <a href={href}>{t("Back to top")} <ArrowUpRight className="up" size={16}/></a>
  </footer>;
}
