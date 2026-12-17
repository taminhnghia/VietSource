export interface VietnamPortHub {
  id: string;
  nameVi: string;
  nameEn: string;
  type: 'seaport' | 'airport';
  region: 'Bắc' | 'Trung' | 'Nam';
  lat: number;
  lng: number;
  capacityNoteVi: string;
  capacityNoteEn: string;
}

export const VIETNAM_EXPORT_HUBS: VietnamPortHub[] = [
  {
    id: 'port_cat_lai',
    nameVi: 'Cảng Cát Lái (TP. Hồ Chí Minh)',
    nameEn: 'Cat Lai Seaport (HCMC)',
    type: 'seaport',
    region: 'Nam',
    lat: 10.7589,
    lng: 106.7947,
    capacityNoteVi: 'Cảng container lớn nhất Việt Nam · Tuyến Á – Âu – Mỹ',
    capacityNoteEn: 'Vietnam largest container terminal · Asia–EU–US routes',
  },
  {
    id: 'port_cai_mep',
    nameVi: 'Cảng nước sâu Cái Mép - Thị Vải (BR-VT)',
    nameEn: 'Cai Mep Deep-Water Port',
    type: 'seaport',
    region: 'Nam',
    lat: 10.5252,
    lng: 107.0124,
    capacityNoteVi: 'Đón tàu mẹ 200.000 DWT đi thẳng Bờ Tây/Đông Hoa Kỳ & EU',
    capacityNoteEn: 'Direct 200,000 DWT mother vessels to US & Europe',
  },
  {
    id: 'port_hai_phong',
    nameVi: 'Cảng Hải Phòng - Lạch Huyện',
    nameEn: 'Hai Phong - Lach Huyen Port',
    type: 'seaport',
    region: 'Bắc',
    lat: 20.8195,
    lng: 106.8856,
    capacityNoteVi: 'Cửa ngõ xuất khẩu miền Bắc đi Nhật Bản, Hàn Quốc & Bắc Mỹ',
    capacityNoteEn: 'Northern Vietnam gateway to Japan, Korea & North America',
  },
  {
    id: 'port_da_nang',
    nameVi: 'Cảng Tiên Sa (Đà Nẵng)',
    nameEn: 'Tien Sa Port (Da Nang)',
    type: 'seaport',
    region: 'Trung',
    lat: 16.1211,
    lng: 108.2194,
    capacityNoteVi: 'Trung tâm trung chuyển miền Trung & hành lang Đông – Tây',
    capacityNoteEn: 'Central Vietnam container & East-West corridor port',
  },
  {
    id: 'port_quy_nhon',
    nameVi: 'Cảng Quy Nhơn (Bình Định)',
    nameEn: 'Quy Nhon Port (Binh Dinh)',
    type: 'seaport',
    region: 'Trung',
    lat: 13.7764,
    lng: 109.2512,
    capacityNoteVi: 'Cảng xuất nông sản, cà phê Tây Nguyên & đồ gỗ chủ lực',
    capacityNoteEn: 'Key Central Highlands coffee, agri & timber export port',
  },
  {
    id: 'air_tan_son_nhat',
    nameVi: 'Sân bay Quốc tế Tân Sơn Nhất (Hàng không)',
    nameEn: 'Tan Son Nhat Air Cargo Hub',
    type: 'airport',
    region: 'Nam',
    lat: 10.8188,
    lng: 106.6519,
    capacityNoteVi: 'Chuyển phát nhanh hàng mẫu & đơn bán lẻ toàn cầu 3–5 ngày',
    capacityNoteEn: '3–5 day air express for samples & VietExpress orders',
  },
  {
    id: 'air_noi_bai',
    nameVi: 'Sân bay Quốc tế Nội Bài (Hàng không)',
    nameEn: 'Noi Bai Air Cargo Hub',
    type: 'airport',
    region: 'Bắc',
    lat: 21.2187,
    lng: 105.8042,
    capacityNoteVi: 'Cửa ngõ linh kiện điện tử & cơ khí chính xác miền Bắc',
    capacityNoteEn: 'Northern air freight hub for CNC & electronics',
  },
];

const PROVINCE_COORDS: Record<string, { lat: number; lng: number }> = {
  'đắk lắk': { lat: 12.6667, lng: 108.05 },
  'dak lak': { lat: 12.6667, lng: 108.05 },
  'bình dương': { lat: 11.1254, lng: 106.6528 },
  'binh duong': { lat: 11.1254, lng: 106.6528 },
  'tp. hồ chí minh': { lat: 10.7478, lng: 106.7295 },
  'hồ chí minh': { lat: 10.7478, lng: 106.7295 },
  'hcmc': { lat: 10.7478, lng: 106.7295 },
  'bắc ninh': { lat: 21.1861, lng: 106.0763 },
  'bac ninh': { lat: 21.1861, lng: 106.0763 },
  'hà nội': { lat: 20.9776, lng: 105.9136 },
  'ha noi': { lat: 20.9776, lng: 105.9136 },
  'đồng nai': { lat: 10.9465, lng: 106.8427 },
  'hải phòng': { lat: 20.8449, lng: 106.6881 },
  'đà nẵng': { lat: 16.0544, lng: 108.2022 },
  'bình định': { lat: 13.7829, lng: 109.2196 },
  'long an': { lat: 10.6086, lng: 106.4055 },
  'lâm đồng': { lat: 11.5479, lng: 107.8077 },
};

export function resolveProvinceCoords(province: string): { lat: number; lng: number } {
  const key = province.trim().toLowerCase();
  for (const [k, coords] of Object.entries(PROVINCE_COORDS)) {
    if (key.includes(k) || k.includes(key)) {
      return coords;
    }
  }
  return { lat: 10.8231, lng: 106.6297 };
}

export function resolvePrimaryPort(exportPorts: string[]): VietnamPortHub {
  const joined = exportPorts.join(' ').toLowerCase();
  if (joined.includes('hai phong') || joined.includes('hải phòng')) {
    return VIETNAM_EXPORT_HUBS.find((h) => h.id === 'port_hai_phong')!;
  }
  if (joined.includes('cai mep') || joined.includes('cái mép')) {
    return VIETNAM_EXPORT_HUBS.find((h) => h.id === 'port_cai_mep')!;
  }
  if (joined.includes('da nang') || joined.includes('đà nẵng') || joined.includes('tiên sa')) {
    return VIETNAM_EXPORT_HUBS.find((h) => h.id === 'port_da_nang')!;
  }
  if (joined.includes('quy nhon') || joined.includes('quy nhơn')) {
    return VIETNAM_EXPORT_HUBS.find((h) => h.id === 'port_quy_nhon')!;
  }
  if (joined.includes('noi bai') || joined.includes('nội bài')) {
    return VIETNAM_EXPORT_HUBS.find((h) => h.id === 'air_noi_bai')!;
  }
  return VIETNAM_EXPORT_HUBS[0];
}

export interface InlandLogisticsEstimate {
  roadKm: number;
  transitHours: number;
  trucking20ftUsd: number;
  trucking40hqUsd: number;
}

export function estimateInlandLogistics(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): InlandLogisticsEstimate {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = Math.max(12, Math.round(straightKm * 1.24));
  const transitHours = Number(Math.max(0.8, roadKm / 46).toFixed(1));
  const trucking20ftUsd = Math.round(135 + roadKm * 1.35);
  const trucking40hqUsd = Math.round(175 + roadKm * 1.65);

  return { roadKm, transitHours, trucking20ftUsd, trucking40hqUsd };
}
