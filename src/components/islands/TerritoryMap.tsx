import { useState, useRef, useEffect } from 'react';
import { withBase } from '@utils/withBase';
import { CAR_ROUTES, WALK_ROUTES, MAP_W, MAP_H, type Route } from '@data/territory-routes';

/** Points → an SVG polyline in the map's own coordinate space. */
const toPath = (route: Route) =>
  route.points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

interface FacilityPin {
  id: string;
  label: string;
  icon: string;
  /** Optional stroke-based overlay path (e.g. smoke) */
  strokeIcon?: string;
  /** Position as percentage of image width/height */
  x: number;
  y: number;
  /** Which building: 1 = Fidel, 2 = ANM, 0 = shared */
  building: 0 | 1 | 2;
  /** Optional category for color coding */
  category: 'food' | 'fitness' | 'parking' | 'admin' | 'utility' | 'leisure' | 'transport';
  /** Optional rotation in degrees for directional icons */
  rotation?: number;
  /** Locale-less path: a label with one becomes a link to that page. */
  href?: string;
}

// --- SVG icon paths (Material Symbols style, 24x24 viewBox) ---
const ICONS = {
  // Fork + knife (столовая)
  restaurant: 'M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z',
  // Coffee cup (кафе)
  cafe: 'M2 21h18v-2H2M20 8h-2V5h2m0-2H4v10a4 4 0 004 4h6a4 4 0 004-4v-3h2a2 2 0 002-2V5a2 2 0 00-2-2z',
  // Dumbbell (фитнес-студия)
  fitness: 'M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43 1.43 1.43 2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z',
  // Pull-up bar / outdoor fitness (турники)
  outdoorGym: 'M12 2c1.1 0 2 .9 2 2s-.9 2-2 2-2-.9-2-2 .9-2 2-2zm9 7h-6v13h-2v-6h-2v6H9V9H3V7h18v2z',
  // Cigarette body (курилка)
  smoking: 'M3 16h12v3H3zm13 0h1.5v3H16zm2.5 0H20v3h-1.5z',
  // S-curve smoke angled ~30° left from right end of cigarette
  smoke: 'M15 15.5c-.8-1.8-2.8-2-3.2-3.8-.4-1.8 1.2-3 .8-4.8-.4-1.8-2.8-2.2-3.2-4',
  // P letter (паркинг)
  parking: 'M13 3H6v18h4v-6h3c3.31 0 6-2.69 6-6s-2.69-6-6-6zm.2 8H10V7h3.2c1.1 0 2 .9 2 2s-.9 2-2 2z',
  // Walking person (прогулочная зона)
  walk: 'M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7',
  // Battery (котельная)
  battery: 'M15.67 4H14V2h-4v2H8.33C7.6 4 7 4.6 7 5.33v15.34C7 21.4 7.6 22 8.33 22h7.33c.74 0 1.34-.6 1.34-1.33V5.33C17 4.6 16.4 4 15.67 4z',
  // SPb metro logo — uses 'spb' viewBox, rendered separately
  metro: 'SPB_METRO',
  // Tram / streetcar
  tram: 'M19 16.94V8.5c0-2.79-2.61-3.4-5.5-3.5l1.35-1.85C15.12 2.77 14.63 2 14 2H10c-.63 0-1.12.77-.85 1.15L10.5 5C7.61 5.1 5 5.71 5 8.5v8.44c0 1.45 1.19 2.56 2.5 2.56L6 21v1h2l2-2h4l2 2h2v-1l-1.5-1.5c1.31 0 2.5-1.11 2.5-2.56zM9.5 17c-.83 0-1.5-.67-1.5-1.5S8.67 14 9.5 14s1.5.67 1.5 1.5S10.33 17 9.5 17zm5 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM17 12H7V8.5c0-.78.81-1.5 2-1.5h6c1.19 0 2 .72 2 1.5V12z',
  // Car (въезд/выезд)
  car: 'M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z',
  // ATM / cash machine (банкомат)
  atm: 'M11 17h2v-1h1c.55 0 1-.45 1-1v-3c0-.55-.45-1-1-1h-3v-1h4V8h-2V7h-2v1h-1c-.55 0-1 .45-1 1v3c0 .55.45 1 1 1h3v1H9v2h2v1zm9-13H4c-1.11 0-2 .89-2 2v12c0 1.1.89 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.11-.9-2-2-2zm0 14H4V6h16v12z',
};

const facilities: FacilityPin[] = [
  // === Building 1 — Fidel (red brick, left side) ===
  { id: 'canteen-fidel',  label: 'Столовая',        icon: ICONS.restaurant, x: 31, y: 54, building: 1, category: 'food' },

  { id: 'fitness-fidel',  label: 'Фитнес-студия',    icon: ICONS.fitness,    x: 39, y: 57, building: 1, category: 'fitness' },
  { id: 'bars-fidel',     label: 'Турники',          icon: ICONS.outdoorGym, x: 21, y: 61, building: 1, category: 'fitness' },
  { id: 'smoking-fidel',  label: 'Зона отдыха',          icon: ICONS.smoking, strokeIcon: ICONS.smoke, x: 25, y: 57, building: 1, category: 'leisure' },
  { id: 'parking-fidel',  label: 'Паркинг',          icon: ICONS.parking,    x: 12, y: 58, building: 1, category: 'parking' },
  { id: 'walk',           label: 'Прогулочная зона',  icon: ICONS.walk,       x: 8,  y: 51, building: 1, category: 'fitness' },

  // === Building 2 — АНМ / АБК (beige/white, right side) ===
  { id: 'canteen-anm',    label: 'Столовая',         icon: ICONS.restaurant, x: 71, y: 44, building: 2, category: 'food' },
  { id: 'atm-anm',        label: 'Банкомат',         icon: ICONS.atm,        x: 69, y: 46, building: 2, category: 'admin' },
  { id: 'cafe-anm',       label: 'Кафе',             icon: ICONS.cafe,       x: 69, y: 51, building: 2, category: 'food' },
  { id: 'smoking-anm',    label: 'Зона отдыха',          icon: ICONS.smoking, strokeIcon: ICONS.smoke, x: 76, y: 46, building: 2, category: 'leisure' },
  { id: 'parking-anm',    label: 'Паркинг',          icon: ICONS.parking,    x: 72, y: 56, building: 2, category: 'parking' },

  // === Shared / territory ===
  { id: 'parking-mid',    label: 'Паркинг',          icon: ICONS.parking,    x: 41, y: 69, building: 0, category: 'parking' },
  { id: 'boiler',         label: 'Котельная',         icon: ICONS.battery,    x: 59, y: 58, building: 0, category: 'utility' },

  // === Transport direction indicators ===
  { id: 'metro',          label: 'м. Елизаровская → 9 мин.', icon: ICONS.metro, x: 95, y: 31, building: 0, category: 'transport', rotation: -90 },
  { id: 'tram',           label: 'Трамвайная остановка ↓ 5 мин.', icon: ICONS.tram,  x: 95, y: 90, building: 0, category: 'transport', rotation: 0 },


  // === Building labels (no icon, text only) ===
  { id: 'label-fidel',    label: 'БЦ Фидель',        icon: '',               x: 36, y: 33, building: 1, category: 'admin', href: '/buildings/fidel/' },
  { id: 'label-anm',      label: 'БЦ АНМ',           icon: '',               x: 65, y: 29, building: 2, category: 'admin', href: '/buildings/anm/' },

  // === Second walking zone ===
  { id: 'walk-south',     label: 'Прогулочная зона',  icon: ICONS.walk,       x: 43, y: 89, building: 0, category: 'fitness' },
];

const categoryColors: Record<string, { bg: string; border: string; icon: string }> = {
  food:    { bg: '#FFF5F5', border: '#B8003C', icon: '#B8003C' },
  fitness: { bg: '#F0FAF0', border: '#2E7D32', icon: '#2E7D32' },
  parking: { bg: '#F5F0FF', border: '#5C3D8F', icon: '#5C3D8F' },
  admin:   { bg: '#FFF8ED', border: '#B38026', icon: '#B38026' },
  utility: { bg: '#F0F0F0', border: '#3F4F55', icon: '#3F4F55' },
  leisure: { bg: '#EDF7FF', border: '#1565C0', icon: '#1565C0' },
  transport: { bg: '#F5F5F5', border: '#AAAAAA', icon: '#888888' },
};

const categoryLabels: Record<string, string> = {
  food: 'Питание',
  fitness: 'Фитнес',
  parking: 'Паркинг',
  admin: 'Сервисы',
  utility: 'Инженерия',
  leisure: 'Зоны отдыха',
  transport: 'Транспорт',
};

const labelsEn: Record<string, string> = {
  'canteen-fidel': 'Canteen',
  'fitness-fidel': 'Fitness Studio',
  'bars-fidel': 'Outdoor Gym',
  'smoking-fidel': 'Recreation Area',
  'parking-fidel': 'Parking',
  'walk': 'Walking Area',
  'canteen-anm': 'Canteen',
  'atm-anm': 'ATM',
  'cafe-anm': 'Café',
  'smoking-anm': 'Recreation Area',
  'parking-anm': 'Parking',
  'parking-mid': 'Parking',
  'boiler': 'Boiler Room',
  'metro': 'Elizarovskaya metro → 9 min',
  'tram': 'Tram stop ↓ 5 min',
  'label-fidel': 'BC Fidel',
  'label-anm': 'BC ANM',
  'walk-south': 'Walking Area',
};

const categoryLabelsEn: Record<string, string> = {
  food: 'Food',
  fitness: 'Fitness',
  parking: 'Parking',
  admin: 'Services',
  utility: 'Engineering',
  leisure: 'Recreation',
  transport: 'Transport',
};

interface Props {
  locale?: string;
}

export default function TerritoryMap({ locale = 'ru' }: Props) {
  const isEn = locale === 'en';
  // Clean render — the routes are drawn over it from src/data/territory-routes.ts,
  // so they can be changed without re-exporting the image.
  const territoryMapImage = withBase('/images/map/territory-map-2400.webp');
  const territoryMapSrcSet = `${withBase('/images/map/territory-map-1400.webp')} 1400w, ${territoryMapImage} 2400w`;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [activePin, setActivePin] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Mobile zoom/pan state
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const gestureRef = useRef({
    startDist: 0,
    startScale: 1,
    startX: 0,
    startY: 0,
    startTranslateX: 0,
    startTranslateY: 0,
    isPinching: false,
    isPanning: false,
  });

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Clamp translate so map doesn't go out of bounds
  const clampTranslate = (tx: number, ty: number, s: number) => {
    if (s <= 1) return { x: 0, y: 0 };
    const el = mapRef.current;
    if (!el) return { x: tx, y: ty };
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const maxX = (w * (s - 1)) / 2;
    const maxY = (h * (s - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, tx)),
      y: Math.max(-maxY, Math.min(maxY, ty)),
    };
  };

  // Touch handlers for pinch-zoom and pan
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isMobile) return;
    const g = gestureRef.current;
    if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      g.startDist = Math.hypot(dx, dy);
      g.startScale = scale;
      g.isPinching = true;
      g.isPanning = false;
      setActivePin(null);
    } else if (e.touches.length === 1 && scale > 1) {
      g.startX = e.touches[0].clientX;
      g.startY = e.touches[0].clientY;
      g.startTranslateX = translate.x;
      g.startTranslateY = translate.y;
      g.isPanning = true;
      g.isPinching = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isMobile) return;
    const g = gestureRef.current;
    if (g.isPinching && e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const newScale = Math.max(1, Math.min(3.5, g.startScale * (dist / g.startDist)));
      setScale(newScale);
      if (newScale <= 1) setTranslate({ x: 0, y: 0 });
      else setTranslate(prev => clampTranslate(prev.x, prev.y, newScale));
    } else if (g.isPanning && e.touches.length === 1 && scale > 1) {
      e.preventDefault();
      const dx = e.touches[0].clientX - g.startX;
      const dy = e.touches[0].clientY - g.startY;
      const newT = clampTranslate(g.startTranslateX + dx, g.startTranslateY + dy, scale);
      setTranslate(newT);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const g = gestureRef.current;
    if (e.touches.length < 2) g.isPinching = false;
    if (e.touches.length < 1) g.isPanning = false;
  };

  // Double-tap to zoom / reset
  const lastTapRef = useRef(0);
  const handleDoubleTap = (e: React.TouchEvent) => {
    if (!isMobile) return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      e.preventDefault();
      if (scale > 1) {
        setScale(1);
        setTranslate({ x: 0, y: 0 });
      } else {
        // Zoom to 2x centered on tap point
        const rect = mapRef.current?.getBoundingClientRect();
        if (rect) {
          const tapX = e.changedTouches[0].clientX - rect.left;
          const tapY = e.changedTouches[0].clientY - rect.top;
          const centerX = rect.width / 2;
          const centerY = rect.height / 2;
          const tx = (centerX - tapX) * 1; // offset towards center
          const ty = (centerY - tapY) * 1;
          setScale(2);
          setTranslate(clampTranslate(tx, ty, 2));
        } else {
          setScale(2);
        }
      }
    }
    lastTapRef.current = now;
  };

  // Check if image already loaded before hydration
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, []);

  // Close tooltip on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActivePin(null);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const localFacilities = isEn ? facilities.map(f => ({ ...f, label: labelsEn[f.id] || f.label })) : facilities;
  const localCategoryLabels = isEn ? categoryLabelsEn : categoryLabels;

  const categories = Array.from(new Set(localFacilities.filter(f => f.icon).map(f => f.category)));

  const visibleFacilities = localFacilities.filter(f => {
    if (!activeCategory) return true;
    // Always show building labels
    if (!f.icon) return true;
    return f.category === activeCategory;
  });

  return (
    <div className="territory-map-wrap" ref={containerRef}>
      {/* Legend */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        marginBottom: '20px',
        justifyContent: 'flex-start',
      }}>
        <button
          onClick={() => setActiveCategory(null)}
          style={{
            padding: '9px 16px',
            borderRadius: 0,
            border: `1px solid ${!activeCategory ? 'var(--color-ink)' : 'var(--color-line-strong)'}`,
            background: !activeCategory ? 'var(--color-ink)' : 'transparent',
            color: !activeCategory ? 'var(--color-surface-white)' : 'var(--color-text-primary)',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 150ms ease-out',
            fontFamily: 'inherit',
          }}
        >
          {isEn ? 'All' : 'Все'}
        </button>
        {categories.map(cat => {
          const c = categoryColors[cat];
          const isActive = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(isActive ? null : cat)}
              style={{
                padding: '9px 16px',
                borderRadius: 0,
                border: `1px solid ${isActive ? c.border : 'var(--color-line-strong)'}`,
                background: isActive ? c.bg : 'transparent',
                color: isActive ? c.icon : 'var(--color-text-primary)',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 150ms ease-out',
                fontFamily: 'inherit',
              }}
            >
              {localCategoryLabels[cat]}
            </button>
          );
        })}
      </div>

      {/* Zoom hint for mobile */}
      {isMobile && scale <= 1 && imageLoaded && (
        <p style={{
          textAlign: 'center',
          fontSize: '12px',
          color: '#6B6B6B',
          marginBottom: '8px',
        }}>
          {isEn ? 'Pinch to zoom · Double-tap to enlarge' : 'Увеличьте щипком · Двойное касание для приближения'}
        </p>
      )}

      {/* Reset zoom button */}
      {isMobile && scale > 1 && (
        <button
          onClick={() => { setScale(1); setTranslate({ x: 0, y: 0 }); }}
          style={{
            display: 'block',
            margin: '0 auto 8px',
            padding: '5px 14px',
            borderRadius: 0,
            border: '1px solid #CFCBC4',
            background: '#fff',
            color: '#3F4F55',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          {isEn ? 'Reset zoom' : 'Сбросить масштаб'}
        </button>
      )}

      {/* Map container */}
      <div
        ref={mapRef}
        onTouchStart={(e) => { handleTouchStart(e); handleDoubleTap(e); }}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          width: '100%',
          borderRadius: 0,
          overflow: 'hidden',
          touchAction: isMobile ? (scale > 1 ? 'none' : 'pan-y') : 'auto',
        }}
      >
        <div style={{
          transform: isMobile ? `scale(${scale}) translate(${translate.x / scale}px, ${translate.y / scale}px)` : undefined,
          transformOrigin: 'center center',
          transition: gestureRef.current.isPinching || gestureRef.current.isPanning ? 'none' : 'transform 0.25s ease-out',
          position: 'relative',
        }}>
        <img
          ref={imgRef}
          src={territoryMapImage}
          srcSet={territoryMapSrcSet}
          sizes="(min-width: 1416px) 1320px, 100vw"
          width={2400}
          height={1344}
          loading="lazy"
          decoding="async"
          alt={isEn ? 'Aerial view of Aleksandro-Nevskaya Manufaktura territory' : 'Аэрофотоснимок территории Александро-Невской Мануфактуры'}
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
          }}
          onLoad={() => setImageLoaded(true)}
        />

        {/* Loading placeholder */}
        {!imageLoaded && (
          <div style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            aspectRatio: '2400 / 1475',
            background: '#F5F3EF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <span style={{ color: '#6B6B6B', fontSize: '14px' }}>{isEn ? 'Loading map...' : 'Загрузка карты...'}</span>
          </div>
        )}

        {/* Routes overlay — scales with the image, so it holds at every width
            and inside the mobile pinch-zoom. Geometry: src/data/territory-routes.ts */}
        {imageLoaded && (
          <svg
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              // A hair of shadow is what keeps a thin line readable over both
              // pale asphalt and dark trees, without thickening it.
              filter: 'drop-shadow(0 1.5px 2px rgba(20, 20, 20, 0.45))',
            }}
          >
            <defs>
              {CAR_ROUTES.filter((r) => r.fade).map((route) => {
                const [x1, y1] = route.points[0];
                const [x2, y2] = route.points[route.points.length - 1];
                return (
                  <linearGradient
                    key={`fade-${route.id}`}
                    id={`route-fade-${route.id}`}
                    gradientUnits="userSpaceOnUse"
                    x1={x1} y1={y1} x2={x2} y2={y2}
                  >
                    <stop offset="0" stopColor="#C1253F" stopOpacity="0" />
                    <stop offset="0.32" stopColor="#C1253F" stopOpacity="0.85" />
                    <stop offset="0.55" stopColor="#C1253F" stopOpacity="1" />
                  </linearGradient>
                );
              })}
            </defs>

            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {CAR_ROUTES.map((route) => (
                <path
                  key={`car-${route.id}`}
                  d={toPath(route)}
                  stroke={route.fade ? `url(#route-fade-${route.id})` : '#C1253F'}
                  strokeWidth={5.5}
                />
              ))}
              {/* Each dot gets a thin dark ring: it holds its own on pale sand
                  paths and on bright asphalt without making the dot heavier. */}
              {WALK_ROUTES.map((route) => (
                <path
                  key={`walk-ring-${route.id}`}
                  d={toPath(route)}
                  stroke="rgba(52, 34, 8, 0.55)"
                  strokeWidth={10.5}
                  strokeDasharray="0.1 24"
                />
              ))}
              {WALK_ROUTES.map((route) => (
                <path
                  key={`walk-${route.id}`}
                  d={toPath(route)}
                  stroke="#E6A83F"
                  strokeWidth={7}
                  strokeDasharray="0.1 24"
                />
              ))}
            </g>
          </svg>
        )}

        {/* Pins overlay */}
        {imageLoaded && visibleFacilities.map((pin) => {
          const isLabel = !pin.icon;
          const colors = categoryColors[pin.category];
          const isActive = activePin === pin.id;

          if (isLabel) {
            // Building labels. With an href they are links to that building's
            // page; the class carries the hover and the dark theme's colours,
            // which inline styles could not be overridden for.
            const labelStyle = {
              position: 'absolute' as const,
              left: `${pin.x}%`,
              top: `${pin.y}%`,
              transform: 'translate(-50%, -50%)',
              padding: '6px 14px',
              borderRadius: 0,
              fontSize: '13px',
              fontWeight: 500,
              whiteSpace: 'nowrap' as const,
              fontFamily: 'inherit',
              border: `1.5px solid ${colors.border}`,
              letterSpacing: '0.02em',
              zIndex: 5,
              opacity: activeCategory ? 0.5 : 1,
              transition: 'opacity 250ms ease-out',
            };

            if (pin.href) {
              return (
                <a
                  key={pin.id}
                  href={withBase((isEn ? '/en' : '') + pin.href)}
                  className="map-label map-label--link"
                  style={labelStyle}
                >
                  {pin.label}
                </a>
              );
            }

            return (
              <div key={pin.id} className="map-label" style={labelStyle}>
                {pin.label}
              </div>
            );
          }

          const isCarPin = pin.icon === ICONS.car;
          const isDroplet = pin.rotation !== undefined && !isCarPin;
          const isDirectional = isDroplet || isCarPin;

          // Arrow chevron clip-path: pentagon pointing right →
          // Rotated via CSS rotate to point in the desired direction
          const arrowClip = 'polygon(0% 5%, 60% 5%, 100% 50%, 60% 95%, 0% 95%, 12% 50%)';

          return (
            <div
              key={pin.id}
              style={{
                position: 'absolute',
                left: `${pin.x}%`,
                top: `${pin.y}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: isActive ? 20 : 10,
                transition: 'opacity 250ms ease-out',
                opacity: activeCategory && activeCategory !== pin.category ? 0.2 : 1,
              }}
            >
              {/* Pin button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setActivePin(isActive ? null : pin.id);
                }}
                onMouseEnter={() => setActivePin(pin.id)}
                onMouseLeave={() => setActivePin(null)}
                style={{
                  width: isCarPin ? '44px' : (isDroplet ? '40px' : '36px'),
                  height: isCarPin ? '34px' : (isDroplet ? '40px' : '36px'),
                  borderRadius: isCarPin ? '0' : (isDroplet ? '50% 50% 50% 0' : '50%'),
                  clipPath: isCarPin ? arrowClip : undefined,
                  border: isCarPin ? 'none' : `2px solid ${colors.border}`,
                  background: isCarPin ? colors.bg : colors.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  rotate: isCarPin
                    ? `${pin.rotation || 0}deg`
                    : (isDroplet ? `${(pin.rotation || 0) - 45}deg` : undefined),
                  boxShadow: isCarPin
                    ? (isActive ? `0 4px 12px rgba(0,0,0,0.25)` : '0 2px 6px rgba(0,0,0,0.18)')
                    : (isActive
                      ? `0 0 0 3px ${colors.border}33, 0 4px 12px rgba(0,0,0,0.2)`
                      : '0 2px 6px rgba(0,0,0,0.15)'),
                  transition: 'all 200ms ease-out',
                  transform: isActive ? 'scale(1.15)' : 'scale(1)',
                  padding: 0,
                  // Visible border via box-shadow for clipped elements
                  filter: isCarPin ? `drop-shadow(0 0 1px ${colors.border}) drop-shadow(0 1px 3px rgba(0,0,0,0.15))` : undefined,
                }}
                aria-label={pin.label}
              >
                {pin.icon === 'SPB_METRO' ? (
                  <svg
                    width="20"
                    height="16"
                    viewBox="0 0 2e7 1.508e7"
                    fill={colors.icon}
                    style={isDroplet ? { rotate: `${-((pin.rotation || 0) - 45)}deg` } : undefined}
                  >
                    <path d="m6026765 2907127c-299804-1015676-1113594-904356-1.67e6 -431300-1370626 1266075-3155291 3923495-2013094 7.75e6 956578 3241739 4936901 5314839 4936901 5314839h-4.64e6s-2395828-2685264-2.61e6 -5843500c-271260-3993020 1327930-6511332 3183988-8153020 1741824-1544365 3398006-2003480 3398006-2003480l3387831 1.11e7 3387831-1.11e7s1656182 459116 3398006 2003480c1856058 1641687 3455248 4.16e6 3183988 8153020-214173 3158236-2.61e6 5843500-2.61e6 5843500h-4.64e6s3.98e6 -2073100 4936900-5314839c1142197-3826069-642468-6483489-2013094-7.75e6 -556826-473056-1370617-584376-1.67e6 431300-1027971 3241740-3973210 1.253e7 -3973210 1.253e7s-2945239-9291363-3973210-1.253e7z" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill={colors.icon}
                    style={isDirectional ? { rotate: isCarPin
                      ? `${-(pin.rotation || 0)}deg`
                      : `${-((pin.rotation || 0) - 45)}deg` } : undefined}
                  >
                    <path d={pin.icon} />
                    {pin.strokeIcon && (
                      <path
                        d={pin.strokeIcon}
                        fill="none"
                        stroke={colors.icon}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                )}
              </button>

              {/* Tooltip */}
              {isActive && (
                <div style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 8px)',
                  ...(pin.x > 80
                    ? { right: 0 }
                    : pin.x < 20
                    ? { left: 0 }
                    : { left: '50%', transform: 'translateX(-50%)' }),
                  background: '#fff',
                  padding: '6px 12px',
                  borderRadius: 0,
                  fontSize: '12px',
                  fontWeight: 500,
                  color: '#1A1A1A',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  fontFamily: 'inherit',
                  border: `1px solid ${colors.border}22`,
                  zIndex: 30,
                }}>
                  {pin.label}
                  {/* Arrow */}
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    ...(pin.x > 80
                      ? { right: '10px' }
                      : pin.x < 20
                      ? { left: '10px' }
                      : { left: '50%', transform: 'translateX(-50%)' }),
                    width: 0,
                    height: 0,
                    borderLeft: '5px solid transparent',
                    borderRight: '5px solid transparent',
                    borderTop: '5px solid #fff',
                  }} />
                </div>
              )}
            </div>
          );
        })}
        </div>{/* end transform wrapper */}
      </div>
    </div>
  );
}
