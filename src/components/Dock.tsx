import { motion } from "motion/react";
import { Dices, LayoutGrid, Navigation, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useState } from "react";

export type DockTab = "list" | "arr" | "near";

type Props = {
  active: DockTab | null;
  onTab: (t: DockTab) => void;
  onSurprise: () => void;
};

const TABS: { id: DockTab; label: string; icon: LucideIcon }[] = [
  { id: "list", label: "Adresses", icon: UtensilsCrossed },
  { id: "arr", label: "Quartiers", icon: LayoutGrid },
  { id: "near", label: "Près de moi", icon: Navigation },
];

export function Dock({ active, onTab, onSurprise }: Props) {
  const [spins, setSpins] = useState(0);
  const item =
    "relative flex h-[58px] w-[78px] flex-col whitespace-nowrap items-center justify-center gap-1 rounded-[16px] text-[11px] font-bold transition-colors";

  return (
    <nav
      aria-label="Console"
      className="glass fixed left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-[22px] p-1.5"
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
            className={`${item} ${on ? "text-[var(--accent-ink)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`}
          >
            {on && (
              <motion.span
                layoutId="dock-bubble"
                className="absolute inset-0 rounded-[16px] bg-[var(--accent-soft)]"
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
        onClick={() => {
          setSpins((s) => s + 1);
          onSurprise();
        }}
        className={`${item} bg-[var(--accent)] text-white shadow-[0_6px_16px_-4px_rgb(240_56_107/0.7)] hover:brightness-105 active:scale-95`}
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
