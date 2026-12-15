import { PHOTOS } from "../data/photos";
import type { Place } from "../data/types";
import { HalalIcon, cat, halalBadge } from "../lib/categories";
import { arrShort } from "../lib/utils";

type Props = { place: Place; className?: string; size?: "sm" | "md" | "lg" };

/**
 * Visuel d'une adresse : sa photo si on en a une, sinon une illustration
 * dans la couleur de sa catégorie avec son arrondissement en grand.
 */
export function PlaceCover({ place, className = "", size = "md" }: Props) {
  const c = cat(place);
  const Icon = c.icon;
  const photo = place.photo ?? (PHOTOS[place.brand] && `/photos/${place.brand}${size === "sm" ? "-s" : ""}.webp`);
  const halal = halalBadge(place);
  const big = { sm: 34, md: 92, lg: 130 }[size];
  const num = { sm: "text-[0px]", md: "text-[44px]", lg: "text-[64px]" }[size];

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(120% 90% at 85% 10%, color-mix(in srgb, ${c.color} 55%, white) 0%, ${c.color} 45%, color-mix(in srgb, ${c.color} 60%, black) 100%)`,
      }}
    >
      {photo && (
        <>
          <img src={photo} alt="" className="absolute inset-0 size-full object-cover" loading={size === "sm" ? "lazy" : "eager"} />
          {size !== "sm" && <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/65 via-black/10 to-transparent" />}
        </>
      )}
      {!photo && (
          <Icon
            size={big}
            strokeWidth={1.6}
            aria-hidden
            className="absolute text-white/25"
            style={size === "sm" ? { left: "50%", top: "50%", transform: "translate(-50%,-50%)", color: "white" } : { right: "-8%", top: "-6%", transform: "rotate(-14deg)" }}
          />
      )}
      {size !== "sm" && (
            <span
              aria-hidden
              className={`font-display absolute bottom-1 left-3 leading-none font-extrabold tracking-[-0.05em] text-white ${num}`}
            >
              {arrShort(place.arrondissement)}
            </span>
      )}
      {halal && (
        <span
          className={`absolute flex items-center gap-1 rounded-full font-bold ${
            halal === "certifie" ? "bg-[var(--gold)] text-[var(--nero)]" : "bg-[var(--azzurro)] text-white ring-1 ring-white/80"
          } ${size === "sm" ? "top-0.5 right-0.5 p-0.5" : "top-2 left-2 px-2 py-0.5 text-[11px]"}`}
          aria-label={halal === "certifie" ? "Halal certifié" : "Halal déclaré"}
          title={halal === "certifie" ? "Halal certifié" : "Halal déclaré par l’établissement"}
        >
          <HalalIcon size={size === "sm" ? 11 : 12} strokeWidth={2.8} aria-hidden />
          {size !== "sm" && "Halal"}
        </span>
      )}
    </div>
  );
}
