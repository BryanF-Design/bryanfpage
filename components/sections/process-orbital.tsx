"use client";

import { useLanguage } from "@/lib/i18n/context";
import { StoryArrow } from "@/components/ui/story-arrow";
import { Plus } from "lucide-react";
import styles from "./profile.module.css";

export function ProcessOrbital() {
  const { locale, t } = useLanguage();
  const { process, about } = t;
  return (
    <section className={styles.workflow} id="proceso" aria-labelledby="workflow-title">
      <div className={styles.method} data-fx="up">
        <span className={styles.kicker}>03 / {process.eyebrow}</span>
        <h2 id="workflow-title">{locale === "es" ? "Así trabajo contigo." : process.title}</h2>
        <p>{process.subtitle}</p>
        <a href="#stack" className={styles.continue}><StoryArrow direction="down" progress={.75} />{t.stack.title}</a>
      </div>
      <div className={styles.steps} data-fx="stagger">
        {process.steps.map((step, index) => (
          <details key={step.title} name="process" open={index === 0}>
            <summary>
              <span>0{index + 1}</span>{step.title}<Plus size={21} aria-hidden />
            </summary>
            <p>{step.content}</p>
          </details>
        ))}
      </div>
      <ul aria-label={about.principlesLabel} className={styles.principles} data-fx="stagger">
        {about.principles.map((key) => (
          <li key={key.title}>
            <h3>{key.title}</h3>
            <p>{key.body}</p>
            <small>{key.detail}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
