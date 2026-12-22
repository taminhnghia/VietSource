import { useState } from 'react';
import { Briefcase, CheckCircle2, Send } from 'lucide-react';
import type { LangCode } from '../types';
import { useAuth } from '../context/AuthContext';
import { saveSourcingRequest } from '../services/platformOpsService';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface BuyingOfficeHubProps {
  lang: LangCode;
}

const MANAGED_SERVICES = [
  { key: 'supplier_discovery', vi: 'Tìm kiếm & sàng lọc nhà máy', en: 'Supplier Discovery' },
  { key: 'factory_inspection', vi: 'Khảo sát & kiểm tra nhà xưởng', en: 'Factory Inspection' },
  { key: 'sample_consolidation', vi: 'Gom hàng mẫu đa xưởng', en: 'Sample Consolidation' },
  { key: 'price_negotiation', vi: 'Đàm phán giá FOB & MOQ', en: 'Price Negotiation' },
  { key: 'oem_development', vi: 'Phát triển mẫu OEM / ODM', en: 'OEM Development' },
  { key: 'quality_control', vi: 'Kiểm định chất lượng (QC / AQL)', en: 'Quality Control' },
  { key: 'export_coordination', vi: 'Điều phối chứng từ & xuất khẩu', en: 'Export Coordination' },
] as const;

interface SubmittedBrief {
  id: string;
  title: string;
  service: string;
  status: string;
}

export function BuyingOfficeHub({ lang }: BuyingOfficeHubProps) {
  const { user, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [selectedServices, setSelectedServices] = useState<string[]>(['supplier_discovery', 'sample_consolidation']);
  const [title, setTitle] = useState('');
  const [budgetUsd, setBudgetUsd] = useState('');
  const [destination, setDestination] = useState('EU');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<SubmittedBrief[]>([]);

  const toggleService = (key: string) => {
    setSelectedServices((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || selectedServices.length === 0) {
      setNotice(
        isVi
          ? 'Vui lòng nhập tiêu đề và chọn ít nhất 1 dịch vụ ủy thác thu mua.'
          : 'Enter a brief title and select at least 1 managed service.',
      );
      return;
    }

    if (!user) {
      setHistory((prev) => [
        {
          id: `demo_${Date.now()}`,
          title: title.trim(),
          service: selectedServices.join(', '),
          status: 'draft_local',
        },
        ...prev,
      ]);
      setNotice(
        isVi
          ? 'Đã lưu nháp cục bộ (Demo). Đăng nhập để gửi yêu cầu trực tiếp tới Văn phòng Thu mua.'
          : 'Saved locally (Demo). Sign in to submit directly to the Global Buying Office.',
      );
      return;
    }

    setBusy(true);
    try {
      const id = await saveSourcingRequest({
        ownerUid: user.uid,
        requestKind: 'buying_office',
        status: 'submitted',
        title: title.trim(),
        completionScore: 100,
        payload: { selectedServices, budgetUsd, destination, notes },
      });
      setHistory((prev) => [
        { id, title: title.trim(), service: selectedServices.join(', '), status: 'submitted' },
        ...prev,
      ]);
      setTitle('');
      setNotes('');
      setNotice(
        isVi
          ? `Đã gửi yêu cầu ủy thác #${id} lên hệ thống. Chưa phát sinh phí dịch vụ thật.`
          : `Managed sourcing brief #${id} submitted. No live fee charged in demo mode.`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to submit brief.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] inline-flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#1D4ED8]" />
                {isVi ? 'Văn phòng Thu mua Toàn cầu (Global Buying Office)' : 'Global Buying Office'}
              </h2>
              <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
            </div>
            <p className="text-xs text-slate-600">
              {isVi
                ? 'Ủy thác đội ngũ tại Việt Nam thay mặt bạn tìm nhà máy, kiểm tra xưởng, gom mẫu đa xưởng, đàm phán giá, kiểm định QC và điều phối xuất khẩu.'
                : 'Engage on-ground Vietnam sourcing teams for discovery, factory visits, sample consolidation, negotiation, OEM development, QC, and export coordination.'}
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] border border-[#BFDBFE] rounded-lg hover:bg-blue-50"
            >
              {isVi ? 'Đăng nhập để gửi trực tiếp' : 'Sign in to Submit'}
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {MANAGED_SERVICES.map((svc) => {
              const active = selectedServices.includes(svc.key);
              return (
                <button
                  key={svc.key}
                  type="button"
                  onClick={() => toggleService(svc.key)}
                  className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#0F294A]'
                      : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {isVi ? svc.vi : svc.en}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isVi ? 'Tiêu đề gói thu mua (VD: Thu mua nội thất Q2 2027)' : 'Brief title (e.g. Q2 2027 Furniture Sourcing)'}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={budgetUsd}
              onChange={(e) => setBudgetUsd(e.target.value)}
              placeholder={isVi ? 'Ngân sách dự kiến (USD)' : 'Estimated budget (USD)'}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder={isVi ? 'Thị trường đích' : 'Destination market'}
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isVi ? 'Mô tả tiến độ, yêu cầu kiểm định hoặc gom mẫu...' : 'Timeline, QC requirements, or consolidation details...'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
          />

          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white vs-btn-royal rounded-xl disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            {isVi ? 'Gửi yêu cầu ủy thác thu mua' : 'Submit Buying Office Brief'}
          </button>
        </form>

        {notice && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#1D4ED8]" />
            <span>{notice}</span>
          </div>
        )}

        {history.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-bold text-[#0F294A]">
              {isVi ? 'Yêu cầu đã ghi nhận' : 'Submitted Briefs'}
            </div>
            {history.map((h) => (
              <div key={h.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F294A]">{h.title}</span>
                <span className="text-slate-500 font-mono-num">{h.status} · {h.service}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
