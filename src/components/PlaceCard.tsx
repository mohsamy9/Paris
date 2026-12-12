import { useState } from "react";
import { createPortal } from "react-dom";
import { Bike, Bookmark, Car, Copy, Footprints, Globe, Loader2, LocateFixed, MapPin, Share, Star, TrainFront } from "lucide-react";
import type { Place } from "../data/types";
import { dietInfo, dietSummary } from "../lib/diet";
import { MODES, externalDirections, formatDuration, type Route, type TravelMode } from "../lib/route";
import { formatDistance, priceLabel } from "../lib/utils";

export type RouteStatus = "idle" | "locating" | "loading" | "ready" | "error" | "denied";

type Props = {
  place: Place;
  route: Route | null;
  routeStatus: RouteStatus;
  mode: TravelMode;
  onMode: (m: TravelMode) => void;
  onRequestRoute: () => void;
};

const MODE_ICON = { foot: Footprints, bike: Bike, car: Car };

export function PlaceCard({ place, route, routeStatus, mode, onMode, onRequestRoute }: Props) {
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

  const pill =
    "flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13.5px] font-bold text-[var(--ink)] shadow-[0_2px_8px_-2px_rgb(70_30_70/0.2)] hover:bg-[#fff5f8]";

  return (
    <div className="space-y-3 px-4 pb-5">
      {/* Itinéraire */}
      <section className="rounded-[18px] bg-white p-3 shadow-[0_2px_10px_-4px_rgb(70_30_70/0.2)]" aria-label="Itinéraire">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--fill)] p-1" role="radiogroup" aria-label="Mode de transport">
          {(Object.keys(MODES) as TravelMode[]).map((m) => {
            const Icon = MODE_ICON[m];
            const on = m === mode;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onMode(m)}
                className={`flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-bold transition-colors ${
                  on ? "bg-white text-[var(--accent-ink)] shadow-sm" : "text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon size={15} strokeWidth={2.4} aria-hidden />
                {MODES[m].label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex min-h-[52px] items-center gap-3">
          {routeStatus === "ready" && route ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[28px] leading-none font-extrabold tracking-[-0.03em] text-[var(--accent)]">
                  {formatDuration(route.duration)}
                </p>
                <p className="mt-1 text-[13px] text-[var(--ink-2)]">
                  {formatDistance(route.distance)} {MODES[route.mode].verb} depuis ta position
                </p>
              </div>
              <a
                href={externalDirections(place, mode)}
                target="_blank"
                rel="noreferrer"
                className="flex h-11 items-center rounded-full bg-[var(--accent)] px-4 text-[14px] font-bold text-white shadow-[0_6px_16px_-6px_rgb(240_56_107/0.8)] hover:brightness-105"
              >
                Y aller
              </a>
            </>
          ) : routeStatus === "locating" || routeStatus === "loading" ? (
            <p className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ink-2)]">
              <Loader2 size={18} className="animate-spin" aria-hidden />
              {routeStatus === "locating" ? "On te localise…" : "Calcul de l’itinéraire…"}
            </p>
          ) : (
            <>
              <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--ink-2)]">
                {routeStatus === "denied"
                  ? "Ta position est bloquée. Autorise-la dans les réglages du navigateur, puis réessaie."
                  : routeStatus === "error"
                    ? "L’itinéraire n’a pas pu être calculé. Réessaie dans un instant."
                    : "Trace le chemin depuis là où tu es."}
              </p>
              <button
                type="button"
                onClick={onRequestRoute}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-[14px] font-bold text-white shadow-[0_6px_16px_-6px_rgb(240_56_107/0.8)] hover:brightness-105"
              >
                <LocateFixed size={16} strokeWidth={2.5} aria-hidden />
                {routeStatus === "idle" ? "Ma position" : "Réessayer"}
              </button>
            </>
          )}
        </div>

        <a
          href={externalDirections(place, "transit")}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex items-center gap-1.5 border-t border-[var(--hairline)] pt-2.5 text-[13px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)]"
        >
          <TrainFront size={15} strokeWidth={2.4} aria-hidden />
          En métro ou en bus, ouvrir dans ton appli de cartes
        </a>
      </section>

      {/* Ce qu'on peut manger */}
      <section
        className="flex gap-3 rounded-[18px] p-3.5"
        style={{ background: `color-mix(in srgb, ${d.cssVar} 11%, white)` }}
        aria-label="Régime"
      >
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-[13px] text-white"
          style={{ background: d.cssVar }}
        >
          <DietIcon size={20} strokeWidth={2.4} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15.5px] font-extrabold" style={{ color: `color-mix(in srgb, ${d.cssVar} 80%, black)` }}>
            {summary.title}
          </p>
          <p className="mt-0.5 text-[13.5px] leading-snug text-[var(--ink-2)]">{summary.detail}</p>
        </div>
      </section>

      {/* Notre avis */}
      <section className="rounded-[18px] bg-white p-3.5 shadow-[0_2px_10px_-4px_rgb(70_30_70/0.2)]">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em]">Notre avis</h3>
          {place.status === "a-tester" ? (
            <span className="flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[12px] font-bold text-[var(--accent-ink)]">
              <Bookmark size={12} className="fill-current" aria-hidden />À tester
            </span>
          ) : place.rating ? (
            <span className="flex items-center gap-0.5" aria-label={`${place.rating} sur 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  size={15}
                  aria-hidden
                  className={n <= place.rating! ? "fill-[#ffb020] text-[#ffb020]" : "text-[var(--ink-3)]"}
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
              <li key={t} className="rounded-full bg-[var(--fill)] px-2.5 py-1 text-[12px] font-semibold">
                {t}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Infos pratiques */}
      <section className="overflow-hidden rounded-[18px] bg-white shadow-[0_2px_10px_-4px_rgb(70_30_70/0.2)]">
        <button type="button" onClick={copyAddress} className="flex w-full items-start gap-3 p-3.5 text-left hover:bg-[#fff8fa]">
          <MapPin size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-semibold text-[var(--ink-2)]">Adresse</span>
            <span className="block text-[15px]">{place.address}</span>
          </span>
          <Copy size={16} className="mt-0.5 shrink-0 text-[var(--ink-3)]" aria-label="Copier" />
        </button>
        <div className="ml-[44px] h-px bg-[var(--hairline)]" />
        <div className="flex items-start gap-3 p-3.5">
          <span className="w-[18px] shrink-0 text-center text-[15px] font-extrabold text-[var(--accent)]">€</span>
          <span>
            <span className="block text-[12.5px] font-semibold text-[var(--ink-2)]">Budget</span>
            <span className="block text-[15px]">
              {priceLabel(place.price)}
              {place.priceNote && <span className="text-[var(--ink-2)]"> ({place.priceNote})</span>}
            </span>
          </span>
        </div>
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
            className="glass pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-[14px] font-bold"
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
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}
