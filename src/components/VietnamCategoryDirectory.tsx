import { useState } from 'react';
import {
  Armchair,
  Box,
  ChevronDown,
  ChevronUp,
  Coffee,
  Cpu,
  Factory,
  Gem,
  Layers,
  Lightbulb,
  Package,
  ShieldCheck,
  Ship,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trees,
  Truck,
  Wrench,
} from 'lucide-react';
import { LangCode, ProductCategory } from '../types';

type MacroSector = 'consumer' | 'industrial' | 'materials_services';

interface SubItem {
  labelVi: string;
  labelEn: string;
  query: string;
  action?: 'vessels' | 'expo' | 'rfq';
}

interface DirectoryCategoryBlock {
  id: string;
  icon: typeof Coffee;
  titleVi: string;
  titleEn: string;
  category?: ProductCategory;
  query: string;
  subItems: SubItem[];
}

const DIRECTORY_SECTORS: Record<MacroSector, DirectoryCategoryBlock[]> = {
  consumer: [
    {
      id: 'agri_food',
      icon: Coffee,
      titleVi: 'Nông sản & Thực phẩm Xuất khẩu',
      titleEn: 'Agriculture & Food',
      category: 'agri_coffee',
      query: 'cà phê',
      subItems: [
        { labelVi: 'Cà phê Robusta & Arabica', labelEn: 'Robusta & Arabica Coffee', query: 'cà phê' },
        { labelVi: 'Hạt điều, Tiêu & Gia vị', labelEn: 'Cashew, Pepper & Spices', query: 'nông sản' },
        { labelVi: 'Trái cây sấy & Nông sản chế biến', labelEn: 'Dried Fruits & Processed Food', query: 'HACCP' },
        { labelVi: 'Gạo thơm ST25 & Trà xuất khẩu', labelEn: 'Fragrant Rice & Export Tea', query: 'Đắk Lắk' },
        { labelVi: 'Đóng gói túi cà phê nhãn riêng', labelEn: 'Private Label Coffee Bags', query: 'OEM' },
      ],
    },
    {
      id: 'apparel_textile',
      icon: Shirt,
      titleVi: 'Dệt may & Thời trang Xuất khẩu',
      titleEn: 'Apparel & Accessories',
      category: 'garment_textile',
      query: 'may mặc',
      subItems: [
        { labelVi: 'Áo sơ mi Linen & Sợi tre', labelEn: 'Linen & Bamboo Shirts', query: 'linen' },
        { labelVi: 'Thời trang Cotton hữu cơ', labelEn: 'Organic Cotton Apparel', query: 'cotton' },
        { labelVi: 'Gia công CMT / FOB số lượng thấp', labelEn: 'Low-MOQ OEM / ODM Garments', query: 'OEKO-TEX' },
        { labelVi: 'Đồ mặc nhà & Thời trang Resort', labelEn: 'Resortwear & Loungewear', query: 'may mặc' },
        { labelVi: 'Giày dép & Phụ kiện thời trang', labelEn: 'Footwear & Accessories', query: 'Saigon' },
      ],
    },
    {
      id: 'arts_ceramics',
      icon: Gem,
      titleVi: 'Gốm sứ & Thủ công Mỹ nghệ',
      titleEn: 'Arts, Ceramics & Crafts',
      category: 'ceramics_craft',
      query: 'gốm sứ',
      subItems: [
        { labelVi: 'Gốm sứ Bát Tràng men hỏa biến', labelEn: 'Bát Tràng Reactive-Glaze Ceramics', query: 'Bát Tràng' },
        { labelVi: 'Bộ đồ ăn nhà hàng – khách sạn', labelEn: 'Hospitality Stoneware Tableware', query: 'gốm sứ' },
        { labelVi: 'Sơn mài & Đồ tre thủ công', labelEn: 'Bamboo Lacquerware & Crafts', query: 'Hà Nội' },
        { labelVi: 'Quà tặng doanh nghiệp thủ công', labelEn: 'Artisanal Corporate Gifts', query: 'FDA' },
        { labelVi: 'Đồ trang trí nội thất thủ công', labelEn: 'Handcrafted Home Decor', query: 'gốm' },
      ],
    },
    {
      id: 'furniture_wood',
      icon: Armchair,
      titleVi: 'Nội thất Gỗ & Mây tre đan',
      titleEn: 'Furniture & Home Living',
      category: 'wood_furniture',
      query: 'nội thất',
      subItems: [
        { labelVi: 'Bàn ghế gỗ Keo (Acacia) chuẩn FSC', labelEn: 'FSC Solid Acacia Dining Sets', query: 'Acacia' },
        { labelVi: 'Nội thất mây tre đan xuất khẩu', labelEn: 'Hand-Woven Rattan Furniture', query: 'rattan' },
        { labelVi: 'Nội thất khách sạn & dự án', labelEn: 'Hospitality & Contract Furniture', query: 'Bình Dương' },
        { labelVi: 'Nội thất lắp ráp KD đóng container', labelEn: 'Container KD Flat-Pack Lines', query: 'FSC' },
        { labelVi: 'Đồ gỗ ngoài trời chống ẩm', labelEn: 'Outdoor Timber Furniture', query: 'gỗ' },
      ],
    },
    {
      id: 'bags_packaging',
      icon: ShoppingBag,
      titleVi: 'Bao bì, Túi xuất khẩu & Hộp quà',
      titleEn: 'Bags, Cases & Packaging',
      category: 'packaging_logistics',
      query: 'bao bì',
      subItems: [
        { labelVi: 'Túi Kraft van một chiều', labelEn: 'Kraft Valve Coffee Bags', query: 'kraft' },
        { labelVi: 'Thùng Carton 5 lớp xuất khẩu', labelEn: 'Export 5-Ply Carton Boxes', query: 'bao bì' },
        { labelVi: 'Hộp quà & Bao bì thân thiện môi trường', labelEn: 'Eco-Friendly Gift Packaging', query: 'túi' },
        { labelVi: 'Túi vải không dệt & Túi Tote', labelEn: 'Non-Woven & Canvas Tote Bags', query: 'cotton' },
      ],
    },
    {
      id: 'retail_groupbuy',
      icon: Sparkles,
      titleVi: 'Hàng Lẻ Giá Gốc & Gom đơn MOQ',
      titleEn: 'VietExpress Direct & Group-Buy',
      query: 'gom đơn',
      subItems: [
        { labelVi: 'Mua lẻ từ 1 sản phẩm giá xưởng', labelEn: 'Buy 1 Unit at Factory Price', query: 'mua lẻ' },
        { labelVi: 'Nhóm gom đơn chia nhỏ MOQ', labelEn: 'Shared MOQ Group-Buy Pools', query: 'gom đơn' },
        { labelVi: 'Nguồn hàng Dropship quốc tế', labelEn: 'Cross-Border Dropship Catalog', query: 'VietExpress' },
        { labelVi: 'Hàng mẫu chuyển phát nhanh DHL', labelEn: 'Express Air Sample Hub', query: 'cà phê' },
      ],
    },
  ],
  industrial: [
    {
      id: 'cnc_machining',
      icon: Wrench,
      titleVi: 'Cơ khí Chính xác CNC & Khuôn mẫu',
      titleEn: 'Precision CNC & Mold Making',
      category: 'cnc_electronics',
      query: 'CNC',
      subItems: [
        { labelVi: 'Phay CNC 5 trục nhôm 6061/7075', labelEn: '5-Axis CNC 6061/7075 Aluminum', query: 'CNC' },
        { labelVi: 'Vỏ tản nhiệt & Linh kiện kim loại', labelEn: 'Thermal Housings & Enclosures', query: 'nhôm' },
        { labelVi: 'Kiểm định tọa độ CMM +/-0.005mm', labelEn: 'CMM Inspected Precision Parts', query: 'Bắc Ninh' },
        { labelVi: 'Gia công theo bản vẽ CAD / STEP', labelEn: 'Custom CAD / STEP Machining', query: 'IATF' },
      ],
    },
    {
      id: 'electronics_pcba',
      icon: Cpu,
      titleVi: 'Điện tử & Lắp ráp Mạch PCBA',
      titleEn: 'Electronics & Turnkey PCBA',
      category: 'cnc_electronics',
      query: 'điện tử',
      subItems: [
        { labelVi: 'Lắp ráp bảng mạch SMT trọn gói', labelEn: 'Turnkey SMT PCBA Assembly', query: 'PCBA' },
        { labelVi: 'Linh kiện đạt chuẩn RoHS / CE', labelEn: 'RoHS / CE Compliant Assemblies', query: 'RoHS' },
        { labelVi: 'Hộp nhôm thiết bị công nghiệp', labelEn: 'Industrial Electronic Enclosures', query: 'điện tử' },
        { labelVi: 'Cụm xưởng công nghệ cao Bắc Ninh', labelEn: 'Bắc Ninh Hi-Tech Park Factories', query: 'Yên Phong' },
      ],
    },
    {
      id: 'auto_parts',
      icon: Factory,
      titleVi: 'Phụ tùng Công nghiệp & Cơ điện',
      titleEn: 'Auto & Industrial Components',
      category: 'cnc_electronics',
      query: 'IATF',
      subItems: [
        { labelVi: 'Chi tiết chuẩn IATF 16949', labelEn: 'IATF 16949 Automotive Parts', query: 'IATF' },
        { labelVi: 'Phụ kiện cơ khí xuất khẩu Nhật – EU', labelEn: 'Export Hardware for JP & EU', query: 'ISO 9001' },
        { labelVi: 'Anodize & Xử lý bề mặt kim loại', labelEn: 'Anodized Surface Finishing', query: 'nhôm' },
        { labelVi: 'Đặt lịch hội chợ công nghiệp 1-1', labelEn: 'Book Industrial Expo 1-on-1', query: 'hội chợ', action: 'expo' },
      ],
    },
    {
      id: 'lighting_electric',
      icon: Lightbulb,
      titleVi: 'Thiết bị Chiếu sáng & Nội thất Dự án',
      titleEn: 'Lighting & Hospitality Hardware',
      category: 'wood_furniture',
      query: 'nội thất',
      subItems: [
        { labelVi: 'Đèn trang trí mây tre & gỗ tự nhiên', labelEn: 'Natural Rattan & Wood Lamps', query: 'rattan' },
        { labelVi: 'Chân đèn gốm thủ công xuất khẩu', labelEn: 'Ceramic Lamp Bases', query: 'gốm sứ' },
        { labelVi: 'Thân đèn nhôm CNC tản nhiệt', labelEn: 'CNC Aluminum LED Housings', query: 'CNC' },
        { labelVi: 'Đặt báo giá dự án theo bản vẽ', labelEn: 'Request Project Quotes (RFQ)', query: 'báo giá', action: 'rfq' },
      ],
    },
    {
      id: 'export_packaging_ind',
      icon: Box,
      titleVi: 'Đóng gói Công nghiệp & Pallet',
      titleEn: 'Industrial Packaging & Pallets',
      category: 'packaging_logistics',
      query: 'bao bì',
      subItems: [
        { labelVi: 'Đóng gói tiêu chuẩn container xuất khẩu', labelEn: 'Export Container Packaging', query: 'container' },
        { labelVi: 'Chống ẩm & Hút chân không khí Nitơ', labelEn: 'Nitrogen-Flushed Sealing', query: 'cà phê' },
        { labelVi: 'Thùng gỗ & Pallet chuẩn ISPM-15', labelEn: 'ISPM-15 Export Crates', query: 'gỗ' },
        { labelVi: 'Tra cứu cước đóng container 20GP/40HC', labelEn: '20GP / 40HC Container Rates', query: 'lịch tàu', action: 'vessels' },
      ],
    },
    {
      id: 'oem_factory_zones',
      icon: Layers,
      titleVi: 'Cụm Khu Công Nghiệp Trọng Điểm',
      titleEn: 'Vietnam Key Industrial Parks',
      query: 'nhà máy',
      subItems: [
        { labelVi: 'KCN VSIP Bình Dương', labelEn: 'VSIP Bình Dương Park', query: 'Bình Dương' },
        { labelVi: 'KCX Tân Thuận (TP.HCM)', labelEn: 'Tân Thuận EPZ (HCMC)', query: 'TP. Hồ Chí Minh' },
        { labelVi: 'KCN Yên Phong (Bắc Ninh)', labelEn: 'Yên Phong Hi-Tech (Bắc Ninh)', query: 'Bắc Ninh' },
        { labelVi: 'Cụm xuất khẩu Tây Nguyên', labelEn: 'Central Highlands Agro Park', query: 'Đắk Lắk' },
      ],
    },
  ],
  materials_services: [
    {
      id: 'raw_agri_timber',
      icon: Trees,
      titleVi: 'Nguyên liệu Nông sản & Gỗ Rừng Trồng',
      titleEn: 'Raw Agro & FSC Timber Materials',
      category: 'agri_coffee',
      query: 'Đắk Lắk',
      subItems: [
        { labelVi: 'Cà phê nhân xanh vụ mới Đắk Lắk', labelEn: 'Green Coffee Beans (Đắk Lắk)', query: 'cà phê' },
        { labelVi: 'Gỗ keo nguyên liệu đạt chứng chỉ FSC', labelEn: 'FSC Certified Acacia Timber', query: 'FSC' },
        { labelVi: 'Sợi vải lanh & Cotton hữu cơ GOTS', labelEn: 'GOTS Organic Cotton & Linen', query: 'GOTS' },
        { labelVi: 'Nhôm hợp kim 6061 / 7075 tiêu chuẩn', labelEn: '6061 / 7075 Aluminum Alloy', query: 'CNC' },
      ],
    },
    {
      id: 'sea_freight_vessels',
      icon: Ship,
      titleVi: 'Vận tải Biển & Lịch tàu Container VN',
      titleEn: 'Ocean Freight & Vessel Sailings',
      query: 'lịch tàu',
      subItems: [
        { labelVi: 'Tuyến Cái Mép → Mỹ (LA / New York)', labelEn: 'Cái Mép → US Direct Sailings', query: 'Mỹ', action: 'vessels' },
        { labelVi: 'Tuyến Cát Lái / Hải Phòng → Châu Âu', labelEn: 'Vietnam → Rotterdam / Hamburg', query: 'Rotterdam', action: 'vessels' },
        { labelVi: 'Tuyến VN → Nhật Bản & Hàn Quốc', labelEn: 'Vietnam → Tokyo / Busan', query: 'Nhật', action: 'vessels' },
        { labelVi: 'So sánh cước 20GP, 40HC & 40RF lạnh', labelEn: 'Compare 20GP / 40HC / Reefer', query: 'container', action: 'vessels' },
      ],
    },
    {
      id: 'qc_assurance',
      icon: ShieldCheck,
      titleVi: 'Kiểm định Chất lượng & Chứng từ C/O',
      titleEn: 'Pre-Shipment QC & FTA Compliance',
      query: 'ISO',
      subItems: [
        { labelVi: 'Kiểm định SGS / Intertek / Vinacontrol', labelEn: 'SGS / Intertek / Vinacontrol QC', query: 'ISO' },
        { labelVi: 'C/O Form EUR.1 hưởng thuế EVFTA 0%', labelEn: 'EVFTA 0% C/O Form EUR.1', query: 'Châu Âu' },
        { labelVi: 'Nhà máy đạt chuẩn BSCI / WRAP / FDA', labelEn: 'BSCI / WRAP / FDA Audited', query: 'BSCI' },
        { labelVi: 'Đăng yêu cầu báo giá kèm tiêu chuẩn', labelEn: 'Post Spec-Verified RFQ', query: 'báo giá', action: 'rfq' },
      ],
    },
    {
      id: 'trade_matchmaking',
      icon: Truck,
      titleVi: 'Kết nối Giao thương & Hội chợ 1-1',
      titleEn: 'Online Expo & Direct Sourcing',
      query: 'hội chợ',
      subItems: [
        { labelVi: 'Gian hàng Hội chợ Nông sản & Cà phê', labelEn: 'Specialty Coffee & Agro Expo', query: 'hội chợ', action: 'expo' },
        { labelVi: 'Hội chợ Nội thất Gỗ & Gốm Bát Tràng', labelEn: 'Furniture & Ceramics Pavilion', query: 'hội chợ', action: 'expo' },
        { labelVi: 'Đặt lịch gọi Video 1-1 với nhà máy', labelEn: '1-on-1 Factory Video Matchmaking', query: 'hội chợ', action: 'expo' },
        { labelVi: 'Gửi RFQ nhận báo giá cạnh tranh', labelEn: 'Multi-Factory RFQ Bidding', query: 'báo giá', action: 'rfq' },
      ],
    },
    {
      id: 'oem_private_label',
      icon: Package,
      titleVi: 'Gia công Nhãn riêng OEM / ODM',
      titleEn: 'OEM / ODM Custom Manufacturing',
      query: 'OEM',
      subItems: [
        { labelVi: 'Rang xay & đóng gói cà phê nhãn riêng', labelEn: 'Private Label Coffee Roasting', query: 'cà phê' },
        { labelVi: 'May mặc thiết kế riêng MOQ từ 150 cái', labelEn: 'Custom Apparel from 150 pcs', query: 'may mặc' },
        { labelVi: 'Chế tác gốm sứ khắc logo nhà hàng', labelEn: 'Custom Logo Ceramic Tableware', query: 'gốm sứ' },
        { labelVi: 'Gia công CNC chính xác theo bản vẽ', labelEn: 'Custom Drawing CNC Parts', query: 'CNC' },
      ],
    },
  ],
};

interface VietnamCategoryDirectoryProps {
  lang: LangCode;
  onSelectQuery: (query: string) => void;
  onOpenVessels: () => void;
  onOpenExpo: () => void;
  onOpenRfq?: () => void;
}

export function VietnamCategoryDirectory({
  lang,
  onSelectQuery,
  onOpenVessels,
  onOpenExpo,
  onOpenRfq,
}: VietnamCategoryDirectoryProps) {
  const isVi = lang === 'vi';
  const [sector, setSector] = useState<MacroSector>('consumer');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const blocks = DIRECTORY_SECTORS[sector];

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubClick = (item: SubItem) => {
    if (item.action === 'vessels') {
      onOpenVessels();
      return;
    }
    if (item.action === 'expo') {
      onOpenExpo();
      return;
    }
    if (item.action === 'rfq' && onOpenRfq) {
      onOpenRfq();
      return;
    }
    onSelectQuery(item.query);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Header + 3 Macro Sector Tabs (Inspired by B2B Category Mega-Directory) */}
      <div className="px-4 sm:px-6 pt-4 sm:pt-5 border-b border-slate-200 bg-slate-50/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              {isVi
                ? 'Tìm Nhà cung cấp Việt Nam theo Ngành hàng'
                : 'Find Vietnam Suppliers by Category'}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-500">
              {isVi
                ? 'Chọn nhanh ngành hàng hoặc dòng sản phẩm để lọc trực tiếp nhà máy, báo giá và lịch tàu.'
                : 'Select any export industry or sub-category to filter verified Vietnamese factories instantly.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto -mb-px">
          {(
            [
              {
                id: 'consumer',
                vi: 'Hàng Tiêu dùng & Nông sản',
                en: 'Consumer Goods',
              },
              {
                id: 'industrial',
                vi: 'Công nghiệp & Cơ khí',
                en: 'Industrial Supplies',
              },
              {
                id: 'materials_services',
                vi: 'Nguyên liệu & Dịch vụ Xuất khẩu',
                en: 'Raw Materials & Service',
              },
            ] as const
          ).map((tab) => {
            const active = sector === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSector(tab.id)}
                className={`px-3.5 sm:px-4 py-2.5 text-xs font-semibold border-t border-x rounded-t-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#C2410C] border-slate-200 border-b-white'
                    : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {isVi ? tab.vi : tab.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean 3-Column Category Matrix */}
      <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-6">
        {blocks.map((block) => {
          const Icon = block.icon;
          const isExpanded = Boolean(expandedIds[block.id]);
          const visibleSubs = isExpanded ? block.subItems : block.subItems.slice(0, 3);
          const hasMore = block.subItems.length > 3;

          return (
            <div key={block.id} className="flex items-start gap-3.5">
              <button
                type="button"
                onClick={() => onSelectQuery(block.query)}
                aria-label={isVi ? block.titleVi : block.titleEn}
                className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-[#C2410C] flex items-center justify-center shrink-0 transition-colors"
              >
                <Icon className="w-5 h-5" />
              </button>

              <div className="min-w-0 space-y-1">
                <button
                  type="button"
                  onClick={() => onSelectQuery(block.query)}
                  className="text-left text-xs sm:text-sm font-bold text-slate-900 hover:text-[#C2410C] transition-colors leading-snug block"
                >
                  {isVi ? block.titleVi : block.titleEn}
                </button>

                <ul className="space-y-0.5">
                  {visibleSubs.map((sub) => (
                    <li key={sub.labelEn}>
                      <button
                        type="button"
                        onClick={() => handleSubClick(sub)}
                        className="text-left text-xs text-slate-600 hover:text-[#C2410C] hover:underline transition-colors leading-relaxed block"
                      >
                        {isVi ? sub.labelVi : sub.labelEn}
                      </button>
                    </li>
                  ))}
                </ul>

                {hasMore && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(block.id)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-[#C2410C] pt-0.5 transition-colors"
                  >
                    <span>
                      {isExpanded
                        ? isVi
                          ? 'Thu gọn'
                          : 'less'
                        : isVi
                          ? 'Xem thêm'
                          : 'more'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
