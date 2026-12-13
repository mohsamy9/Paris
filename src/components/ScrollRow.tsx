import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Props = { label: string; className?: string; rowClassName: string; arrowClassName: string; children: ReactNode };

/** Ligne qui défile sur le côté : au doigt sur mobile, à la molette ou avec les flèches sur ordinateur. */
export function ScrollRow({ label, className = "", rowClassName, arrowClassName, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
  }, []);

  // Le contenu change de largeur selon les filtres actifs
  useEffect(measure);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Pavé tactile à l'horizontale : le navigateur s'en charge déjà
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      const max = el.scrollWidth - el.clientWidth;
      // Arrivé au bout, la molette reprend son rôle normal
      if (dy < 0 ? el.scrollLeft <= 0 : el.scrollLeft >= max - 1) return;
      e.preventDefault();
      el.scrollLeft += dy;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [measure]);

  const step = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: "smooth" });
  const arrow =
    "absolute z-10 hidden size-8 items-center justify-center rounded-full bg-[var(--contrast)] text-[var(--on-contrast)] shadow-[var(--shadow-float)] transition-transform hover:scale-105 active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:flex";

  return (
    <div className={`relative ${className}`}>
      <div ref={ref} onScroll={measure} role="group" aria-label={label} className={`no-scrollbar flex overflow-x-auto ${rowClassName}`}>
        {children}
      </div>
      {edges.left && (
        <button type="button" onClick={() => step(-1)} aria-label="Défiler vers la gauche" className={`${arrow} left-1 ${arrowClassName}`}>
          <ChevronLeft size={18} strokeWidth={2.8} aria-hidden />
        </button>
      )}
      {edges.right && (
        <button type="button" onClick={() => step(1)} aria-label="Défiler vers la droite" className={`${arrow} right-1 ${arrowClassName}`}>
          <ChevronRight size={18} strokeWidth={2.8} aria-hidden />
        </button>
      )}
    </div>
  );
}
