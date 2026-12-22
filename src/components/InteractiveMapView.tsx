import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  LocateFixed,
  MapPin as MapPinIcon,
  Minus,
  Plus,
  Search,
  Tag,
  X,
} from 'lucide-react';
import type { MapCategory, MapPin, MapRegion } from '../types/stardew';
import { useFarmStore } from '../state/useFarmStore';
import { MAP_PINS } from '../data/mapPins';
import { VILLAGERS } from '../data/villagers';
import { findCatalogItemByName } from '../data/items';
import {
  CATEGORY_SPRITES,
  FARM_MAP_ASSETS,
  FARM_TYPE_ORDER,
  PIN_PREVIEW_IMAGES,
  WORLD_MAP_ASSETS,
  getNpcIconUrl,
  getPinSpriteUrl,
  type FarmType,
} from '../data/mapAssets';
import { AtlasArtwork } from './AtlasArtwork';

interface InteractiveMapViewProps {
  selectedPinId: string | null;
  onSelectPin: (pinId: string | null) => void;
  onOpenVillager: (villagerId: string) => void;
  onOpenItem: (itemId: string) => void;
}

const CATEGORY_COLORS: Record<MapCategory, string> = {
  Shop: '#C47516',
  Residence: '#A64B3A',
  Fishing: '#2A7094',
  Foraging: '#3B7538',
  Mining: '#6E5A78',
  Landmark: '#8A5B24',
  Transport: '#4A7348',
};

const CATEGORIES: ('All' | MapCategory)[] = [
  'All',
  'Shop',
  'Residence',
  'Fishing',
  'Foraging',
  'Mining',
  'Landmark',
  'Transport',
];

const QUICK_SEARCHES = ['Auto-Petter', 'Hardwood', 'Red Cabbage', 'Walnuts', 'Stardrop', 'Legend'];

// Exact 4x integer scale of Stardew Valley 1.6's native 300x180 World Map (5:3 ratio)
const MAP_W = 1200;
const MAP_H = 720;

const SHORT_PIN_LABELS: Record<string, string> = {
  'skull-cavern': 'Skull Cavern',
  'robins-carpentry': "Robin's Shop",
  'linus-tent': "Linus's Tent",
  'railroad-spa': 'Railroad & Spa',
  'mountain-lake': 'Mountain Lake',
  'the-mines': 'The Mines',
  'the-quarry': 'The Quarry',
  'bookseller-hill': 'Bookseller',
  'community-center': 'Community Ctr',
  'pierres-store': "Pierre's",
  'harveys-clinic': 'Clinic',
  'town-square': 'Town Square',
  'stardrop-saloon': 'Saloon',
  'trailer-pam-house': "Pam's / Trailer",
  'mayors-manor': "Mayor's Manor",
  'the-sewers': 'The Sewers',
  museum: 'Museum',
  jojamart: 'Joja / Theater',
  'the-beach': 'Beach Pier',
  'willys-shop': "Willy's Shop",
  'tide-pools': 'Tide Pools',
  'cindersap-forest': 'Traveling Cart',
  'secret-woods': 'Secret Woods',
  'wizard-tower': "Wizard's Tower",
  'giant-stump': 'Giant Stump',
  'forest-river': 'Hat Mouse',
  'forest-pond': 'Cindersap Lake',
  'desert-oasis': 'The Oasis',
  'desert-trader': 'Desert Trader',
  'island-south': 'Resort & Dock',
  'island-field-office': 'Field Office',
  'island-north': 'Trader & Dig Site',
  'volcano-dungeon': 'Volcano & Forge',
  'island-west': 'Island Farm',
  'qi-walnut-room': "Qi's Walnut Room",
  'birdies-hut': "Birdie's Hut",
  'island-east': "Leo's Jungle",
  'pirate-cove': 'Pirate Cove',
};

// Widely spaced anchor pins shown cleanly at 100% Valley overview
const OVERVIEW_LABEL_PINS = new Set([
  'farm',
  'skull-cavern',
  'railroad-spa',
  'the-mines',
  'the-quarry',
  'secret-woods',
  'cindersap-forest',
  'pierres-store',
  'willys-shop',
  'the-sewers',
]);

// Pins whose label sits cleanly below the token (over open water/cliff) to avoid overlapping northern neighbors
const BELOW_LABEL_PINS = new Set(['willys-shop', 'the-beach', 'tide-pools', 'the-sewers', 'forest-river']);

interface MapZonePreset {
  id: string;
  label: string;
  x: number;
  y: number;
  zoom: number;
}

const VALLEY_ZONES: MapZonePreset[] = [
  { id: 'all', label: 'Whole Valley', x: 50, y: 50, zoom: 1 },
  { id: 'town', label: 'Pelican Town', x: 62, y: 51, zoom: 2.15 },
  { id: 'farm', label: 'Farm & Bus Stop', x: 35, y: 39, zoom: 2.15 },
  { id: 'mountains', label: 'Mountains & Mines', x: 66, y: 18, zoom: 2.15 },
  { id: 'desert', label: 'Calico Desert', x: 13, y: 13, zoom: 2.35 },
  { id: 'forest', label: 'Cindersap & Woods', x: 24, y: 65, zoom: 2.0 },
  { id: 'beach', label: 'The Beach', x: 70, y: 82, zoom: 2.3 },
];

const ISLAND_ZONES: MapZonePreset[] = [
  { id: 'all', label: 'Whole Island', x: 50, y: 50, zoom: 1 },
  { id: 'volcano', label: 'Volcano & Dig Site', x: 51, y: 34, zoom: 2.05 },
  { id: 'west', label: 'West Farm & Qi', x: 27, y: 60, zoom: 2.05 },
  { id: 'south', label: 'South Resort & Dock', x: 52, y: 70, zoom: 2.1 },
  { id: 'east', label: 'East Jungle & Cove', x: 67, y: 55, zoom: 2.05 },
];

export function InteractiveMapView({
  selectedPinId,
  onSelectPin,
  onOpenVillager,
  onOpenItem,
}: InteractiveMapViewProps) {
  const { profile } = useFarmStore();

  const initialPin = useMemo(
    () => (selectedPinId ? MAP_PINS.find((p) => p.id === selectedPinId) ?? null : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const initializedPanRef = useRef(false);
  const [viewportSize, setViewportSize] = useState({ width: 920, height: 552 });

  const [region, setRegion] = useState<MapRegion>(() => initialPin?.region ?? 'valley');
  const [previewFarmType, setPreviewFarmType] = useState<FarmType>(() => profile.farmType);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | MapCategory>('All');
  const [showAllLabels, setShowAllLabels] = useState(false);
  const [hidePins, setHidePins] = useState(false);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [activeZoneId, setActiveZoneId] = useState<string>(() => (initialPin ? 'custom' : 'all'));

  // Keep map synced whenever the user updates their active Farm Type in settings
  useEffect(() => {
    setPreviewFarmType(profile.farmType);
  }, [profile.farmType]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitScale = useMemo(() => {
    const sx = (viewportSize.width - 8) / MAP_W;
    const sy = (viewportSize.height - 8) / MAP_H;
    return Math.max(0.28, Math.min(sx, sy));
  }, [viewportSize]);

  // Zoom is relative to fitted full-map view (1 = Fit entire map in viewport, max 3.6)
  const [zoom, setZoom] = useState(() => (initialPin ? 2.0 : 1));
  const [pan, setPan] = useState(() => {
    if (!initialPin) return { x: 0, y: 0 };
    const defaultFit = Math.min((920 - 8) / MAP_W, (552 - 8) / MAP_H);
    const eff = defaultFit * 2.0;
    const dx = ((initialPin.x - 50) / 100) * MAP_W;
    const dy = ((initialPin.y - 50) / 100) * MAP_H;
    return { x: -dx * eff, y: -dy * eff };
  });
  const [isDragging, setIsDragging] = useState(false);

  const effectiveScale = fitScale * zoom;

  const clampPan = useCallback(
    (x: number, y: number, targetZoom: number) => {
      const eff = fitScale * targetZoom;
      const maxX = Math.max(24, (MAP_W * eff) / 2 - viewportSize.width * 0.22);
      const maxY = Math.max(24, (MAP_H * eff) / 2 - viewportSize.height * 0.22);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [fitScale, viewportSize]
  );

  // Re-center initial cross-tab pin once true ResizeObserver dimensions arrive
  useEffect(() => {
    if (initializedPanRef.current || !initialPin) return;
    if (viewportSize.width === 920 && viewportSize.height === 552) return;
    initializedPanRef.current = true;
    const eff = fitScale * 2.0;
    const dx = ((initialPin.x - 50) / 100) * MAP_W;
    const dy = ((initialPin.y - 50) / 100) * MAP_H;
    setPan(clampPan(-dx * eff, -dy * eff, 2.0));
  }, [initialPin, viewportSize, fitScale, clampPan]);

  // Track pointer positions for pan + two-finger pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    panX: number;
    panY: number;
    midX: number;
    midY: number;
  } | null>(null);

  const focusPoint = useCallback(
    (percentX: number, percentY: number, targetZoom: number) => {
      const clampedZoom = Math.max(0.85, Math.min(3.6, Number(targetZoom.toFixed(2))));
      const eff = fitScale * clampedZoom;
      const dx = ((percentX - 50) / 100) * MAP_W;
      const dy = ((percentY - 50) / 100) * MAP_H;
      setZoom(clampedZoom);
      setPan(clampPan(-dx * eff, -dy * eff, clampedZoom));
    },
    [fitScale, clampPan]
  );

  const centerOnPin = useCallback(
    (pin: MapPin, targetZoom = 2.0) => {
      setRegion(pin.region);
      setActiveZoneId('custom');
      setHidePins(false);
      focusPoint(pin.x, pin.y, Math.max(zoom, targetZoom));
    },
    [focusPoint, zoom]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveZoneId('all');
  }, []);

  const handleSwitchRegion = useCallback(
    (nextRegion: MapRegion) => {
      setRegion(nextRegion);
      setHoveredPinId(null);
      resetView();
    },
    [resetView]
  );

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const nextZoom = Math.max(0.85, Math.min(3.6, Number(nextZoomRaw.toFixed(2))));
      const el = viewportRef.current;
      if (!el || clientX === undefined || clientY === undefined) {
        const ratio = nextZoom / zoom;
        setZoom(nextZoom);
        setPan((prev) => clampPan(prev.x * ratio, prev.y * ratio, nextZoom));
        setActiveZoneId(nextZoom <= 1.05 ? 'all' : 'custom');
        return;
      }

      const rect = el.getBoundingClientRect();
      const px = clientX - (rect.left + rect.width / 2);
      const py = clientY - (rect.top + rect.height / 2);
      const eff1 = fitScale * zoom;
      const eff2 = fitScale * nextZoom;
      const mapX = (px - pan.x) / eff1;
      const mapY = (py - pan.y) / eff1;

      setZoom(nextZoom);
      setPan(clampPan(px - mapX * eff2, py - mapY * eff2, nextZoom));
      setActiveZoneId(nextZoom <= 1.05 ? 'all' : 'custom');
    },
    [clampPan, fitScale, pan.x, pan.y, zoom]
  );

  const query = search.trim().toLowerCase();

  // Search across BOTH Valley & Ginger Island
  const searchMatches = useMemo(() => {
    if (!query) return [];
    return MAP_PINS.filter((pin) => {
      if (categoryFilter !== 'All' && pin.category !== categoryFilter) return false;
      const hay = [
        pin.name,
        pin.subtitle,
        pin.category,
        ...(pin.residents ?? []),
        ...(pin.shopsItems ?? []),
        ...(pin.fishHere ?? []),
        ...(pin.forageHere ?? []),
        ...(pin.resourcesHere ?? []),
        ...(pin.secrets ?? []),
        ...(pin.tags ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(query);
    });
  }, [query, categoryFilter]);

  const visiblePinsInRegion = useMemo(() => {
    return MAP_PINS.filter((pin) => {
      if (pin.region !== region) return false;
      if (categoryFilter !== 'All' && pin.category !== categoryFilter) return false;
      if (!query) return true;
      return searchMatches.some((m) => m.id === pin.id);
    });
  }, [region, categoryFilter, query, searchMatches]);

  const inspectedPin = useMemo(
    () => MAP_PINS.find((p) => p.id === selectedPinId) ?? null,
    [selectedPinId]
  );

  const hoveredPin = useMemo(
    () => (hoveredPinId ? MAP_PINS.find((p) => p.id === hoveredPinId) ?? null : null),
    [hoveredPinId]
  );

  const scrollBannerPin = hoveredPin ?? (inspectedPin?.region === region ? inspectedPin : null);

  // Pointer & pinch handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = {
        dist,
        zoom,
        panX: pan.x,
        panY: pan.y,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      dragStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current && viewportRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartRef.current.dist > 0) {
        const ratio = dist / pinchStartRef.current.dist;
        const nextZoom = Math.max(0.85, Math.min(3.6, pinchStartRef.current.zoom * ratio));
        const rect = viewportRef.current.getBoundingClientRect();
        const px = pinchStartRef.current.midX - (rect.left + rect.width / 2);
        const py = pinchStartRef.current.midY - (rect.top + rect.height / 2);
        const eff1 = fitScale * pinchStartRef.current.zoom;
        const eff2 = fitScale * nextZoom;
        const mapX = (px - pinchStartRef.current.panX) / eff1;
        const mapY = (py - pinchStartRef.current.panY) / eff1;
        setZoom(nextZoom);
        setPan(clampPan(px - mapX * eff2, py - mapY * eff2, nextZoom));
        setActiveZoneId(nextZoom <= 1.05 ? 'all' : 'custom');
      }
      return;
    }

    if (dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.22 : -0.22;
    zoomAtPoint(zoom + delta, e.clientX, e.clientY);
  };

  const handleSelectPin = (pin: MapPin) => {
    onSelectPin(pin.id);
    centerOnPin(pin, 2.0);
  };

  const valleyTotal = useMemo(() => MAP_PINS.filter((p) => p.region === 'valley').length, []);
  const islandTotal = useMemo(() => MAP_PINS.filter((p) => p.region === 'ginger-island').length, []);
  const zonePresets = region === 'valley' ? VALLEY_ZONES : ISLAND_ZONES;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src={WORLD_MAP_ASSETS.mapTabIcon}
              alt=""
              width={28}
              height={30}
              className="pixel-art"
              aria-hidden="true"
            />
            Interactive Valley &amp; Ginger Island Atlas
          </h1>
          <p className="page-subtitle">
            Official Stardew Valley 1.6 world maps across all 8 farm layouts and Ginger Island. Search any shop, villager, fish, forage item, or secret across all {MAP_PINS.length} calibrated locations.
          </p>
        </div>

        <div className="segmented-bar" role="group" aria-label="Map Region">
          <button
            type="button"
            className={`seg-btn ${region === 'valley' ? 'active' : ''}`}
            onClick={() => handleSwitchRegion('valley')}
          >
            Stardew Valley &amp; Town ({valleyTotal})
          </button>
          <button
            type="button"
            className={`seg-btn ${region === 'ginger-island' ? 'active' : ''}`}
            onClick={() => handleSwitchRegion('ginger-island')}
          >
            <img
              src={WORLD_MAP_ASSETS.goldenWalnutIcon}
              alt=""
              width={16}
              height={16}
              className="pixel-art"
              style={{ verticalAlign: '-3px', marginRight: 5 }}
              aria-hidden="true"
            />
            Ginger Island ({islandTotal})
          </button>
        </div>
      </header>

      {/* Search & Category Bar */}
      <section className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 10 }}>
          <div className="search-wrap">
            <Search size={17} />
            <input
              type="search"
              className="input"
              placeholder="Search items, fish, NPCs, shops, secrets (e.g. Auto-Petter, Catfish, Krobus, Walnuts)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            className={`chip ${showAllLabels ? 'active' : ''}`}
            onClick={() => setShowAllLabels((v) => !v)}
          >
            <Tag size={14} /> {showAllLabels ? 'All Labels On' : 'Smart Labels'}
          </button>

          <button
            type="button"
            className={`chip ${hidePins ? 'active' : ''}`}
            onClick={() => setHidePins((v) => !v)}
            title="Toggle pins to inspect the clean in-game world map"
          >
            {hidePins ? <Eye size={14} /> : <EyeOff size={14} />}
            {hidePins ? 'Show Pins' : 'Clean Map'}
          </button>
        </div>

        <div className="chip-row" style={{ marginBottom: 8 }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${categoryFilter === cat ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat !== 'All' && (
                <img
                  src={CATEGORY_SPRITES[cat]}
                  alt=""
                  width={16}
                  height={16}
                  className="pixel-art"
                  aria-hidden="true"
                />
              )}
              {cat}
            </button>
          ))}
        </div>

        {/* One-Tap Quick Searches */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--ink-soft)', fontWeight: 700 }}>
            Quick find:
          </span>
          {QUICK_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              className={`badge ${query === term.toLowerCase() ? 'badge-gold' : 'badge-neutral'}`}
              style={{ border: 'none', cursor: 'pointer', padding: '3px 8px' }}
              onClick={() => setSearch((prev) => (prev === term ? '' : term))}
            >
              {term}
            </button>
          ))}
        </div>

        {/* Instant Cross-Region Search Results Strip */}
        {query && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--wood-border)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-soft)', marginBottom: 6 }}>
              Matched Locations ({searchMatches.length}):
            </div>
            {searchMatches.length === 0 ? (
              <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                No locations match &ldquo;{search}&rdquo;.
              </span>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {searchMatches.slice(0, 12).map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    className={`btn btn-sm ${selectedPinId === pin.id ? 'btn-primary' : ''}`}
                    onClick={() => handleSelectPin(pin)}
                  >
                    <img
                      src={getPinSpriteUrl(pin.id, pin.category, previewFarmType)}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    {pin.name}
                    {pin.region !== region && (
                      <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                        {pin.region === 'ginger-island' ? 'Island' : 'Valley'}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Unified Framed Interactive Atlas */}
      <div className="map-frame">
        {/* Top Neighborhood Jump Strip */}
        <div className="map-zone-bar" role="group" aria-label="Quick neighborhood zoom">
          {zonePresets.map((zone) => (
            <button
              key={zone.id}
              type="button"
              className={`map-zone-pill ${activeZoneId === zone.id ? 'active' : ''}`}
              onClick={() => {
                setActiveZoneId(zone.id);
                if (zone.id === 'all') resetView();
                else focusPoint(zone.x, zone.y, zone.zoom);
              }}
            >
              {zone.label}
            </button>
          ))}
        </div>

        {/* Official 8-Farm Layout Switcher (Valley Only) */}
        {region === 'valley' && (
          <div className="map-farm-bar" role="group" aria-label="Farm layout world map">
            <span className="map-farm-bar-label">Farm Map:</span>
            {FARM_TYPE_ORDER.map((ft) => {
              const asset = FARM_MAP_ASSETS[ft];
              const isSelected = previewFarmType === ft;
              const isProfileFarm = profile.farmType === ft;
              return (
                <button
                  key={ft}
                  type="button"
                  className={`map-farm-pill ${isSelected ? 'active' : ''}`}
                  onClick={() => setPreviewFarmType(ft)}
                  title={`${ft} Farm World Map${isProfileFarm ? ' (Your active farm)' : ''}`}
                >
                  <img
                    src={asset.icon}
                    alt=""
                    width={16}
                    height={18}
                    className="pixel-art"
                    aria-hidden="true"
                  />
                  <span>{asset.shortLabel}</span>
                  {isProfileFarm && <span className="map-farm-dot" aria-label="Active farm" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Zoomable / Pannable Map Viewport */}
        <div
          ref={viewportRef}
          className="map-viewport"
          style={{
            background: region === 'ginger-island' ? '#2B4C8C' : '#2C1B12',
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            if (zoom >= 1.9) resetView();
            else zoomAtPoint(2.05, e.clientX, e.clientY);
          }}
        >
          {/* Cross-Region Match Helper Banner when query hits the other map */}
          {query && visiblePinsInRegion.length === 0 && searchMatches.length > 0 && (
            <div className="map-empty-banner">
              <span>
                No matches on {region === 'valley' ? 'Valley' : 'Ginger Island'} ({searchMatches.length}{' '}
                found on {region === 'valley' ? 'Ginger Island' : 'Stardew Valley'})
              </span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => handleSelectPin(searchMatches[0])}
              >
                Jump to {searchMatches[0].name}
              </button>
            </div>
          )}

          {/* Pan + Zoom Layer */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: MAP_W,
              height: MAP_H,
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${effectiveScale})`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* OFFICIAL STARDEW VALLEY 1.6 PIXEL-ART WORLD MAP */}
            <AtlasArtwork
              region={region}
              farmType={previewFarmType}
              onSwitchRegion={handleSwitchRegion}
            />

            {/* INTERACTIVE SPRITE PIN OVERLAY MARKERS */}
            {!hidePins &&
              visiblePinsInRegion.map((pin) => {
                const isSelected = selectedPinId === pin.id;
                const isHovered = hoveredPinId === pin.id;
                const color = CATEGORY_COLORS[pin.category];
                const spriteUrl = getPinSpriteUrl(pin.id, pin.category, previewFarmType);
                const invScale = 1 / Math.max(0.5, Math.pow(effectiveScale, 0.76));
                const showLabel =
                  showAllLabels ||
                  region === 'ginger-island' ||
                  OVERVIEW_LABEL_PINS.has(pin.id) ||
                  isSelected ||
                  isHovered ||
                  Boolean(query) ||
                  categoryFilter !== 'All' ||
                  zoom >= 1.55;

                const badgeText =
                  isSelected || isHovered ? pin.name : (SHORT_PIN_LABELS[pin.id] ?? pin.name);

                return (
                  <button
                    key={pin.id}
                    type="button"
                    className={`map-pin-btn ${isSelected ? 'is-selected' : ''}`}
                    aria-label={`${pin.name} (${pin.category})`}
                    onClick={() => handleSelectPin(pin)}
                    onMouseEnter={() => setHoveredPinId(pin.id)}
                    onMouseLeave={() => setHoveredPinId((prev) => (prev === pin.id ? null : prev))}
                    style={{
                      left: `${pin.x}%`,
                      top: `${pin.y}%`,
                      transform: `translate(-50%, -50%) scale(${
                        isSelected ? invScale * 1.24 : isHovered ? invScale * 1.15 : invScale
                      })`,
                      transformOrigin: 'center center',
                      zIndex: isSelected ? 32 : isHovered ? 30 : 14,
                    }}
                  >
                    {showLabel && (
                      <span
                        className={`map-pin-label ${BELOW_LABEL_PINS.has(pin.id) ? 'map-pin-label-below' : ''}`}
                        style={{
                          background: isSelected ? '#3B2314' : 'rgba(255, 249, 232, 0.96)',
                          color: isSelected ? '#FFF8E2' : '#2C1A0E',
                          border: `1.5px solid ${isSelected ? '#FA9305' : color}`,
                        }}
                      >
                        {badgeText}
                      </span>
                    )}
                    <span
                      className="stardew-pin-token"
                      style={{
                        borderColor: isSelected ? '#FA9305' : color,
                        boxShadow: isSelected
                          ? '0 0 0 4px rgba(250, 147, 5, 0.45), 0 4px 12px rgba(0, 0, 0, 0.48)'
                          : '0 2px 7px rgba(0, 0, 0, 0.44)',
                      }}
                    >
                      <img
                        src={spriteUrl}
                        alt=""
                        width={20}
                        height={20}
                        draggable={false}
                        className="pixel-art"
                        style={{ objectFit: 'contain' }}
                      />
                    </span>
                  </button>
                );
              })}
          </div>

          {/* Authentic Stardew Valley Parchment Scroll Banner on Hover / Selection */}
          {scrollBannerPin && (
            <div className="stardew-scroll-banner" aria-live="polite">
              <img
                src={getPinSpriteUrl(scrollBannerPin.id, scrollBannerPin.category, previewFarmType)}
                alt=""
                width={22}
                height={22}
                className="pixel-art"
                style={{ objectFit: 'contain', flexShrink: 0 }}
              />
              <div className="stardew-scroll-text">
                <span className="stardew-scroll-title">{scrollBannerPin.name}</span>
                <span className="stardew-scroll-sub">
                  {scrollBannerPin.hours ? scrollBannerPin.hours.split('(')[0].trim() : scrollBannerPin.subtitle}
                </span>
              </div>
            </div>
          )}

          {/* Floating Map HUD Zoom Buttons */}
          <div className="map-hud-controls">
            <span className="map-zoom-badge">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Zoom in map"
              onClick={() => zoomAtPoint(zoom + 0.35)}
            >
              <Plus size={19} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Zoom out map"
              onClick={() => zoomAtPoint(zoom - 0.35)}
            >
              <Minus size={19} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Reset map zoom and pan"
              onClick={resetView}
            >
              <LocateFixed size={18} />
            </button>
          </div>
        </div>

        {/* Bottom Docked Clickable Category Legend */}
        <div className="map-legend-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            {(['Shop', 'Residence', 'Fishing', 'Foraging', 'Mining', 'Landmark'] as MapCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  style={{
                    border: 'none',
                    background: categoryFilter === cat ? 'var(--bg-muted)' : 'transparent',
                    borderRadius: 6,
                    padding: '3px 7px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 'inherit',
                    fontWeight: categoryFilter === cat ? 800 : 700,
                    color: categoryFilter === cat ? 'var(--ink)' : 'inherit',
                    cursor: 'pointer',
                  }}
                  onClick={() => setCategoryFilter((prev) => (prev === cat ? 'All' : cat))}
                >
                  <img
                    src={CATEGORY_SPRITES[cat]}
                    alt=""
                    width={15}
                    height={15}
                    className="pixel-art"
                    aria-hidden="true"
                  />
                  {cat}
                </button>
              )
            )}
          </div>
          <span style={{ fontSize: '0.74rem', color: 'var(--ink-soft)' }}>
            Double-tap or scroll to zoom • Tap any pin to inspect real buildings &amp; villagers
          </span>
        </div>
      </div>

      {/* Directory List Below Map for Fast One-Tap Jumping */}
      <section style={{ marginTop: 16 }}>
        <h2 style={{ fontSize: '1.08rem', marginBottom: 10 }}>
          {region === 'valley' ? 'Pelican Town & Stardew Valley Locations' : 'Ginger Island Locations'} (
          {visiblePinsInRegion.length})
        </h2>
        <div className="grid-auto">
          {visiblePinsInRegion.map((pin) => (
            <button
              key={pin.id}
              type="button"
              className="card"
              style={{
                textAlign: 'left',
                borderColor: selectedPinId === pin.id ? CATEGORY_COLORS[pin.category] : undefined,
              }}
              onClick={() => handleSelectPin(pin)}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                <span
                  className="badge"
                  style={{
                    background: `${CATEGORY_COLORS[pin.category]}22`,
                    color: CATEGORY_COLORS[pin.category],
                  }}
                >
                  <img
                    src={CATEGORY_SPRITES[pin.category]}
                    alt=""
                    width={13}
                    height={13}
                    className="pixel-art"
                    aria-hidden="true"
                  />
                  {pin.category}
                </span>
                {pin.hours && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-soft)' }}>
                    {pin.hours.split('(')[0].slice(0, 22)}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span
                  className="stardew-dir-sprite"
                  style={{ borderColor: `${CATEGORY_COLORS[pin.category]}66` }}
                >
                  <img
                    src={getPinSpriteUrl(pin.id, pin.category, previewFarmType)}
                    alt=""
                    width={24}
                    height={24}
                    className="pixel-art"
                    style={{ objectFit: 'contain' }}
                  />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{pin.name}</div>
                  <div style={{ fontSize: '0.79rem', color: 'var(--ink-muted)' }}>{pin.subtitle}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SLIDE-OVER LOCATION INSPECTOR DRAWER */}
      {inspectedPin && (
        <div className="drawer-backdrop" onClick={() => onSelectPin(null)}>
          <aside
            className="drawer-panel"
            role="dialog"
            aria-label={inspectedPin.name}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header" style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span
                  className="stardew-dir-sprite"
                  style={{
                    width: 42,
                    height: 42,
                    borderColor: CATEGORY_COLORS[inspectedPin.category],
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={getPinSpriteUrl(inspectedPin.id, inspectedPin.category, previewFarmType)}
                    alt=""
                    width={30}
                    height={30}
                    className="pixel-art"
                    style={{ objectFit: 'contain' }}
                  />
                </span>
                <div>
                  <span
                    className="badge"
                    style={{
                      background: `${CATEGORY_COLORS[inspectedPin.category]}22`,
                      color: CATEGORY_COLORS[inspectedPin.category],
                      marginBottom: 4,
                    }}
                  >
                    {inspectedPin.category} •{' '}
                    {inspectedPin.region === 'ginger-island' ? 'Ginger Island' : 'Stardew Valley'}
                  </span>
                  <h2 style={{ margin: 0, fontSize: '1.28rem', lineHeight: 1.2 }}>{inspectedPin.name}</h2>
                  <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                    {inspectedPin.subtitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close location inspector"
                onClick={() => onSelectPin(null)}
              >
                <X size={20} />
              </button>
            </div>

            {/* Real In-Game Location / Building Preview */}
            {PIN_PREVIEW_IMAGES[inspectedPin.id] && (
              <div className="map-location-preview">
                <img
                  src={PIN_PREVIEW_IMAGES[inspectedPin.id]}
                  alt={`In-game view of ${inspectedPin.name}`}
                  loading="lazy"
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  centerOnPin(inspectedPin, 2.3);
                  onSelectPin(null);
                }}
              >
                <LocateFixed size={14} /> Zoom Here on Map
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => {
                  setRegion(inspectedPin.region);
                  onSelectPin(null);
                }}
              >
                <MapPinIcon size={14} /> Keep Pin Highlighted
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {(inspectedPin.hours || inspectedPin.closedDays) && (
                <div className="card" style={{ padding: 12 }}>
                  {inspectedPin.hours && (
                    <div style={{ fontSize: '0.88rem' }}>
                      <strong>Hours:</strong> {inspectedPin.hours}
                    </div>
                  )}
                  {inspectedPin.closedDays && (
                    <div
                      style={{
                        fontSize: '0.86rem',
                        color: 'var(--crimson)',
                        marginTop: 4,
                        fontWeight: 600,
                      }}
                    >
                      Closed: {inspectedPin.closedDays}
                    </div>
                  )}
                </div>
              )}

              {inspectedPin.unlockCondition && (
                <div className="callout callout-river">
                  <strong>Unlock / Access:</strong> {inspectedPin.unlockCondition}
                </div>
              )}

              {/* Residents with Real Official Stardew 32x32 Villager Icons */}
              {inspectedPin.residents && inspectedPin.residents.length > 0 && (
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={CATEGORY_SPRITES.Residence}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Villagers &amp; Staff Here
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {inspectedPin.residents.map((rName) => {
                      const v = VILLAGERS.find((x) => x.name === rName || x.name.includes(rName));
                      const npcIcon = getNpcIconUrl(rName);
                      return (
                        <button
                          key={rName}
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            if (v) {
                              onSelectPin(null);
                              onOpenVillager(v.id);
                            }
                          }}
                        >
                          {npcIcon && (
                            <img
                              src={npcIcon}
                              alt=""
                              width={20}
                              height={20}
                              className="pixel-art"
                              aria-hidden="true"
                            />
                          )}
                          {rName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Shop Stock */}
              {inspectedPin.shopsItems && inspectedPin.shopsItems.length > 0 && (
                <div className="card">
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={CATEGORY_SPRITES.Shop}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Notable Shop Goods &amp; Services
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      fontSize: '0.87rem',
                      display: 'grid',
                      gap: 3,
                    }}
                  >
                    {inspectedPin.shopsItems.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Catchable Fish */}
              {inspectedPin.fishHere && inspectedPin.fishHere.length > 0 && (
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={CATEGORY_SPRITES.Fishing}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Catchable Fish (Tap for Encyclopedia)
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {inspectedPin.fishHere.map((fishName) => {
                      const match = findCatalogItemByName(fishName);
                      return (
                        <button
                          key={fishName}
                          type="button"
                          className="chip"
                          style={{ borderColor: 'var(--river)', color: 'var(--river)' }}
                          onClick={() => {
                            if (match) {
                              onSelectPin(null);
                              onOpenItem(match.id);
                            }
                          }}
                        >
                          {fishName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Forage */}
              {inspectedPin.forageHere && inspectedPin.forageHere.length > 0 && (
                <div>
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={CATEGORY_SPRITES.Foraging}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Foraging Spawns
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {inspectedPin.forageHere.map((fName) => {
                      const match = findCatalogItemByName(fName);
                      return (
                        <button
                          key={fName}
                          type="button"
                          className="chip"
                          onClick={() => {
                            if (match) {
                              onSelectPin(null);
                              onOpenItem(match.id);
                            }
                          }}
                        >
                          {fName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Resources */}
              {inspectedPin.resourcesHere && inspectedPin.resourcesHere.length > 0 && (
                <div className="card">
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={CATEGORY_SPRITES.Mining}
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Key Resources &amp; Drops
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.87rem' }}>
                    {inspectedPin.resourcesHere.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Secrets & Tips */}
              {inspectedPin.secrets && inspectedPin.secrets.length > 0 && (
                <div className="callout callout-sage">
                  <div
                    style={{
                      fontWeight: 700,
                      marginBottom: 4,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <img
                      src={
                        inspectedPin.region === 'ginger-island'
                          ? WORLD_MAP_ASSETS.goldenWalnutIcon
                          : WORLD_MAP_ASSETS.stardropIcon
                      }
                      alt=""
                      width={16}
                      height={16}
                      className="pixel-art"
                      aria-hidden="true"
                    />
                    Secrets &amp; 1.6 Pro Tips
                    {profile.spoilerMode && inspectedPin.region === 'ginger-island' && (
                      <span className="badge badge-neutral">Island Lore</span>
                    )}
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 18,
                      fontSize: '0.86rem',
                      display: 'grid',
                      gap: 4,
                    }}
                  >
                    {inspectedPin.secrets.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
