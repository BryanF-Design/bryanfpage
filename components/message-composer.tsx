"use client";

import { useRef, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

import { useLanguage } from "@/lib/i18n/context";
import { EMAIL, WHATSAPP_URL } from "@/lib/site-nav";

/**
 * Redactor de mensaje: junta lo que hace falta para empezar y abre WhatsApp o
 * el correo con el texto listo. No envía ni guarda nada: el mensaje sale
 * cuando la persona lo manda desde su propia app.
 */
export function MessageComposer() {
  const { t } = useLanguage();
  const f = t.pages.contacto.form;
  const [need, setNeed] = useState(0);
  const [detail, setDetail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState(false);
  const [opened, setOpened] = useState<"whatsapp" | "mail" | null>(null);
  const detailRef = useRef<HTMLTextAreaElement>(null);

  function text() {
    return f.message({ need: f.needs[need], detail: detail.trim(), name: name.trim() });
  }

  function open(via: "whatsapp" | "mail") {
    if (!detail.trim()) {
      setError(true);
      detailRef.current?.focus();
      return;
    }
    if (via === "whatsapp") {
      window.open(`${WHATSAPP_URL}?text=${encodeURIComponent(text())}`, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = `${EMAIL.href}?subject=${encodeURIComponent(f.subject(f.needs[need]))}&body=${encodeURIComponent(text())}`;
    }
    setOpened(via);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    open("whatsapp");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <fieldset>
        <legend className="font-semibold">{f.needLabel}</legend>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {f.needs.map((n, i) => (
            <label key={n} className="pick__item">
              <input type="radio" name="need" value={n} checked={need === i} onChange={() => setNeed(i)} className="sr-only" />
              {n}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="contact-detail" className="font-semibold">
          {f.detailLabel}
        </label>
        <p id="contact-detail-help" className="text-muted-foreground">
          {f.detailHelp}
        </p>
        <textarea
          ref={detailRef}
          id="contact-detail"
          rows={4}
          maxLength={900}
          value={detail}
          onChange={(e) => {
            setDetail(e.target.value);
            if (error && e.target.value.trim()) setError(false);
          }}
          aria-invalid={error}
          aria-describedby={error ? "contact-detail-error contact-detail-help" : "contact-detail-help"}
          className="field mt-2.5 resize-y"
        />
        {error && (
          <p id="contact-detail-error" role="alert" className="mt-1.5 font-semibold text-destructive">
            {f.error}
          </p>
        )}
      </div>

      <div className="max-w-[22rem]">
        <label htmlFor="contact-name" className="font-semibold">
          {f.nameLabel}
        </label>
        <input id="contact-name" autoComplete="given-name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="field mt-2.5" />
      </div>

      <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
        <button type="submit" className="btn btn-navy">
          <FaWhatsapp aria-hidden className="h-5 w-5" />
          {f.sendWhatsapp}
        </button>
        <button type="button" onClick={() => open("mail")} className="link">
          <Mail aria-hidden className="h-5 w-5" />
          {f.sendMail}
        </button>
      </div>
      <p role="status" className="min-h-6 text-muted-foreground">
        {opened === "whatsapp" ? f.openedWhatsapp : opened === "mail" ? f.openedMail : f.privacy}
      </p>
    </form>
  );
}
