"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Film, LayoutGrid, X,
} from "lucide-react";
import { CasosStories, galleryImage, stories, type CaseSlug } from "./casos-stories";
import { SHOWREEL_SLUGS, ShowreelToggle, ShowreelVideo } from "./showreel";
import { useLanguage } from "@/lib/i18n/context";
import { LIVE_CASE } from "@/lib/barber-os";
import { cardLoader, heroLoader } from "@/lib/image-loaders";
import { projects, type Project } from "@/lib/projects";
import { cn } from "@/lib/utils";
import styles from "./portfolio.module.css";

const copy = {
  es: ["Proyectos", "y casos.", "Galería", "Videos", "Casos", "Anterior", "Siguiente"],
  en: ["Projects", "& stories.", "Gallery", "Videos", "Stories", "Previous", "Next"],
  fr: ["Projets", "et études.", "Galerie", "Vidéos", "Études", "Précédent", "Suivant"],
  de: ["Projekte", "& Einblicke.", "Galerie", "Videos", "Einblicke", "Zurück", "Weiter"],
  pt: ["Projetos", "e cases.", "Galeria", "Vídeos", "Cases", "Anterior", "Próximo"],
  ja: ["制作実績", "と事例", "一覧", "動画", "事例", "前へ", "次へ"],
  zh: ["作品", "与案例", "作品集", "视频", "案例", "上一页", "下一页"],
} as const;

const views = [
  { id: "indice", icon: LayoutGrid },
  { id: "showreel", icon: Film },
  { id: "casos-de-estudio", icon: BookOpen },
] as const;
const types = ["all", "web", "sistemas", "branding"] as const;
type View = (typeof views)[number]["id"];
type Filter = (typeof types)[number];
const GALLERY_SIZE = 5;
const VIDEO_SIZE = 4;
const PROJECT_HASH = "#proyecto-";
const pad = (n: number) => String(n).padStart(2, "0");

interface Item {
  id: string;
  name: string;
  desc: string;
  url: string;
  image: string;
  types: Filter[];
  story?: CaseSlug;
}

function filterItems(items: Item[], filter: Filter) {
  return filter === "all" ? items : items.filter((item) => item.types.includes(filter));
}

function writeUrl(hash: string, filter: Filter, push = false) {
  const url = new URL(window.location.href);
  if (filter === "all") url.searchParams.delete("tipo");
  else url.searchParams.set("tipo", filter);
  url.hash = hash;
  if (push) window.history.pushState(null, "", url);
  else window.history.replaceState(window.history.state, "", url);
}

export function CasosIndex() {
  const { t, locale } = useLanguage();
  const [title, accent, gallery, video, storiesLabel, previous, next] = copy[locale];
  const viewLabels = [gallery, video, storiesLabel];
  const c = t.v2.casesIndex;
  const [view, setView] = useState<View>("indice");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [story, setStory] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const toolbar = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const cort: Item = {
      id: "cortmart",
      name: LIVE_CASE.name,
      desc: t.v2.cases.cortmart.done,
      url: "/sistema-para-barberias",
      image: "/img/cv/shots/cortmart.webp",
      types: ["sistemas"],
    };
    const toItem = (p: Project): Item => ({
      id: p.slug,
      name: p.name,
      desc: t.projects.descs[p.slug] ?? p.desc,
      url: p.url,
      image: galleryImage(p),
      types: [
        "web",
        ...(p.slug === "homeflowoficial-com" ? ["sistemas" as const] : []),
        ...(p.slug === "repissa-vercel-app" ? ["branding" as const] : []),
      ],
      story: stories.find(({ slug }) => p.slug === slug)?.slug,
    });
    const available = projects.filter((p) => p.shots !== false || p.cover);
    return [
      ...available.filter((p) => p.featured).map(toItem),
      cort,
      ...stories.filter(({ project }) => !project.featured).map(({ project }) => toItem(project)),
      ...available.filter((p) => !p.featured && !stories.some(({ slug }) => p.slug === slug)).map(toItem),
    ];
  }, [t]);

  const clips = useMemo(() => items.filter((p) => SHOWREEL_SLUGS.has(p.id)), [items]);
  const showingVideos = view === "showreel";
  const showingStories = view === "casos-de-estudio";
  const galleryItems = filterItems(items, filter);
  const collection = showingVideos ? clips : galleryItems;
  const size = showingVideos ? VIDEO_SIZE : GALLERY_SIZE;
  const start = page * size;
  const total = showingStories ? stories.length : collection.length;
  const first = showingStories ? story + 1 : start + 1;
  const last = showingStories ? first : Math.min(start + size, total);
  const open = collection.find((item) => item.id === openId);

  // Los enlaces compartidos seleccionan también la página que contiene la obra.
  // Los enlaces anteriores ?tipo=motion conducen a la colección de videos.
  useEffect(() => {
    const read = () => {
      const type = new URLSearchParams(window.location.search).get("tipo");
      const hash = window.location.hash.slice(1);
      const slug = window.location.hash.startsWith(PROJECT_HASH)
        ? window.location.hash.slice(PROJECT_HASH.length)
        : null;
      const item = items.find((p) => p.id === slug);
      const selected = stories.findIndex((s) => s.slug === hash);
      const requested = types.find((v) => v === type) ?? "all";
      const category = item && requested !== "all" && !item.types.includes(requested) ? "all" : requested;
      const matches = filterItems(items, category);
      const nextView = views.find((v) => v.id === hash)?.id;
      setFilter(category);
      setView(item ? "indice" : selected >= 0 ? "casos-de-estudio" : nextView ?? (type === "motion" ? "showreel" : "indice"));
      setPage(item ? Math.floor(matches.indexOf(item) / GALLERY_SIZE) : 0);
      setStory(Math.max(0, selected));
      setOpenId(item?.id ?? null);
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, [items]);

  function changeView(id: View) {
    if (id === view) return;
    setView(id);
    setPage(0);
    setStory(0);
    setOpenId(null);
    writeUrl(id, filter, true);
  }

  function choose(value: Filter) {
    setFilter(value);
    setPage(0);
    writeUrl("indice", value);
  }

  function selectStory(index: number) {
    setStory(index);
    writeUrl(stories[index].slug, filter);
  }

  function turn(direction: number) {
    if (showingStories) selectStory(story + direction);
    else setPage(page + direction);
  }

  function preview(item: Item) {
    setOpenId(item.id);
    writeUrl(PROJECT_HASH + item.id, filter);
  }

  const close = useCallback(() => {
    setOpenId(null);
    writeUrl(view, filter);
  }, [view, filter]);

  function readStory(slug: CaseSlug) {
    setView("casos-de-estudio");
    setStory(stories.findIndex((s) => s.slug === slug));
    setOpenId(null);
    writeUrl(slug, filter, true);
    requestAnimationFrame(() => {
      document.getElementById("case-tab-" + slug)?.focus({ preventScroll: true });
      toolbar.current?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <div className={styles.portfolio}>
      <div className={styles.head}>
        <div>
          <nav className={styles.trail} aria-label={t.pages.breadcrumb}>
            <a href="/">{t.nav.inicio}</a>
            <span aria-current="page">{t.projects.eyebrow}</span>
          </nav>
          <h1 id="page-title">{title} <em>{accent}</em></h1>
        </div>
        <nav className={cn("studio-dial-links", styles.views)} aria-label={t.projects.eyebrow}>
          {views.map(({ id, icon: Icon }, index) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={view === id ? "page" : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                changeView(id);
              }}
            >
              <Icon size={17} aria-hidden />
              {viewLabels[index]}
            </a>
          ))}
        </nav>
      </div>

      <div className={styles.toolbar} ref={toolbar}>
        {view === "indice" && (
          <>
            <div role="group" aria-label={c.label} className={styles.filters}>
              {types.map((type) => (
                <button key={type} type="button" aria-pressed={filter === type} onClick={() => choose(type)}>
                  {c[type]} <sup>{filterItems(items, type).length}</sup>
                </button>
              ))}
            </div>
            <label className={styles.select}>
              <select aria-label={c.label} value={filter} onChange={(e) => choose(e.target.value as Filter)}>
                {types.map((type) => <option value={type} key={type}>{c[type]}</option>)}
              </select>
              <ChevronDown aria-hidden size={16} />
            </label>
          </>
        )}
        {showingVideos && <ShowreelToggle />}
        <div
          hidden={!showingStories}
          role="tablist"
          aria-label={t.projects.casesTitle}
          className={styles.tabs}
          onKeyDown={(event) => {
            const i = {
              ArrowRight: (story + 1) % total,
              ArrowLeft: (story + total - 1) % total,
              Home: 0,
              End: total - 1,
            }[event.key];
            if (i === undefined) return;
            event.preventDefault();
            selectStory(i);
            tabs.current[i]?.focus();
          }}
        >
          {stories.map(({ slug, project }, i) => (
            <button
              role="tab"
              type="button"
              key={slug}
              id={"case-tab-" + slug}
              aria-selected={i === story}
              aria-controls={slug}
              ref={(node) => { tabs.current[i] = node; }}
              tabIndex={i === story ? 0 : -1}
              onClick={() => selectStory(i)}
            >
              {project.name}
            </button>
          ))}
        </div>
        <div className={cn(styles.pager, showingStories && styles.storyPager)}>
          <span role="status" aria-atomic="true">
            {first === last ? pad(first) : pad(first) + "–" + pad(last)}
            <span> / {pad(total)}</span>
          </span>
          {total > (showingStories ? 1 : size) && (
            <>
              <button type="button" aria-label={previous} disabled={showingStories ? story === 0 : page === 0} onClick={() => turn(-1)}>
                <ArrowLeft size={21} aria-hidden />
              </button>
              <button type="button" aria-label={next} disabled={showingStories ? story === total - 1 : start + size >= total} onClick={() => turn(1)}>
                <ArrowRight size={21} aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>

      <section id="indice" aria-label={gallery} hidden={view !== "indice"}>
        <ul className={cn(styles.grid, galleryItems.length - start <= 2 && styles.short)}>
          {galleryItems.map((item, i) => {
            const visible = i >= start && i < start + size;
            return (
              <li key={item.id} hidden={!visible} className={cn(i === start && styles.mainTile)}>
                <button
                  id={"proyecto-" + item.id}
                  type="button"
                  className={cn("case-card", styles.card)}
                  aria-haspopup="dialog"
                  onClick={() => preview(item)}
                >
                  <span className={styles.media}>
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      loader={i === start ? heroLoader : cardLoader}
                      sizes={i === start ? "(min-width: 960px) 44vw, 90vw" : "(min-width: 960px) 25vw, 44vw"}
                      className={styles.art}
                      priority={i === 0}
                    />
                    {(item.story || item.id === "cortmart") && <span className={styles.badge}>{c.caseBadge}</span>}
                  </span>
                  <span className={styles.caption}>
                    <span>
                      <strong>{item.name}</strong>
                      <span className={styles.description}>{item.desc}</span>
                    </span>
                    <span className={styles.arrow}><ArrowUpRight size={19} aria-hidden /></span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="showreel" aria-label={video} hidden={!showingVideos}>
        {showingVideos && (
          <ul className={styles.clips}>
            {clips.map((item, i) => {
              const visible = i >= start && i < start + size;
              return (
                <li key={item.id} hidden={!visible}>
                  <button type="button" className={styles.card} aria-haspopup="dialog" onClick={() => preview(item)}>
                    <span className={styles.media}>
                      <ShowreelVideo slug={item.id} active={visible && !open} />
                    </span>
                    <span className={styles.caption}>
                      <strong>{item.name}</strong>
                      <span className={styles.arrow}><ArrowUpRight size={19} aria-hidden /></span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section id="casos-de-estudio" aria-label={t.projects.casesTitle} hidden={!showingStories}>
        <CasosStories current={story} />
      </section>
      {open && <CasoModal item={open} close={close} onStory={readStory} />}
    </div>
  );
}

function CasoModal({ item, close, onStory }: {
  item: Item;
  close: () => void;
  onStory: (slug: CaseSlug) => void;
}) {
  const { t } = useLanguage();
  const c = t.v2.casesIndex;
  const dialog = useRef<HTMLDialogElement>(null);
  const withVideo = SHOWREEL_SLUGS.has(item.id);
  const story = item.story;
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement instanceof HTMLButtonElement
      ? document.activeElement
      : document.getElementById("proyecto-" + item.id);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = previous;
      trigger?.focus({ preventScroll: true });
    };
  }, [item.id]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="caso-modal-title"
      className={styles.dialog}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}
    >
      <button type="button" aria-label={t.lumina.close} onClick={close} className={styles.close}>
        <X aria-hidden size={20} />
      </button>
      <div className={cn(styles.detail, withVideo && styles.withVideo)}>
        <div className={styles.modalMedia}>
          <Image src={item.image} alt="" fill loader={heroLoader} sizes="(min-width: 980px) 760px, 96vw" className={styles.art} />
        </div>
        <div className={styles.detailBody}>
          <h2 id="caso-modal-title">{item.name}</h2>
          <p>{item.desc}</p>
          {item.id === "cortmart" && (
            <dl className={styles.facts}>
              {LIVE_CASE.stats.map((s, i) => (
                <div key={s.label}>
                  <dt>{t.v2.cases.cortmart.stats[i]}</dt>
                  <dd>{s.value}{s.suffix}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className={styles.actions}>
            {story && (
              <a
                className={styles.cta}
                href={"#" + story}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  onStory(story);
                }}
              >
                {c.fullCase}<ArrowRight size={19} aria-hidden />
              </a>
            )}
            {item.id === "cortmart" ? (
              <Link href={item.url} className={styles.cta}>{c.fullCase}<ArrowRight size={19} aria-hidden /></Link>
            ) : (
              <a href={item.url} target="_blank" rel="noopener noreferrer" className={story ? styles.link : styles.cta}>
                {c.visit}<ArrowUpRight size={19} aria-hidden />
              </a>
            )}
          </div>
        </div>
        {withVideo && (
          <div className={styles.preview}>
            <div><ShowreelVideo slug={item.id} /></div>
            <ShowreelToggle />
          </div>
        )}
      </div>
    </dialog>
  );
}
