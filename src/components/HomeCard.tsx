import { Bookmark, Check, ChevronRight, Dices, Map as MapIcon, Navigation, UtensilsCrossed } from "lucide-react";
import type { Place } from "../data/types";
import { HalalIcon, cuisineLabel } from "../lib/categories";
import { arrLabel } from "../lib/utils";
import { PlaceCover } from "./PlaceCover";

export function HomeCover() {
  return (
    <div className="relative h-[150px] shrink-0 overflow-hidden">
      <img src="/logo-720.webp" alt="" className="absolute inset-0 size-full object-cover object-[50%_42%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--nero)]/90 via-[var(--nero)]/25 to-transparent" />
      <div className="absolute right-4 bottom-3 left-4">
        <p className="font-display text-[30px] leading-none font-extrabold tracking-[-0.03em] text-white">Samy in Paris</p>
        <p className="mt-1.5 text-[14px] font-semibold text-white/85">Restos halal et muslim friendly, testés dans tout Paris</p>
      </div>
    </div>
  );
}

type Props = {
  tested: number;
  toTry: number;
  highlight: { place: Place; label: string } | null;
  onStatus: (s: "teste" | "a-tester") => void;
  onSelect: (id: string) => void;
  onSurprise: () => void;
  onList: () => void;
};

export function HomeCard({ tested, toTry, highlight, onStatus, onSelect, onSurprise, onList }: Props) {
  const tile =
    "flex items-center gap-3 rounded-2xl bg-[var(--surface)] p-3 text-left shadow-[var(--shadow-card)] active:scale-[0.98] transition-transform";
  return (
    <div className="space-y-3 px-4 pt-3 pb-5">
      <p className="text-[14.5px] leading-snug text-[var(--ink-2)]">
        Les tables où on est allés en date, et celles qu’on garde pour la prochaine fois. Chaque adresse testée a sa note
        et notre avis ; pour le halal, on indique ce qu’on sait vraiment.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onStatus("teste")} className={tile}>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--azzurro)] text-white">
            <Check size={20} strokeWidth={3} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="font-display block text-[22px] leading-none font-extrabold">{tested}</span>
            <span className="block text-[13px] font-semibold text-[var(--ink-2)]">testées</span>
          </span>
        </button>
        <button type="button" onClick={() => onStatus("a-tester")} className={tile}>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--gold)] text-[var(--nero)]">
            <Bookmark size={19} strokeWidth={2.6} aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="font-display block text-[22px] leading-none font-extrabold">{toTry}</span>
            <span className="block text-[13px] font-semibold text-[var(--ink-2)]">à tester</span>
          </span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSurprise}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--azzurro)] text-[15px] font-extrabold text-white active:scale-[0.98]"
        >
          <Dices size={18} strokeWidth={2.4} aria-hidden />
          Surprends-moi
        </button>
        <button
          type="button"
          onClick={onList}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--nero)] ring-1 ring-[var(--hairline)] text-[15px] font-extrabold text-white active:scale-[0.98]"
        >
          <UtensilsCrossed size={18} strokeWidth={2.4} aria-hidden />
          Les adresses
        </button>
      </div>

      {highlight && (
        <button type="button" onClick={() => onSelect(highlight.place.id)} className={`${tile} w-full`}>
          <PlaceCover place={highlight.place} size="sm" className="size-[52px] shrink-0 rounded-[14px]" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] font-bold text-[var(--azzurro-text)]">{highlight.label}</span>
            <span className="block truncate text-[15.5px] font-bold">{highlight.place.name}</span>
            <span className="block truncate text-[13px] text-[var(--ink-2)]">
              {cuisineLabel(highlight.place)}, {arrLabel(highlight.place.arrondissement)}
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-[var(--ink-3)]" aria-hidden />
        </button>
      )}

      <ul className="space-y-2 rounded-2xl bg-[var(--fill)] p-3 text-[13.5px] leading-snug text-[var(--ink-2)]">
        <Tip icon={<UtensilsCrossed size={15} strokeWidth={2.4} aria-hidden />}>
          <b className="text-[var(--ink)]">Adresses</b> : toute la liste, par cuisine, budget ou envie.
        </Tip>
        <Tip icon={<MapIcon size={15} strokeWidth={2.4} aria-hidden />}>
          <b className="text-[var(--ink)]">Quartiers</b> : touche un arrondissement pour voir ses adresses.
        </Tip>
        <Tip icon={<Navigation size={15} strokeWidth={2.4} aria-hidden />}>
          <b className="text-[var(--ink)]">Près de moi</b> : les plus proches de toi, ou d’une station.
        </Tip>
      </ul>


      <p className="flex items-center gap-2 text-[13px] text-[var(--ink-2)]">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--gold)] text-[var(--nero)]">
          <HalalIcon size={12} strokeWidth={2.8} aria-hidden />
        </span>
        Pastille jaune sur un pin : halal certifié.
      </p>
    </div>
  );
}

function Tip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-px flex size-6 shrink-0 items-center justify-center rounded-lg bg-[var(--azzurro-soft)] text-[var(--azzurro-text)]">
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}
