import { useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  Layers,
  Link2,
  Share2,
  TrendingUp,
} from 'lucide-react';
import type { LangCode, ProductListing, SupplierStorefront } from '../types';
import { COMMERCIAL_PLANS } from '../lib/entitlements';
import { ECOSYSTEM_ADAPTERS } from '../integrations/ecosystemAdapters';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface GrowthMonetizationPanelProps {
  lang: LangCode;
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  roleView: 'buyer' | 'supplier' | 'admin';
  userId?: string;
}

export function GrowthMonetizationPanel({
  lang,
  suppliers,
  products,
  roleView,
  userId = 'demo',
}: GrowthMonetizationPanelProps) {
  const isVi = lang === 'vi';
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [rfqAlertsEnabled, setRfqAlertsEnabled] = useState(true);
  const [adapterFeedback, setAdapterFeedback] = useState<string | null>(null);

  const referralCode = `VS-${userId.slice(0, 6).toUpperCase()}-2026`;
  const inviteUrl = `https://vietsource.vercel.app/?ref=${referralCode}`;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const featuredCount = products.filter((p) => p.featured).length;
  const verifiedCount = suppliers.filter((s) => s.status === 'verified').length;

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#0F294A] inline-flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
                {isVi ? 'Tăng trưởng, Gói thành viên & Phân quyền Thương mại' : 'Growth, Membership Plans & Entitlements'}
              </h3>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Cấu hình quyền lợi độc lập với cổng thanh toán. Không phát sinh thu phí thật trong bản trình diễn.'
                : 'Payment-provider-independent entitlements. No live charges occur during the demo phase.'}
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F294A] cursor-pointer">
            <BellRing className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>{isVi ? 'Cảnh báo RFQ mới' : 'RFQ Alerts'}</span>
            <input
              type="checkbox"
              checked={rfqAlertsEnabled}
              onChange={(e) => setRfqAlertsEnabled(e.target.checked)}
              className="accent-[#1D4ED8]"
            />
          </label>
        </div>

        {/* 4 Commercial Plans */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {COMMERCIAL_PLANS.map((plan) => (
            <div
              key={plan.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs"
            >
              <div className="font-bold text-[#0F294A]">{isVi ? plan.nameVi : plan.nameEn}</div>
              <div className="text-lg font-bold font-mono-num text-[#1D4ED8]">
                {plan.monthlyUsdReference === 0
                  ? isVi
                    ? 'Miễn phí'
                    : 'Free'
                  : `$${plan.monthlyUsdReference}/${isVi ? 'tháng*' : 'mo*'}`}
              </div>
              <ul className="space-y-1 text-[11px] text-slate-600">
                <li>• {plan.maxProducts} SKU {isVi ? 'niêm yết' : 'listings'}</li>
                <li>• {plan.maxFeaturedSkus} {isVi ? 'SKU nổi bật' : 'featured SKUs'}</li>
                <li>• {plan.maxStaffAccounts} {isVi ? 'nhân sự phân quyền' : 'staff seats'}</li>
                <li>• {plan.ecosystemApiAccess ? 'API Ecosystem: Ready' : isVi ? 'Không gồm API ERP' : 'No ERP API'}</li>
              </ul>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          {isVi
            ? '* Mức giá tham khảo thiết kế gói — thanh toán tự động đang tắt trong chế độ Demo Sandbox.'
            : '* Reference tier pricing — automated billing is disabled in Demo Sandbox mode.'}
        </p>

        {/* Referral & Buyer Invite + Admin Snapshot */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#DCE7F7] space-y-1.5 text-xs">
            <div className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {isVi ? 'Mã giới thiệu Nhà cung cấp' : 'Supplier Referral Code'}
            </div>
            <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
              <code className="font-mono-num font-bold text-[#1D4ED8]">{referralCode}</code>
              <button
                type="button"
                onClick={() => handleCopy('code', referralCode)}
                className="text-slate-600 hover:text-[#1D4ED8]"
                aria-label="Copy referral code"
              >
                {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#F8FBFF] border border-[#DCE7F7] space-y-1.5 text-xs">
            <div className="font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#0284C7]" />
              {isVi ? 'Liên kết mời Người mua' : 'Buyer Invitation Link'}
            </div>
            <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
              <span className="truncate font-mono-num text-[11px] text-slate-700">{inviteUrl}</span>
              <button
                type="button"
                onClick={() => handleCopy('link', inviteUrl)}
                className="text-slate-600 hover:text-[#1D4ED8] shrink-0"
                aria-label="Copy invite link"
              >
                {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
            <div className="font-bold text-[#0F294A]">
              {roleView === 'admin'
                ? isVi
                  ? 'Chỉ số thương mại (Admin)'
                  : 'Commercial Snapshot (Admin)'
                : isVi
                  ? 'Tiến độ hoàn thiện gian hàng'
                  : 'Onboarding Snapshot'}
            </div>
            <div className="font-mono-num text-slate-700">
              {verifiedCount}/{suppliers.length} {isVi ? 'NCC xác thực' : 'verified'} · {featuredCount} SKU {isVi ? 'nổi bật' : 'featured'}
            </div>
          </div>
        </div>
      </div>

      {/* Phase 9 Ecosystem Integration Adapters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-[#0F294A] inline-flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0284C7]" />
            {isVi ? 'Kết nối Hệ sinh thái (Adapter Chuẩn bị sẵn)' : 'Ecosystem Adapters (Contract Ready)'}
          </h3>
          <DataProvenanceBadge provenance="demo_sample" lang={lang} compact />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {ECOSYSTEM_ADAPTERS.map((adapter) => (
            <div
              key={adapter.config.id}
              className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-bold text-[#0F294A]">{adapter.config.name}</div>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                  {isVi ? adapter.config.descriptionVi : adapter.config.descriptionEn}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await adapter.testConnection();
                  setAdapterFeedback(res.detail);
                }}
                className="w-full px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {isVi ? 'Kiểm tra hợp đồng' : 'Check Contract'}
              </button>
            </div>
          ))}
        </div>

        {adapterFeedback && (
          <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900">
            {adapterFeedback}
          </div>
        )}
      </div>
    </section>
  );
}
