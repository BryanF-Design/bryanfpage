"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { projects, projectCover } from "@/lib/projects";
import { useLanguage } from "@/lib/i18n/context";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import styles from "./project-strip.module.css";

const controls = {
  es: ["Proyecto anterior", "Siguiente proyecto"],
  en: ["Previous project", "Next project"],
  pt: ["Projeto anterior", "Próximo projeto"],
  de: ["Vorheriges Projekt", "Nächstes Projekt"],
  fr: ["Projet précédent", "Projet suivant"],
  ja: ["前の作品", "次の作品"],
  zh: ["上一个项目", "下一个项目"],
};

export function ProjectStrip() {
  const { locale, t } = useLanguage();
  const reduced = useReducedMotionPreference();
  const list = useRef<HTMLUListElement>(null);
  const [first, setFirst] = useState(0);
  const [last, setLast] = useState(false);
  useEffect(() => {
    const rail = list.current;
    if (!rail) return;
    const update = () => {
      const width = rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left;
      if (!width) return;
      setFirst(Math.round(rail.scrollLeft / width));
      setLast(rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2);
    };
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    rail.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener("scroll", update);
    };
  }, []);
  const go = (step: number) => {
    const rail = list.current;
    const target = rail?.children[first + step] as HTMLElement | undefined;
    if (rail && target) rail.scrollTo({ left: target.offsetLeft, behavior: reduced ? "instant" : "smooth" });
  };
  return (
    <div className={styles.strip}>
      <ul ref={list} aria-label={t.projects.eyebrow} className={styles.rail}>
        {projects.map((p) => (
          <li key={p.slug}>
            <a href={"/casos#proyecto-" + p.slug}>
              <span className={styles.visual}>
                <Image src={projectCover(p)} alt="" fill sizes="(max-width: 680px) 76vw, (max-width: 930px) 44vw, 30vw" />
              </span>
              <span className={styles.caption}>{p.name}<ArrowUpRight size={20} aria-hidden /></span>
            </a>
          </li>
        ))}
      </ul>
      <div className={styles.controls}>
        <span aria-hidden>{String(first + 1).padStart(2, "0")} / {projects.length}</span>
        <div className={styles.track}><div style={{ transform: "scaleX(" + (last ? 1 : (first + 1) / projects.length) + ")" }} /></div>
        <button type="button" disabled={first === 0} aria-label={controls[locale][0]} onClick={() => go(-1)}>
          <ArrowLeft size={20} />
        </button>
        <button type="button" disabled={last} aria-label={controls[locale][1]} onClick={() => go(1)}>
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
