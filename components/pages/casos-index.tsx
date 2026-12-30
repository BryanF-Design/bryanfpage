"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, ChevronDown, Film, LayoutGrid, Monitor, Smartphone, X,
} from "lucide-react";
import { CasosStories, galleryImage, stories, type CaseSlug } from "./casos-stories";
import { SHOWREEL_SLUGS, ShowreelToggle, ShowreelVideo } from "./showreel";
import { useLanguage } from "@/lib/i18n/context";
import { LIVE_CASE } from "@/lib/barber-os";
import { cardLoader, heroLoader, thumbLoader } from "@/lib/image-loaders";
import { mobileShot, projects, type Project } from "@/lib/projects";
import { portfolioCredits } from "@/lib/portfolio-credits";
import { participationLinks } from "@/lib/portfolio-directory";
import { projectMedia } from "@/lib/project-media";
import { isReducedMotionRequested } from "@/lib/motion-preference";
import { cn } from "@/lib/utils";
import { concepts, conceptText, conceptCover, ConceptDetail } from "./concepts";
import styles from "./portfolio.module.css";

const copy = {
  es: ["Porta", "folio", "Trabajos", "Videos", "Casos", "Anterior", "Siguiente"],
  en: ["Port", "folio", "Work", "Videos", "Stories", "Previous", "Next"],
  fr: ["Port", "folio", "Projets", "Vidéos", "Études", "Précédent", "Suivant"],
  de: ["Port", "folio", "Projekte", "Videos", "Einblicke", "Zurück", "Weiter"],
  pt: ["Port", "fólio", "Projetos", "Vídeos", "Cases", "Anterior", "Próximo"],
  ja: ["制作", "実績", "一覧", "動画", "事例", "前へ", "次へ"],
  zh: ["设计", "作品", "作品集", "视频", "案例", "上一页", "下一页"],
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
  team?: boolean;
  work?: (typeof concepts)[number];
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
  const credit = portfolioCredits[locale];
  const [beforeCredit, afterCredit] = credit.heading.split("Partum Design");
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
      team: true,
      name: LIVE_CASE.name,
      desc: t.v2.cases.cortmart.done,
      url: "/sistema-para-barberias",
      image: "/img/cv/shots/cortmart.webp",
      types: ["sistemas"],
    };
    const toItem = (p: Project): Item => ({
      id: p.slug,
      team: p.participation === "partum",
      name: p.name,
      desc: t.projects.descs[p.slug] ?? p.desc,
      url: p.url,
      image: galleryImage(p),
      types: [
        "web",
        ...(p.slug === "repissa-vercel-app" ? ["branding" as const] : []),
      ],
      story: stories.find(({ slug }) => p.slug === slug)?.slug,
    });
    const available = projects.filter((p) => p.shots !== false || p.cover);
    const featured = available.filter((p) => p.featured).map(toItem);
    const recent: Item[] = concepts.map((work) => ({
      id: work.id,
      name: work.name,
      desc: conceptText(work.id, locale)[1],
      url: work.url,
      image: conceptCover(work.id),
      types: ["web"],
      work,
    }));
    return [
      ...recent,
      ...featured,
      cort,
      ...stories.filter(({ project }) => !project.featured).map(({ project }) => toItem(project)),
      ...available.filter((p) => !p.featured && !stories.some(({ slug }) => p.slug === slug)).map(toItem),
    ];
  }, [locale, t]);

  const clips = useMemo(() => items.filter((p) => SHOWREEL_SLUGS.has(p.id)), [items]);
  const showingVideos = view === "showreel";
  const showingStories = view === "casos-de-estudio";
  const galleryItems = filterItems(items, filter);
  const independent = galleryItems.filter((item) => !item.team);
  const team = galleryItems.filter((item) => item.team);
  const directory = filter === "all" || filter === "web" ? participationLinks : [];
  const collection = showingVideos ? clips : team;
  const browseItems = showingVideos ? clips : [...independent, ...team];
  const totalFor = (type: Filter) => filterItems(items, type).length +
    (type === "web" || type === "all" ? participationLinks.length : 0);
  const size = showingVideos ? VIDEO_SIZE : GALLERY_SIZE;
  const start = page * size;
  const total = showingStories ? stories.length : collection.length;
  const first = showingStories ? story + 1 : start + 1;
  const last = showingStories ? first : Math.min(start + size, total);
  const current = browseItems.findIndex((item) => item.id === openId);
  const open = browseItems[current];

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
      const matches = filterItems(items, category).filter((entry) => entry.team);
      const nextView = views.find((v) => v.id === hash)?.id;
      setFilter(category);
      setView(item || hash === "participaciones" || hash === "sitios" ? "indice" : selected >= 0 ? "casos-de-estudio" : nextView ?? (type === "motion" ? "showreel" : "indice"));
      setPage(item?.team ? Math.floor(matches.indexOf(item) / GALLERY_SIZE) : 0);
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

  function browse(direction: number) {
    const index = (current + direction + browseItems.length) % browseItems.length;
    const target = browseItems[index];
    if (showingVideos || target.team) setPage(Math.floor(collection.indexOf(target) / size));
    preview(target);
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

  function cards(galleryItems: Item[], own: boolean) {
    const offset = own ? 0 : start;
    return (
      <ul className={cn(
        styles.grid, own && styles.selection,
        galleryItems.length - offset <= 2 && styles.short,
        galleryItems.length - offset === 1 && styles.single,
      )}>
        {galleryItems.map((item, i) => {
          const visible = own || (i >= offset && i < offset + size);
          return (
            <li key={item.id} hidden={!visible} className={cn(i === offset && styles.mainTile)}>
              <button
                id={"proyecto-" + item.id}
                type="button"
                className={cn("case-card", styles.card)}
                aria-haspopup="dialog"
                data-concept={item.work?.id}
                data-team={item.team || undefined}
                onClick={() => preview(item)}
              >
                <span className={styles.media}>
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    loader={i === offset ? heroLoader : cardLoader}
                    sizes={i === offset ? "(min-width: 960px) 44vw, 90vw" : "(min-width: 960px) 25vw, 44vw"}
                    className={styles.art}
                    priority={i === 0 && (own || !independent.length)}
                    fetchPriority={!own && independent.length ? "low" : undefined}
                  />
                  {(item.story || item.id === "cortmart") && <span className={styles.badge}>{c.caseBadge}</span>}
                </span>
                <span className={styles.caption}>
                  <span className={styles.ordinal} aria-hidden data-folio={pad(i + 1)} />
                  <span>
                    <strong>{item.name}</strong>
                    {item.work && <span className={styles.disclosure}>{conceptText(item.work.id, locale)[0]}</span>}
                    {item.team && <span className={styles.disclosure}>Partum Design</span>}
                    {own && !item.work && <span className={styles.disclosure}>{credit.preview}</span>}
                    <span className={styles.description}>{item.desc}</span>
                  </span>
                  <span className={styles.arrow}><ArrowUpRight size={19} aria-hidden /></span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const pager = total > 0 && (
    <div className={cn(styles.pager, showingStories && styles.storyPager)}>
      <span role="status" aria-atomic="true">
        {first === last ? pad(first) : pad(first) + "–" + pad(last)}
        <span> / {pad(total)}</span>
        <i className={styles.range} aria-hidden><i style={{ left: ((first - 1) * 100 / total) + "%", width: ((last - first + 1) * 100 / total) + "%" }} /></i>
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
  );

  return (
    <div className={styles.portfolio}>
      <header className={styles.head}>
        <nav className={styles.trail} aria-label={t.pages.breadcrumb}>
          <Link href="/"><ArrowLeft size={16} aria-hidden />{t.nav.inicio}</Link>
          <span aria-current="page">{t.pages.casos.title}</span>
        </nav>
        <div className={styles.cover}>
          <h1 id="page-title" aria-label={title + accent}>
            <span>{title}</span><span>{accent}</span>
          </h1>
          <div className={styles.devices} aria-hidden>
            <svg className={styles.trace} viewBox="0 0 620 340" fill="none" focusable="false">
              <path d="M45 340C45 288 16 139 173 98S509 50 543 244Q552 312 579 340" stroke="currentColor" strokeWidth="2" />
              <path d="M64 340C64 291 31 153 179 113S491 66 524 246Q532 317 552 340"
                stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
            </svg>
            {["nkmohcafe-com", "haften-lyart-vercel-app"].map((slug) => (
              <span key={slug}>
                <Image src={mobileShot(slug)} alt="" width={390} height={845} loader={thumbLoader}
                  sizes="(max-width: 640px) 25vw, 13vw" priority />
              </span>
            ))}
          </div>
        </div>
        <nav className={cn("studio-dial-links", styles.views)} aria-label={t.projects.eyebrow}>
          {views.map(({ id, icon: Icon }, index) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={view === id ? "page" : undefined}
              aria-controls={id}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                changeView(id);
              }}
            >
              <Icon size={18} aria-hidden />
              {viewLabels[index]}
              <sup>{pad([totalFor("all"), clips.length, stories.length][index])}</sup>
            </a>
          ))}
        </nav>
      </header>

      <div className={styles.toolbar} ref={toolbar}>
        {view === "indice" && (
          <>
            <div role="group" aria-label={c.label} className={styles.filters}>
              {types.map((type) => (
                <button key={type} type="button" aria-pressed={filter === type} onClick={() => choose(type)}>
                  {c[type]} <sup>{totalFor(type)}</sup>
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
        {view !== "indice" && pager}
      </div>

      <section id="indice" aria-label={gallery} hidden={view !== "indice"}>
        {independent.length > 0 && (
          <>
            <div className={styles.sectionHead}>
              <h2>{credit.selected}</h2>
              <a className={styles.jump} href="#participaciones">
                Partum Design <sup>{team.length + directory.length}</sup><ChevronDown aria-hidden size={16} />
              </a>
            </div>
            {cards(independent, true)}
          </>
        )}
        <section id="participaciones" className={styles.participation} aria-labelledby="participaciones-heading">
          <div className={styles.teamHead}>
            <h2 id="participaciones-heading">{beforeCredit}<em>Partum Design</em>{afterCredit}</h2>
            <div>
              <p>{credit.note}</p>
              {directory.length > 0 && (
                <a className={styles.jump} href="#sitios">{credit.more} <sup>{directory.length}</sup><ChevronDown aria-hidden size={16} /></a>
              )}
            </div>
          </div>
          {team.length > GALLERY_SIZE && <div className={styles.turns}><span>{gallery}</span>{pager}</div>}
          {cards(team, false)}
          {directory.length > 0 && (
            <div id="sitios" className={styles.directory}>
              <h3>{credit.more}<span className={styles.byline}>{credit.credit}</span></h3>
              <ul>
                {directory.map(({ name, url }, i) => (
                  <li key={url}>
                    <a href={url} rel="noopener noreferrer" target="_blank">
                      <span aria-hidden>{pad(i + 1)}</span>
                      <strong>{name}</strong>
                      <small>{new URL(url).hostname.endsWith(".vercel.app") ? credit.preview : credit.website}</small>
                      <ArrowUpRight aria-hidden size={20} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </section>

      <section id="showreel" aria-label={video} hidden={!showingVideos}>
        {showingVideos && (
          <ul className={styles.clips}>
            {clips.map((item, i) => {
              const visible = i >= start && i < start + size;
              return (
                <li key={item.id} hidden={!visible}>
                  <button id={"video-" + item.id} type="button" className={styles.card} aria-haspopup="dialog" onClick={() => preview(item)}>
                    <span className={styles.media}>
                      <ShowreelVideo slug={item.id} active={visible && !open} />
                    </span>
                    <span className={styles.caption}>
                      <span className={styles.ordinal} aria-hidden data-folio={pad(i + 1)} />
                      <span><strong>{item.name}</strong><span className={styles.disclosure}>{item.team ? credit.credit : credit.preview}</span></span>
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
      {open && (
        <CasoModal
          item={open} close={close} onStory={readStory}
          index={current} total={browseItems.length} browse={browse}
          source={showingVideos ? "video-" : "proyecto-"}
        />
      )}
    </div>
  );
}

const viewLabels = {
  es: ["Captura", "Archivo registrado", "Portada registrada", "Vista web", "Móvil"],
  en: ["Screenshot", "Archive recorded", "Cover recorded", "Web view", "Mobile"],
  pt: ["Captura", "Arquivo registrado", "Capa registrada", "Site", "Celular"],
  fr: ["Capture", "Archive enregistrée", "Couverture enregistrée", "Site", "Mobile"],
  de: ["Aufnahme", "Archivstand", "Titelbild gespeichert", "Webansicht", "Mobil"],
  ja: ["画面キャプチャ", "保存日", "表紙の保存日", "ウェブ", "モバイル"],
  zh: ["截图", "存档日期", "封面存档日期", "网页版", "移动版"],
} as const;

function ProjectScreen({ item }: { item: Item }) {
  const { locale } = useLanguage();
  const [mobile, changeView] = useState(false);
  const record = projectMedia(item.id);
  const [capture, archive, editorial, web, phone] = viewLabels[locale];
  const day = mobile ? record?.phone : record?.day;
  const kind = record?.kind === "cover" ? editorial : record?.kind === "archive" ? archive : capture;
  const date = day && new Intl.DateTimeFormat(locale, {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(day + "T12:00:00Z"));

  return (
    <figure className={styles.modalMedia} data-project-view={mobile ? "mobile" : "wide"} data-capture={item.id}>
      <div className={styles.captureFrame}>
        <Image src={mobile ? mobileShot(item.id) : item.image} alt={[item.name, kind, mobile ? phone : web].join(" · ")}
          fill loader={mobile ? undefined : heroLoader} unoptimized={mobile} sizes={mobile ? "390px" : "(min-width: 980px) 760px, 96vw"}
          className={styles.art} />
      </div>
      <figcaption>
        {day && <span>{kind} · <time dateTime={day}>{date}</time></span>}
        {record?.phone && (
          <div className={styles.switches}>
            <div role="group" aria-label={item.name}>
              <button type="button" aria-pressed={!mobile} onClick={() => changeView(false)}>
                <Monitor aria-hidden size={16} />{web}
              </button>
              <button type="button" aria-pressed={mobile} onClick={() => changeView(true)}>
                <Smartphone aria-hidden size={16} />{phone}
              </button>
            </div>
          </div>
        )}
      </figcaption>
    </figure>
  );
}

function CasoModal({ item, close, onStory, index, total, browse, source }: {
  index: number;
  total: number;
  browse: (direction: number) => void;
  source: string;
  item: Item;
  close: () => void;
  onStory: (slug: CaseSlug) => void;
}) {
  const { t, locale } = useLanguage();
  const [, , gallery, video, , previous, next] = copy[locale];
  const c = t.v2.casesIndex;
  const dialog = useRef<HTMLDialogElement>(null);
  const withVideo = SHOWREEL_SLUGS.has(item.id);
  const story = item.story;
  // El panel no se desmonta al pasar de una obra a otra. Al cerrar vuelve
  // a la tarjeta actual, incluso si el recorrido cambió de página.
  const origin = useRef("");
  useEffect(() => {
    origin.current = source + item.id;
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [item.id, source]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      const card = document.getElementById(origin.current);
      if (!card || !card.getClientRects().length) return;
      card.focus({ preventScroll: true });
      // Las flechas pueden llevar de un grupo a otro fuera del área visible.
      const bounds = card.getBoundingClientRect();
      if (bounds.bottom < 96 || bounds.top >= window.innerHeight) {
        card.scrollIntoView({ block: "center", behavior: "instant" });
      }
    };
  }, []);

  function dismiss() {
    const panel = dialog.current;
    if (!panel || !panel.animate || isReducedMotionRequested()) return close();
    if (panel.dataset.closing) return;
    panel.dataset.closing = "true";
    panel.animate([{ transform: "translateX(100%)" }], {
      duration: 210, easing: "cubic-bezier(.5,0,.7,.5)", fill: "forwards",
    }).onfinish = () => {
      if (panel.open && panel.isConnected) close();
    };
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="caso-modal-title"
      className={styles.dialog}
      onCancel={(e) => { e.preventDefault(); dismiss(); }}
      onClick={(e) => { if (e.target === e.currentTarget) dismiss(); }}
      onKeyDown={(e) => {
        if (total < 2 || e.altKey || e.metaKey || e.ctrlKey) return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          browse(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className={styles.drawerHead}>
        <button type="button" aria-label={t.beth.close} onClick={dismiss} className={styles.close}>
          <X aria-hidden size={22} />
        </button>
        <span>{source === "video-" ? video : gallery} · {pad(index + 1)} / {pad(total)}</span>
        {total > 1 && (
          <>
            <button type="button" aria-label={previous} onClick={() => browse(-1)}>
              <ArrowLeft size={20} aria-hidden />
            </button>
            <button type="button" aria-label={next} onClick={() => browse(1)}>
              <ArrowRight size={20} aria-hidden />
            </button>
          </>
        )}
      </div>
      <div className={cn(styles.detail, withVideo && styles.withVideo)} data-video={source === "video-"}>
        <h2 id="caso-modal-title" aria-live="polite">
          {item.name}
          {!item.work && <span className={styles.byline}>{item.team ? portfolioCredits[locale].credit : portfolioCredits[locale].preview}</span>}
        </h2>
        {item.work ? <ConceptDetail key={item.id} work={item.work} locale={locale} /> : <>
        <ProjectScreen key={item.id} item={item} />
        <div className={styles.detailBody}>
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
                {new URL(item.url).hostname.endsWith(".vercel.app") ? portfolioCredits[locale].preview : c.visit}<ArrowUpRight size={19} aria-hidden />
              </a>
            )}
          </div>
        </div>
        </>}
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
