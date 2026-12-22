import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Anchor,
  ArrowRight,
  Building2,
  Clock,
  Compass,
  Crosshair,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Plane,
  Satellite,
  Search,
  Truck,
} from 'lucide-react';
import { CurrencyCode, LangCode, ProductCategory, SupplierStorefront } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import {
  estimateInlandLogistics,
  resolvePrimaryPort,
  resolveProvinceCoords,
  VIETNAM_EXPORT_HUBS,
  VietnamPortHub,
} from '../lib/vietnamLogisticsMap';
import { SafeImage } from './SafeImage';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface VietnamLogisticsMapProps {
  suppliers: SupplierStorefront[];
  focusedSupplier?: SupplierStorefront | null;
  onSelectSupplier?: (supplierId: string) => void;
  lang: LangCode;
  currency: CurrencyCode;
}

type FreeBasemapId = 'satellite_hybrid' | 'satellite_clean' | 'topo_relief' | 'voyager' | 'vector';
type RegionFilter = 'all' | 'Bắc' | 'Trung' | 'Nam';

const FREE_TILE_LAYERS: Record<
  Exclude<FreeBasemapId, 'vector'>,
  {
    labelVi: string;
    labelEn: string;
    url: string;
    overlayUrls?: string[];
    attribution: string;
    subdomains?: string;
    maxZoom: number;
  }
> = {
  satellite_hybrid: {
    labelVi: 'Vệ tinh Ảnh thực',
    labelEn: 'Real Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrls: [
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    ],
    attribution: '&copy; Esri World Imagery &amp; Reference Labels (Free)',
    maxZoom: 18,
  },
  satellite_clean: {
    labelVi: 'Vệ tinh Thuần',
    labelEn: 'Pure Aerial',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Satellite Imagery (Free)',
    maxZoom: 18,
  },
  topo_relief: {
    labelVi: 'Địa hình Thực tế',
    labelEn: 'Real Terrain',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Topographic Map (Free)',
    maxZoom: 18,
  },
  voyager: {
    labelVi: 'Đường phố Sáng',
    labelEn: 'Light Streets',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 18,
  },
};

function getRegionForLat(lat: number): 'Bắc' | 'Trung' | 'Nam' {
  if (lat >= 19.0) return 'Bắc';
  if (lat >= 13.0) return 'Trung';
  return 'Nam';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Accurate geographic-to-SVG projection for Vietnam (Lat 8.2..23.6, Lng 102.0..112.2)
function projectToVietnamSvg(lat: number, lng: number): { x: number; y: number } {
  const minLng = 102.0;
  const maxLng = 112.2;
  const minLat = 8.2;
  const maxLat = 23.6;
  const x = ((lng - minLng) / (maxLng - minLng)) * 420 + 20;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 520 + 18;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

const VIETNAM_MAINLAND_PATH =
  'M 108 38 L 146 26 L 182 34 L 222 64 L 246 74 L 252 92 L 226 112 L 210 132 L 214 166 L 246 218 L 284 268 L 314 304 L 324 346 L 318 392 L 292 428 L 246 452 L 216 476 L 194 510 L 176 516 L 168 486 L 154 468 L 166 440 L 188 424 L 204 398 L 236 370 L 254 328 L 240 282 L 214 244 L 186 202 L 164 164 L 152 132 L 118 112 L 94 82 Z';

export function VietnamLogisticsMap({
  suppliers,
  focusedSupplier,
  onSelectSupplier,
  lang,
  currency,
}: VietnamLogisticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseTileLayersRef = useRef<L.TileLayer[]>([]);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileErrorCountRef = useRef<number>(0);

  const [selectedSupId, setSelectedSupId] = useState<string>(
    focusedSupplier?.id || suppliers[0]?.id || '',
  );
  const [selectedPortId, setSelectedPortId] = useState<string>(() => {
    const base = focusedSupplier || suppliers[0];
    return base ? resolvePrimaryPort(base.exportPorts).id : VIETNAM_EXPORT_HUBS[0].id;
  });
  const [layerFilter, setLayerFilter] = useState<'all' | 'factories' | 'ports'>('all');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [mapSearch, setMapSearch] = useState('');
  // Default to Real High-Resolution Satellite Aerial Imagery with Roads & Vietnamese Place Labels
  const [basemap, setBasemap] = useState<FreeBasemapId>('satellite_hybrid');
  const [autoFallbackNote, setAutoFallbackNote] = useState<string | null>(null);

  const isVi = lang === 'vi';
  const isDarkBasemap = basemap === 'satellite_hybrid' || basemap === 'satellite_clean';

  const supplierCoordsMap = useMemo(() => {
    const counts: Record<string, number> = {};
    const result: Record<string, { lat: number; lng: number }> = {};
    suppliers.forEach((s) => {
      const k = s.province.trim().toLowerCase();
      const idx = counts[k] || 0;
      counts[k] = idx + 1;
      result[s.id] = resolveProvinceCoords(s.province, idx);
    });
    return result;
  }, [suppliers]);

  const filteredSuppliers = useMemo(() => {
    if (focusedSupplier) return [focusedSupplier];
    return suppliers.filter((s) => {
      if (categoryFilter !== 'all' && s.mainCategory !== categoryFilter) return false;
      const pos = supplierCoordsMap[s.id] || resolveProvinceCoords(s.province);
      if (regionFilter !== 'all' && getRegionForLat(pos.lat) !== regionFilter) return false;
      if (mapSearch.trim()) {
        const q = mapSearch.trim().toLowerCase();
        const hay = `${s.companyName} ${s.province} ${s.industrialZone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [focusedSupplier, suppliers, categoryFilter, regionFilter, mapSearch, supplierCoordsMap]);

  const filteredPorts = useMemo(() => {
    if (regionFilter === 'all') return VIETNAM_EXPORT_HUBS;
    return VIETNAM_EXPORT_HUBS.filter((h) => h.region === regionFilter);
  }, [regionFilter]);

  const activeSupplier = useMemo(
    () =>
      focusedSupplier ||
      filteredSuppliers.find((s) => s.id === selectedSupId) ||
      filteredSuppliers[0] ||
      suppliers[0] ||
      null,
    [focusedSupplier, filteredSuppliers, suppliers, selectedSupId],
  );

  const activePort: VietnamPortHub = useMemo(
    () =>
      VIETNAM_EXPORT_HUBS.find((h) => h.id === selectedPortId) || VIETNAM_EXPORT_HUBS[0],
    [selectedPortId],
  );

  useEffect(() => {
    if (focusedSupplier) {
      setSelectedSupId(focusedSupplier.id);
      setSelectedPortId(resolvePrimaryPort(focusedSupplier.exportPorts).id);
    }
  }, [focusedSupplier]);

  const logistics = useMemo(() => {
    if (!activeSupplier) return null;
    const from = supplierCoordsMap[activeSupplier.id] || resolveProvinceCoords(activeSupplier.province);
    return estimateInlandLogistics(from, { lat: activePort.lat, lng: activePort.lng });
  }, [activeSupplier, activePort, supplierCoordsMap]);

  const destroyLeafletMap = () => {
    const map = mapRef.current;
    if (!map) return;
    try {
      map.stop();
      map.off();
      map.remove();
    } catch {
      // ignore if DOM already detached
    }
    mapRef.current = null;
    baseTileLayersRef.current = [];
    layerGroupRef.current = null;
  };

  // Initialize Leaflet only when not in Vector mode
  useEffect(() => {
    if (basemap === 'vector') {
      destroyLeafletMap();
      return;
    }

    const container = mapContainerRef.current;
    if (!container) return;

    if (!mapRef.current) {
      const map = L.map(container, {
        center: [15.8, 106.9],
        zoom: 6,
        scrollWheelZoom: false,
        attributionControl: true,
        zoomControl: true,
        // Disable CSS zoom transitions to prevent Leaflet _onZoomTransitionEnd _leaflet_pos crash on React unmount/re-render
        zoomAnimation: false,
        markerZoomAnimation: false,
        fadeAnimation: true,
      });

      mapRef.current = map;
      layerGroupRef.current = L.layerGroup().addTo(map);
    }

    const map = mapRef.current;

    const fixSize = () => {
      try {
        if (mapRef.current && mapRef.current.getContainer()?.isConnected) {
          mapRef.current.invalidateSize({ animate: false });
        }
      } catch {
        // ignore unmounted map
      }
    };
    const ro = new ResizeObserver(fixSize);
    ro.observe(container);
    const t1 = window.setTimeout(fixSize, 120);
    const t2 = window.setTimeout(fixSize, 450);

    return () => {
      ro.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [basemap]);

  // Cleanup Leaflet on unmount
  useEffect(() => {
    return () => {
      destroyLeafletMap();
    };
  }, []);

  // Swap free real satellite / topo / street tile layers WITHOUT crossOrigin CORS blocking
  useEffect(() => {
    if (basemap === 'vector') return;
    const map = mapRef.current;
    if (!map) return;

    baseTileLayersRef.current.forEach((layer) => {
      try {
        map.removeLayer(layer);
      } catch {
        // ignore
      }
    });
    baseTileLayersRef.current = [];

    tileErrorCountRef.current = 0;
    const cfg = FREE_TILE_LAYERS[basemap];
    const primaryLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
      maxZoom: cfg.maxZoom,
    });

    primaryLayer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current === 8) {
        if (basemap === 'satellite_hybrid' || basemap === 'satellite_clean') {
          setBasemap('voyager');
          setAutoFallbackNote(
            isVi
              ? 'Máy chủ vệ tinh đang quá tải — đã tự động chuyển sang bản đồ sáng miễn phí.'
              : 'Satellite server busy — switched to free light map tiles.',
          );
        } else {
          setBasemap('vector');
          setAutoFallbackNote(
            isVi
              ? 'Mạng đang chặn bản đồ ngoài — đã tự bật Bản đồ Vector Việt Nam nội bộ.'
              : 'External tiles blocked by network — switched to instant built-in Vietnam Vector Map.',
          );
        }
      }
    });

    primaryLayer.addTo(map);
    primaryLayer.bringToBack();
    const added: L.TileLayer[] = [primaryLayer];

    // Add transparent road & Vietnamese place label overlays on top of real satellite photography
    if (cfg.overlayUrls && cfg.overlayUrls.length > 0) {
      cfg.overlayUrls.forEach((overlayUrl, idx) => {
        const overlay = L.tileLayer(overlayUrl, {
          maxZoom: cfg.maxZoom,
          opacity: idx === 0 ? 0.85 : 0.96,
          zIndex: 250 + idx,
        });
        overlay.addTo(map);
        added.push(overlay);
      });
    }

    baseTileLayersRef.current = added;
  }, [basemap, isVi]);

  // Draw crisp Photo Markers (Factory Thumbnail Pins & Seaport/Airport Pins) + Glowing Corridor
  useEffect(() => {
    if (basemap === 'vector') return;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Export Seaports & Airports with real photo tooltips
    if (layerFilter !== 'factories') {
      filteredPorts.forEach((hub) => {
        const isSelected = hub.id === activePort.id;
        const size = isSelected ? 40 : 26;
        const borderColor = hub.type === 'seaport' ? '#38BDF8' : '#FBBF24';
        const symbol = hub.type === 'seaport' ? '⚓' : '✈';
        const icon = L.divIcon({
          className: '',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: isSelected
            ? `<div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;border:3px solid ${borderColor};box-shadow:0 0 0 5px rgba(56,189,248,0.28),0 6px 16px rgba(0,0,0,0.5);overflow:hidden;background:#0F294A;cursor:pointer;">
                <img src="${hub.imageUrl}" alt="" style="width:100%;height:100%;object-fit:cover;" />
                <div style="position:absolute;bottom:-1px;right:-1px;width:16px;height:16px;border-radius:9999px;background:#0284C7;color:#fff;font-size:9px;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;">${symbol}</div>
               </div>`
            : `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${hub.type === 'seaport' ? '#0284C7' : '#0F294A'};color:#fff;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;font-size:12px;cursor:pointer;">${symbol}</div>`,
        });

        const marker = L.marker([hub.lat, hub.lng], { icon, zIndexOffset: isSelected ? 600 : 200 });
        marker.bindTooltip(
          `<div style="width:190px;padding:2px;">
            <img src="${hub.imageUrl}" alt="" style="width:100%;height:74px;object-fit:cover;border-radius:6px;margin-bottom:5px;" />
            <div style="font-weight:700;color:#0F294A;font-size:12px;line-height:1.25;">${escapeHtml(isVi ? hub.nameVi : hub.nameEn)}</div>
            <div style="font-size:10px;color:#475569;margin-top:2px;">${escapeHtml(isVi ? hub.capacityNoteVi : hub.capacityNoteEn)}</div>
           </div>`,
          { direction: 'top', offset: [0, -14], opacity: 0.98 },
        );
        marker.on('click', () => setSelectedPortId(hub.id));
        marker.addTo(group);
      });
    }

    // 2. Vietnamese Export Factories with Real Factory Photo Bubbles
    if (layerFilter !== 'ports') {
      filteredSuppliers.forEach((sup) => {
        const pos = supplierCoordsMap[sup.id] || resolveProvinceCoords(sup.province);
        const isSelected = activeSupplier?.id === sup.id;
        const size = isSelected ? 42 : 24;
        const icon = L.divIcon({
          className: '',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          html: isSelected
            ? `<div style="width:${size}px;height:${size}px;border-radius:9999px;border:3px solid #FFFFFF;box-shadow:0 0 0 6px rgba(29,78,216,0.45),0 6px 18px rgba(0,0,0,0.55);overflow:hidden;background:#1D4ED8;cursor:pointer;">
                <img src="${sup.coverImage}" alt="" style="width:100%;height:100%;object-fit:cover;" />
               </div>`
            : `<div style="width:${size}px;height:${size}px;border-radius:9999px;border:2px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.45);overflow:hidden;background:#2563EB;cursor:pointer;">
                <img src="${sup.coverImage}" alt="" style="width:100%;height:100%;object-fit:cover;" />
               </div>`,
        });

        const marker = L.marker([pos.lat, pos.lng], { icon, zIndexOffset: isSelected ? 700 : 120 });
        marker.bindTooltip(
          `<div style="width:196px;padding:2px;">
            <img src="${sup.coverImage}" alt="" style="width:100%;height:78px;object-fit:cover;border-radius:6px;margin-bottom:5px;" />
            <div style="font-weight:700;color:#0F294A;font-size:12px;line-height:1.25;">${escapeHtml(sup.companyName)}</div>
            <div style="font-size:10px;color:#1D4ED8;font-weight:600;margin-top:2px;">${escapeHtml(sup.province)} · ${escapeHtml(sup.industrialZone)}</div>
           </div>`,
          { direction: 'top', offset: [0, -14], opacity: 0.98 },
        );
        marker.on('click', () => {
          setSelectedSupId(sup.id);
          setSelectedPortId(resolvePrimaryPort(sup.exportPorts).id);
        });
        marker.addTo(group);
      });
    }

    // 3. High-Contrast Trucking Corridor Polyline + Distance Pill at Midpoint
    if (activeSupplier && layerFilter === 'all' && logistics) {
      const from = supplierCoordsMap[activeSupplier.id] || resolveProvinceCoords(activeSupplier.province);
      const glowLine = L.polyline(
        [
          [from.lat, from.lng],
          [activePort.lat, activePort.lng],
        ],
        {
          color: isDarkBasemap ? '#FFFFFF' : '#0F294A',
          weight: 6,
          opacity: isDarkBasemap ? 0.55 : 0.25,
        },
      );
      glowLine.addTo(group);

      const line = L.polyline(
        [
          [from.lat, from.lng],
          [activePort.lat, activePort.lng],
        ],
        {
          color: isDarkBasemap ? '#38BDF8' : '#1D4ED8',
          weight: 3.5,
          dashArray: '9, 7',
          opacity: 1,
        },
      );
      line.addTo(group);

      const midLat = (from.lat + activePort.lat) / 2;
      const midLng = (from.lng + activePort.lng) / 2;
      const midBadge = L.marker([midLat, midLng], {
        interactive: false,
        icon: L.divIcon({
          className: '',
          iconSize: [126, 26],
          iconAnchor: [63, 13],
          html: `<div style="background:#0F294A;color:#fff;font-size:10.5px;font-weight:700;padding:3px 9px;border-radius:9999px;white-space:nowrap;text-align:center;border:1.5px solid #38BDF8;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${logistics.roadKm} km · ~${logistics.transitHours}h</div>`,
        }),
      });
      midBadge.addTo(group);

      const bounds = L.latLngBounds([
        [from.lat, from.lng],
        [activePort.lat, activePort.lng],
      ]);
      if (map.getContainer()?.isConnected) {
        try {
          map.stop();
          map.fitBounds(bounds.pad(0.55), { maxZoom: 10, animate: false });
        } catch {
          // ignore if map detached mid-update
        }
      }
    }
  }, [
    basemap,
    isDarkBasemap,
    filteredSuppliers,
    filteredPorts,
    activeSupplier,
    activePort,
    layerFilter,
    logistics,
    isVi,
    supplierCoordsMap,
  ]);

  const handleResetVietnamView = () => {
    setRegionFilter('all');
    setCategoryFilter('all');
    setMapSearch('');
    const map = mapRef.current;
    if (map && map.getContainer()?.isConnected) {
      try {
        map.stop();
        map.setView([15.8, 106.9], 6, { animate: false });
      } catch {
        // ignore
      }
    }
  };

  const handleZoomToFactory = () => {
    if (!activeSupplier) return;
    if (basemap === 'vector') {
      setBasemap('satellite_hybrid');
      return;
    }
    const map = mapRef.current;
    if (!map || !map.getContainer()?.isConnected) return;
    const pos = supplierCoordsMap[activeSupplier.id] || resolveProvinceCoords(activeSupplier.province);
    try {
      map.stop();
      map.setView([pos.lat, pos.lng], 14, { animate: false });
    } catch {
      // ignore
    }
  };

  const handleZoomToPort = () => {
    if (basemap === 'vector') {
      setBasemap('satellite_hybrid');
      return;
    }
    const map = mapRef.current;
    if (!map || !map.getContainer()?.isConnected) return;
    try {
      map.stop();
      map.setView([activePort.lat, activePort.lng], 14, { animate: false });
    } catch {
      // ignore
    }
  };

  const activeFromSvg = activeSupplier
    ? projectToVietnamSvg(
        (supplierCoordsMap[activeSupplier.id] || resolveProvinceCoords(activeSupplier.province)).lat,
        (supplierCoordsMap[activeSupplier.id] || resolveProvinceCoords(activeSupplier.province)).lng,
      )
    : null;
  const activePortSvg = projectToVietnamSvg(activePort.lat, activePort.lng);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_6px_24px_rgba(15,41,74,0.05)]">
      {/* Header & Real Imagery Mode Switcher */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 space-y-3 bg-gradient-to-r from-[#F8FBFF] via-white to-[#F0F7FF]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
              <Satellite className="w-3.5 h-3.5" />
              {isVi
                ? 'Bản đồ Vệ tinh Hình ảnh Thực Miễn phí 100% · Soi thực địa Nhà máy & Cảng biển'
                : '100% Free Real Satellite Aerial Map · Live Factory & Seaport Inspection'}
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#0F294A] mt-0.5">
              {isVi
                ? `Mạng lưới ${filteredSuppliers.length} Nhà máy Việt Nam & ${filteredPorts.length} Cảng Biển / Sân Bay Xuất khẩu`
                : `Network of ${filteredSuppliers.length} Vietnam Factories & ${filteredPorts.length} Export Ports`}
            </h2>
            <div className="mt-1.5">
              <DataProvenanceBadge
                provenance="estimated"
                lang={lang}
                source={isVi ? 'Esri/CARTO & Tọa độ cụm KCN tham khảo' : 'Esri/CARTO & Reference IZ Coords'}
                updatedAt="21/12/2026"
              />
            </div>
          </div>

          {/* 5 Free Map Modes (Default: Real Satellite Aerial + Roads/Labels) */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl text-[11px] sm:text-xs self-start xl:self-auto">
            <Layers className="w-3.5 h-3.5 text-[#1D4ED8] ml-1.5 mr-0.5 shrink-0" />
            {(
              [
                { id: 'satellite_hybrid', vi: 'Vệ tinh Ảnh thực', en: 'Real Satellite' },
                { id: 'satellite_clean', vi: 'Vệ tinh Thuần', en: 'Pure Aerial' },
                { id: 'topo_relief', vi: 'Địa hình', en: 'Terrain' },
                { id: 'voyager', vi: 'Đường phố', en: 'Streets' },
                { id: 'vector', vi: 'Vector 0ms', en: 'Vector' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setAutoFallbackNote(null);
                  setBasemap(m.id);
                }}
                className={`px-2.5 py-1.5 font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  basemap === m.id
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F294A]'
                }`}
              >
                {isVi ? m.vi : m.en}
              </button>
            ))}
          </div>
        </div>

        {/* Region Filter + Category Filter + Search + Reset View */}
        {!focusedSupplier && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg text-[11px]">
                {(
                  [
                    { id: 'all', vi: 'Toàn quốc', en: 'All VN' },
                    { id: 'Bắc', vi: 'Miền Bắc', en: 'North' },
                    { id: 'Trung', vi: 'Miền Trung', en: 'Central' },
                    { id: 'Nam', vi: 'Miền Nam', en: 'South' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRegionFilter(r.id)}
                    className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                      regionFilter === r.id
                        ? 'bg-[#0F294A] text-white'
                        : 'text-slate-600 hover:text-[#0F294A]'
                    }`}
                  >
                    {isVi ? r.vi : r.en}
                  </button>
                ))}
              </div>

              <select
                aria-label={isVi ? 'Lọc ngành trên bản đồ' : 'Filter map industry'}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'all')}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-[#0F294A]"
              >
                <option value="all">{isVi ? 'Tất cả 6 ngành' : 'All 6 Industries'}</option>
                {(Object.keys(CATEGORY_LABELS.vi) as ProductCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[lang][cat]}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={mapSearch}
                  onChange={(e) => setMapSearch(e.target.value)}
                  placeholder={isVi ? 'Tìm nhà máy, tỉnh thành...' : 'Search factory or province...'}
                  className="pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-[#0F294A] w-44 sm:w-52 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg text-[11px]">
                {(
                  [
                    { id: 'all', label: isVi ? 'Tuyến vận tải' : 'Corridor' },
                    { id: 'factories', label: isVi ? 'Nhà máy' : 'Factories' },
                    { id: 'ports', label: isVi ? 'Cảng' : 'Ports' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLayerFilter(tab.id)}
                    className={`px-2 py-1 font-semibold rounded-md transition-colors ${
                      layerFilter === tab.id ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleResetVietnamView}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0F294A] bg-white border border-slate-200 rounded-lg hover:border-[#93C5FD] hover:text-[#1D4ED8]"
                title={isVi ? 'Xem toàn bộ Việt Nam' : 'Reset Vietnam View'}
              >
                <Maximize2 className="w-3 h-3" />
                {isVi ? 'Toàn cảnh VN' : 'Full VN'}
              </button>
            </div>
          </div>
        )}

        {autoFallbackNote && (
          <div className="px-3 py-1.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg text-[11px] text-[#1D4ED8] font-medium">
            {autoFallbackNote}
          </div>
        )}
      </div>

      {/* Main Split: Real Satellite Interactive Map Canvas (7 cols) + Real Photo Route Card (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 relative h-[360px] sm:h-[460px] lg:h-[520px] bg-[#0B1E36] z-0 overflow-hidden">
          {basemap !== 'vector' ? (
            <div ref={mapContainerRef} className="w-full h-full" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#EFF6FF] via-[#E0F2FE] to-[#DBEAFE] flex items-center justify-center relative p-2">
              <svg
                viewBox="0 0 460 560"
                className="w-full h-full max-h-[480px] select-none"
                role="img"
                aria-label={isVi ? 'Bản đồ Vector Xuất khẩu Việt Nam' : 'Vietnam Export Corridor Vector Map'}
              >
                <g stroke="#93C5FD" strokeOpacity="0.35" strokeDasharray="3 4" strokeWidth="1">
                  <line x1="0" y1="120" x2="460" y2="120" />
                  <line x1="0" y1="240" x2="460" y2="240" />
                  <line x1="0" y1="360" x2="460" y2="360" />
                  <line x1="0" y1="480" x2="460" y2="480" />
                  <line x1="120" y1="0" x2="120" y2="560" />
                  <line x1="240" y1="0" x2="240" y2="560" />
                  <line x1="360" y1="0" x2="360" y2="560" />
                </g>

                <path
                  d={VIETNAM_MAINLAND_PATH}
                  fill="#FFFFFF"
                  stroke="#1D4ED8"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                <circle cx="142" cy="462" r="4" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
                <g fill="#0284C7" fontSize="9" fontWeight="600">
                  <circle cx="388" cy="248" r="2.5" />
                  <circle cx="395" cy="253" r="2" />
                  <text x="358" y="268">Quần đảo Hoàng Sa</text>
                  <circle cx="404" cy="442" r="2.5" />
                  <circle cx="412" cy="449" r="2" />
                  <text x="358" y="465">Quần đảo Trường Sa</text>
                </g>
                <text x="315" y="175" fill="#0369A1" fontSize="10" fontWeight="700" opacity="0.55">
                  BIỂN ĐÔNG
                </text>

                {activeFromSvg && layerFilter === 'all' && (
                  <g>
                    <line
                      x1={activeFromSvg.x}
                      y1={activeFromSvg.y}
                      x2={activePortSvg.x}
                      y2={activePortSvg.y}
                      stroke="#1D4ED8"
                      strokeWidth="3"
                      strokeDasharray="6 5"
                    />
                    {logistics && (
                      <g
                        transform={`translate(${(activeFromSvg.x + activePortSvg.x) / 2}, ${(activeFromSvg.y + activePortSvg.y) / 2 - 12})`}
                      >
                        <rect x="-46" y="-11" width="92" height="20" rx="10" fill="#0F294A" stroke="#38BDF8" strokeWidth="1.2" />
                        <text x="0" y="2" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                          {logistics.roadKm} km · ~{logistics.transitHours}h
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {layerFilter !== 'factories' &&
                  filteredPorts.map((hub) => {
                    const pt = projectToVietnamSvg(hub.lat, hub.lng);
                    const isSelected = hub.id === activePort.id;
                    return (
                      <g
                        key={hub.id}
                        transform={`translate(${pt.x}, ${pt.y})`}
                        className="cursor-pointer"
                        onClick={() => setSelectedPortId(hub.id)}
                      >
                        <circle
                          r={isSelected ? 11 : 7}
                          fill={hub.type === 'seaport' ? '#0284C7' : '#0F294A'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text x="0" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize={isSelected ? '10' : '8'}>
                          {hub.type === 'seaport' ? '⚓' : '✈'}
                        </text>
                        <text
                          x="13"
                          y="3"
                          fill="#0F294A"
                          fontSize="9.5"
                          fontWeight={isSelected ? '700' : '600'}
                        >
                          {hub.nameVi.replace(/\(.*\)/, '').trim()}
                        </text>
                      </g>
                    );
                  })}

                {layerFilter !== 'ports' &&
                  filteredSuppliers.map((sup) => {
                    const pos = supplierCoordsMap[sup.id] || resolveProvinceCoords(sup.province);
                    const pt = projectToVietnamSvg(pos.lat, pos.lng);
                    const isSelected = activeSupplier?.id === sup.id;
                    return (
                      <g
                        key={sup.id}
                        transform={`translate(${pt.x}, ${pt.y})`}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelectedSupId(sup.id);
                          setSelectedPortId(resolvePrimaryPort(sup.exportPorts).id);
                        }}
                      >
                        {isSelected && <circle r="15" fill="#1D4ED8" fillOpacity="0.18" />}
                        <circle
                          r={isSelected ? 8.5 : 5}
                          fill={isSelected ? '#1D4ED8' : '#3B82F6'}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <title>{`${sup.companyName} (${sup.province})`}</title>
                      </g>
                    );
                  })}
              </svg>
            </div>
          )}

          {/* Top-Right Satellite Quick Inspection Zoom Controls */}
          {basemap !== 'vector' && activeSupplier && (
            <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleZoomToFactory}
                className="bg-white/95 hover:bg-white text-[#0F294A] border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-md"
              >
                <Crosshair className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {isVi ? 'Soi vệ tinh Nhà máy' : 'Zoom Factory Aerial'}
              </button>
              <button
                type="button"
                onClick={handleZoomToPort}
                className="bg-white/95 hover:bg-white text-[#0F294A] border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-md"
              >
                <Anchor className="w-3.5 h-3.5 text-[#0284C7]" />
                {isVi ? 'Soi vệ tinh Cảng' : 'Zoom Port Aerial'}
              </button>
            </div>
          )}

          {/* Clean Bottom Legend */}
          <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-xs border border-slate-200 rounded-xl px-3 py-1.5 text-[11px] text-[#0F294A] flex flex-wrap items-center gap-3 shadow-md">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Compass className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {isVi ? 'Ghim Ảnh Nhà máy' : 'Factory Photo Pin'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
              {isVi ? 'Cảng biển' : 'Seaport'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F294A]" />
              {isVi ? 'Sân bay' : 'Air Hub'}
            </span>
          </div>

          {basemap !== 'vector' && (
            <button
              type="button"
              onClick={() => setBasemap('vector')}
              className="absolute bottom-3 right-3 z-[400] bg-white/95 hover:bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1 shadow-md"
            >
              <MapIcon className="w-3.5 h-3.5" />
              {isVi ? 'Vector 0ms' : 'Vector'}
            </button>
          )}
        </div>

        {/* Route & Inland Container Cost Estimator Panel with Real Factory + Port Photography */}
        <div className="lg:col-span-5 p-4 sm:p-6 border-t lg:border-t-0 lg:border-l border-slate-200 space-y-4 bg-[#F8FAFC] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="space-y-3 text-xs">
              {!focusedSupplier && (
                <label className="block">
                  <span className="font-semibold text-[#0F294A] block mb-1">
                    {isVi
                      ? `Chọn nhà máy xuất khẩu (${filteredSuppliers.length} kết quả)`
                      : `Select Vietnamese Factory (${filteredSuppliers.length} matches)`}
                  </span>
                  <select
                    value={activeSupplier?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedSupId(nextId);
                      const sup = suppliers.find((s) => s.id === nextId);
                      if (sup) setSelectedPortId(resolvePrimaryPort(sup.exportPorts).id);
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-[#0F294A] focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {filteredSuppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.companyName} ({s.province})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="font-semibold text-[#0F294A] block mb-1">
                  {isVi ? 'Cảng biển / Sân bay hạ hàng' : 'Departure Seaport / Air Hub'}
                </span>
                <select
                  value={activePort.id}
                  onChange={(e) => setSelectedPortId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm text-[#0F294A] focus:outline-none focus:border-[#1D4ED8]"
                >
                  {VIETNAM_EXPORT_HUBS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {isVi ? h.nameVi : h.nameEn}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {activeSupplier && logistics && (
              <div className="space-y-4">
                {/* Visual Dual Real-Photo Corridor Strip (Factory Photo → Port Photo) */}
                <div className="grid grid-cols-11 gap-2 items-center bg-white border border-slate-200 rounded-xl p-2.5">
                  <button
                    type="button"
                    onClick={handleZoomToFactory}
                    className="col-span-5 text-left group"
                    title={isVi ? 'Nhấn để phóng to vệ tinh Nhà máy' : 'Zoom to factory aerial'}
                  >
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 relative">
                      <SafeImage
                        src={activeSupplier.coverImage}
                        alt={activeSupplier.companyName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#0F294A]/85 text-[9px] font-semibold text-white">
                        {activeSupplier.province}
                      </span>
                    </div>
                  </button>
                  <div className="col-span-1 flex flex-col items-center justify-center text-[#1D4ED8]">
                    <ArrowRight className="w-4 h-4" />
                    <span className="text-[9px] font-mono-num font-bold text-[#0F294A] mt-0.5">
                      {logistics.roadKm}k
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleZoomToPort}
                    className="col-span-5 text-left group"
                    title={isVi ? 'Nhấn để phóng to vệ tinh Cảng' : 'Zoom to port aerial'}
                  >
                    <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200 relative">
                      <SafeImage
                        src={activePort.imageUrl}
                        alt={isVi ? activePort.nameVi : activePort.nameEn}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#0284C7]/90 text-[9px] font-semibold text-white truncate max-w-[92%]">
                        {activePort.type === 'seaport'
                          ? isVi
                            ? 'Cảng biển'
                            : 'Seaport'
                          : isVi
                            ? 'Hàng không'
                            : 'Air Hub'}
                      </span>
                    </div>
                  </button>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-[#0F294A]">{activeSupplier.companyName}</div>
                      <div className="text-slate-600 mt-0.5">
                        {activeSupplier.industrialZone} · {activeSupplier.province}
                      </div>
                      <div className="text-[11px] text-[#0284C7] font-medium mt-0.5">
                        {activeSupplier.certifications.slice(0, 3).join(' · ')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 pt-2.5 border-t border-slate-100">
                    {activePort.type === 'seaport' ? (
                      <Anchor className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                    ) : (
                      <Plane className="w-4 h-4 text-[#0F294A] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-[#0F294A]">
                        {isVi ? activePort.nameVi : activePort.nameEn}
                      </div>
                      <div className="text-slate-600">
                        {isVi ? activePort.capacityNoteVi : activePort.capacityNoteEn}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      {isVi ? 'Quãng đường bộ' : 'Est. Road Distance'}
                    </span>
                    <div className="mt-1 text-base font-bold font-mono-num text-[#0F294A]">
                      {logistics.roadKm} km
                    </div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0284C7]" />
                      {isVi ? 'Thời gian kéo cont' : 'Inland Transit'}
                    </span>
                    <div className="mt-1 text-base font-bold font-mono-num text-[#0F294A]">
                      ~{logistics.transitHours} {isVi ? 'giờ' : 'hrs'}
                    </div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-slate-500 block">
                      {isVi ? 'Kéo nội địa 20ft' : 'Est. 20ft Trucking'}
                    </span>
                    <div className="mt-1 text-sm font-bold font-mono-num text-[#1D4ED8]">
                      {formatMoney(logistics.trucking20ftUsd, currency)}
                    </div>
                  </div>
                  <div className="p-3 bg-white border border-slate-200 rounded-xl">
                    <span className="text-slate-500 block">
                      {isVi ? 'Kéo nội địa 40HQ' : 'Est. 40HQ Trucking'}
                    </span>
                    <div className="mt-1 text-sm font-bold font-mono-num text-[#0284C7]">
                      {formatMoney(logistics.trucking40hqUsd, currency)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeSupplier && !focusedSupplier && onSelectSupplier && (
            <button
              type="button"
              onClick={() => onSelectSupplier(activeSupplier.id)}
              className="w-full py-2.5 px-4 text-xs font-semibold text-white vs-btn-royal rounded-xl inline-flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5" />
              {isVi
                ? `Mở Gian hàng Nhà máy: ${activeSupplier.companyName}`
                : `Open Storefront: ${activeSupplier.companyName}`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
