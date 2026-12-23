import { Briefcase, Factory, Handshake, PackagePlus, ShoppingCart, Sparkles } from 'lucide-react';
import type { LangCode } from '../types';

export type JourneyKey =
  | 'buy'
  | 'sell'
  | 'services'
  | 'agent'
  | 'factory'
  | 'oem';

interface EntryJourneysStripProps {
  lang: LangCode;
  onSelectJourney: (journey: JourneyKey) => void;
}

const JOURNEYS: {
  key: JourneyKey;
  vi: string;
  en: string;
  subVi: string;
  subEn: string;
  icon: typeof ShoppingCart;
}[] = [
  {
    key: 'buy',
    vi: 'Tôi muốn mua hàng',
    en: 'I want to buy',
    subVi: 'Trung tâm Thu mua & RFQ',
    subEn: 'Procurement & RFQ',
    icon: ShoppingCart,
  },
  {
    key: 'sell',
    vi: 'Tôi muốn bán hàng',
    en: 'I want to sell',
    subVi: 'Đăng ký Gian hàng NCC',
    subEn: 'Supplier Onboarding',
    icon: PackagePlus,
  },
  {
    key: 'services',
    vi: 'Cung cấp dịch vụ XNK',
    en: 'Provide services',
    subVi: '19 nhóm · 9 giai đoạn',
    subEn: '19 groups · 9 stages',
    icon: Briefcase,
  },
  {
    key: 'agent',
    vi: 'Tôi là Đại lý / Đối tác',
    en: 'Sourcing agent / partner',
    subVi: 'Lead & Hoa hồng Sandbox',
    subEn: 'Leads & Sandbox Ledger',
    icon: Handshake,
  },
  {
    key: 'factory',
    vi: 'Tôi là Nhà máy',
    en: 'I am a factory',
    subVi: 'Tổ chức & Hộ chiếu số',
    subEn: 'Org OS & Passports',
    icon: Factory,
  },
  {
    key: 'oem',
    vi: 'Sản xuất OEM / ODM',
    en: 'OEM / ODM manufacturing',
    subVi: 'Studio mẫu & Quy trình 10 bước',
    subEn: 'Mockup Studio · 10 stages',
    icon: Sparkles,
  },
];

export function EntryJourneysStrip({ lang, onSelectJourney }: EntryJourneysStripProps) {
  const isVi = lang === 'vi';
  return (
    <div
      role="region"
      aria-label={isVi ? 'Chọn hành trình sử dụng VietSource' : 'Choose your VietSource journey'}
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
    >
      {JOURNEYS.map((j) => {
        const Icon = j.icon;
        return (
          <button
            key={j.key}
            type="button"
            onClick={() => onSelectJourney(j.key)}
            className="text-left p-3 rounded-xl bg-white border border-slate-200 hover:border-[#1D4ED8] hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] transition-colors space-y-1"
          >
            <Icon className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <div className="text-xs font-bold text-[#0F294A] leading-tight">
              {isVi ? j.vi : j.en}
            </div>
            <div className="text-[10px] text-slate-500 leading-tight">
              {isVi ? j.subVi : j.subEn}
            </div>
          </button>
        );
      })}
    </div>
  );
}
