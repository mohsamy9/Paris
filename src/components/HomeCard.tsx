import { Dices, UtensilsCrossed } from "lucide-react";
import { CATEGORIES, HalalIcon } from "../lib/categories";
import type { Category } from "../data/types";

export function HomeCover() {
  return (
    <div className="relative h-[170px] shrink-0 overflow-hidden">
      <img src="/logo-720.webp" alt="" className="absolute inset-0 size-full object-cover object-[50%_40%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--nero)]/85 via-[var(--nero)]/20 to-transparent" />
      <p className="font-display absolute bottom-3 left-4 text-[30px] leading-none font-extrabold tracking-[-0.03em] text-white">
        Samy in Paris
      </p>
    </div>
  );
}

type Props = {
  total: number;
  quartiers: number;
  halal: number;
  onSurprise: () => void;
  onList: () => void;
};

export function HomeCard({ total, quartiers, halal, onSurprise, onList }: Props) {
  return (
    <div className="space-y-4 px-4 pt-3 pb-5">
      <p className="text-[15px] leading-relaxed text-[var(--ink-2)]">
        Les tables où on a mangé à Paris, et celles qu’on veut tester. Pour chaque adresse, on note si c’est halal
        certifié, tout poisson ou végé, pour savoir où aller sans se poser de questions.
      </p>

      <dl className="grid grid-cols-3 gap-2">
        {[
          [total, total > 1 ? "adresses" : "adresse"],
          [quartiers, quartiers > 1 ? "arrondissements" : "arrondissement"],
          [halal, "halal certifiées"],
        ].map(([n, label]) => (
          <div key={label as string} className="rounded-2xl bg-[var(--azzurro-soft)] px-3 py-2.5">
            <dt className="sr-only">{label}</dt>
            <dd className="font-display text-[26px] leading-none font-extrabold text-[var(--azzurro-deep)]">{n}</dd>
            <dd className="mt-1 text-[12px] font-semibold text-[var(--ink-2)]">{label}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onSurprise}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--gold)] text-[15px] font-extrabold text-[var(--nero)] hover:brightness-105"
        >
          <Dices size={18} strokeWidth={2.4} aria-hidden />
          Surprends-moi
        </button>
        <button
          type="button"
          onClick={onList}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--nero)] text-[15px] font-extrabold text-white hover:brightness-125"
        >
          <UtensilsCrossed size={18} strokeWidth={2.4} aria-hidden />
          Les adresses
        </button>
      </div>

      <section aria-label="Légende de la carte">
        <h3 className="font-display pb-2 text-[16px] font-extrabold tracking-[-0.02em]">Sur la carte</h3>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-2">
          {(Object.keys(CATEGORIES) as Category[]).map((k) => {
            const C = CATEGORIES[k];
            return (
              <li key={k} className="flex items-center gap-2 text-[13.5px] font-semibold">
                <span className="flex size-7 items-center justify-center rounded-full text-white" style={{ background: C.color }}>
                  <C.icon size={14} strokeWidth={2.4} aria-hidden />
                </span>
                {C.label}
              </li>
            );
          })}
          <li className="flex items-center gap-2 text-[13.5px] font-semibold">
            <span className="flex size-7 items-center justify-center rounded-full bg-[var(--gold)] text-[var(--nero)]">
              <HalalIcon size={15} strokeWidth={2.6} aria-hidden />
            </span>
            Halal certifié
          </li>
        </ul>
      </section>
    </div>
  );
}
