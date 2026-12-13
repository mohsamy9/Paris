import { motion } from "motion/react";
import { Dices, Map as MapIcon, Navigation, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useState } from "react";

export type DockTab = "list" | "arr" | "near";

type Props = {
  active: DockTab | null;
  onTab: (t: DockTab) => void;
  surpriseOpen: boolean;
  onSurprise: () => void;
};

const TABS: { id: DockTab; label: string; icon: LucideIcon }[] = [
  { id: "list", label: "Adresses", icon: UtensilsCrossed },
  { id: "arr", label: "Quartiers", icon: MapIcon },
  { id: "near", label: "Près de moi", icon: Navigation },
];

/** Console : noire à libellés jaunes en sombre, blanche en clair ; Surprise bleu ou rose-rouge. */
export function Dock({ active, onTab, surpriseOpen, onSurprise }: Props) {
  const [spins, setSpins] = useState(0);
  const item =
    "relative flex h-[58px] w-[78px] flex-col items-center justify-center gap-1 rounded-[16px] text-[11px] font-bold whitespace-nowrap transition-colors";

  return (
    <nav
      aria-label="Console"
      className="fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-[22px] bg-[var(--dock-bg)] p-1.5 shadow-[0_0_0_1px_var(--dock-ring),0_14px_34px_-8px_rgb(0_0_0/0.45)] backdrop-blur-xl"
      style={{ bottom: "calc(14px + env(safe-area-inset-bottom))" }}
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const on = active === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => onTab(id)}
            className={`${item} ${on ? "text-[var(--dock-ink)]" : "text-[var(--dock-ink-dim)] hover:text-[var(--dock-ink)]"}`}
          >
            {on && (
              <motion.span
                layoutId="dock-bubble"
                className="absolute inset-0 rounded-[16px] bg-[var(--dock-active)]"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <Icon size={22} strokeWidth={2.3} className="relative" aria-hidden />
            <span className="relative">{label}</span>
          </button>
        );
      })}
      <button
        type="button"
        aria-expanded={surpriseOpen}
        onClick={() => {
          setSpins((s) => s + 1);
          onSurprise();
        }}
        className={`${item} bg-[var(--surprise)] text-[var(--on-surprise)] shadow-[0_6px_18px_-6px_var(--surprise)] hover:brightness-110 active:scale-95`}
      >
        <motion.span
          animate={{ rotate: spins * 360 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="flex"
        >
          <Dices size={22} strokeWidth={2.3} aria-hidden />
        </motion.span>
        Surprise
      </button>
    </nav>
  );
}
