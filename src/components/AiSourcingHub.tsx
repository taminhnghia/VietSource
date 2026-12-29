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
import { DataProvenanceBadge } from './DataProvenanceBadge';
import { useAuth } from '../context/AuthContext';
import { auth } from '../lib/firebase';
import { getSupabaseClient, isUsingSupabase } from '../lib/supabase';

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
  const { user } = useAuth();
  const isVi = lang === 'vi';
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'ai' | 'rules' | null>(null);
  const [extracted, setExtracted] = useState<ExtractedSourcingRequirements | null>(null);
  const [matches, setMatches] = useState<SourcingMatchResult[]>([]);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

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
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        const token = isUsingSupabase()
          ? (await getSupabaseClient()?.auth.getSession().catch(() => null))?.data.session?.access_token ?? null
          : await auth.currentUser?.getIdToken().catch(() => null) ?? null;
        if (token) headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/ai/sourcing', {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt: clean, lang }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('NON_JSON_RESPONSE');
      }

      const data = (await res.json().catch(() => ({}))) as {
        extracted?: ExtractedSourcingRequirements;
        message?: string;
        remainingToday?: number;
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
      if (typeof data.remainingToday === 'number') setRemainingToday(data.remainingToday);
      setMatches(matchCatalogAgainstRequirements(data.extracted, suppliers, products));
    } catch {
      setErrorMsg(
        isVi
          ? 'Tuyến máy chủ /api/ai/sourcing tạm chưa phản hồi JSON hợp lệ. Hãy bấm nút "Lọc bằng quy tắc đa ngôn ngữ (không dùng AI)" bên dưới để đối chiếu trực tiếp danh mục.'
          : 'Server endpoint /api/ai/sourcing unavailable. Use the explicit non-AI multilingual matcher below.',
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
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#1D4ED8] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {isVi ? 'AI Tìm nguồn 2.0 (Xử lý phía máy chủ)' : 'AI Sourcing 2.0 (Server-Side)'}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
              {isVi
                ? 'Mô tả nhu cầu đa ngôn ngữ — Đối chiếu giải thích rõ từng tiêu chí'
                : 'Natural-language sourcing — Explainable catalog matching'}
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              {isVi
                ? 'Hỗ trợ Việt, Anh, Trung, Nhật, Hàn. Hiển thị rõ điểm thành phần (ngành hàng, quy cách, chứng chỉ, MOQ, giá, năng lực, OEM, xác thực), tiêu chí còn thiếu và nguồn gốc dữ liệu. Không tự bịa thông tin nhà máy.'
                : 'Supports VI, EN, ZH, JA, KO. Shows factor-level score breakdowns, missing requirements, and provenance strictly from real catalog records.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{suppliers.length} {isVi ? 'nhà cung cấp' : 'suppliers'}</span>
            <span aria-hidden="true">·</span>
            <span>{products.length} SKU</span>
            {remainingToday !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-[#1D4ED8]">
                  {isVi ? `Còn ${remainingToday} lượt/ngày` : `${remainingToday} left today`}
                </span>
              </>
            )}
          </div>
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
            {isVi ? 'Lọc bằng quy tắc đa ngôn ngữ (không dùng AI)' : 'Multilingual Rule Match (Non-AI)'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={handleAnalyzeByRules}
              className="shrink-0 px-3 py-1.5 text-[11px] font-semibold bg-amber-900 text-white rounded-lg hover:bg-amber-800"
            >
              {isVi ? 'Chạy lọc quy tắc ngay' : 'Run Rule Match Now'}
            </button>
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
              <span className="text-[11px] font-medium text-slate-500">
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
                <dd className="text-xs text-slate-700">
                  {extracted.requiredCertifications.length > 0
                    ? extracted.requiredCertifications.join(' · ')
                    : isVi
                      ? 'Không ràng buộc'
                      : 'None specified'}
                </dd>
              </div>
            </dl>

            <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2.5">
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
                {isVi ? 'Điểm giải thích 6 tiêu chí (0–100)' : '6-factor explainable score (0–100)'}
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
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 hover:border-[#93C5FD] transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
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
                            <DataProvenanceBadge provenance={m.provenance} lang={lang} compact />
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {m.supplier.province} · {CATEGORY_LABELS[lang][m.supplier.mainCategory]}
                            {m.bestUnitPriceUsd !== null && (
                              <span className="ml-2 font-mono-num text-[#1D4ED8] font-semibold">
                                {isVi ? 'Từ' : 'From'} {formatMoney(m.bestUnitPriceUsd, currency)}
                              </span>
                            )}
                            {m.minMoq !== null && (
                              <span className="ml-2 font-mono-num">
                                MOQ {m.minMoq.toLocaleString()}
                              </span>
                            )}
                            {m.bestLeadTimeDays !== null && (
                              <span className="ml-2 font-mono-num">
                                {m.bestLeadTimeDays}d
                              </span>
                            )}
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

                    {/* 6-Factor Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-100">
                      {m.factors.map((f) => (
                        <div key={f.labelEn} className="text-[11px]">
                          <div className="flex justify-between text-slate-500">
                            <span>{isVi ? f.labelVi : f.labelEn}</span>
                            <span className="font-mono-num font-semibold text-[#0F294A]">
                              {f.points}/{f.maxPoints}
                            </span>
                          </div>
                          <div className="h-1 mt-1 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1D4ED8]"
                              style={{ width: `${Math.round((f.points / f.maxPoints) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Explainable Reasons & Missing Criteria */}
                    <div className="flex flex-col sm:flex-row gap-3 text-[11px]">
                      {(isVi ? m.reasonsVi : m.reasonsEn).length > 0 && (
                        <div className="flex-1 text-emerald-800 space-y-0.5">
                          {(isVi ? m.reasonsVi : m.reasonsEn).map((r) => (
                            <div key={r} className="flex items-start gap-1">
                              <CheckCircle2 className="w-3 h-3 mt-0.5 shrink-0 text-emerald-600" />
                              <span>{r}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {(isVi ? m.missingVi : m.missingEn).length > 0 && (
                        <div className="flex-1 text-amber-800 space-y-0.5">
                          {(isVi ? m.missingVi : m.missingEn).map((r) => (
                            <div key={r} className="flex items-start gap-1">
                              <Award className="w-3 h-3 mt-0.5 shrink-0 text-amber-600" />
                              <span>{r}</span>
                            </div>
                          ))}
                        </div>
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
