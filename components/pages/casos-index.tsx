"use client";

import { memo, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, X } from "lucide-react";
import { FaWhatsapp } from "@/components/ui/wa-icon";

import { SHOWREEL_SLUGS, ShowreelToggle, ShowreelVideo } from "@/components/pages/showreel";
import { Button, ButtonArrow } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/context";
import { LIVE_CASE } from "@/lib/barber-os";
import { cardLoader, heroLoader } from "@/lib/image-loaders";
import { SPRING } from "@/lib/motion-fx";
import { projectCover, projects, type Project } from "@/lib/projects";
import { cn } from "@/lib/utils";
import styles from "./portfolio.module.css";

const TIPOS = ["web", "branding", "motion", "sistemas"] as const;
type Tipo = (typeof TIPOS)[number];
type Filter = "all" | Tipo;

/** Casos con problema, decisión y resultado escritos (lib/i18n). */
const CASE_SLUGS = ["koi-arquitectura-vercel-app", "efficientplasticolors-com", "element-experiences-com", "nkmohcafe-com"] as const;
type CaseSlug = (typeof CASE_SLUGS)[number];
const isCase = (slug: string): slug is CaseSlug => (CASE_SLUGS as readonly string[]).includes(slug);

/** Categoría de cada proyecto según lo que el propio proyecto dice ser:
 *  todos son sitios web; Repissa es "Marca y sitio web"; HomeFlow es una
 *  plataforma y CortMart usa Barber OS (sistemas). Motion aún no tiene
 *  proyectos publicados: la píldora lo dice en vez de prometer. */
const EXTRA_TIPOS: Record<string, Tipo[]> = {
  "repissa-vercel-app": ["branding"],
  "homeflowoficial-com": ["sistemas"],
};

interface Item {
  id: string;
  name: string;
  desc: string;
  url?: string;
  href?: string;
  image: string;
  tipos: Tipo[];
  caseSlug?: CaseSlug;
  cortmart?: boolean;
}

const PROJECT_HASH = "#proyecto-";
const WA = "https://wa.me/525663012505";

/** #proyecto-<slug> abre la ficha, #<slug> conserva el caso de estudio completo. */
export function CasosIndex() {
  const { t } = useLanguage();
  const c = t.v2.casesIndex;
  const [filter, setFilter] = useState<Filter>("all");
  // La píldora cambia al instante; la retícula se filtra en segundo plano
  // (useDeferredValue): el toque pinta enseguida y el INP queda bajo.
  const listFilter = useDeferredValue(filter);
  const [openId, setOpenId] = useState<string | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);

  const items = useMemo<Item[]>(() => {
    const cort: Item = {
      id: "cortmart",
      name: LIVE_CASE.name,
      desc: t.v2.cases.cortmart.done,
      href: "/sistema-para-barberias",
      image: "/img/cv/shots/cortmart.webp",
      tipos: ["sistemas"],
      cortmart: true,
    };
    const toItem = (p: Project): Item => ({
      id: p.slug,
      name: p.name,
      desc: t.projects.descs[p.slug] ?? p.desc,
      url: p.url,
      image: projectCover(p),
      tipos: ["web", ...(EXTRA_TIPOS[p.slug] ?? [])],
      caseSlug: isCase(p.slug) ? p.slug : undefined,
    });
    const available = projects.filter((p) => p.shots !== false || p.cover);
    const cases = CASE_SLUGS.flatMap((slug) => available.filter((p) => !p.featured && p.slug === slug));
    return [
      ...available.filter((p) => p.featured).map(toItem),
      cort,
      ...cases.map(toItem),
      ...available.filter((p) => !p.featured && !isCase(p.slug)).map(toItem),
    ];
  }, [t]);

  const open = items.find((item) => item.id === openId) ?? null;

  useEffect(() => {
    const read = () => {
      const tipo = new URLSearchParams(window.location.search).get("tipo");
      const hash = window.location.hash;
      const id = hash.startsWith(PROJECT_HASH) ? hash.slice(PROJECT_HASH.length) : null;
      const project = items.find((item) => item.id === id);
      const category = TIPOS.find((value) => value === tipo);
      setFilter(category && (!project || project.tipos.includes(category)) ? category : "all");
      setOpenId(project?.id ?? null);
      lastTrigger.current = project ? document.getElementById(hash.slice(1)) : null;
    };
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", read);
    };
  }, [items]);

  const choose = (f: Filter) => {
    setFilter(f);
    const url = new URL(window.location.href);
    if (f === "all") url.searchParams.delete("tipo");
    else url.searchParams.set("tipo", f);
    window.history.replaceState(window.history.state, "", url.toString());
  };

  const shown = useMemo(
    () => (listFilter === "all" ? items : items.filter((i) => i.tipos.includes(listFilter))),
    [items, listFilter]
  );
  const count = (f: Filter) => (f === "all" ? items.length : items.filter((i) => i.tipos.includes(f)).length);

  const close = useCallback(() => {
    setOpenId(null);
    if (window.location.hash.startsWith(PROJECT_HASH)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    lastTrigger.current?.focus({ preventScroll: true });
  }, []);
  const openItem = useCallback((item: Item, el: HTMLElement) => {
    lastTrigger.current = el;
    window.history.replaceState(window.history.state, "", PROJECT_HASH + item.id);
    startTransition(() => setOpenId(item.id));
  }, []);

  return (
    <section id="indice" aria-label={c.label} className={styles.index}>
      <div className={styles.filters}>
        <div role="group" aria-label={c.label} className="flex min-w-0 flex-wrap gap-2">
          {(["all", ...TIPOS] as Filter[]).map((f) => {
            const active = filter === f;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={active}
                onClick={() => choose(f)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-semibold transition-[background-color,color,transform] duration-200 active:scale-[0.97]",
                  active ? "bg-ink text-white" : "text-ink ring-1 ring-inset ring-ink/20 hover:-translate-y-0.5 hover:ring-ink/50"
                )}
              >
                {c[f]}
                <span className={cn("rounded-full px-2 py-0.5 text-xs tabular-nums", active ? "bg-lime text-ink" : "bg-ink/[.07] text-ink/75")}>{count(f)}</span>
              </button>
            );
          })}
        </div>
        <p className="shrink-0 text-sm font-semibold text-ink/60" aria-live="polite">
          {shown.length} {c.count}
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="panel flex flex-col items-start gap-4 p-6 shadow-soft sm:p-8">
          <p className="max-w-xl text-pretty text-lg text-ink/80">{c.empty}</p>
          <Button asChild size="lg" className="gap-2">
            <a href={`${WA}?text=${encodeURIComponent(`Hola, ¿tienes ejemplos de ${c[filter as Tipo]}?`)}`} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp aria-hidden className="h-4 w-4" />
              {c.emptyCta}
            </a>
          </Button>
        </div>
      ) : (
        <CasosGrid items={shown} onOpen={openItem} />
      )}

      <CasoModal item={open} onClose={close} />
    </section>
  );
}

/** La retícula, memorizada: abrir o cerrar el modal no la vuelve a pintar.
 *  Cada tarjeta entra con un fundido y escala corta en CSS (sin medir layout). */
const CasosGrid = memo(function CasosGrid({ items, onOpen }: { items: Item[]; onOpen: (item: Item, el: HTMLElement) => void }) {
  const { t } = useLanguage();
  const c = t.v2.casesIndex;
  return (
    <ul className={styles.grid}>
      {items.map((item, i) => (
        <li key={item.id} className="casos-in min-w-0" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
          <button
            type="button"
            id={`proyecto-${item.id}`}
            aria-haspopup="dialog"
            onClick={(e) => onOpen(item, e.currentTarget)}
            className="case-card flex h-full w-full flex-col text-left"
          >
            <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-inner bg-ink/5">
              <Image
                src={item.image}
                alt=""
                fill
                loader={cardLoader}
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
                className="case-card__img object-cover object-top"
              />
              <span aria-hidden className="case-card__shade absolute inset-0 bg-ink/45" />
              <span aria-hidden className="case-card__cta absolute inset-x-0 bottom-4 mx-auto flex w-fit items-center gap-2 rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink">
                {c.open}
                <ArrowRight className="h-4 w-4" />
              </span>
              {(item.caseSlug || item.cortmart) && (
                <span className="absolute left-3 top-3 rounded-full bg-lime px-3 py-1 text-xs font-bold text-ink">{c.caseBadge}</span>
              )}
            </span>
            <span className={styles.caption}>
              <span className={styles.projectName}>{item.name}</span>
              <span className="text-[0.975rem] text-ink/75">{item.desc}</span>
              <span className={styles.tags}>
                {item.tipos.map((tp) => (
                  <span key={tp} className="text-ink/70">{c[tp]}</span>
                ))}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
});

function CasoModal({ item, onClose }: { item: Item | null; onClose: () => void }) {
  const { t } = useLanguage();
  const c = t.v2.casesIndex;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const focusable = closeRef.current?.closest('[role="dialog"]')
        ?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      const controls = Array.from(focusable ?? []).filter((el) => el.getClientRects().length > 0);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (first && last && document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [item, onClose]);

  const story = item?.caseSlug ? t.projects.cases[item.caseSlug] : null;
  const labels = t.projects.caseLabels;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="caso-modal"
          className="case-modal__backdrop fixed inset-0 z-[125] grid place-items-center bg-ink/45 p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="caso-modal-title"
            className={cn(
              "relative flex max-h-[92dvh] w-full min-w-0 max-w-4xl flex-col overflow-y-auto rounded-[1.25rem] bg-canvas p-3 sm:p-4",
              SHOWREEL_SLUGS.has(item.id) && styles.withVideo
            )}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.18 } }}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t.lumina.close}
              className="absolute right-5 top-5 z-[2] grid size-11 place-items-center rounded-full bg-ink text-white shadow-pop transition-transform active:scale-[0.97]"
            >
              <X aria-hidden className="h-5 w-5" />
            </button>
            <div className={styles.modalMedia}>
              <Image src={item.image} alt="" fill loader={heroLoader} sizes="(min-width: 1024px) 56rem, 96vw" className="object-cover object-top" />
            </div>
            <div className="flex min-w-0 flex-col gap-4 px-2 pb-2 pt-5 sm:px-4">
              <h2 id="caso-modal-title" className="font-display text-3xl font-bold leading-none tracking-[-0.02em] text-ink sm:text-5xl">
                {item.name}
              </h2>
              <p className="text-[0.975rem] text-ink/70">{item.desc}</p>
              {story && (
                <dl className="grid gap-4 sm:grid-cols-3">
                  {(["problem", "decision", "result"] as const).map((k) => (
                    <div key={k} className="rounded-card bg-mint p-4">
                      <dt className="text-sm font-bold text-ink">{labels[k]}</dt>
                      <dd className="mt-1 text-[0.9375rem] text-ink/75">{story[k]}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {item.cortmart && (
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {LIVE_CASE.stats.map((s, i) => (
                    <div key={s.label} className="rounded-card bg-ink p-4">
                      <dd className="display-xl text-4xl leading-none text-lime">
                        {s.value}
                        {s.suffix}
                      </dd>
                      <dt className="mt-1 text-sm text-white/70">{t.v2.cases.cortmart.stats[i]}</dt>
                    </div>
                  ))}
                </dl>
              )}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                {item.caseSlug && (
                  <Button asChild size="lg" variant="ink" className="justify-between pl-6 pr-2.5">
                    <a
                      href={`#${item.caseSlug}`}
                      onClick={() => {
                        onClose();
                        window.setTimeout(() => document.getElementById("casos-de-estudio")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
                      }}
                    >
                      {c.fullCase}
                      <ButtonArrow tone="lime" className="-mr-0.5 ml-2" />
                    </a>
                  </Button>
                )}
                {item.href && (
                  <Button asChild size="lg" variant="ink" className="justify-between pl-6 pr-2.5">
                    <Link href={item.href}>
                      {c.fullCase}
                      <ButtonArrow tone="lime" className="-mr-0.5 ml-2" />
                    </Link>
                  </Button>
                )}
                {item.url && (
                  <Button asChild size="lg" variant="ink" className="gap-3 [&>svg]:text-lime">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      {c.visit}
                      <ArrowUpRight aria-hidden className="h-4 w-4" />
                    </a>
                  </Button>
                )}
              </div>
            </div>
            {/* El recorrido en video de la página real (showreel), con la
                misma pausa global de toda la página. */}
            {SHOWREEL_SLUGS.has(item.id) && (
              <div className="hidden flex-col items-center justify-center gap-3 md:col-start-2 md:row-start-1 md:row-end-3 md:flex md:pt-14">
                <div className="w-[11rem] rounded-[1.9rem] bg-ink p-[0.4rem] shadow-float">
                  <div className="relative aspect-[270/585] overflow-hidden rounded-[1.55rem] bg-white">
                    <ShowreelVideo slug={item.id} eager />
                  </div>
                </div>
                <ShowreelToggle />
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
