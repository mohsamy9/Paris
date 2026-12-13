import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Place } from "../data/types";
import { arrShort, street } from "../lib/utils";

type Props = { place: Place; branches: Place[]; onSelect: (id: string) => void };

/** Fait défiler les boutiques d'une même enseigne ; la carte suit. */
export function BranchSwitcher({ place, branches, onSelect }: Props) {
  const i = branches.findIndex((b) => b.id === place.id);
  const go = (step: number) => onSelect(branches[(i + step + branches.length) % branches.length].id);
  const arrow =
    "flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--azzurro)] text-white transition-[filter,transform] hover:brightness-110 active:scale-95";

  return (
    <section
      className="flex items-center gap-2 rounded-[18px] bg-[var(--surface)] p-2 shadow-[var(--shadow-card)]"
      aria-label={`Les ${branches.length} adresses de ${place.name}`}
    >
      <button type="button" onClick={() => go(-1)} aria-label="Adresse précédente" className={arrow}>
        <ChevronLeft size={21} strokeWidth={2.6} aria-hidden />
      </button>
      <div className="min-w-0 flex-1 text-center" aria-live="polite">
        <p className="text-[12px] font-bold text-[var(--azzurro-text)] tabular-nums">
          Adresse {i + 1} sur {branches.length}
        </p>
        <p className="line-clamp-2 text-[14px] leading-tight font-bold">
          {street(place)}, {arrShort(place.arrondissement)}
        </p>
      </div>
      <button type="button" onClick={() => go(1)} aria-label="Adresse suivante" className={arrow}>
        <ChevronRight size={21} strokeWidth={2.6} aria-hidden />
      </button>
    </section>
  );
}
