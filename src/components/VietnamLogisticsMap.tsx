import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Anchor, Building2, Clock, MapPin, Plane, Truck } from 'lucide-react';
import { CurrencyCode, LangCode, SupplierStorefront } from '../types';
import { formatMoney } from '../i18n/translations';
import {
  estimateInlandLogistics,
  resolvePrimaryPort,
  resolveProvinceCoords,
  VIETNAM_EXPORT_HUBS,
  VietnamPortHub,
} from '../lib/vietnamLogisticsMap';

interface VietnamLogisticsMapProps {
  suppliers: SupplierStorefront[];
  focusedSupplier?: SupplierStorefront | null;
  onSelectSupplier?: (supplierId: string) => void;
  lang: LangCode;
  currency: CurrencyCode;
}

export function VietnamLogisticsMap({
  suppliers,
  focusedSupplier,
  onSelectSupplier,
  lang,
  currency,
}: VietnamLogisticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [selectedSupId, setSelectedSupId] = useState<string>(
    focusedSupplier?.id || suppliers[0]?.id || '',
  );
  const [selectedPortId, setSelectedPortId] = useState<string>(() => {
    const base = focusedSupplier || suppliers[0];
    return base ? resolvePrimaryPort(base.exportPorts).id : VIETNAM_EXPORT_HUBS[0].id;
  });
  const [layerFilter, setLayerFilter] = useState<'all' | 'factories' | 'ports'>('all');

  const isVi = lang === 'vi';

  const activeSupplier = useMemo(
    () =>
      focusedSupplier ||
      suppliers.find((s) => s.id === selectedSupId) ||
      suppliers[0] ||
      null,
    [focusedSupplier, suppliers, selectedSupId],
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
    const from = resolveProvinceCoords(activeSupplier.province);
    return estimateInlandLogistics(from, { lat: activePort.lat, lng: activePort.lng });
  }, [activeSupplier, activePort]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [15.8, 106.9],
      zoom: 5,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    // 100% Free OpenStreetMap / CartoDB Voyager tiles (zero API key required)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Draw Export Seaports & Airports
    if (layerFilter !== 'factories') {
      VIETNAM_EXPORT_HUBS.forEach((hub) => {
        const isSelected = hub.id === activePort.id;
        const color = hub.type === 'seaport' ? '#0F766E' : '#1D4ED8';
        const marker = L.circleMarker([hub.lat, hub.lng], {
          radius: isSelected ? 9 : 6,
          fillColor: color,
          color: '#FFFFFF',
          weight: isSelected ? 3 : 2,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(isVi ? hub.nameVi : hub.nameEn, {
          direction: 'top',
          offset: [0, -6],
        });
        marker.on('click', () => setSelectedPortId(hub.id));
        marker.addTo(group);
      });
    }

    // Draw Vietnamese Manufacturer Factories
    if (layerFilter !== 'ports') {
      suppliers.forEach((sup) => {
        const pos = resolveProvinceCoords(sup.province);
        const isSelected = activeSupplier?.id === sup.id;
        const marker = L.circleMarker([pos.lat, pos.lng], {
          radius: isSelected ? 10 : 7,
          fillColor: isSelected ? '#C2410C' : '#EA580C',
          color: '#FFFFFF',
          weight: isSelected ? 3 : 2,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(`${sup.companyName} (${sup.province})`, {
          direction: 'top',
          offset: [0, -8],
        });
        marker.on('click', () => {
          setSelectedSupId(sup.id);
          setSelectedPortId(resolvePrimaryPort(sup.exportPorts).id);
        });
        marker.addTo(group);
      });
    }

    // Draw Inland Trucking Corridor Polyline between selected Factory and selected Export Port
    if (activeSupplier && layerFilter === 'all') {
      const from = resolveProvinceCoords(activeSupplier.province);
      const line = L.polyline(
        [
          [from.lat, from.lng],
          [activePort.lat, activePort.lng],
        ],
        {
          color: '#C2410C',
          weight: 2.5,
          dashArray: '6, 6',
          opacity: 0.85,
        },
      );
      line.addTo(group);

      const bounds = L.latLngBounds([
        [from.lat, from.lng],
        [activePort.lat, activePort.lng],
      ]);
      map.fitBounds(bounds.pad(0.45), { maxZoom: 9, animate: true });
    }
  }, [suppliers, activeSupplier, activePort, layerFilter, isVi]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C2410C]">
            {isVi
              ? 'Bản đồ vận tải xuất khẩu miễn phí (OpenStreetMap)'
              : 'Interactive Vietnam Export Corridor Map (Free OSM)'}
          </p>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            {isVi
              ? 'Bản đồ Cụm Công nghiệp, Nhà máy & Cảng Xuất khẩu Việt Nam'
              : 'Vietnam Industrial Parks, Verified Factories & Export Ports'}
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto text-[11px] sm:text-xs overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: isVi ? 'Tất cả' : 'All + Corridor' },
              { id: 'factories', label: isVi ? 'Nhà máy' : 'Factories' },
              { id: 'ports', label: isVi ? 'Cảng & Sân bay' : 'Seaports & Air' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLayerFilter(tab.id)}
              className={`px-2.5 py-1.5 font-semibold rounded-md transition-colors whitespace-nowrap ${
                layerFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Interactive Map Canvas */}
        <div className="lg:col-span-7 relative h-[250px] sm:h-[360px] lg:h-auto lg:min-h-[360px] bg-slate-100 z-0">
          <div ref={mapContainerRef} className="w-full h-full min-h-[250px] sm:min-h-[360px]" />
          <div className="absolute bottom-2.5 left-2.5 z-[400] bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg px-2.5 py-1.5 text-[10px] sm:text-[11px] text-slate-700 flex flex-wrap items-center gap-2.5 shadow-xs">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#C2410C]" />
              {isVi ? 'Nhà máy' : 'Factory'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-teal-700" />
              {isVi ? 'Cảng biển' : 'Seaport'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-700" />
              {isVi ? 'Sân bay' : 'Air Cargo'}
            </span>
          </div>
        </div>

        {/* Route & Inland Container Cost Estimator Panel */}
        <div className="lg:col-span-5 p-4 sm:p-6 border-t lg:border-t-0 lg:border-l border-slate-200 space-y-4 bg-slate-50/50">
          <div className="space-y-3 text-xs">
            {!focusedSupplier && (
              <label className="block">
                <span className="font-semibold text-slate-700 block mb-1">
                  {isVi ? 'Chọn nhà máy xuất khẩu' : 'Select Vietnamese Factory'}
                </span>
                <select
                  value={activeSupplier?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedSupId(nextId);
                    const sup = suppliers.find((s) => s.id === nextId);
                    if (sup) setSelectedPortId(resolvePrimaryPort(sup.exportPorts).id);
                  }}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName} ({s.province})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block">
              <span className="font-semibold text-slate-700 block mb-1">
                {isVi ? 'Cảng biển / Sân bay hạ hàng' : 'Departure Seaport / Air Hub'}
              </span>
              <select
                value={activePort.id}
                onChange={(e) => setSelectedPortId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900"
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
              <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">{activeSupplier.companyName}</div>
                    <div className="text-slate-600">
                      {activeSupplier.industrialZone} · {activeSupplier.province}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2 pt-2 border-t border-slate-100">
                  {activePort.type === 'seaport' ? (
                    <Anchor className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                  ) : (
                    <Plane className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold text-slate-900">
                      {isVi ? activePort.nameVi : activePort.nameEn}
                    </div>
                    <div className="text-slate-600">
                      {isVi ? activePort.capacityNoteVi : activePort.capacityNoteEn}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-slate-400" />
                    {isVi ? 'Quãng đường bộ ước tính' : 'Est. Road Distance'}
                  </span>
                  <div className="mt-1 text-base font-bold font-mono-num text-slate-900">
                    {logistics.roadKm} km
                  </div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {isVi ? 'Thời gian kéo container' : 'Inland Transit Time'}
                  </span>
                  <div className="mt-1 text-base font-bold font-mono-num text-slate-900">
                    ~{logistics.transitHours} {isVi ? 'giờ' : 'hrs'}
                  </div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <span className="text-slate-500 block">
                    {isVi ? 'Cước kéo nội địa 20ft' : 'Est. 20ft Trucking'}
                  </span>
                  <div className="mt-1 text-sm font-bold font-mono-num text-emerald-700">
                    {formatMoney(logistics.trucking20ftUsd, currency)}
                  </div>
                </div>
                <div className="p-3 bg-white border border-slate-200 rounded-lg">
                  <span className="text-slate-500 block">
                    {isVi ? 'Cước kéo nội địa 40HQ' : 'Est. 40HQ Trucking'}
                  </span>
                  <div className="mt-1 text-sm font-bold font-mono-num text-emerald-700">
                    {formatMoney(logistics.trucking40hqUsd, currency)}
                  </div>
                </div>
              </div>

              {!focusedSupplier && onSelectSupplier && (
                <button
                  type="button"
                  onClick={() => onSelectSupplier(activeSupplier.id)}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-[#C2410C] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  {isVi
                    ? `Xem hồ sơ & Triển lãm Số: ${activeSupplier.companyName}`
                    : `Open Factory Storefront: ${activeSupplier.companyName}`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
