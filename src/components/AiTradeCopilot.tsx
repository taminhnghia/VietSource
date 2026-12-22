import { useState } from 'react';
import { Bot, CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';
import type { LangCode, ProductListing, SupplierStorefront } from '../types';
import {
  extractRequirementsByRules,
  matchCatalogAgainstRequirements,
} from '../lib/aiSourcingMatcher';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface AiTradeCopilotProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  onApplyRfqDraft?: (title: string, summary: string) => void;
}

export function AiTradeCopilot({
  suppliers,
  products,
  lang,
  onApplyRfqDraft,
}: AiTradeCopilotProps) {
  const isVi = lang === 'vi';
  const [input, setInput] = useState('');
  const [draft, setDraft] = useState<{
    title: string;
    checklist: string[];
    matchedCount: number;
    topSupplier: string;
    summary: string;
  } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleGenerateProposal = () => {
    const clean = input.trim();
    if (clean.length < 4) return;
    const req = extractRequirementsByRules(clean);
    const matches = matchCatalogAgainstRequirements(req, suppliers, products);
    const checklist = [
      req.requiredCertifications.length
        ? isVi
          ? `Xác minh chứng chỉ bắt buộc: ${req.requiredCertifications.join(', ')}`
          : `Verify required certs: ${req.requiredCertifications.join(', ')}`
        : isVi
          ? 'Bổ sung yêu cầu chứng chỉ (ISO/FSC/EUDR/OEKO-TEX)'
          : 'Specify required certifications (ISO/FSC/EUDR/OEKO-TEX)',
      isVi
        ? `Xác nhận Incoterms ${req.preferredIncoterm} và cảng đích ${req.destinationCountry || '(cần điền)'}`
        : `Confirm Incoterms ${req.preferredIncoterm} and destination ${req.destinationCountry || '(missing)'}`,
      isVi
        ? 'Kiểm tra MOQ, thời gian sản xuất và mẫu trước khi chốt hợp đồng'
        : 'Confirm MOQ, lead time, and pre-production sample before PO',
    ];
    setDraft({
      title: `${req.preferredIncoterm} · ${req.productKeywords.slice(0, 3).join(' ') || clean.slice(0, 48)}`,
      checklist,
      matchedCount: matches.length,
      topSupplier: matches[0]?.supplier.companyName || (isVi ? 'Chưa có NCC khớp' : 'No match yet'),
      summary: isVi ? req.summaryVi : req.summaryEn,
    });
    setConfirmed(false);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[#0F294A] inline-flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#1D4ED8]" />
              {isVi ? 'Trợ lý Điều phối Giao thương (AI Trade Copilot)' : 'Unified AI Trade Copilot'}
            </h2>
            <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
          </div>
          <p className="text-xs text-slate-600">
            {isVi
              ? 'Chạy mặc định bằng bộ quy tắc xác định (không tốn phí AI trả phí). Mọi hành động tạo RFQ/thay đổi dữ liệu đều yêu cầu người dùng xác nhận thủ công.'
              : 'Defaults to deterministic rules (zero paid AI cost). All RFQ drafts and actions require explicit human confirmation.'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
          <ShieldAlert className="w-3 h-3" />
          {isVi ? 'Bắt buộc người dùng xác nhận' : 'Human Confirmation Required'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleGenerateProposal()}
          placeholder={
            isVi
              ? 'VD: Tìm 5 tấn cà phê Robusta có EUDR xuất đi Đức, giao FOB Cát Lái...'
              : 'e.g. Source 5 tons EUDR Robusta coffee exported to Germany FOB Cat Lai...'
          }
          className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-xl"
        />
        <button
          type="button"
          onClick={handleGenerateProposal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {isVi ? 'Đề xuất nháp (Quy tắc)' : 'Draft Proposal (Rules)'}
        </button>
      </div>

      {draft && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-bold text-[#0F294A]">{draft.title}</span>
            <span className="text-slate-500">
              {isVi ? `Khớp ${draft.matchedCount} DN · Gợi ý đầu:` : `${draft.matchedCount} matches · Top:`}{' '}
              <strong className="text-[#1D4ED8]">{draft.topSupplier}</strong>
            </span>
          </div>
          <p className="text-slate-600">{draft.summary}</p>
          <ul className="space-y-1 text-slate-700">
            {draft.checklist.map((item) => (
              <li key={item} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-slate-700">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {isVi ? 'Tôi đã rà soát và đồng ý dùng bản nháp này' : 'I reviewed and confirm this draft'}
            </label>
            {onApplyRfqDraft && (
              <button
                type="button"
                disabled={!confirmed}
                onClick={() => onApplyRfqDraft(draft.title, draft.summary)}
                className="px-3.5 py-1.5 font-semibold text-white bg-[#0F294A] rounded-lg disabled:opacity-40"
              >
                {isVi ? 'Áp dụng sang form RFQ' : 'Send Draft to RFQ Form'}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
