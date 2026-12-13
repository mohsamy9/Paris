import { Hand, Loader2, LocateFixed, MapPin } from "lucide-react";
import type { Place } from "../data/types";
import type { Entries, Likes } from "../lib/account";
import { inAppBrowser, platform, type GeoError, type MyPosition } from "../lib/geo";
import { distance, onePerBrand } from "../lib/utils";
import { Row } from "./AddressesPanel";

export type LocState = "idle" | "locating" | "ok" | "error" | "choosing";

type Props = {
  state: LocState;
  error: GeoError | null;
  me: MyPosition | null;
  places: Place[];
  entries: Entries;
  likes: Likes;
  onRetry: () => void;
  onPickOnMap: () => void;
  onChange: () => void;
  onSelect: (id: string) => void;
};

export function NearPanel({ state, error, me, places, entries, likes, onRetry, onPickOnMap, onChange, onSelect }: Props) {
  if (state === "locating") {
    return (
      <p className="flex items-center gap-2 px-4 pb-6 text-[14px] font-semibold text-[var(--ink-2)]">
        <Loader2 size={18} className="animate-spin" aria-hidden />
        On cherche où tu es…
      </p>
    );
  }

  if (state === "ok" && me) {
    const near = onePerBrand([...places].sort((a, b) => distance(me, a) - distance(me, b))).slice(0, 12);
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
                <Row place={p} entry={entries[p.brand]} likes={likes[p.brand]} me={me} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 pb-5">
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
            <li>Dans Safari, touche « aA » à gauche de l’adresse, puis Réglages du site web, Position : Autoriser.</li>
            <li>Si ça ne suffit pas : Réglages, Confidentialité et sécurité, Service de localisation, Sites web Safari : « Lorsque l’app est active ».</li>
          </ol>
        ) : os === "android" ? (
          <ol className="list-decimal space-y-1 pl-4">
            <li>Active la Localisation depuis les réglages rapides (glisse depuis le haut de l’écran).</li>
            <li>Dans Chrome, touche l’icône à gauche de l’adresse, Autorisations, Position : Autoriser.</li>
          </ol>
        ) : (
          <>Clique sur l’icône à gauche de l’adresse du site, puis autorise la position.</>
        )}
        <p className="mt-1.5">Puis touche à nouveau « Me localiser », ou place-toi en touchant la carte.</p>
      </Help>
    );
  }
  return (
    <Help title={error === "timeout" ? "La localisation a mis trop de temps" : "Position introuvable"}>
      Vérifie que la localisation de ton téléphone est activée et réessaie, ou place-toi en touchant la carte.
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
