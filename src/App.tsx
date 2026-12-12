import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { Dices, Hand } from "lucide-react";
import { places as allPlaces } from "./data/places";
import type { Category, Place } from "./data/types";
import { MapView } from "./components/MapView";
import { TopBar, emptyFilters, hasActiveFilters, type Filters, type Menu } from "./components/TopBar";
import { Dock, type DockTab } from "./components/Dock";
import { Card } from "./components/Card";
import { AddressesPanel } from "./components/AddressesPanel";
import { NearPanel, type LocState } from "./components/NearPanel";
import { PlaceCard } from "./components/PlaceCard";
import { PlaceCover } from "./components/PlaceCover";
import { HomeCard, HomeCover } from "./components/HomeCard";
import { MapHint } from "./components/MapHint";
import { useMediaQuery } from "./lib/hooks";
import { ARR_NAMES, loadArrBounds, type BBox } from "./lib/arrondissements";
import { CATEGORIES, isHalalCertified } from "./lib/categories";
import { getPosition, type GeoError, type LatLng, type MyPosition, type Suggestion } from "./lib/geo";
import { PARIS, arrLabel, arrShort, distance, matchesQuery } from "./lib/utils";

const DESKTOP_CARD_TOP = 126;

// Lien partagé (?lieu=…) : on ouvre la fiche, puis on nettoie l'adresse
// pour qu'une actualisation reparte de zéro (Paris, sans filtre).
const sharedPlace = allPlaces.find((p) => p.id === new URLSearchParams(location.search).get("lieu")) ?? null;
if (location.search) history.replaceState(null, "", location.pathname);

function boundsOf(points: LatLng[]): BBox {
  const xs = points.map((p) => p.lng);
  const ys = points.map((p) => p.lat);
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
  const [focusArr, setFocusArr] = useState<number | null>(null);
  const [tab, setTab] = useState<DockTab | null>(null);
  const [home, setHome] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(sharedPlace?.id ?? null);
  const [surprised, setSurprised] = useState(false);
  const [arrBounds, setArrBounds] = useState<Record<number, BBox>>({});

  const [me, setMe] = useState<MyPosition | null>(null);
  const [locState, setLocState] = useState<LocState>("idle");
  const [geoError, setGeoError] = useState<GeoError | null>(null);
  const [pickingMe, setPickingMe] = useState(false);

  const selected = allPlaces.find((p) => p.id === selectedId) ?? null;
  const cardOpen = !pickingMe && (selected !== null || home || tab === "list" || tab === "near");

  useEffect(() => {
    loadArrBounds().then(setArrBounds).catch(() => {});
  }, []);

  /* ---------- Données dérivées ---------- */

  const filtered = useMemo(
    () =>
      allPlaces.filter(
        (p) =>
          matchesQuery(p, filters.query) &&
          (!filters.halal || isHalalCertified(p)) &&
          (filters.cats.size === 0 || filters.cats.has(p.category)) &&
          (filters.menus.size === 0 || (p.menu !== undefined && filters.menus.has(p.menu))) &&
          (filters.prices.size === 0 || filters.prices.has(p.price)) &&
          (!filters.toTryOnly || p.status === "a-tester"),
      ),
    [filters],
  );

  const results = useMemo(
    () => (focusArr === null ? filtered : filtered.filter((p) => p.arrondissement === focusArr)),
    [filtered, focusArr],
  );

  const counts = useMemo(() => {
    const cats = Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, 0])) as Record<Category, number>;
    const menus: Record<Menu, number> = { poisson: 0, vege: 0 };
    let halal = 0;
    for (const p of allPlaces) {
      cats[p.category]++;
      if (p.menu) menus[p.menu]++;
      if (isHalalCertified(p)) halal++;
    }
    return { halal, cats, menus };
  }, []);

  const mapPins = useMemo(
    () => (selected && !filtered.includes(selected) ? [...filtered, selected] : filtered),
    [filtered, selected],
  );

  /* ---------- Caméra ---------- */

  const padding = useCallback(
    (withCard = cardOpen) =>
      wide
        ? { left: withCard ? 440 : 60, top: withCard ? 80 : 140, right: 60, bottom: 120 }
        : { left: 30, top: 170, right: 30, bottom: withCard ? window.innerHeight * 0.56 + 110 : 150 },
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

  // Cadre Paris intra-muros (sans les bois, pour garder un zoom lisible sur mobile)
  const flyToParis = useCallback(
    (withCard = false) => {
      const pad = padding(withCard);
      mapRef.current?.fitBounds(
        [
          [2.262, 48.818],
          [2.414, 48.902],
        ],
        { padding: wide ? pad : { ...pad, left: 4, right: 4 }, duration: 900 },
      );
    },
    [padding, wide],
  );

  const fitAround = useCallback(
    (pos: LatLng) => {
      const near = [...filtered].sort((a, b) => distance(pos, a) - distance(pos, b)).slice(0, 4);
      const map = mapRef.current;
      if (!map) return;
      if (near.length === 0) map.flyTo({ center: [pos.lng, pos.lat], zoom: 15, padding: padding(true) });
      else map.fitBounds(boundsOf([pos, ...near]), { padding: padding(true), duration: 900, maxZoom: 16 });
    },
    [filtered, padding],
  );

  /* ---------- Actions ---------- */

  const select = useCallback(
    (id: string) => {
      const p = allPlaces.find((x) => x.id === id);
      if (!p) return;
      setSelectedId(id);
      setSurprised(false);
      setHome(false);
      flyToPlace(p);
    },
    [flyToPlace],
  );

  const closeCard = useCallback(() => {
    if (selectedId) setSelectedId(null);
    else if (home) setHome(false);
    else setTab(null);
  }, [selectedId, home]);

  const pickArr = useCallback(
    (n: number | null) => {
      setFocusArr(n);
      setSelectedId(null);
      if (n !== null && arrBounds[n]) {
        mapRef.current?.fitBounds(arrBounds[n], { padding: padding(false), duration: 900 });
      } else if (n === null) {
        flyToParis();
      }
    },
    [arrBounds, padding, flyToParis],
  );

  const locate = useCallback(async () => {
    setLocState("locating");
    setGeoError(null);
    try {
      const pos = await getPosition();
      setMe({ ...pos, source: "gps" });
      setLocState("ok");
      fitAround(pos);
    } catch (e) {
      setGeoError(e as GeoError);
      setLocState("error");
    }
  }, [fitAround]);

  const setManual = (pos: LatLng, label?: string) => {
    setMe({ ...pos, source: "manuel", label });
    setLocState("ok");
    setGeoError(null);
    setPickingMe(false);
    setTab("near");
    fitAround(pos);
  };

  const onTab = (t: DockTab) => {
    setSelectedId(null);
    setHome(false);
    setPickingMe(false);
    if (t === tab) {
      setTab(null);
      return;
    }
    setTab(t);
    if (t === "arr") flyToParis(false);
    if (t === "near") {
      if (me) fitAround(me);
      else locate();
    }
  };

  const surprise = () => {
    const pool = (results.length ? results : allPlaces).filter((p) => p.id !== selectedId);
    if (pool.length === 0) return;
    const p = pool[Math.floor(Math.random() * pool.length)];
    setSelectedId(p.id);
    setSurprised(true);
    setHome(false);
    setPickingMe(false);
    flyToPlace(p);
  };

  const goHome = () => {
    if (home) {
      setHome(false);
      return;
    }
    setFilters(emptyFilters());
    setFocusArr(null);
    setSelectedId(null);
    setTab(null);
    setPickingMe(false);
    setHome(true);
    flyToParis(true);
  };

  /* ---------- Clavier ---------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        if (typing) (e.target as HTMLElement).blur();
        else if (pickingMe) setPickingMe(false);
        else closeCard();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeCard, pickingMe]);

  const onMapReady = useCallback(() => {
    if (sharedPlace) mapRef.current?.jumpTo({ center: [sharedPlace.lng, sharedPlace.lat], zoom: 15.2, padding: padding(true) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setFiltersAndShow = (f: Filters) => {
    setFilters(f);
    if (f.query !== filters.query && f.query && tab !== "list") {
      setTab("list");
      setSelectedId(null);
      setHome(false);
    }
  };

  /* ---------- Contenu de la carte flottante ---------- */

  const filteredHint = hasActiveFilters(filters) || focusArr !== null;
  const clearAll = () => {
    setFilters(emptyFilters());
    pickArr(null);
  };
  const empty = (
    <>
      <p className="font-display text-[18px] font-extrabold tracking-[-0.02em]">Rien par ici</p>
      <p className="mt-1 text-[14px] text-[var(--ink-2)]">
        {filteredHint ? "Aucune adresse ne correspond. Retire un filtre pour en voir plus." : "Aucune adresse pour l’instant."}
      </p>
      {filteredHint && (
        <button type="button" onClick={clearAll} className="mt-4 h-10 rounded-full bg-[var(--azzurro)] px-5 text-[14px] font-bold text-white">
          Tout afficher
        </button>
      )}
    </>
  );

  let title: React.ReactNode = null;
  let subtitle: React.ReactNode = null;
  let cover: React.ReactNode = null;
  let body: React.ReactNode = null;
  let tall = false;
  let viewKey = "none";

  if (selected) {
    viewKey = `place-${selected.id}`;
    cover = <PlaceCover place={selected} size="lg" className="h-[120px] shrink-0" />;
    title = selected.name;
    subtitle = (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {surprised && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gold)] px-2 py-0.5 text-[12px] font-bold text-[var(--nero)]">
            <Dices size={12} strokeWidth={2.6} aria-hidden />
            Tiré au sort
          </span>
        )}
        {selected.cuisine}, {arrLabel(selected.arrondissement)}
      </span>
    );
    body = <PlaceCard place={selected} me={me} />;
  } else if (home) {
    viewKey = "home";
    cover = <HomeCover />;
    tall = true;
    body = (
      <HomeCard
        total={allPlaces.length}
        quartiers={new Set(allPlaces.map((p) => p.arrondissement)).size}
        halal={counts.halal}
        onSurprise={surprise}
        onList={() => {
          setHome(false);
          setTab("list");
        }}
      />
    );
  } else if (tab === "list") {
    viewKey = "list";
    tall = true;
    title = focusArr ? `${arrShort(focusArr)}, ${ARR_NAMES[focusArr]}` : "Nos adresses";
    subtitle = filteredHint
      ? `${results.length} adresse${results.length > 1 ? "s" : ""} avec ces filtres`
      : `${allPlaces.length} adresses, testées ou à tester`;
    body = (
      <AddressesPanel
        places={results}
        filters={filters}
        setFilters={setFilters}
        me={me}
        onSelect={select}
        onAskLocation={locate}
        showShelves={!filteredHint}
        empty={empty}
      />
    );
  } else if (tab === "near") {
    viewKey = "near";
    title = "Près de moi";
    subtitle =
      locState === "ok" ? "Les adresses les plus proches." : locState === "locating" ? null : "Dis-nous où tu es.";
    body = (
      <NearPanel
        state={locState}
        error={geoError}
        me={me}
        places={filtered}
        onRetry={locate}
        onManual={(s: Suggestion) => setManual(s, s.label)}
        onPickOnMap={() => setPickingMe(true)}
        onChange={() => {
          setLocState("choosing");
          setGeoError(null);
        }}
        onSelect={select}
      />
    );
  }

  const arrHint = tab === "arr" && !selected && !pickingMe;
  const focusCount = focusArr ? results.length : 0;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <MapView
        ref={mapRef}
        places={mapPins}
        selectedId={selectedId}
        me={me}
        focusArr={focusArr}
        pickingArr={tab === "arr" && !selected}
        pickingMe={pickingMe}
        onSelect={select}
        onPickArr={pickArr}
        onReady={onMapReady}
        onPickMe={(lat, lng) => setManual({ lat, lng }, "Point choisi sur la carte")}
        onBackgroundClick={() => {
          searchRef.current?.blur();
          if (selectedId) setSelectedId(null);
          else if (home) setHome(false);
          else if (tab !== "arr") setTab(null);
        }}
      />

      <div
        className="fixed z-20"
        style={wide ? { left: 12, top: 12, width: 400 } : { left: 10, right: 10, top: "max(10px, env(safe-area-inset-top))" }}
      >
        <TopBar
          ref={searchRef}
          filters={filters}
          setFilters={setFiltersAndShow}
          counts={counts}
          focusArr={focusArr}
          onClearArr={() => pickArr(null)}
          onSearchFocus={() => {
            if (!wide) {
              setSelectedId(null);
              setHome(false);
              setTab("list");
            }
          }}
          onLogo={goHome}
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
        cover={cover}
        tall={tall}
        onClose={closeCard}
      >
        {body}
      </Card>

      <MapHint show={arrHint && focusArr === null}>
        <span className="pr-3">Touche l’arrondissement de ton choix</span>
      </MapHint>
      <MapHint show={arrHint && focusArr !== null} onClose={() => pickArr(null)}>
        <span className="font-display text-[16px] font-extrabold">{focusArr && arrShort(focusArr)}</span>
        <span>{focusArr && ARR_NAMES[focusArr]}</span>
        <span className="text-[var(--ink-2)]">
          {focusCount} adresse{focusCount > 1 ? "s" : ""}
        </span>
        {focusCount > 0 && (
          <button
            type="button"
            onClick={() => setTab("list")}
            className="ml-1 h-8 rounded-full bg-[var(--azzurro)] px-3.5 text-[13px] font-bold text-white"
          >
            Voir
          </button>
        )}
      </MapHint>
      <MapHint show={pickingMe} onClose={() => setPickingMe(false)}>
        <Hand size={16} className="text-[var(--azzurro)]" aria-hidden />
        <span>Touche la carte là où tu es</span>
      </MapHint>

      <Dock active={selected || home ? null : tab} onTab={onTab} onSurprise={surprise} />
    </div>
  );
}
