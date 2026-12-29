"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Monitor, Smartphone } from "lucide-react";
import type { Locale } from "@/lib/i18n/locales";
import { heroLoader } from "@/lib/image-loaders";
import styles from "./portfolio.module.css";

// Son piezas de diseño independientes. No alimentan clientes, estadísticas, casos de éxito ni vídeos.
export const concepts = [
  { id: "sr-maiz", name: "Sr. Maíz", url: "https://sr-maiz-para-fernando.vercel.app/" },
  { id: "beer-hall", name: "Beer Hall", url: "https://beerhall-concept.vercel.app/" },
] as const;
type Work = (typeof concepts)[number];
type WorkId = Work["id"];

type Text = {
  gift: [string, string, string];
  proposal: [string, string, string];
  view: [string, string, string, string, string];
};
const texts: Record<Locale, Text> = {
  es: {
    gift: ["Proyecto de regalo", "Diseñé una carta digital para la cocina de Fernando. Fue un regalo, sin encargo comercial.", "Ver proyecto de regalo"],
    proposal: ["Concepto / propuesta", "Exploré cómo conectar la cartelera de stand up con el menú de Beer Hall. Es una propuesta de rediseño no contratada. La página no es el sitio oficial.", "Ver propuesta"],
    view: ["Portada", "Menú", "Escritorio", "Móvil", "Ver captura original"],
  },
  en: {
    gift: ["Gift project", "I designed a digital menu for Fernando’s kitchen as a gift, without a commercial commission.", "View gift project"],
    proposal: ["Concept / proposal", "I explored how to connect stand-up listings with the Beer Hall menu. This unofficial redesign proposal was created without a commission.", "View proposal"],
    view: ["Home", "Menu", "Desktop", "Mobile", "View original screenshot"],
  },
  pt: {
    gift: ["Projeto de presente", "Criei um cardápio digital para a cozinha do Fernando. Foi um presente, sem contratação comercial.", "Ver projeto de presente"],
    proposal: ["Conceito / proposta", "Explorei a ligação entre a agenda de stand-up e o cardápio do Beer Hall. A proposta não foi contratada e não é o site oficial.", "Ver proposta"],
    view: ["Início", "Cardápio", "Computador", "Celular", "Ver captura original"],
  },
  fr: {
    gift: ["Projet offert", "J’ai conçu un menu numérique pour la cuisine de Fernando. Ce projet a été offert sans commande commerciale.", "Voir le projet offert"],
    proposal: ["Concept / proposition", "J’ai relié le programme de stand-up à la carte du Beer Hall. Cette proposition de refonte sans commande ne constitue pas le site officiel.", "Voir la proposition"],
    view: ["Accueil", "Menu", "Ordinateur", "Mobile", "Voir la capture originale"],
  },
  de: {
    gift: ["Geschenkprojekt", "Ich habe für Fernandos Küche eine digitale Speisekarte gestaltet. Das war ein Geschenk ohne kommerziellen Auftrag.", "Geschenkprojekt ansehen"],
    proposal: ["Konzept / Vorschlag", "Ich habe das Bühnenprogramm mit der Speisekarte von Beer Hall verbunden. Der Entwurf entstand ohne Auftrag und ist keine offizielle Website.", "Entwurf ansehen"],
    view: ["Startseite", "Speisekarte", "Desktop", "Mobil", "Originalaufnahme ansehen"],
  },
  ja: {
    gift: ["贈り物のプロジェクト", "フェルナンドの料理のためのデジタルメニューを贈り物として制作しました。商業案件ではありません。", "贈り物を見る"],
    proposal: ["コンセプト / 提案", "Beer Hall の公演情報とメニューをつなげる再設計案です。発注された案件ではなく、公式サイトでもありません。", "提案を見る"],
    view: ["トップ", "メニュー", "パソコン", "スマホ", "元の画面を見る"],
  },
  zh: {
    gift: ["赠礼项目", "为费尔南多的厨房设计了一份电子菜单，作为礼物赠送，不属于商业委托。", "查看赠礼项目"],
    proposal: ["概念 / 提案", "探索如何把 Beer Hall 的单口喜剧演出信息与菜单相连。这是未经委托的改版提案，并非官方网站。", "查看提案"],
    view: ["首页", "菜单", "桌面版", "手机版", "查看原始截图"],
  },
};

export function conceptText(id: WorkId, locale: Locale) {
  return id === "sr-maiz" ? texts[locale].gift : texts[locale].proposal;
}

const folder = "/img/conceptos/";
export const conceptCover = (id: WorkId) => folder + id + "-1440-tarjeta.webp";

export function ConceptDetail({ work, locale }: { work: Work; locale: Locale }) {
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" && window.matchMedia("(max-width: 650px)").matches);
  const [home, food, desktop, phone, original] = texts[locale].view;
  const [tag, desc, action] = conceptText(work.id, locale);
  const image = folder + work.id + (menu ? "-menu" : "") + (mobile ? "-390" : "-1440") + ".png";
  const preview = image.replace(/\.png$/, ".webp");
  const destination = work.url + (menu ? "menu/" : "");
  const stamp = new Intl.DateTimeFormat(locale, {
    year: "numeric", month: "short", day: "numeric", timeZone: "America/Mexico_City",
  }).format(new Date("2026-12-29T12:00:00-06:00"));
  return (
    <div className={styles.concept} data-concept={work.id}>
      <strong className={styles.purpose}>{tag}</strong>
      <p>{desc}</p>
      <div className={styles.switches}>
        {work.id === "beer-hall" && <div role="group" aria-label={work.name}>
          <button type="button" aria-pressed={!menu} onClick={() => setMenu(false)}>{home}</button>
          <button type="button" aria-pressed={menu} onClick={() => setMenu(true)}>{food}</button>
        </div>}
        <div role="group" aria-label={original}>
          <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}><Monitor size={16} aria-hidden />{desktop}</button>
          <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}><Smartphone size={16} aria-hidden />{phone}</button>
        </div>
      </div>
      <figure>
        <div className={styles.screen} data-source={work.id}>
          <Image src={preview} fill loader={heroLoader} sizes="(min-width: 800px) 700px, 92vw"
            alt={[work.name, menu ? food : home, mobile ? phone : desktop].join(" · ")} />
        </div>
        <figcaption>
          <a href={image} target="_blank" rel="noopener noreferrer" data-original>
            {original}<ArrowUpRight size={16} aria-hidden />
          </a>
          <time dateTime="2026-12-29">{stamp}</time>
        </figcaption>
      </figure>
      <a href={destination} className={styles.cta} target="_blank" rel="noopener noreferrer nofollow" data-prototype>
        {action}<ArrowUpRight size={19} aria-hidden />
      </a>
    </div>
  );
}
