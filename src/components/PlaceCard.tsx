import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Bookmark, Copy, Globe, MapPin, Navigation, Share, Star } from "lucide-react";
import type { Place } from "../data/types";
import { HalalIcon, cat, cuisineLabel, halalSummary } from "../lib/categories";
import { openIn, type LatLng } from "../lib/geo";
import { distance, formatDistance, priceLabel } from "../lib/utils";
import { BranchSwitcher } from "./BranchSwitcher";

type Props = {
  place: Place;
  /** Toutes les boutiques de l'enseigne, celle-ci comprise */
  branches: Place[];
  me: LatLng | null;
  onSelect: (id: string) => void;
};

const card = "rounded-[18px] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)]";

export function PlaceCard({ place, branches, me, onSelect }: Props) {
  const c = cat(place);
  const halal = halalSummary(place);
  const [toast, setToast] = useState<string | null>(null);
  const m = me ? distance(me, place) : null;

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1800);
  };

  const share = async () => {
    const url = `${location.origin}/?lieu=${place.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: place.name, text: `${place.name}, ${place.address}`, url });
      } catch {
        /* partage annulé */
      }
    } else {
      await navigator.clipboard.writeText(url);
      flash("Lien copié");
    }
  };

  const copyAddress = async () => {
    await navigator.clipboard.writeText(place.address);
    flash("Adresse copiée");
  };

  const toneBg = { gold: "var(--gold-soft)", blue: "var(--azzurro-soft)", muted: "var(--fill)" }[halal.tone];
  const toneIcon = { gold: "var(--gold)", blue: "var(--azzurro)", muted: "var(--ink-3)" }[halal.tone];

  return (
    <div className="space-y-3 px-4 pb-5">
      {branches.length > 1 && <BranchSwitcher place={place} branches={branches} onSelect={onSelect} />}

      {/* Halal */}
      <section className="flex gap-3 rounded-[18px] p-3.5" style={{ background: toneBg }} aria-label="Halal">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-[13px]"
          style={{ background: toneIcon, color: halal.tone === "gold" ? "var(--nero)" : "white" }}
        >
          <HalalIcon size={21} strokeWidth={2.4} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15.5px] font-extrabold" style={{ color: halal.tone === "gold" ? "var(--gold-text)" : halal.tone === "blue" ? "var(--azzurro-text)" : "var(--ink)" }}>
            {halal.title}
          </p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-[var(--ink-2)]">{halal.detail}</p>
        </div>
      </section>

      {/* Y aller */}
      <section className={card} aria-label="Y aller">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em]">Y aller</h3>
          {m !== null && (
            <span className="flex items-center gap-1 text-[13px] font-semibold text-[var(--ink-2)]">
              <Navigation size={13} aria-hidden />à {formatDistance(m)} de toi
            </span>
          )}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {openIn(place).map((app) => (
            <a
              key={app.id}
              href={app.href}
              target="_blank"
              rel="noreferrer"
              className={`flex h-11 items-center justify-between rounded-xl px-3 text-[14px] font-bold transition-[filter,background-color] ${
                app.id === "google" ? "bg-[var(--azzurro)] text-white hover:brightness-110" : "bg-[var(--fill)] text-[var(--ink)] hover:bg-[var(--fill-strong)]"
              }`}
            >
              {app.label}
              <ArrowUpRight size={16} strokeWidth={2.4} aria-hidden />
            </a>
          ))}
        </div>
        <button
          type="button"
          onClick={copyAddress}
          className="mt-2.5 flex w-full items-start gap-2.5 border-t border-[var(--hairline)] pt-2.5 text-left"
        >
          <MapPin size={17} className="mt-0.5 shrink-0 text-[var(--azzurro-text)]" aria-hidden />
          <span className="min-w-0 flex-1 text-[14.5px]">{place.address}</span>
          <span className="flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-[var(--azzurro-text)]">
            <Copy size={14} aria-hidden />
            Copier
          </span>
        </button>
      </section>

      {/* Notre avis */}
      <section className={card}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em]">Notre avis</h3>
          {place.status === "a-tester" ? (
            <span className="flex items-center gap-1 rounded-full bg-[var(--azzurro-soft)] px-2 py-0.5 text-[12px] font-bold text-[var(--azzurro-text)]">
              <Bookmark size={12} className="fill-current" aria-hidden />À tester
            </span>
          ) : place.rating ? (
            <span className="flex items-center gap-0.5" aria-label={`${place.rating} sur 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={15}
                  aria-hidden
                  className={n <= place.rating! ? "fill-[var(--gold)] text-[var(--gold)]" : "text-[var(--ink-3)]"}
                />
              ))}
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
          {place.review ?? (place.status === "a-tester" ? `On veut tester : ${place.specialty.toLowerCase()}.` : "Pas encore d’avis écrit.")}
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          <li className="rounded-full px-2.5 py-1 text-[12px] font-bold text-white" style={{ background: c.color }}>
            {c.short}
          </li>
          <li className="rounded-full bg-[var(--azzurro-soft)] px-2.5 py-1 text-[12px] font-bold text-[var(--azzurro-text)]">
            {cuisineLabel(place)}
          </li>
          <li className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[12px] font-bold">
            {priceLabel(place.price)}
            {place.priceNote && <span className="font-medium text-[var(--ink-2)]">, {place.priceNote.toLowerCase()}</span>}
          </li>
          {place.tags.map((t) => (
            <li key={t} className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[12px] font-semibold">
              {t}
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2 pt-1">
        {place.links?.website && (
          <a href={place.links.website} target="_blank" rel="noreferrer" className={pill}>
            <Globe size={15} strokeWidth={2.4} aria-hidden />
            Site
          </a>
        )}
        {place.links?.instagram && (
          <a href={place.links.instagram} target="_blank" rel="noreferrer" className={pill}>
            <InstagramGlyph />
            Instagram
          </a>
        )}
        <button type="button" onClick={share} className={pill}>
          <Share size={15} strokeWidth={2.4} aria-hidden />
          Partager
        </button>
      </div>

      {toast &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--contrast)] px-4 py-2 text-[14px] font-bold text-[var(--on-contrast)] shadow-lg"
          >
            {toast}
          </div>,
          document.body,
        )}
    </div>
  );
}

const pill =
  "flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface)] px-3.5 text-[13.5px] font-bold text-[var(--ink)] shadow-[var(--shadow-chip)] hover:bg-[var(--azzurro-soft)]";

function InstagramGlyph() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}
