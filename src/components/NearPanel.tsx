import { useEffect, useState } from "react";
import { Hand, Loader2, LocateFixed, MapPin, Search, TrainFront } from "lucide-react";
import type { Place } from "../data/types";
import {
  inAppBrowser, loadStations, platform, searchAddresses, searchStations,
  type GeoError, type MyPosition, type Suggestion,
} from "../lib/geo";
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
        <div className="mx-4 mb-3 flex items-center gap-2 rounded-xl bg-[var(--azzurro-soft)] px-3 py-2.5 text-[13.5px]">
          <MapPin size={15} className="shrink-0 text-[var(--azzurro-text)]" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-semibold text-[var(--azzurro-text)]">
            {me.source === "gps" ? "Ta position actuelle" : me.label ?? "Point choisi sur la carte"}
          </span>
          <button type="button" onClick={onChange} className="shrink-0 font-bold text-[var(--ink)] underline-offset-2 hover:underline">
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
      {error && <LocationHelp error={error} />}
    </div>
  );
}

/** Explique comment autoriser la localisation : un site ne peut pas ouvrir les réglages lui-même. */
function LocationHelp({ error }: { error: GeoError }) {
  if (inAppBrowser()) {
    return (
      <Help title="Ouvre le site dans ton navigateur">
        Le navigateur intégré de cette appli bloque la localisation. Touche le menu (les trois points), puis « Ouvrir dans
        Safari » ou « Ouvrir dans Chrome ».
      </Help>
    );
  }
  if (error === "denied") {
    const os = platform();
    return (
      <Help title="La localisation est bloquée">
        {os === "ios" ? (
          <ol className="list-decimal space-y-1 pl-4">
            <li>Ouvre Réglages, Confidentialité et sécurité, Service de localisation, et active-le.</li>
            <li>Plus bas dans la même page : Sites web Safari, choisis « Lorsque l’app est active ».</li>
            <li>Dans Safari, touche « aA » à gauche de l’adresse, Réglages du site web, Position : Autoriser.</li>
          </ol>
        ) : os === "android" ? (
          <ol className="list-decimal space-y-1 pl-4">
            <li>Active la Localisation depuis les réglages rapides (glisse depuis le haut de l’écran).</li>
            <li>Dans Chrome, touche l’icône à gauche de l’adresse, Autorisations, Position : Autoriser.</li>
          </ol>
        ) : (
          <>Clique sur l’icône à gauche de l’adresse du site, puis autorise la position.</>
        )}
        <p className="mt-1.5">Puis touche « Me localiser ». En attendant, indique où tu es juste au-dessus.</p>
      </Help>
    );
  }
  return (
    <Help title={error === "timeout" ? "La localisation a mis trop de temps" : "Position introuvable"}>
      Vérifie que la localisation de ton téléphone est activée et réessaie, ou indique où tu es juste au-dessus.
    </Help>
  );
}

function Help({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[var(--gold-soft)] p-3 text-[13.5px] leading-snug text-[var(--ink-2)]">
      <p className="mb-1 font-bold text-[var(--gold-text)]">{title}</p>
      {children}
    </div>
  );
}

function PlaceSearch({ onPick }: { onPick: (s: Suggestion) => void }) {
  const [q, setQ] = useState("");
  const [stations, setStations] = useState<Suggestion[]>([]);
  const [addresses, setAddresses] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStations();
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setStations([]);
      setAddresses([]);
      return;
    }
    searchStations(query).then(setStations);
    if (query.length < 3) {
      setAddresses([]);
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      setLoading(true);
      searchAddresses(query, ctrl.signal)
        .then(setAddresses)
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 150);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const item = (s: Suggestion, i: number) => (
    <li key={`${s.kind}-${s.label}-${i}`}>
      <button
        type="button"
        onClick={() => onPick(s)}
        className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[var(--surface-hover)]"
      >
        {s.kind === "station" ? (
          <TrainFront size={16} className="mt-0.5 shrink-0 text-[var(--azzurro-text)]" aria-hidden />
        ) : (
          <MapPin size={16} className="mt-0.5 shrink-0 text-[var(--azzurro-text)]" aria-hidden />
        )}
        <span className="min-w-0">
          <span className="block truncate text-[14.5px] font-semibold">{s.label}</span>
          {s.detail && <span className="block truncate text-[12.5px] text-[var(--ink-2)]">{s.detail}</span>}
        </span>
      </button>
    </li>
  );

  return (
    <div>
      <label className="flex h-11 items-center gap-2 rounded-xl bg-[var(--surface)] px-3 text-[var(--ink-2)] shadow-[var(--shadow-chip)]">
        {loading ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Search size={17} strokeWidth={2.4} aria-hidden />}
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Je suis à… (station, adresse)"
          aria-label="Indiquer où je suis"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-2)]"
        />
      </label>
      {(stations.length > 0 || addresses.length > 0) && (
        <div className="mt-1.5 overflow-hidden rounded-xl bg-[var(--surface)] shadow-[var(--shadow-chip)]">
          {stations.length > 0 && (
            <>
              <p className="px-3 pt-2 text-[11.5px] font-bold text-[var(--ink-3)]">Stations</p>
              <ul>{stations.map(item)}</ul>
            </>
          )}
          {addresses.length > 0 && (
            <>
              <p className="border-t border-[var(--hairline)] px-3 pt-2 text-[11.5px] font-bold text-[var(--ink-3)]">Adresses</p>
              <ul>{addresses.map(item)}</ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
