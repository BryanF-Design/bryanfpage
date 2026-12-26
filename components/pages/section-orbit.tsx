"use client";

import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { useLanguage } from "@/lib/i18n/context";
import { useReducedMotionPreference } from "@/lib/motion-preference";
import { ProjectRing, type RingControl } from "@/components/three/project-ring";

export function SectionOrbit() {
  const { t } = useLanguage();
  const reduced = useReducedMotionPreference();
  const ring = useRef<RingControl>(null);
  const [active, setActive] = useState(0);
  const links = usePathname() === "/casos" ? [
    ["#indice", t.projects.eyebrow],
    ["#showreel", t.v2.showreel.title],
    ["#casos-de-estudio", t.nav.casos],
  ] : [
    ["#bryan", t.nav.conoceme],
    ["#proceso", t.nav.proceso],
    ["#stack", t.stack.eyebrow],
  ];
  const select = (i: number) => {
    if (active !== i) ring.current?.advance(i > active ? 1 : -1);
    setActive(i);
    ring.current?.tilt((i - 1) * .5, (i - 1) * .5);
  };
  return (
    <nav className="studio-dial-links" aria-label={t.footer.navLabel}>
      <a href={links[active][0]} className="studio-dial-action" aria-label={links[active][1]}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          ring.current?.tilt((event.clientX - box.left) / box.width * 2 - 1, (event.clientY - box.top) / box.height * 2 - 1);
        }}
        onPointerLeave={() => ring.current?.tilt(0, 0)}>
        <ProjectRing ref={ring} enabled={!reduced} />
        <span>0{active + 1}<ArrowDown size={18} aria-hidden /></span>
      </a>
      <div>
        {links.map(([target, label], i) => (
          <a key={target} href={target} data-active={i === active} onPointerEnter={() => select(i)}
            onClick={() => select(i)} onFocus={() => select(i)}>
            <span aria-hidden>0{i + 1}</span>{label}
          </a>
        ))}
      </div>
    </nav>
  );
}
