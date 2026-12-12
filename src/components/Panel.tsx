import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

type Props = { viewKey: string; header: ReactNode; children: ReactNode };

/** Panneau flottant à gauche (ordinateur et tablette). */
export function Panel({ viewKey, header, children }: Props) {
  return (
    <aside
      className="glass absolute top-3 left-3 z-20 flex max-h-[calc(100dvh-24px)] w-[min(380px,calc(100vw-80px))] flex-col overflow-hidden rounded-2xl"
      aria-label="Adresses"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={viewKey}
          className="flex min-h-0 flex-col"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        >
          <div className="shrink-0">{header}</div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        </motion.div>
      </AnimatePresence>
    </aside>
  );
}
