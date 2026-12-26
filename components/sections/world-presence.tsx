"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Globe2, Hand, Moon, Pause, Play, RotateCcw, Sun } from "lucide-react";

import { PLACES, STATIC_PINS, type GlobeView } from "@/components/three/globe-data";
import { StoryArrow } from "@/components/ui/story-arrow";
import { LazyMount } from "@/components/three/lazy-mount";
import { useLanguage } from "@/lib/i18n/context";
import { useInteractive3dEnabled, useReducedMotionPreference } from "@/lib/motion-preference";
import styles from "./world-presence.module.css";

const GlobeScene = dynamic(() => import("@/components/three/globe-scene").then((module) => module.GlobeScene), {
  ssr: false,
});

const clocks = PLACES.map(({ zone }) => new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone,
}));

function useLocalTimes() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let timer: number;
    function update() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const date = new Date();
      setNow(date);
      timer = window.setTimeout(update, 60_000 - date.getTime() % 60_000);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return clocks.map((clock) => now ? clock.format(now) : "--:--");
}

export function WorldPresence() {
  const { t, locale } = useLanguage();
  const enabled = useInteractive3dEnabled();
  const reduced = useReducedMotionPreference();
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<GlobeView>("overview");
  const [paused, setPaused] = useState(false);
  const pins = useRef<(HTMLButtonElement | null)[]>([]);
  const times = useLocalTimes();
  const current = typeof view === "number" ? PLACES[view] : null;
  const heading = t.world.title.split(" ");
  const accent = heading.length > 1 ? heading.pop() : null;
  const animationLabel = paused ? t.marquee.play : t.marquee.pause;
  const select = (index: number) => setView((prev) => prev === index ? "overview" : index);

  return (
    <section id="presencia" aria-labelledby="presence-title" className={styles.section}>
      <header className={styles.intro} data-fx="up">
        <span className={styles.kicker}>02 / {t.world.eyebrow}</span>
        <h2 id="presence-title">{heading.join(" ")}{accent && <> <em>{accent}</em></>}</h2>
        <p>{t.world.subtitle}</p>
        <Link href="/cv#misiones" className={styles.resume}>
          {t.world.experience} <StoryArrow />
        </Link>
      </header>

      <div className={styles.atlas} id="presence-planet">
        <div className={styles.toolbar}>
          <span aria-live="polite">
            <Globe2 aria-hidden size={17} />
            {current
              ? <>{current.code} · {current.lat.toFixed(2)}° N · {Math.abs(current.lng).toFixed(2)}° {current.lng < 0 ? "W" : "E"}</>
              : <>{PLACES.length} {t.world.countries}</>}
          </span>
          {ready && !reduced && (
            <button type="button" aria-label={animationLabel} title={animationLabel} onClick={() => setPaused(!paused)}>
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
            </button>
          )}
          <button type="button" disabled={view === "overview"} aria-label={t.a11y.reset} title={t.a11y.reset} onClick={() => setView("overview")}>
            <RotateCcw size={17} aria-hidden />
          </button>
        </div>

        <div className={styles.planet}>
          {!ready && (
            <img src="/img/brand/globe.webp" alt="" width={1098} height={1098} loading="lazy" className={styles.poster} />
          )}
          {enabled && (
            <LazyMount className={styles.scene} rootMargin="280px">
              <GlobeScene view={view} paused={paused} pins={pins} onView={setView} onReady={setReady} />
            </LazyMount>
          )}
          {PLACES.map((place, i) => (
            <button
              type="button"
              key={place.code}
              ref={(node) => { pins.current[i] = node; }}
              className={styles.pin}
              data-code={place.code}
              aria-label={t.world.locations[place.key]}
              aria-pressed={view === i}
              style={STATIC_PINS[i]}
              onClick={() => select(i)}
            >
              <span>{place.code}</span>
            </button>
          ))}
        </div>
        <div className={styles.hint}>
          {ready && <><Hand size={15} aria-hidden /> {t.world.dragHint}</>}
        </div>
      </div>

      <div className={styles.ledger} data-fx="up">
        <div className={styles.legend}>
          <span>{t.world.listTitle}</span><span>{t.world.localTime}</span>
        </div>
        <ol>
          {PLACES.map((place, i) => {
            const hour = Number(times[i].slice(0, 2));
            const TimeIcon = hour >= 7 && hour < 19 ? Sun : Moon;
            const city = place.code === "FR" && locale === "es" ? "París" : place.city;
            return (
              <li key={place.code}>
                <button type="button" aria-pressed={view === i} aria-controls="presence-planet" onClick={() => select(i)}>
                  <span className={styles.code}>{place.code}</span>
                  <span className={styles.place}>{t.world.locations[place.key]} <small>{city}</small></span>
                  <span className={styles.time}><TimeIcon aria-hidden size={17} />{times[i]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
