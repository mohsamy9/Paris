import { LocateFixed, Loader2, Scan } from "lucide-react";

type Props = {
  locating: boolean;
  onLocate: () => void;
  onRecenter: () => void;
};

export function MapControls({ locating, onLocate, onRecenter }: Props) {
  const btn =
    "flex size-11 items-center justify-center text-[var(--ink)] transition-colors hover:bg-[var(--fill)] active:bg-[var(--fill-strong)]";
  return (
    <div
      className="glass absolute right-3 z-10 flex flex-col overflow-hidden rounded-xl"
      style={{ top: "max(12px, env(safe-area-inset-top))" }}
    >
      <button type="button" className={btn} onClick={onLocate} aria-label="Me localiser" title="Me localiser">
        {locating ? (
          <Loader2 size={19} className="animate-spin" aria-hidden />
        ) : (
          <LocateFixed size={19} aria-hidden />
        )}
      </button>
      <span className="mx-2 h-px bg-[var(--hairline)]" />
      <button type="button" className={btn} onClick={onRecenter} aria-label="Voir tout Paris" title="Voir tout Paris">
        <Scan size={19} aria-hidden />
      </button>
    </div>
  );
}
