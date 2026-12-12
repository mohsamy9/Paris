import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import { places as allPlaces } from "./data/places";
import type { Diet } from "./data/types";
import { MapView } from "./components/MapView";
import { MapControls } from "./components/MapControls";
import { Panel } from "./components/Panel";
import { Sheet, type Snap } from "./components/Sheet";
import { BrowseHeader, BrowseList, emptyFilters, hasActiveFilters, type Filters } from "./components/Browse";
import { DetailBody, DetailHeader } from "./components/Detail";
import { useIsDesktop } from "./lib/hooks";
import { PARIS, distance, matchesQuery } from "./lib/utils";

const PANEL_W = 380;

function placeFromUrl() {
  const id = new URLSearchParams(location.search).get("lieu");
  return allPlaces.find((p) => p.id === id) ?? null;
}

export default function App() {
  const isDesktop = useIsDesktop();
  const mapRef = useRef<MapRef>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [initialPlace] = useState(placeFromUrl);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [selectedId, setSelectedId] = useState<string | null>(initialPlace?.id ?? null);
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [snap, setSnap] = useState<Snap>(initialPlace ? "half" : "peek");
  const sheetVisible = useRef(0);

  const selected = allPlaces.find((p) => p.id === selectedId) ?? null;

  const results = useMemo(() => {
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

  const counts = useMemo(() => {
    const c: Record<Diet, number> = { halal: 0, poisson: 0, vege: 0 };
    for (const p of allPlaces) if (p.diet) c[p.diet]++;
    return c;
  }, []);

  const mapPins = useMemo(
    () => (selected && !results.includes(selected) ? [...results, selected] : results),
    [results, selected],
  );

  /* ---------- Carte ---------- */

  const padding = useCallback(
    () =>
      isDesktop
        ? { left: PANEL_W + 24, top: 40, right: 72, bottom: 40 }
        : { left: 24, top: 64, right: 24, bottom: Math.max(sheetVisible.current, window.innerHeight * 0.5) + 16 },
    [isDesktop],
  );

  const select = useCallback(
    (id: string) => {
      const p = allPlaces.find((x) => x.id === id);
      if (!p) return;
      setSelectedId(id);
      if (!isDesktop) setSnap("half");
      const map = mapRef.current;
      if (map) {
        map.flyTo({
          center: [p.lng, p.lat],
          zoom: Math.max(map.getZoom(), 15),
          padding: isDesktop ? padding() : { ...padding(), bottom: window.innerHeight * 0.5 + 16 },
          duration: 700,
        });
      }
    },
    [isDesktop, padding],
  );

  const closeDetail = useCallback(() => {
    setSelectedId(null);
    if (!isDesktop) setSnap("peek");
  }, [isDesktop]);

  const fitAll = useCallback(() => {
    const map = mapRef.current;
    const pts = results.length ? results : allPlaces;
    if (!map || pts.length === 0) return;
    if (pts.length === 1) {
      map.flyTo({ center: [pts[0].lng, pts[0].lat], zoom: 15, padding: padding() });
      return;
    }
    const lngs = pts.map((p) => p.lng);
    const lats = pts.map((p) => p.lat);
    map.fitBounds(
      [
        [Math.min(...lngs), Math.min(...lats)],
        [Math.max(...lngs), Math.max(...lats)],
      ],
      { padding: padding(), duration: 700, maxZoom: 15 },
    );
  }, [results, padding]);

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLoc(loc);
        setLocating(false);
        mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 14.5, padding: padding(), duration: 800 });
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Lien partagé (?lieu=…) : on centre le lieu dans la partie visible de la carte
  const onMapReady = useCallback(() => {
    if (!initialPlace) return;
    mapRef.current?.jumpTo({
      center: [initialPlace.lng, initialPlace.lat],
      zoom: 15,
      padding: isDesktop ? padding() : { ...padding(), bottom: window.innerHeight * 0.5 + 16 },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- URL et clavier ---------- */

  useEffect(() => {
    const url = selectedId ? `?lieu=${selectedId}` : location.pathname;
    history.replaceState(null, "", url);
  }, [selectedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setSelectedId(null);
        if (!isDesktop) setSnap("full");
        requestAnimationFrame(() => searchRef.current?.focus());
      } else if (e.key === "Escape") {
        if (selectedId) closeDetail();
        else if (typing) (e.target as HTMLElement).blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, closeDetail, isDesktop]);

  /* ---------- Contenu du panneau ---------- */

  const header = selected ? (
    <DetailHeader place={selected} onClose={closeDetail} />
  ) : (
    <BrowseHeader
      ref={searchRef}
      filters={filters}
      setFilters={setFilters}
      counts={counts}
      showBrand={isDesktop}
      total={allPlaces.length}
      onSearchFocus={isDesktop ? undefined : () => setSnap("full")}
    />
  );

  const body = selected ? (
    <DetailBody place={selected} userLoc={userLoc} />
  ) : (
    <BrowseList
      places={results}
      userLoc={userLoc}
      onSelect={select}
      filtered={hasActiveFilters(filters)}
      onClearFilters={() => setFilters(emptyFilters())}
    />
  );

  const viewKey = selected ? `detail-${selected.id}` : "browse";

  return (
    <div className="relative h-full w-full overflow-hidden">
      <MapView
        ref={mapRef}
        places={mapPins}
        selectedId={selectedId}
        userLoc={userLoc}
        onSelect={select}
        initialView={initialPlace ? { longitude: initialPlace.lng, latitude: initialPlace.lat, zoom: 15 } : PARIS}
        onReady={onMapReady}
        onBackgroundClick={() => {
          if (selectedId) closeDetail();
          else if (!isDesktop) setSnap("peek");
          searchRef.current?.blur();
        }}
      />

      <MapControls locating={locating} onLocate={locate} onRecenter={fitAll} />

      {isDesktop ? (
        <Panel viewKey={viewKey} header={header}>
          {body}
        </Panel>
      ) : (
        <Sheet
          snap={snap}
          onSnapChange={setSnap}
          onVisibleHeight={(h) => (sheetVisible.current = h)}
          viewKey={viewKey}
          header={header}
        >
          {body}
        </Sheet>
      )}
    </div>
  );
}
