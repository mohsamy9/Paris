import { useState } from "react";
import { createPortal } from "react-dom";
import { Bookmark, Copy, Globe, MapPin, Navigation, Share, Star, X } from "lucide-react";
import type { Place } from "../data/types";
import { dietInfo, dietSummary } from "../lib/diet";
import { arrLabel, directionsUrl, distance, formatDistance, priceLabel } from "../lib/utils";

/* ---------- En-tête de fiche ---------- */

export function DetailHeader({ place, onClose }: { place: Place; onClose: () => void }) {
  return (
    <div className="flex items-start gap-3 px-4 pt-4 pb-3">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[24px] leading-[1.1] font-bold tracking-[-0.015em]">
          {place.name}
        </h2>
        <p className="mt-1 text-[14px] text-[var(--ink-2)]">
          {place.cuisine}, {arrLabel(place.arrondissement)}
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer la fiche"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--fill)] text-[var(--ink-2)] hover:bg-[var(--fill-strong)]"
      >
        <X size={17} strokeWidth={2.6} aria-hidden />
      </button>
    </div>
  );
}

/* ---------- Corps de fiche ---------- */

type BodyProps = { place: Place; userLoc: { lat: number; lng: number } | null };

export function DetailBody({ place, userLoc }: BodyProps) {
  const d = dietInfo(place);
  const DietIcon = d.icon;
  const summary = dietSummary(place);
  const [toast, setToast] = useState<string | null>(null);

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

  const action =
    "flex h-[58px] flex-col items-center justify-center gap-1 rounded-xl text-[12px] font-semibold transition-[filter,background-color]";
  const secondary = `${action} bg-[var(--raised)] text-[var(--me)] hover:bg-[var(--fill)]`;

  return (
    <div className="space-y-3 px-4 pb-6">
      {/* Actions */}
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        <a
          href={directionsUrl(place)}
          target="_blank"
          rel="noreferrer"
          className={`${action} bg-[var(--me)] text-white hover:brightness-110`}
        >
          <Navigation size={18} className="fill-current" aria-hidden />
          {userLoc ? formatDistance(distance(userLoc, place)) : "Itinéraire"}
        </a>
        {place.links?.website && (
          <a href={place.links.website} target="_blank" rel="noreferrer" className={secondary}>
            <Globe size={18} aria-hidden />
            Site
          </a>
        )}
        {place.links?.instagram && (
          <a href={place.links.instagram} target="_blank" rel="noreferrer" className={secondary}>
            <InstagramGlyph />
            Instagram
          </a>
        )}
        <button type="button" onClick={share} className={secondary}>
          <Share size={18} aria-hidden />
          Partager
        </button>
      </div>

      {/* Ce qu'on peut manger */}
      <section className="flex gap-3 rounded-xl bg-[var(--raised)] p-3.5" aria-label="Régime">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
          style={{ background: d.cssVar }}
        >
          <DietIcon size={19} strokeWidth={2.3} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold" style={{ color: d.cssVar }}>
            {summary.title}
          </p>
          <p className="mt-0.5 text-[14px] leading-snug text-[var(--ink-2)]">{summary.detail}</p>
        </div>
      </section>

      {/* Notre avis */}
      <section className="rounded-xl bg-[var(--raised)] p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold">Notre avis</h3>
          {place.status === "a-tester" ? (
            <span className="flex items-center gap-1 text-[13px] text-[var(--ink-2)]">
              <Bookmark size={13} className="fill-current" aria-hidden />À tester
            </span>
          ) : place.rating ? (
            <span className="flex items-center gap-0.5" aria-label={`${place.rating} sur 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={14}
                  aria-hidden
                  className={n <= place.rating! ? "fill-[#ff9f0a] text-[#ff9f0a]" : "text-[var(--ink-3)]"}
                />
              ))}
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-2)]">
          {place.review ?? (place.status === "a-tester" ? "Pas encore testé." : "Pas encore d’avis écrit.")}
        </p>
        {place.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {place.tags.map((t) => (
              <li key={t} className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[12px] font-medium">
                {t}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Infos pratiques */}
      <section className="overflow-hidden rounded-xl bg-[var(--raised)]">
        <button
          type="button"
          onClick={copyAddress}
          className="flex w-full items-start gap-3 p-3.5 text-left hover:bg-[var(--fill)]"
        >
          <MapPin size={18} className="mt-0.5 shrink-0 text-[var(--ink-2)]" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-[var(--ink-2)]">Adresse</span>
            <span className="block text-[15px]">{place.address}</span>
          </span>
          <Copy size={16} className="mt-0.5 shrink-0 text-[var(--ink-3)]" aria-label="Copier" />
        </button>
        <div className="ml-[44px] h-px bg-[var(--hairline)]" />
        <div className="flex items-start gap-3 p-3.5">
          <span className="w-[18px] shrink-0 text-center text-[14px] font-bold text-[var(--ink-2)]">€</span>
          <span>
            <span className="block text-[13px] text-[var(--ink-2)]">Budget</span>
            <span className="block text-[15px]">
              {priceLabel(place.price)}
              {place.priceNote && <span className="text-[var(--ink-2)]"> ({place.priceNote})</span>}
            </span>
          </span>
        </div>
      </section>

      {toast &&
        createPortal(
        <div
          role="status"
          className="glass pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-[14px] font-semibold"
        >
          {toast}
        </div>,
          document.body,
        )}
    </div>
  );
}

function InstagramGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}
