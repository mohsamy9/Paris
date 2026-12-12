import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/** Bulle posée au-dessus de la console (consigne ou résumé). */
export function MapHint({ show, children, onClose }: { show: boolean; children: ReactNode; onClose?: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="glass fixed left-1/2 z-20 flex max-w-[calc(100vw-20px)] -translate-x-1/2 items-center gap-2 rounded-full py-1.5 pr-1.5 pl-4 text-[14px] font-semibold whitespace-nowrap"
          style={{ bottom: "calc(94px + env(safe-area-inset-bottom))" }}
          role="status"
        >
          {children}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="flex size-8 items-center justify-center rounded-full bg-[var(--fill)] text-[var(--ink-2)] hover:bg-[var(--fill-strong)]"
            >
              <X size={16} strokeWidth={2.8} aria-hidden />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
