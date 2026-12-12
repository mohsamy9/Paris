import { useEffect, useMemo, useState, type ReactNode } from "react";
import { animate, motion, useDragControls, useMotionValue } from "motion/react";
import { useReducedMotion } from "../lib/hooks";

export type Snap = "peek" | "half" | "full";

const TOP_GAP = 52; // espace laissé en haut quand la feuille est ouverte en grand
const PEEK = 134; // poignée + recherche + filtres

type Props = {
  snap: Snap;
  onSnapChange: (s: Snap) => void;
  /** Hauteur visible de la feuille, pour décaler le centrage de la carte. */
  onVisibleHeight: (h: number) => void;
  viewKey: string;
  header: ReactNode;
  children: ReactNode;
};

function useViewportHeight() {
  const [h, setH] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setH(window.innerHeight);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return h;
}

/** Feuille glissante façon Plans, pour mobile. */
export function Sheet({ snap, onSnapChange, onVisibleHeight, viewKey, header, children }: Props) {
  const vh = useViewportHeight();
  const height = vh - TOP_GAP;
  const reduced = useReducedMotion();

  const snaps = useMemo(
    () => ({ full: 0, half: Math.round(height - vh * 0.5), peek: height - PEEK }),
    [height, vh],
  );

  const y = useMotionValue(snaps[snap]);
  const controls = useDragControls();

  useEffect(() => {
    const c = animate(y, snaps[snap], reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 });
    onVisibleHeight(height - snaps[snap]);
    return () => c.stop();
  }, [snap, snaps, height, y, reduced, onVisibleHeight]);

  const settle = (velocity: number) => {
    const projected = y.get() + velocity * 0.18;
    const order: Snap[] = ["full", "half", "peek"];
    const nearest = order.reduce((best, s) =>
      Math.abs(snaps[s] - projected) < Math.abs(snaps[best] - projected) ? s : best,
    );
    if (nearest === snap) {
      animate(y, snaps[snap], { type: "spring", stiffness: 420, damping: 40 });
    } else onSnapChange(nearest);
  };

  const startDrag = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("input, button, a")) return;
    controls.start(e);
  };

  const cycle = () => onSnapChange(snap === "peek" ? "half" : snap === "half" ? "full" : "half");

  return (
    <motion.aside
      aria-label="Adresses"
      className="glass fixed inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[14px]"
      style={{ y, height, touchAction: "none" }}
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: snaps.full, bottom: snaps.peek }}
      dragElastic={0.06}
      dragMomentum={false}
      onDragEnd={(_, info) => settle(info.velocity.y)}
    >
      <div className="shrink-0 cursor-grab active:cursor-grabbing" onPointerDown={startDrag}>
        <button
          type="button"
          onClick={cycle}
          aria-label={snap === "full" ? "Réduire la liste" : "Agrandir la liste"}
          className="mx-auto flex h-5 w-16 items-center justify-center"
        >
          <span className="h-[5px] w-9 rounded-full bg-[var(--ink-3)] opacity-60" />
        </button>
        <div key={viewKey}>{header}</div>
      </div>
      <div
        key={viewKey}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        style={{
          touchAction: "pan-y",
          paddingBottom: `calc(${snaps[snap]}px + env(safe-area-inset-bottom))`,
        }}
      >
        {children}
      </div>
    </motion.aside>
  );
}
