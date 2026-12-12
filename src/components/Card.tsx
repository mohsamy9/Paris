import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useReducedMotion } from "../lib/hooks";

type Props = {
  open: boolean;
  viewKey: string;
  wide: boolean;
  /** Décalage en haut sur ordinateur (sous la barre de recherche) */
  top: number;
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Bandeau au-dessus du titre (photo, illustration) */
  cover?: ReactNode;
  /** Carte plus haute sur mobile (listes riches) */
  tall?: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** Carte flottante : à gauche sur ordinateur, au-dessus de la console sur mobile. */
export function Card({ open, viewKey, wide, top, title, subtitle, cover, tall, onClose, children }: Props) {
  const reduced = useReducedMotion();
  const from = reduced ? { opacity: 0 } : wide ? { opacity: 0, x: -20 } : { opacity: 0, y: 30, scale: 0.97 };
  const pos = wide
    ? { left: 12, top, width: 400, maxHeight: `calc(100dvh - ${top + 24}px)` }
    : { left: 10, right: 10, bottom: "calc(94px + env(safe-area-inset-bottom))", maxHeight: tall ? "70dvh" : "56dvh" };

  return (
    <AnimatePresence mode="wait">
      {open && (
        <motion.section
          key={viewKey}
          initial={from}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={from}
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
          className="glass fixed z-20 flex flex-col overflow-hidden rounded-[22px]"
          style={pos}
        >
          {cover}
          {!title && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="absolute top-3 right-3 z-10 flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md hover:bg-black/60"
            >
              <X size={17} strokeWidth={2.8} aria-hidden />
            </button>
          )}
          {title && (
            <header className="flex shrink-0 items-start gap-3 px-4 pt-4 pb-2">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-[23px] leading-[1.1] font-extrabold tracking-[-0.025em]">{title}</h2>
                {subtitle && <div className="mt-1 text-[14px] text-[var(--ink-2)]">{subtitle}</div>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--fill)] text-[var(--ink-2)] hover:bg-[var(--fill-strong)]"
              >
                <X size={17} strokeWidth={2.8} aria-hidden />
              </button>
            </header>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
