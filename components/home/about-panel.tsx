"use client";

import Image from "next/image";
import Link from "next/link";

import { Button, ButtonArrow } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/context";

/**
 * Nosotros (id="nosotros"): quién hace el trabajo. La historia completa vive en
 * /conoceme; Lumina trae aquí a quien pregunta "¿Quién es Bryan?".
 */
export function AboutPanel() {
  const { t } = useLanguage();
  const a = t.v2.about;

  return (
    <section id="nosotros" aria-labelledby="nosotros-title" className="panel relative flex flex-col overflow-hidden bg-mint md:min-h-[34rem] md:flex-row">
      <div className="relative z-[1] flex flex-col items-start p-6 sm:p-9 md:w-[56%] md:justify-center lg:p-12">
        <h2 id="nosotros-title" className="display-title max-w-[12ch] text-[clamp(2.4rem,3.9vw,3.6rem)] leading-[0.98]">
          {a.title}
        </h2>
        <p className="mt-5 max-w-[26rem] text-pretty text-lg leading-snug">{a.line}</p>
        <Button asChild size="lg" variant="ink" className="mt-7">
          <Link href="/conoceme">
            {a.cta}
            <ButtonArrow />
          </Link>
        </Button>
      </div>
      <div aria-hidden className="relative h-[20rem] sm:h-[24rem] md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[52%]">
        <span className="slash absolute inset-y-0 left-[34%] w-[46%]" />
        <Image
          src="/img/brand/bryan-cutout.webp"
          alt=""
          width={1122}
          height={1114}
          sizes="(min-width: 768px) 30rem, 90vw"
          className="about__photo"
        />
      </div>
    </section>
  );
}
