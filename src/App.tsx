import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { Dices } from "lucide-react";
import { places as allPlaces } from "./data/places";
import type { Diet, Place } from "./data/types";
import { MapView } from "./components/MapView";
import { TopBar, emptyFilters, hasActiveFilters, type Filters } from "./components/TopBar";
import { Dock, type DockTab } from "./components/Dock";
import { Card } from "./components/Card";
import { PlaceList } from "./components/PlaceList";
import { ArrPicker } from "./components/ArrPicker";
import { PlaceCard, type RouteStatus } from "./components/PlaceCard";
import { useMediaQuery } from "./lib/hooks";
import { ARR_NAMES, loadArrBounds, type BBox } from "./lib/arrondissements";
import { fetchRoute, getPosition, type LatLng, type Route, type TravelMode } from "./lib/route";
import { PARIS, arrLabel, distance, matchesQuery } from "./lib/utils";

const DESKTOP_CARD_TOP = 124;

const params = new URLSearchParams(location.search);
const initialPlace = allPlaces.find((p) => p.id === params.get("lieu")) ?? null;
const initialArr = (() => {
  const n = Number(params.get("arr"));
  return n >= 1 && n <= 20 ? n : null;
})();

function lineBounds(points: [number, number][]): BBox {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return [
    [Math.min(...xs), Math.min(...ys)],
    [Math.max(...xs), Math.max(...ys)],
  ];
}

export default function App() {
  const wide = useMediaQuery("(min-width: 768px)");
  const mapRef = useRef<MapRef>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [focusArr, setFocusArr] = useState<number | null>(initialArr);
  const [tab, setTab] = useState<DockTab | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(initialPlace?.id ?? null);
  const [surprised, setSurprised] = useState(false);
  const [arrBounds, setArrBounds] = useState<Record<number, BBox>>({});

  const [userLoc, setUserLoc] = useState<LatLng | null>(null);
  const [locStatus, setLocStatus] = useState<"idle" | "locating" | "ok" | "denied">("idle");
  const [mode, setMode] = useState<TravelMode>("foot");
  const [route, setRoute] = useState<Route | null>(null);
  const [routeStatus, setRouteStatus] = useState<RouteStatus>("idle");

  const selected = allPlaces.find((p) => p.id === selectedId) ?? null;
  const cardOpen = selected !== null || tab !== null;

  useEffect(() => {
    loadArrBounds().then(setArrBounds).catch(() => {});
  }, []);

  /* ---------- Données dérivées ---------- */

  // Filtres hors arrondissement : servent aussi à garder les autres pins visibles (estompés)
  const filtered = useMemo(() => {
    const list = allPlaces.filter(
      (p) =>
        matchesQuery(p, filters.query) &&
        (filters.diets.size === 0 || (p.diet !== null && filters.diets.has(p.diet))) &&
        (filters.prices.size === 0 || filters.prices.has(p.price)) &&
        (!filters.toTryOnly || p.status === "a-tester"),
    );
    return list.sort((a, b) =>
      userLoc ? distance(userLoc, a) - distance(userLoc, b) : a.name.localeCompare(b.name, "fr"),
    );
  }, [filters, userLoc]);

  const results = useMemo(
    () => (focusArr === null ? filtered : filtered.filter((p) => p.arrondissement === focusArr)),
    [filtered, focusArr],
  );

  const dietCounts = useMemo(() => {
    const c: Record<Diet, number> = { halal: 0, poisson: 0, vege: 0 };
    for (const p of allPlaces) if (p.diet) c[p.diet]++;
    return c;
  }, []);

  const arrCounts = useMemo(() => {
    const c: Record<number, number> = {};
    for (const p of allPlaces) c[p.arrondissement] = (c[p.arrondissement] ?? 0) + 1;
    return c;
  }, []);

  // Sur la carte : tous les résultats filtrés, plus le lieu ouvert s'il ne l'est pas
  const mapPins = useMemo(
    () => (selected && !filtered.includes(selected) ? [...filtered, selected] : filtered),
    [filtered, selected],
  );

  /* ---------- Caméra ---------- */

  const padding = useCallback(
    (withCard = cardOpen) =>
      wide
        ? { left: withCard ? 440 : 60, top: 80, right: 60, bottom: 120 }
        : { left: 30, top: 170, right: 30, bottom: withCard ? window.innerHeight * 0.54 + 110 : 120 },
    [wide, cardOpen],
  );

  const flyToPlace = useCallback(
    (p: Place) => {
      const map = mapRef.current;
      if (!map) return;
      map.flyTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 15.2), padding: padding(true), duration: 900 });
    },
    [padding],
  );

  const select = useCallback(
    (id: string) => {
      const p = allPlaces.find((x) => x.id === id);
      if (!p) return;
      setSelectedId(id);
      setSurprised(false);
      flyToPlace(p);
    },
    [flyToPlace],
  );

  const closeCard = useCallback(() => {
    if (selectedId) setSelectedId(null);
    else setTab(null);
  }, [selectedId]);

  const pickArr = useCallback(
    (n: number | null) => {
      setFocusArr(n);
      const map = mapRef.current;
      if (!map) return;
      if (n !== null && arrBounds[n]) {
        setTab("list");
        setSelectedId(null);
        map.fitBounds(arrBounds[n], { padding: padding(true), duration: 900 });
      } else if (n === null) {
        map.flyTo({ center: [PARIS.longitude, PARIS.latitude], zoom: PARIS.zoom, padding: padding(), duration: 900 });
      }
    },
    [arrBounds, padding],
  );

  /* ---------- Position et itinéraire ---------- */

  const ensureLocation = useCallback(async () => {
    if (userLoc) return userLoc;
    setLocStatus("locating");
    try {
      const loc = await getPosition();
      setUserLoc(loc);
      setLocStatus("ok");
      return loc;
    } catch {
      setLocStatus("denied");
      return null;
    }
  }, [userLoc]);

  const requestRoute = async () => {
    setRouteStatus("locating");
    const loc = await ensureLocation();
    if (!loc) setRouteStatus("denied");
  };

  useEffect(() => {
    setRoute(null);
    if (!selected || !userLoc) {
      setRouteStatus((s) => (s === "locating" ? s : "idle"));
      return;
    }
    const ctrl = new AbortController();
    setRouteStatus("loading");
    fetchRoute(userLoc, selected, mode, ctrl.signal)
      .then((r) => {
        setRoute(r);
        setRouteStatus("ready");
        const pts = r.geometry.coordinates as [number, number][];
        mapRef.current?.fitBounds(lineBounds(pts), { padding: padding(true), duration: 900, maxZoom: 16.5 });
      })
      .catch((e) => {
        if ((e as Error).name !== "AbortError") setRouteStatus("error");
      });
    return () => ctrl.abort();
    // padding volontairement hors dépendances : on ne recalcule pas l'itinéraire quand la carte bouge
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, userLoc, mode]);

  /* ---------- Console ---------- */

  const onTab = (t: DockTab) => {
    if (t === tab && !selectedId) {
      setTab(null);
      return;
    }
    setTab(t);
    setSelectedId(null);
    if (t === "near") {
      ensureLocation().then((loc) => {
        if (loc) mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 14.5, padding: padding(true), duration: 900 });
      });
    }
  };

  const surprise = () => {
    const pool = (results.length ? results : allPlaces).filter((p) => p.id !== selectedId);
    if (pool.length === 0) return;
    const p = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(p.id);
    setSurprised(true);
    flyToPlace(p);
  };

  /* ---------- URL et clavier ---------- */

  useEffect(() => {
    const q = new URLSearchParams();
    if (selectedId) q.set("lieu", selectedId);
    if (focusArr) q.set("arr", String(focusArr));
    const s = q.toString();
    history.replaceState(null, "", s ? `?${s}` : location.pathname);
  }, [selectedId, focusArr]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        if (typing) (e.target as HTMLElement).blur();
        else closeCard();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeCard]);

  const onMapReady = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (initialPlace) {
      map.jumpTo({ center: [initialPlace.lng, initialPlace.lat], zoom: 15.2, padding: padding(true) });
    } else if (initialArr) {
      loadArrBounds().then((b) => map.fitBounds(b[initialArr], { padding: padding(false), duration: 0 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setFiltersAndShow = (f: Filters) => {
    setFilters(f);
    if (f.query !== filters.query && f.query && !tab) {
      setTab("list");
      setSelectedId(null);
    }
  };

  /* ---------- Contenu de la carte flottante ---------- */

  const filteredHint = hasActiveFilters(filters) || focusArr !== null;
  const empty = (
    <>
      <p className="font-display text-[18px] font-extrabold tracking-[-0.02em]">Rien par ici</p>
      <p className="mt-1 text-[14px] text-[var(--ink-2)]">
        {filteredHint ? "Aucune adresse ne correspond. Retire un filtre pour en voir plus." : "Aucune adresse pour l’instant."}
      </p>
      {filteredHint && (
        <button
          type="button"
          onClick={() => {
            setFilters(emptyFilters());
            pickArr(null);
          }}
          className="mt-4 h-10 rounded-full bg-[var(--accent)] px-5 text-[14px] font-bold text-white"
        >
          Tout afficher
        </button>
      )}
    </>
  );

  let title: React.ReactNode = null;
  let subtitle: React.ReactNode = null;
  let body: React.ReactNode = null;
  let viewKey = "none";

  if (selected) {
    viewKey = `place-${selected.id}`;
    title = selected.name;
    subtitle = (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {surprised && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[12px] font-bold text-white">
            <Dices size={12} strokeWidth={2.6} aria-hidden />
            Tiré au sort
          </span>
        )}
        {selected.cuisine}, {arrLabel(selected.arrondissement)}
      </span>
    );
    body = (
      <PlaceCard
        place={selected}
        route={route}
        routeStatus={routeStatus}
        mode={mode}
        onMode={setMode}
        onRequestRoute={requestRoute}
      />
    );
  } else if (tab === "list") {
    viewKey = "list";
    title = focusArr ? `${focusArr === 1 ? "1er" : `${focusArr}e`}, ${ARR_NAMES[focusArr]}` : "Nos adresses";
    subtitle = `${results.length} adresse${results.length > 1 ? "s" : ""}${filteredHint ? " avec ces filtres" : " testées ou à tester"}`;
    body = <PlaceList places={results} userLoc={userLoc} onSelect={select} empty={empty} />;
  } else if (tab === "arr") {
    viewKey = "arr";
    title = "Quartiers";
    subtitle = "Choisis un arrondissement, ici ou directement sur la carte.";
    body = <ArrPicker counts={arrCounts} focus={focusArr} onPick={pickArr} />;
  } else if (tab === "near") {
    viewKey = "near";
    title = "Près de moi";
    if (locStatus === "ok" && userLoc) {
      subtitle = "Les adresses les plus proches, à pied.";
      body = <PlaceList places={results.slice(0, 12)} userLoc={userLoc} onSelect={select} empty={empty} />;
    } else if (locStatus === "denied") {
      subtitle = "On n’a pas accès à ta position.";
      body = (
        <div className="px-4 pb-5">
          <p className="text-[14px] text-[var(--ink-2)]">
            Autorise la localisation pour ce site dans les réglages de ton navigateur, puis réessaie.
          </p>
          <button
            type="button"
            onClick={() => {
              setLocStatus("idle");
              ensureLocation();
            }}
            className="mt-3 h-10 rounded-full bg-[var(--accent)] px-5 text-[14px] font-bold text-white"
          >
            Réessayer
          </button>
        </div>
      );
    } else {
      subtitle = "On te localise…";
      body = <div className="h-16" />;
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <MapView
        ref={mapRef}
        places={mapPins}
        selectedId={selectedId}
        userLoc={userLoc}
        focusArr={focusArr}
        pickingArr={tab === "arr" && !selected}
        route={route}
        initialView={initialPlace ? { longitude: initialPlace.lng, latitude: initialPlace.lat, zoom: 15.2 } : PARIS}
        onReady={onMapReady}
        onSelect={select}
        onPickArr={pickArr}
        onBackgroundClick={() => {
          if (selectedId) setSelectedId(null);
          else setTab(null);
          searchRef.current?.blur();
        }}
      />

      <div
        className="fixed z-20"
        style={
          wide
            ? { left: 12, top: 12, width: 400 }
            : { left: 10, right: 10, top: "max(10px, env(safe-area-inset-top))" }
        }
      >
        <TopBar
          ref={searchRef}
          filters={filters}
          setFilters={setFiltersAndShow}
          counts={dietCounts}
          focusArr={focusArr}
          onClearArr={() => pickArr(null)}
          onSearchFocus={() => {
            if (!wide) {
              setSelectedId(null);
              setTab("list");
            }
          }}
          wide={wide}
        />
      </div>

      <Card
        open={cardOpen}
        viewKey={viewKey}
        wide={wide}
        top={DESKTOP_CARD_TOP}
        title={title}
        subtitle={subtitle}
        onClose={closeCard}
      >
        {body}
      </Card>

      <Dock active={selected ? null : tab} onTab={onTab} onSurprise={surprise} />
    </div>
  );
}
