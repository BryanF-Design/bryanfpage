"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { StoryArrow } from "@/components/ui/story-arrow";
import { useLanguage } from "@/lib/i18n/context";
import { portfolioCredits } from "@/lib/portfolio-credits";
import { STUDIO_FACTS } from "@/lib/catalog";
import { useStudioYear } from "./studio-year";
import styles from "./profile.module.css";

const intro = {
  es: ["Soy", "Mi historia", "Empecé en el diseño en 2018. Dos años después fundé BryanF Design para trabajar de principio a fin con las personas que me cuentan su idea."],
  en: ["I’m", "My story", "I started in design in 2018. Two years later I founded BryanF Design to work directly with clients from the first conversation to launch."],
  pt: ["Sou", "Minha história", "Comecei no design em 2018. Dois anos depois, fundei a BryanF Design para trabalhar diretamente com meus clientes desde a primeira conversa até o lançamento."],
  de: ["Ich bin", "Mein Weg", "2018 habe ich mit Design angefangen. Zwei Jahre später gründete ich BryanF Design, um vom ersten Gespräch bis zum Launch direkt mit meinen Kunden zu arbeiten."],
  fr: ["Je suis", "Mon parcours", "J’ai débuté dans le design en 2018. Deux ans plus tard, j’ai fondé BryanF Design pour accompagner mes clients du premier échange à la mise en ligne."],
  zh: ["我是", "我的故事", "我在2018年开始从事设计。两年后，我创立了 BryanF Design，从第一次沟通到上线，全程与客户直接合作。"],
  ja: ["こんにちは、", "私の歩み", "2018年にデザインを始め、2年後に BryanF Design を立ち上げました。最初のご相談から公開まで、お客様と直接お仕事をしています。"],
};

export function MeetBryan() {
  const { locale, t } = useLanguage();
  const year = useStudioYear();
  const { about } = t;
  const [lead, story, paragraph] = intro[locale];
  return (
    <>
      <section id="bryan" aria-labelledby="bryan-title" className={styles.hero}>
        <div className={styles.poster}>
          <nav aria-label={t.pages.breadcrumb} className="studio-trail">
            <Link href="/">{t.nav.inicio}</Link>
            <span aria-current="page">{t.pages.conoceme.eyebrow}</span>
          </nav>
          <h1 id="bryan-title" className="hero-in hero-in-up">
            <span className="sr-only">{lead} </span>Bryan <span className={styles.surname}>López</span>
          </h1>
          <p className={styles.dateline} data-studio-year={year}>{STUDIO_FACTS.since} — {year}</p>
          <Image src="/img/brand/bryan-hero.webp" priority width={704} height={1184}
            sizes="(max-width: 760px) 49vw, 30vw" alt="Bryan Fernando López" />
        </div>
        <div className={styles.bio}>
          <span className={styles.location}>
            <MapPin size={16} aria-hidden /> CDMX · {t.world.locations.mexico}
          </span>
          <div>
            <p className={styles.role}>{about.role}</p>
            <p>{paragraph}</p>
          </div>
          <a href="#historia" className={styles.continue}>
            {story} <StoryArrow direction="down" progress={.25} />
          </a>
        </div>
      </section>
      <section id="historia" className={styles.desk} aria-labelledby="story-title">
        <figure data-fx="up" className={styles.photo}>
          <Image src="/img/me/about-photo.png" fill sizes="(max-width: 880px) 90vw, 47vw" alt={about.photoAlt} />
          <figcaption>{about.quote}</figcaption>
        </figure>
        <div data-fx="up" className={styles.article}>
          <span className={styles.kicker}>01 / {about.eyebrow}</span>
          <h2 id="story-title">{locale === "es" ? "Del boceto al código." : about.title}</h2>
          <p>{locale === "es" ? "Me gustan los autos bien hechos y las redes bien armadas. En ambos, lo que más me interesa es cómo encaja una pieza con la siguiente. Con una web me pasa igual." : about.subtitle}</p>
          <p>{locale === "es" ? "En Partum Design participé en el buscador Pantone® de Efficient Plasticolors. Quien necesita encontrar un color entre cientos de opciones puede subir una foto, comparar tres tonos y pedir una cotización por WhatsApp." : about.inspiration}</p>
          {locale !== "es" && <p><strong>{portfolioCredits[locale].credit}</strong></p>}
          <Link className={styles.case} href="/casos#efficientplasticolors-com">
            Efficient Plasticolors <ArrowUpRight size={18} aria-hidden />
          </Link>
        </div>
        <div className={styles.next}>
          <span>{STUDIO_FACTS.projects} {t.nav.proyectos.toLocaleLowerCase(locale)}</span>
          <a className={styles.continue} href="#presencia">{t.world.title} <StoryArrow direction="down" progress={.5} /></a>
        </div>
      </section>
    </>
  );
}
