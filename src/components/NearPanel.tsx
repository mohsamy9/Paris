import { useEffect, useState } from "react";
import { Hand, Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import type { Place } from "../data/types";
import { searchPlace, type GeoError, type MyPosition, type Suggestion } from "../lib/geo";
import { distance } from "../lib/utils";
import { Row } from "./AddressesPanel";

export type LocState = "idle" | "locating" | "ok" | "error" | "choosing";

type Props = {
  state: LocState;
  error: GeoError | null;
  me: MyPosition | null;
  places: Place[];
  onRetry: () => void;
  onManual: (s: Suggestion) => void;
  onPickOnMap: () => void;
  onChange: () => void;
  onSelect: (id: string) => void;
};

const isIOS = /iPhone|iPad/.test(navigator.userAgent);

const ERROR_TEXT: Record<GeoError, string> = {
  denied: isIOS
    ? "La localisation est bloquée. Sur iPhone : Réglages, Confidentialité, Service de localisation, Safari, puis « Lorsque l’app est active ». Ou indique où tu es juste en dessous."
    : "La localisation est bloquée pour ce site. Clique sur le cadenas à gauche de l’adresse du site pour l’autoriser, ou indique où tu es juste en dessous.",
  unavailable: "Ton appareil ne trouve pas ta position en ce moment. Indique où tu es juste en dessous.",
  timeout: "La localisation a mis trop de temps. Réessaie, ou indique où tu es juste en dessous.",
  unsupported: "Ce navigateur ne donne pas accès à la position. Indique où tu es juste en dessous.",
};

export function NearPanel({ state, error, me, places, onRetry, onManual, onPickOnMap, onChange, onSelect }: Props) {
  if (state === "locating") {
    return (
      <p className="flex items-center gap-2 px-4 pb-6 text-[14px] font-semibold text-[var(--ink-2)]">
        <Loader2 size={18} className="animate-spin" aria-hidden />
        On cherche où tu es…
      </p>
    );
  }

  if (state === "ok" && me) {
    const near = [...places].sort((a, b) => distance(me, a) - distance(me, b)).slice(0, 12);
    return (
      <div className="pb-4">
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl bg-[var(--azzurro-soft)] px-3 py-2 text-[13px]">
          <MapPin size={15} className="shrink-0 text-[var(--azzurro)]" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-semibold text-[var(--azzurro-deep)]">
            {me.source === "gps" ? "Ta position actuelle" : me.label ?? "Point choisi sur la carte"}
          </span>
          <button type="button" onClick={onChange} className="shrink-0 font-bold text-[var(--azzurro)] hover:underline">
            Changer
          </button>
        </div>
        {near.length === 0 ? (
          <p className="px-4 py-4 text-[14px] text-[var(--ink-2)]">Aucune adresse avec ces filtres.</p>
        ) : (
          <ul className="space-y-2 px-3">
            {near.map((p) => (
              <li key={p.id}>
                <Row place={p} me={me} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 pb-5">
      {error && <p className="text-[14px] leading-snug text-[var(--ink-2)]">{ERROR_TEXT[error]}</p>}
      <PlaceSearch onPick={onManual} />
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--azzurro)] text-[14px] font-bold text-white hover:brightness-110"
        >
          <LocateFixed size={16} strokeWidth={2.5} aria-hidden />
          Me localiser
        </button>
        <button
          type="button"
          onClick={onPickOnMap}
          className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--fill)] text-[14px] font-bold text-[var(--ink)] hover:bg-[var(--fill-strong)]"
        >
          <Hand size={16} strokeWidth={2.5} aria-hidden />
          Toucher la carte
        </button>
      </div>
    </div>
  );
}

function PlaceSearch({ onPick }: { onPick: (s: Suggestion) => void }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (q.trim().length < 3) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      setLoading(true);
      searchPlace(q, ctrl.signal)
        .then(setItems)
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 280);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div>
      <label className="flex h-11 items-center gap-2 rounded-xl bg-white px-3 text-[var(--ink-2)] shadow-[var(--shadow-chip)]">
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Search size={17} strokeWidth={2.4} aria-hidden />}
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Je suis à… (métro, adresse, lieu)"
          aria-label="Indiquer où je suis"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-2)]"
        />
      </label>
      {items.length > 0 && (
        <ul className="mt-1.5 overflow-hidden rounded-xl bg-white shadow-[var(--shadow-chip)]">
          {items.map((s, i) => (
            <li key={`${s.lat},${s.lng},${i}`}>
              <button
                type="button"
                onClick={() => onPick(s)}
                className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[var(--azzurro-soft)]"
              >
                <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--azzurro)]" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-[14.5px] font-semibold">{s.label}</span>
                  {s.detail && <span className="block truncate text-[12.5px] text-[var(--ink-2)]">{s.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
