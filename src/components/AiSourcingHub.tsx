import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Filter,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CurrencyCode, LangCode, ProductListing, SupplierStorefront } from '../types';
import { CATEGORY_LABELS, formatMoney } from '../i18n/translations';
import {
  ExtractedSourcingRequirements,
  extractRequirementsByRules,
  matchCatalogAgainstRequirements,
  SourcingMatchResult,
} from '../lib/aiSourcingMatcher';
import { CompanyLogoBadge } from './CompanyLogoBadge';

interface AiSourcingHubProps {
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  lang: LangCode;
  currency: CurrencyCode;
  onCreateRfqFromAnalysis?: (prefill: ExtractedSourcingRequirements) => void;
  onViewSupplier?: (supplierId: string) => void;
}

const SAMPLE_PROMPTS_VI = [
  'Cần 20 tấn cà phê Robusta nhân xanh rang vừa, chứng chỉ EUDR/Rainforest, giao FOB Cát Lái đi Rotterdam EU, giá mục tiêu $4.5/kg',
  'Tìm xưởng may OEM 5.000 áo sơ mi sợi tre cotton hữu cơ OEKO-TEX, gắn nhãn riêng, giao CIF Los Angeles',
  'Cần 300 bộ bàn ghế gỗ keo FSC ngoài trời, chịu mưa nắng, ngân sách $85/bộ, xuất khẩu Nhật Bản',
];

const SAMPLE_PROMPTS_EN = [
  'Need 20 tons Robusta green coffee beans with EUDR/Rainforest cert, FOB Cat Lai to Rotterdam EU, target $4.5/kg',
  'Looking for OEM garment factory for 5,000 organic bamboo cotton shirts with OEKO-TEX, CIF Los Angeles',
  'Source 300 outdoor FSC acacia wood patio furniture sets, target $85/set, export to Japan',
];

export function AiSourcingHub({
  suppliers,
  products,
  lang,
  currency,
  onCreateRfqFromAnalysis,
  onViewSupplier,
}: AiSourcingHubProps) {
  const isVi = lang === 'vi';
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'ai' | 'rules' | null>(null);
  const [extracted, setExtracted] = useState<ExtractedSourcingRequirements | null>(null);
  const [matches, setMatches] = useState<SourcingMatchResult[]>([]);

  const handleAnalyzeWithAi = async () => {
    const clean = prompt.trim();
    if (clean.length < 8) {
      setErrorMsg(
        isVi
          ? 'Vui lòng mô tả nhu cầu thu mua tối thiểu 8 ký tự.'
          : 'Please describe your sourcing need (minimum 8 characters).',
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/sourcing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: clean, lang: isVi ? 'vi' : 'en' }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        extracted?: ExtractedSourcingRequirements;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.extracted) {
        setErrorMsg(
          data.message ||
            (isVi
              ? `Máy chủ AI phản hồi mã lỗi ${res.status}.`
              : `AI endpoint returned HTTP ${res.status}.`),
        );
        return;
      }

      setExtracted(data.extracted);
      setAnalysisMode('ai');
      setMatches(matchCatalogAgainstRequirements(data.extracted, suppliers, products));
    } catch {
      setErrorMsg(
        isVi
          ? 'Không kết nối được tuyến máy chủ /api/ai/sourcing (nếu đang chạy bản tĩnh Vercel, hãy bấm nút Lọc bằng quy tắc từ khóa bên dưới).'
          : 'Unable to reach /api/ai/sourcing server endpoint (if running static SPA preview, use the explicit non-AI keyword matcher below).',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeByRules = () => {
    const clean = prompt.trim();
    if (clean.length < 4) {
      setErrorMsg(
        isVi ? 'Nhập ít nhất 4 ký tự để lọc danh mục.' : 'Enter at least 4 characters to filter.',
      );
      return;
    }
    setErrorMsg(null);
    const parsed = extractRequirementsByRules(clean);
    setExtracted(parsed);
    setAnalysisMode('rules');
    setMatches(matchCatalogAgainstRequirements(parsed, suppliers, products));
  };

  const samples = isVi ? SAMPLE_PROMPTS_VI : SAMPLE_PROMPTS_EN;

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
              <Sparkles className="w-3.5 h-3.5" />
              {isVi ? 'Động cơ Tìm nguồn Hàng Thông minh (AI Server-Side)' : 'AI Sourcing Engine (Server-Side)'}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
              {isVi
                ? 'Mô tả nhu cầu bằng ngôn ngữ tự nhiên — Khớp thẳng nhà máy thật'
                : 'Describe your brief naturally — Match verified catalog factories'}
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              {isVi
                ? 'Trích xuất ngành hàng, quy cách, số lượng, giá mục tiêu, thị trường đích, chứng chỉ, OEM/ODM và Incoterms. Hệ thống chỉ đối chiếu trên dữ liệu danh mục hiện có, tuyệt đối không bịa tên xưởng hay giá.'
                : 'Extracts category, specs, volume, target price, destination, certs, OEM/ODM, and Incoterms. Strictly matches existing catalog records without fabricating suppliers or pricing.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            {suppliers.length} {isVi ? 'nhà cung cấp' : 'suppliers'} · {products.length} SKU
          </span>
        </div>

        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            isVi
              ? 'Ví dụ: Cần 10.000 túi kraft bao bì thực phẩm tự phân hủy, chứng chỉ FSC/BRCGS, giao FOB Hải Phòng đi Đức, giá mục tiêu $0.45/túi...'
              : 'Example: Need 10,000 compostable kraft food bags with FSC/BRCGS, FOB Hai Phong to Germany, target $0.45/unit...'
          }
          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
        />

        <div className="flex flex-wrap gap-2">
          {samples.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setPrompt(s)}
              className="text-left text-[11px] px-2.5 py-1.5 rounded-lg bg-[#F8FBFF] border border-[#DCE7F7] text-[#0F294A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
            >
              {s.length > 72 ? `${s.slice(0, 72)}…` : s}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyzeWithAi}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {isVi ? 'Phân tích bằng AI' : 'Analyze with AI'}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyzeByRules}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            {isVi ? 'Lọc bằng quy tắc từ khóa (không dùng AI)' : 'Keyword Rule Match (Non-AI)'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {extracted && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F294A]">
                {isVi ? 'Yêu cầu đã trích xuất' : 'Extracted Brief'}
              </h3>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                  analysisMode === 'ai'
                    ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {analysisMode === 'ai'
                  ? 'AI Server-Side'
                  : isVi
                    ? 'Quy tắc (Không AI)'
                    : 'Rules (Non-AI)'}
              </span>
            </div>

            <dl className="space-y-2 text-xs">
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">{isVi ? 'Ngành hàng' : 'Category'}</dt>
                <dd className="font-semibold text-[#0F294A] text-right">
                  {extracted.category === 'unknown'
                    ? isVi
                      ? 'Chưa xác định'
                      : 'Unspecified'
                    : CATEGORY_LABELS[lang][extracted.category]}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">{isVi ? 'Số lượng' : 'Volume'}</dt>
                <dd className="font-mono-num font-semibold text-[#0F294A]">
                  {extracted.quantity > 0
                    ? `${extracted.quantity.toLocaleString()} ${extracted.unit}`
                    : isVi
                      ? 'Chưa nêu'
                      : 'Not stated'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">{isVi ? 'Giá mục tiêu' : 'Target Price'}</dt>
                <dd className="font-mono-num font-semibold text-[#1D4ED8]">
                  {extracted.targetPriceUsd > 0
                    ? formatMoney(extracted.targetPriceUsd, currency)
                    : isVi
                      ? 'Chưa nêu'
                      : 'Not stated'}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">Incoterms</dt>
                <dd className="font-semibold font-mono-num text-[#0F294A]">
                  {extracted.preferredIncoterm}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">{isVi ? 'Thị trường đích' : 'Destination'}</dt>
                <dd className="font-semibold text-[#0F294A]">
                  {extracted.destinationCountry || (isVi ? 'Chưa nêu' : 'Not stated')}
                </dd>
              </div>
              <div className="flex justify-between gap-2 py-1 border-b border-slate-100">
                <dt className="text-slate-500">OEM / ODM</dt>
                <dd className="font-semibold text-[#0F294A]">
                  {extracted.oemOdmRequired ? (isVi ? 'Có yêu cầu' : 'Required') : isVi ? 'Linh hoạt' : 'Optional'}
                </dd>
              </div>
              <div className="pt-1">
                <dt className="text-slate-500 mb-1">{isVi ? 'Chứng chỉ' : 'Certifications'}</dt>
                <dd className="flex flex-wrap gap-1">
                  {extracted.requiredCertifications.length > 0 ? (
                    extracted.requiredCertifications.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium"
                      >
                        {c}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">{isVi ? 'Không ràng buộc' : 'None specified'}</span>
                  )}
                </dd>
              </div>
            </dl>

            <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              {isVi ? extracted.summaryVi : extracted.summaryEn}
            </p>

            {onCreateRfqFromAnalysis && (
              <button
                type="button"
                onClick={() => onCreateRfqFromAnalysis(extracted)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-xl hover:bg-[#1E3A5F]"
              >
                {isVi ? 'Tạo RFQ từ phân tích này' : 'Draft RFQ from this Brief'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F294A]">
                {isVi
                  ? `Nhà cung cấp khớp danh mục (${matches.length})`
                  : `Matched Catalog Suppliers (${matches.length})`}
              </h3>
              <span className="text-[11px] text-slate-500">
                {isVi ? 'Chấm điểm giải thích được (0–100)' : 'Explainable match score (0–100)'}
              </span>
            </div>

            {matches.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-600">
                {isVi
                  ? 'Chưa tìm thấy nhà cung cấp khớp chặt chẽ trong danh mục. Hãy nới rộng từ khóa hoặc đăng RFQ trực tiếp.'
                  : 'No strong catalog match found. Broaden keywords or post an open RFQ.'}
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((m) => (
                  <div
                    key={m.supplier.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#93C5FD] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyLogoBadge
                        supplierId={m.supplier.id}
                        companyName={m.supplier.companyName}
                        size="md"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#0F294A] truncate">
                            {m.supplier.companyName}
                          </span>
                          {m.supplier.isDemo && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold">
                              {isVi ? 'Dữ liệu mẫu' : 'Demo'}
                            </span>
                          )}
                          {m.supplier.status === 'verified' && !m.supplier.isDemo && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              {isVi ? 'Đã xác thực' : 'Verified'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {m.supplier.province} · {CATEGORY_LABELS[lang][m.supplier.mainCategory]}
                          {m.bestUnitPriceUsd !== null && (
                            <span className="ml-2 font-mono-num text-[#1D4ED8] font-semibold">
                              {isVi ? 'Từ' : 'From'} {formatMoney(m.bestUnitPriceUsd, currency)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {(isVi ? m.reasonsVi : m.reasonsEn).map((r) => (
                            <span
                              key={r}
                              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700"
                            >
                              <Award className="w-2.5 h-2.5 text-[#0284C7]" />
                              {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-lg font-bold font-mono-num text-[#1D4ED8]">
                          {m.score}/100
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {isVi ? 'Độ phù hợp' : 'Match Score'}
                        </div>
                      </div>
                      {onViewSupplier && (
                        <button
                          type="button"
                          onClick={() => onViewSupplier(m.supplier.id)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-slate-100 rounded-lg hover:bg-[#1D4ED8] hover:text-white transition-colors"
                        >
                          {isVi ? 'Xem nhà máy' : 'View Factory'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
