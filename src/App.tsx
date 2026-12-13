import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MapRef } from "react-map-gl/mapbox";
import { Dices, Hand } from "lucide-react";
import { places as allPlaces } from "./data/places";
import type { Category, Cuisine, Place } from "./data/types";
import { MapView } from "./components/MapView";
import { TopBar, emptyFilters, hasActiveFilters, type Filters, type StatusFilter } from "./components/TopBar";
import { CuisinePicker } from "./components/CuisinePicker";
import { Dock, type DockTab } from "./components/Dock";
import { Card } from "./components/Card";
import { AddressesPanel, inStatus } from "./components/AddressesPanel";
import { AccountPanel } from "./components/AccountPanel";
import { SurprisePanel, noSurpriseFilters, surprisePool } from "./components/SurprisePanel";
import { NearPanel, type LocState } from "./components/NearPanel";
import { PlaceCard } from "./components/PlaceCard";
import { PlaceCover } from "./components/PlaceCover";
import { HomeCard, HomeCover } from "./components/HomeCard";
import { MapHint } from "./components/MapHint";
import { useMediaQuery } from "./lib/hooks";
import { useTheme } from "./lib/theme";
import { useAccount, type Entries, type Entry } from "./lib/account";
import { ARR_NAMES, loadArrBounds, type BBox } from "./lib/arrondissements";
import { CATEGORIES, CUISINES, isHalalCertified, taste, type Taste } from "./lib/categories";
import { getPosition, type GeoError, type LatLng, type MyPosition } from "./lib/geo";
import { arrLabel, arrShort, distance, matchesQuery, onePerBrand } from "./lib/utils";

const DESKTOP_CARD_TOP = 126;
const NO_ENTRIES: Entries = {};

// Lien partagé (?lieu=…) : on ouvre la fiche, puis on nettoie l'adresse
// pour qu'une actualisation reparte de zéro (Paris, sans filtre).
const sharedPlace = allPlaces.find((p) => p.id === new URLSearchParams(location.search).get("lieu")) ?? null;
if (location.search) history.replaceState(null, "", location.pathname);

export default function App() {
  const wide = useMediaQuery("(min-width: 768px)");
  const mapRef = useRef<MapRef>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [theme, toggleTheme] = useTheme();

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
  /** Panneau ouvert par-dessus le reste : le fermer ramène à ce qu'il y avait dessous */
  const [panel, setPanel] = useState<"cuisine" | "surprise" | "account" | null>(null);
  const cuisineOpen = panel === "cuisine";
  const [surpriseFilters, setSurpriseFilters] = useState(noSurpriseFilters);

  const accountApi = useAccount();
  const entries = accountApi.account?.entries ?? NO_ENTRIES;
  // Geste fait sans compte (cœur, testé…) : appliqué dès que le compte existe
  const pending = useRef<(() => void) | null>(null);

  const selected = allPlaces.find((p) => p.id === selectedId) ?? null;
  // Boutiques de la même enseigne, par arrondissement
  const branches = useMemo(
    () => allPlaces.filter((p) => p.brand === selected?.brand).sort((a, b) => a.arrondissement - b.arrondissement),
    [selected?.brand],
  );
  const cardOpen = !pickingMe && (panel !== null || selected !== null || home || tab === "list" || tab === "near");

  useEffect(() => {
    loadArrBounds().then(setArrBounds).catch(() => {});
  }, []);

  /* ---------- Données dérivées ---------- */

  // Tous les filtres sauf le carnet (favoris, testées, à tester) et l'arrondissement
  const base = useMemo(
    () =>
      allPlaces.filter(
        (p) =>
          matchesQuery(p, filters.query) &&
          (!filters.halal || isHalalCertified(p)) &&
          (filters.taste === null || taste(p) === filters.taste) &&
          (filters.cats.size === 0 || filters.cats.has(p.category)) &&
          (filters.cuisines.size === 0 || filters.cuisines.has(p.cuisine)) &&
          (filters.prices.size === 0 || filters.prices.has(p.price)),
      ),
    [filters],
  );

  const filtered = useMemo(
    () => (filters.status === "all" ? base : base.filter((p) => inStatus(entries[p.brand], filters.status))),
    [base, filters.status, entries],
  );

  const inArr = useCallback((list: Place[]) => (focusArr === null ? list : list.filter((p) => p.arrondissement === focusArr)), [focusArr]);
  const results = useMemo(() => inArr(filtered), [inArr, filtered]);

  // La liste montre une ligne par enseigne, sauf dans un arrondissement où chaque boutique compte
  const listCount = focusArr === null ? onePerBrand(results).length : results.length;

  const counts = useMemo(() => {
    const cats = Object.fromEntries(Object.keys(CATEGORIES).map((k) => [k, 0])) as Record<Category, number>;
    const cuisines = Object.fromEntries(Object.keys(CUISINES).map((k) => [k, 0])) as Record<Cuisine, number>;
    const tastes: Record<Taste, number> = { sale: 0, sucre: 0 };
    let halal = 0;
    for (const p of onePerBrand(allPlaces)) {
      cats[p.category]++;
      tastes[taste(p)]++;
      cuisines[p.cuisine]++;
      if (isHalalCertified(p)) halal++;
    }
    return { halal, tastes, cats, cuisines };
  }, []);

  // Quartiers : aucun pin tant qu'on n'a pas choisi d'arrondissement, puis ceux de l'arrondissement
  const mapPins = useMemo(() => {
    if (tab === "arr" && focusArr === null && !selected) return [];
    return selected && !results.includes(selected) ? [...results, selected] : results;
  }, [results, selected, tab, focusArr]);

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

  // Cadre une zone : centre et zoom calculés ici, puis flyTo avec une marge explicite.
  // (fitBounds / cameraForBounds gardaient la marge d'un déplacement précédent et décentraient la carte.)
  const flyToBox = useCallback(
    ([[w, s], [e, n]]: BBox, pad: { top: number; bottom: number; left: number; right: number }) => {
      const map = mapRef.current;
      if (!map) return;
      const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
      const spanX = ((e - w) / 360) * 512;
      const spanY = ((mercY(n) - mercY(s)) / (2 * Math.PI)) * 512;
      const availW = Math.max(window.innerWidth - pad.left - pad.right, 120);
      const availH = Math.max(window.innerHeight - pad.top - pad.bottom, 120);
      const zoom = Math.min(Math.log2(Math.min(availW / spanX, availH / spanY)), 16);
      const cy = (mercY(n) + mercY(s)) / 2;
      const lat = (2 * Math.atan(Math.exp(cy)) - Math.PI / 2) * (180 / Math.PI);
      map.stop();
      map.flyTo({ center: [(w + e) / 2, lat], zoom, padding: pad, duration: 900 });
    },
    [],
  );

  // Paris intra-muros (sans les bois, pour garder un zoom lisible sur mobile)
  const flyToParis = useCallback(
    (withCard = false) => {
      const base = padding(withCard);
      flyToBox(
        [
          [2.262, 48.818],
          [2.414, 48.902],
        ],
        wide ? base : { ...base, left: 4, right: 4 },
      );
    },
    [padding, wide, flyToBox],
  );

  // Centre sur une position à zoom fixe, dans la partie de carte visible au-dessus de la carte flottante.
  // (Un cadrage « fitBounds » avec une grosse marge partait parfois très loin de Paris sur mobile.)
  const centerOn = useCallback(
    (pos: LatLng) => {
      const map = mapRef.current;
      if (!map) return;
      map.stop();
      const h = window.innerHeight;
      map.flyTo({
        center: [pos.lng, pos.lat],
        zoom: 14.6,
        padding: wide
          ? { left: 440, top: 80, right: 60, bottom: 120 }
          : { left: 0, right: 0, top: 120, bottom: Math.min(Math.round(h * 0.56) + 100, h - 260) },
        duration: 900,
      });
    },
    [wide],
  );

  /* ---------- Actions ---------- */

  const select = useCallback(
    (id: string) => {
      const p = allPlaces.find((x) => x.id === id);
      if (!p) return;
      setSelectedId(id);
      setSurprised(false);
      setHome(false);
      setPanel(null);
      flyToPlace(p);
    },
    [flyToPlace],
  );

  // Autre boutique de l'enseigne : si un arrondissement est mis en avant, il suit l'adresse
  const selectBranch = (id: string) => {
    const p = allPlaces.find((x) => x.id === id);
    if (p && focusArr !== null) setFocusArr(p.arrondissement);
    select(id);
  };

  const closeCard = useCallback(() => {
    if (panel) setPanel(null);
    else if (selectedId) setSelectedId(null);
    else if (home) setHome(false);
    else setTab(null);
  }, [selectedId, home, panel]);

  const pickArr = useCallback(
    (n: number | null) => {
      setFocusArr(n);
      setSelectedId(null);
      if (n !== null && arrBounds[n]) {
        flyToBox(arrBounds[n], { ...padding(false), left: 16, right: 16 });
      } else if (n === null) {
        flyToParis();
      }
    },
    [arrBounds, padding, flyToParis, flyToBox],
  );

  const locate = useCallback(async () => {
    setLocState("locating");
    setGeoError(null);
    try {
      const pos = await getPosition();
      setMe({ ...pos, source: "gps" });
      setLocState("ok");
      centerOn(pos);
    } catch (e) {
      setGeoError(e as GeoError);
      setLocState("error");
    }
  }, [centerOn]);

  const setManual = (pos: LatLng, label?: string) => {
    setMe({ ...pos, source: "manuel", label });
    setLocState("ok");
    setGeoError(null);
    setPickingMe(false);
    setTab("near");
    centerOn(pos);
  };

  const dockActive = selected || home || panel ? null : tab;

  const onTab = (t: DockTab) => {
    setPanel(null);
    setSelectedId(null);
    setHome(false);
    setPickingMe(false);
    if (t === dockActive) {
      // Deuxième appui : on ferme, comme Adresses et Près de moi (et on quitte l'arrondissement choisi)
      if (t === "arr") setFocusArr(null);
      setTab(null);
      return;
    }
    // Quartiers : toujours Paris entier, sans arrondissement choisi
    if (t === "arr") {
      setTab("arr");
      setFocusArr(null);
      flyToParis(false);
      return;
    }
    setTab(t);
    if (t === "near") {
      if (me) {
        setLocState("ok");
        centerOn(me);
      } else locate();
    }
  };

  const surprise = () => {
    const all = surprisePool(allPlaces, surpriseFilters, entries);
    const others = all.filter((p) => p.brand !== selected?.brand);
    const pool = others.length ? others : all;
    if (pool.length === 0) return;
    // On tire d'abord l'enseigne, puis la boutique : une chaîne n'a pas plus de chances qu'un resto unique
    const draw = (list: Place[]) => list[Math.floor(Math.random() * list.length)];
    const { brand } = draw(onePerBrand(pool));
    const p = draw(pool.filter((x) => x.brand === brand));
    setSelectedId(p.id);
    setSurprised(true);
    setHome(false);
    setPanel(null);
    setPickingMe(false);
    flyToPlace(p);
  };

  const openPanel = (p: "surprise" | "account") => {
    setPickingMe(false);
    setPanel(panel === p ? null : p);
  };

  /** Onglets et tuiles du carnet : la liste filtrée, ou la création du compte s'il n'y en a pas. */
  const showStatus = (st: StatusFilter, reset = false) => {
    const show = () => {
      setFilters((f) => ({ ...(reset ? emptyFilters() : f), status: st }));
      if (reset) setFocusArr(null);
      setPanel(null);
      setSelectedId(null);
      setHome(false);
      setTab("list");
    };
    if (st === "all" || accountApi.account) return show();
    pending.current = show;
    setPanel("account");
  };

  const editEntry = (brand: string, patch: Partial<Omit<Entry, "t">>) => {
    if (accountApi.account) return accountApi.update(brand, patch);
    pending.current = () => {
      accountApi.update(brand, patch);
      setPanel(null);
    };
    setPanel("account");
  };

  // Déconnexion : plus de carnet, donc plus de filtre dessus
  const connected = accountApi.account !== null;
  useEffect(() => {
    if (!connected) {
      setFilters((f) => (f.status === "all" ? f : { ...f, status: "all" }));
      setSurpriseFilters((f) => (f.todo ? { ...f, todo: false } : f));
    }
  }, [connected]);
  // Panneau refermé sans créer de compte : on oublie le geste
  useEffect(() => {
    if (panel !== "account") pending.current = null;
  }, [panel]);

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
    setPanel(null);
    setHome(true);
    // La carte ne bouge pas : l'accueil s'ouvre par-dessus la vue actuelle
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

  const top = [...allPlaces].filter((p) => (p.rating ?? 0) >= 8).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
  const highlight = top
    ? { place: top, label: "Coup de cœur de Samy" }
    : allPlaces.length
      ? { place: onePerBrand(allPlaces).at(-1)!, label: "Dernière adresse ajoutée" }
      : null;

  let title: React.ReactNode = null;
  let subtitle: React.ReactNode = null;
  let cover: React.ReactNode = null;
  let body: React.ReactNode = null;
  let tall = false;
  let viewKey = "none";

  if (cuisineOpen) {
    viewKey = "cuisines";
    tall = true;
    title = "Cuisine";
    subtitle = "Choisis une ou plusieurs cuisines.";
    body = (
      <CuisinePicker
        filters={filters}
        setFilters={setFilters}
        counts={counts.cuisines}
        resultCount={listCount}
        onDone={() => {
          setPanel(null);
          setTab("list");
        }}
      />
    );
  } else if (panel === "surprise") {
    viewKey = "surprise";
    tall = true;
    title = "Surprise";
    subtitle = "Choisis une envie, ou laisse faire le hasard.";
    body = <SurprisePanel places={allPlaces} entries={entries} filters={surpriseFilters} setFilters={setSurpriseFilters} onGo={surprise} />;
  } else if (panel === "account") {
    viewKey = "account";
    tall = true;
    title = accountApi.account && !accountApi.conflict ? accountApi.account.name : "Ton carnet";
    body = (
      <AccountPanel
        api={accountApi}
        onReady={() => {
          const then = pending.current;
          pending.current = null;
          then?.();
        }}
        onStatus={(st) => showStatus(st, true)}
      />
    );
  } else if (selected) {
    viewKey = `place-${selected.brand}`; // même carte quand on passe d'une boutique à l'autre
    cover = <PlaceCover place={selected} size={wide ? "lg" : "md"} className={`${wide ? "h-[170px]" : "h-[124px]"} shrink-0`} />;
    title = selected.name;
    subtitle = (
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {surprised && (
          <button
            type="button"
            onClick={surprise}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surprise)] px-3 text-[13px] font-bold text-[var(--on-surprise)] active:scale-95"
          >
            <Dices size={14} strokeWidth={2.6} aria-hidden />
            Une autre
          </button>
        )}
        {selected.specialty}, {arrLabel(selected.arrondissement)}
      </span>
    );
    body = <PlaceCard place={selected} branches={branches} me={me} onSelect={selectBranch} entry={entries[selected.brand]} likes={accountApi.likes[selected.brand] ?? 0} onEntry={(patch) => editEntry(selected.brand, patch)} />;
  } else if (home) {
    viewKey = "home";
    cover = <HomeCover />;
    tall = true;
    body = (
      <HomeCard
        entries={accountApi.account?.entries ?? null}
        onAccount={() => openPanel("account")}
        highlight={highlight}
        onStatus={(st) => showStatus(st, true)}
        onSelect={select}
        onSurprise={() => openPanel("surprise")}
        onList={() => {
          setHome(false);
          setTab("list");
        }}
      />
    );
  } else if (tab === "list") {
    viewKey = "list";
    tall = true;
    title = focusArr ? `${arrShort(focusArr)}, ${ARR_NAMES[focusArr]}` : filters.status !== "all" ? "Mon carnet" : "Les adresses de Samy";
    subtitle = hasActiveFilters({ ...filters, status: "all" }) || focusArr !== null
      ? `${listCount} adresse${listCount > 1 ? "s" : ""} avec ces filtres`
      : null;
    body = (
      <AddressesPanel
        places={results}
        entries={entries}
        likes={accountApi.likes}
        onStatus={showStatus}
        grouped={focusArr === null}
        allForCounts={focusArr === null ? onePerBrand(base) : inArr(base)}
        filters={filters}
        setFilters={setFilters}
        me={me}
        onSelect={select}
        onAskLocation={locate}
        showShelf={!hasActiveFilters({ ...filters, status: "all" }) && focusArr === null && filters.status === "all"}
        empty={empty}
      />
    );
  } else if (tab === "near") {
    viewKey = "near";
    title = "Près de moi";
    subtitle =
      locState === "ok" ? "Les adresses les plus proches." : locState === "locating" ? null : "Localise-toi ou touche la carte là où tu es.";
    body = (
      <NearPanel
        state={locState}
        error={geoError}
        me={me}
        places={filtered}
        entries={entries}
        likes={accountApi.likes}
        onRetry={locate}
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
        theme={theme}
        places={mapPins}
        entries={entries}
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
          if (panel) setPanel(null);
          else if (selectedId) setSelectedId(null);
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
          cuisineOpen={cuisineOpen}
          onCuisine={() => {
            if (cuisineOpen) setPanel(null);
            else {
              setPanel("cuisine");
              setPickingMe(false);
            }
          }}
          focusArr={focusArr}
          onClearArr={() => pickArr(null)}
          userName={accountApi.account?.name ?? null}
          onAccount={() => openPanel("account")}
          onSearchFocus={() => {
            setPanel(null);
            if (!wide) {
              setSelectedId(null);
              setHome(false);
              setTab("list");
            }
          }}
          onLogo={goHome}
          theme={theme}
          onToggleTheme={toggleTheme}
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
        <Hand size={16} className="text-[var(--azzurro-text)]" aria-hidden />
        <span>Touche la carte là où tu es</span>
      </MapHint>

      <Dock active={dockActive} onTab={onTab} surpriseOpen={panel === "surprise"} onSurprise={() => openPanel("surprise")} />
    </div>
  );
}
