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
  imageUrl: string;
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
    imageUrl: '/src/assets/images/vietsource_thumbnail_1797505766777.jpg',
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
    imageUrl: '/src/assets/images/vn_steel_container_1797561882819.jpg',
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
    imageUrl: '/src/assets/images/vietsource_thumbnail_1797505766777.jpg',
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
    imageUrl: '/src/assets/images/vn_steel_container_1797561882819.jpg',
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
    imageUrl: '/src/assets/images/product_furniture_acacia_1797492835912.jpg',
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
    imageUrl: '/src/assets/images/vn_bio_packaging_1797561805218.jpg',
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
    imageUrl: '/src/assets/images/product_cnc_electronics_1797492833089.jpg',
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
  'dong nai': { lat: 10.9465, lng: 106.8427 },
  'hải phòng': { lat: 20.8449, lng: 106.6881 },
  'hai phong': { lat: 20.8449, lng: 106.6881 },
  'đà nẵng': { lat: 16.0544, lng: 108.2022 },
  'da nang': { lat: 16.0544, lng: 108.2022 },
  'bình định': { lat: 13.7829, lng: 109.2196 },
  'binh dinh': { lat: 13.7829, lng: 109.2196 },
  'long an': { lat: 10.6086, lng: 106.4055 },
  'lâm đồng': { lat: 11.5479, lng: 107.8077 },
  'an giang': { lat: 10.3864, lng: 105.4352 },
  'bến tre': { lat: 10.2434, lng: 106.3756 },
  'ben tre': { lat: 10.2434, lng: 106.3756 },
  'ninh bình': { lat: 20.2506, lng: 105.9745 },
  'ninh binh': { lat: 20.2506, lng: 105.9745 },
  'thái nguyên': { lat: 21.5672, lng: 105.8252 },
  'thai nguyen': { lat: 21.5672, lng: 105.8252 },
  'hải dương': { lat: 20.9373, lng: 106.3146 },
  'hai duong': { lat: 20.9373, lng: 106.3146 },
  'quảng nam': { lat: 15.5394, lng: 108.0191 },
  'quang nam': { lat: 15.5394, lng: 108.0191 },
  'quảng ngãi': { lat: 15.1214, lng: 108.8044 },
  'quang ngai': { lat: 15.1214, lng: 108.8044 },
  'hưng yên': { lat: 20.6464, lng: 106.0511 },
  'hung yen': { lat: 20.6464, lng: 106.0511 },
  'cần thơ': { lat: 10.0452, lng: 105.7469 },
  'can tho': { lat: 10.0452, lng: 105.7469 },
  'bà rịa': { lat: 10.5417, lng: 107.2429 },
  'tây ninh': { lat: 11.3352, lng: 106.1099 },
  'đồng tháp': { lat: 10.4563, lng: 105.6329 },
  'dong thap': { lat: 10.4563, lng: 105.6329 },
  'cà mau': { lat: 9.1768, lng: 105.1524 },
  'ca mau': { lat: 9.1768, lng: 105.1524 },
  'nghệ an': { lat: 19.3175, lng: 105.4512 },
  'nghe an': { lat: 19.3175, lng: 105.4512 },
  'nam định': { lat: 20.4388, lng: 106.1621 },
  'nam dinh': { lat: 20.4388, lng: 106.1621 },
  'bắc giang': { lat: 21.2819, lng: 106.1975 },
  'bac giang': { lat: 21.2819, lng: 106.1975 },
  'hà nam': { lat: 20.5835, lng: 105.923 },
  'ha nam': { lat: 20.5835, lng: 105.923 },
  'yên bái': { lat: 21.7168, lng: 104.8986 },
  'yen bai': { lat: 21.7168, lng: 104.8986 },
  'khánh hòa': { lat: 12.2388, lng: 109.1967 },
  'thanh hóa': { lat: 19.8067, lng: 105.7852 },
  'gia lai': { lat: 13.9833, lng: 108.0 },
  'bình phước': { lat: 11.7512, lng: 106.7235 },
};

export function resolveProvinceCoords(province: string, salt = 0): { lat: number; lng: number } {
  const key = province.trim().toLowerCase();
  let base = { lat: 10.8231, lng: 106.6297 };
  for (const [k, coords] of Object.entries(PROVINCE_COORDS)) {
    if (key.includes(k) || k.includes(key)) {
      base = coords;
      break;
    }
  }
  if (!salt) return base;
  // Deterministic micro-offset (~4–9km) so multiple factories in the same province stay clickable
  const angle = (salt * 137.5 * Math.PI) / 180;
  const radius = 0.045 + (salt % 3) * 0.02;
  return {
    lat: Number((base.lat + Math.cos(angle) * radius).toFixed(4)),
    lng: Number((base.lng + Math.sin(angle) * radius).toFixed(4)),
  };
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
