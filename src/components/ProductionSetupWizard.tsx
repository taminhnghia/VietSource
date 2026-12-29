import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type { LangCode } from '../types';
import { listServiceAdapters, type ServiceAdapterId } from '../lib/serviceAdapters';

export interface SetupWizardStepDef {
  step: number;
  id: string;
  viTitle: string;
  enTitle: string;
  viChecklist: string[];
  enChecklist: string[];
  recoveryVi: string;
  recoveryEn: string;
  relatedServiceIds: ServiceAdapterId[];
  commercialLocked?: boolean;
}

export const PRODUCTION_SETUP_STEPS: SetupWizardStepDef[] = [
  {
    step: 1,
    id: 'env_validation',
    viTitle: 'Bước 1: Xác thực biến môi trường',
    enTitle: 'Step 1: Environment Validation',
    viChecklist: [
      'Import hàng loạt .env.supabase.vercel.example vào Vercel (không có secret thật trong repo).',
      'Kiểm tra APP_RUNTIME_MODE=production và VITE_APP_ENV=production trước khi mở Production (Preview dùng demo).',
      'Xác nhận toàn bộ khóa bí mật (SUPABASE_SERVICE_ROLE_KEY, PayOS, AI) không dùng tiền tố VITE_.',
    ],
    enChecklist: [
      'Bulk-import .env.supabase.vercel.example into Vercel (zero real secrets in repo).',
      'Confirm APP_RUNTIME_MODE=production and VITE_APP_ENV=production for Production (Preview uses demo).',
      'Confirm private secrets (SUPABASE_SERVICE_ROLE_KEY, PayOS, AI) never use the VITE_ prefix.',
    ],
    recoveryVi: 'Mở Vercel Project Settings → Environment Variables, sửa biến thiếu hoặc placeholder rồi redeploy.',
    recoveryEn: 'Open Vercel Project Settings → Environment Variables, replace missing/placeholder values, and redeploy.',
    relatedServiceIds: ['vercel_deployment'],
  },
  {
    step: 2,
    id: 'db_auth',
    viTitle: 'Bước 2: Supabase PostgreSQL & Auth (Singapore)',
    enTitle: 'Step 2: Supabase PostgreSQL & Auth (Singapore)',
    viChecklist: [
      'Tạo dự án Supabase Free Tier vùng Singapore (ap-southeast-1) và chạy 2 file SQL migration theo thứ tự.',
      'Chạy tests/supabase/rls-verification.sql để kiểm chứng RLS 42 bảng, cách ly tenant & Super Admin duy nhất taminhnghia.com@gmail.com.',
      'Bật Google OAuth trong Supabase Auth và thêm https://vietsource.vercel.app & https://vietsource.asia vào Redirect URLs.',
    ],
    enChecklist: [
      'Create a Supabase Free Tier project in Singapore (ap-southeast-1) and apply the 2 SQL migrations in order.',
      'Run tests/supabase/rls-verification.sql to verify RLS on all 42 tables, tenant isolation, and sole Super Admin taminhnghia.com@gmail.com.',
      'Enable Google OAuth in Supabase Auth and add https://vietsource.vercel.app & https://vietsource.asia to Redirect URLs.',
    ],
    recoveryVi: 'Nếu cần rollback khẩn cấp về Firebase cũ: đặt VITE_DATA_PROVIDER=firebase và redeploy (dữ liệu Firebase cũ được giữ nguyên).',
    recoveryEn: 'For instant rollback to legacy Firebase: set VITE_DATA_PROVIDER=firebase and redeploy (legacy Firebase data remains intact).',
    relatedServiceIds: ['auth', 'database'],
  },
  {
    step: 3,
    id: 'storage_docs',
    viTitle: 'Bước 3: Supabase Storage & Bảo mật tài liệu',
    enTitle: 'Step 3: Supabase Storage & Document Security',
    viChecklist: [
      'Xác nhận 3 bucket Supabase Storage: public-catalog (public read), trade-documents (private), compliance-vault (private).',
      'Chặn URL tải trực tiếp ngoài danh sách HTTPS hợp lệ và kiểm tra giới hạn dung lượng (5MB / 10MB).',
      'Xác nhận *.supabase.co/(auth|rest|realtime|storage)/v1/* đặt NetworkOnly trong Service Worker.',
    ],
    enChecklist: [
      'Confirm 3 Supabase Storage buckets exist: public-catalog (public read), trade-documents (private), compliance-vault (private).',
      'Block non-HTTPS attachment URLs and confirm size caps (5MB / 10MB).',
      'Verify *.supabase.co/(auth|rest|realtime|storage)/v1/* bypass Service Worker caches via NetworkOnly.',
    ],
    recoveryVi: 'Kiểm tra storage.objects policies trong SQL migration và xác nhận NetworkOnly trong vite.config.ts.',
    recoveryEn: 'Review storage.objects policies in the SQL migration and confirm NetworkOnly in vite.config.ts.',
    relatedServiceIds: ['file_storage', 'cdn'],
  },
  {
    step: 4,
    id: 'email_notifications',
    viTitle: 'Bước 4: Email giao dịch & Thông báo',
    enTitle: 'Step 4: Email & Notifications',
    viChecklist: [
      'Thiết lập EMAIL_PROVIDER, EMAIL_API_KEY và EMAIL_FROM hợp lệ.',
      'Cấu hình bản ghi DNS SPF, DKIM và DMARC cho tên miền gửi mail.',
      'Kiểm tra gửi thử thông báo mời thành viên và phản hồi pilot.',
    ],
    enChecklist: [
      'Configure valid EMAIL_PROVIDER, EMAIL_API_KEY, and EMAIL_FROM.',
      'Add SPF, DKIM, and DMARC DNS records for the sender domain.',
      'Test member invite and pilot feedback notification delivery.',
    ],
    recoveryVi: 'Nếu email vào Spam hoặc lỗi 401, kiểm tra lại API key và trạng thái verify domain trên nhà cung cấp email.',
    recoveryEn: 'If mail bounces or hits 401, re-check API key validity and domain verification status.',
    relatedServiceIds: ['transactional_email', 'notifications'],
  },
  {
    step: 5,
    id: 'domain_deployment',
    viTitle: 'Bước 5: Tên miền & Triển khai Vercel',
    enTitle: 'Step 5: Domain & Deployment',
    viChecklist: [
      'Gắn domain chính thức, xác nhận TLS/HTTPS tự động hoạt động.',
      'Kiểm tra Vercel deployment trùng khớp chính xác commit SHA đã qua CI 4/4.',
      'Xác nhận /api/health, /api/version, /robots.txt, /sitemap.xml trả HTTP 200.',
    ],
    enChecklist: [
      'Attach custom domain and verify TLS/HTTPS certificate.',
      'Confirm Vercel deployment matches exact commit SHA that passed 4/4 CI.',
      'Verify /api/health, /api/version, /robots.txt, and /sitemap.xml return HTTP 200.',
    ],
    recoveryVi: 'Rollback về deployment ổn định gần nhất trong Vercel Deployments nếu health check thất bại.',
    recoveryEn: 'Roll back to the previous stable deployment in Vercel Deployments if health checks fail.',
    relatedServiceIds: ['domain_dns', 'vercel_deployment'],
  },
  {
    step: 6,
    id: 'maps_external',
    viTitle: 'Bước 6: Bản đồ & Dịch vụ ngoài',
    enTitle: 'Step 6: Maps & External Services',
    viChecklist: [
      'Giới hạn giới hạn quota cache tile bản đồ (tối đa 60 tile / 1 ngày).',
      'Xác nhận toàn bộ adapter hệ sinh thái TIM giữ liveSyncEnabled=false cho đến khi ký duyệt.',
      'Ghi nhận công khai nguồn tile và giới hạn miễn phí.',
    ],
    enChecklist: [
      'Confirm map tile caching stays bounded (60 tiles / 1 day).',
      'Confirm all TIM ecosystem adapters stay liveSyncEnabled=false until signed off.',
      'Verify attribution and provider fair-use terms.',
    ],
    recoveryVi: 'Nếu bản đồ chậm hoặc bị rate limit, chuyển tạm sang chế độ danh sách nhà máy không tải tile.',
    recoveryEn: 'If map tiles throttle, fall back to the structured factory directory table.',
    relatedServiceIds: ['maps', 'search', 'nexo_erp', 'nexo_one', 'vinaoffice', 'socivi', 'bizbox', 'roar_coffee', 'tim_tech_hub'],
  },
  {
    step: 7,
    id: 'payment_sandbox',
    viTitle: 'Bước 7: Xác thực Thanh toán Sandbox',
    enTitle: 'Step 7: Payment Sandbox Validation',
    viChecklist: [
      'Xác nhận AI_ENABLED, PAYOS_ENABLED, REAL_PAYMENTS_ENABLED, REAL_ESCROW_ENABLED, REAL_FACTORING_ENABLED, REAL_CREDIT_ENABLED đều là false.',
      'Chỉ kiểm thử luồng ký quỹ / thanh toán ở chế độ sandbox_disabled.',
      'Không lưu trữ thông tin thẻ hoặc tài khoản ngân hàng thực.',
    ],
    enChecklist: [
      'Confirm AI_ENABLED, PAYOS_ENABLED, REAL_PAYMENTS_ENABLED, REAL_ESCROW_ENABLED, REAL_FACTORING_ENABLED, and REAL_CREDIT_ENABLED remain false.',
      'Exercise escrow/checkout flows strictly in sandbox_disabled mode.',
      'Never store live card or bank account details.',
    ],
    recoveryVi: 'Khóa ngay cờ server-side về false và xóa mọi key live nếu phát hiện gắn nhầm.',
    recoveryEn: 'Immediately set server-side lock flags back to false and revoke any mistakenly attached live keys.',
    relatedServiceIds: ['payments', 'webhooks'],
    commercialLocked: true,
  },
  {
    step: 8,
    id: 'security_backup',
    viTitle: 'Bước 8: Bảo mật & Sao lưu / Rollback Firebase',
    enTitle: 'Step 8: Security, Backup & Firebase Rollback',
    viChecklist: [
      'Xác nhận bun audit --json sạch và quét secret sạch trước khi phát hành.',
      'Lập lịch sao lưu PostgreSQL (pg_dump / Supabase Backup) và giữ nguyên Firebase cũ để rollback.',
      'Kiểm tra quy trình rollback supabase/rollback/20261229_rollback_to_firebase.md.',
    ],
    enChecklist: [
      'Confirm bun audit --json and secret scan are clean prior to release.',
      'Schedule PostgreSQL backups (pg_dump / Supabase Backup) and keep legacy Firebase untouched for rollback.',
      'Review supabase/rollback/20261229_rollback_to_firebase.md rollback steps.',
    ],
    recoveryVi: 'Đặt VITE_DATA_PROVIDER=firebase và redeploy Vercel để quay lại Firebase cũ không mất dữ liệu.',
    recoveryEn: 'Set VITE_DATA_PROVIDER=firebase and redeploy Vercel to roll back cleanly to Firebase without data loss.',
    relatedServiceIds: ['backup', 'error_monitoring', 'analytics'],
  },
  {
    step: 9,
    id: 'pilot_readiness',
    viTitle: 'Bước 9: Sẵn sàng Thí điểm (Controlled Pilot)',
    enTitle: 'Step 9: Controlled Pilot Readiness',
    viChecklist: [
      'Tách biệt rõ dữ liệu demo và hồ sơ doanh nghiệp pilot được mời.',
      'Chạy kiểm thử thiết bị thật (iOS Safari, Android Chrome) và kiểm tra bàn phím.',
      'Thiết lập quy trình tiếp nhận phản hồi pilot qua Pilot Feedback.',
    ],
    enChecklist: [
      'Clearly separate demo seed records from invited pilot company records.',
      'Complete real-device QA (iOS Safari, Android Chrome) and keyboard checks.',
      'Confirm operator triage SLA for Pilot Feedback submissions.',
    ],
    recoveryVi: 'Giữ chế độ chỉ mời (invite-only) và tạm dừng mở rộng cho đến khi mọi lỗi P0/P1 được xử lý.',
    recoveryEn: 'Keep invite-only access and pause expansion until all P0/P1 items are closed.',
    relatedServiceIds: ['ai'],
    commercialLocked: true,
  },
  {
    step: 10,
    id: 'final_approval',
    viTitle: 'Bước 10: Phê duyệt phát hành chính thức',
    enTitle: 'Step 10: Final Release Approval',
    viChecklist: [
      'Xác nhận 4/4 job GitHub Actions xanh trên commit phát hành cuối.',
      'Lưu lại kết quả Lighthouse thực tế vào docs/PERFORMANCE_REPORT.md.',
      'Chỉ mở cổng thương mại khi có phê duyệt bằng văn bản của TIM.',
    ],
    enChecklist: [
      'Confirm 4/4 GitHub Actions jobs pass on the final release commit.',
      'Record real mobile Lighthouse metrics in docs/PERFORMANCE_REPORT.md.',
      'Keep commercial gates closed until formal written TIM approval.',
    ],
    recoveryVi: 'Giữ trạng thái Gate ở HOLD / Configuration Ready nếu thiếu bất kỳ bằng chứng nào ở Bước 1–9.',
    recoveryEn: 'Hold release at Configuration Ready if any evidence from Steps 1–9 is incomplete.',
    relatedServiceIds: ['vercel_deployment', 'database', 'backup'],
    commercialLocked: true,
  },
];

export interface WizardState {
  currentStep: number;
  checked: Record<string, boolean>;
  notes: Record<number, string>;
  updatedAtIso: string;
}

export function wizardStorageKey(scopeKey: string): string {
  const safe = scopeKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'anon';
  return `vietsource_setup_wizard_${safe}`;
}

export function loadWizardState(
  storage: Pick<Storage, 'getItem'> | undefined,
  scopeKey: string,
): WizardState {
  const fallback: WizardState = {
    currentStep: 1,
    checked: {},
    notes: {},
    updatedAtIso: new Date().toISOString(),
  };
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(wizardStorageKey(scopeKey));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<WizardState>;
    const step =
      typeof parsed.currentStep === 'number' && parsed.currentStep >= 1 && parsed.currentStep <= 10
        ? Math.floor(parsed.currentStep)
        : 1;
    return {
      currentStep: step,
      checked: parsed.checked && typeof parsed.checked === 'object' ? parsed.checked : {},
      notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : fallback.updatedAtIso,
    };
  } catch {
    return fallback;
  }
}

export function saveWizardState(
  storage: Pick<Storage, 'setItem'> | undefined,
  scopeKey: string,
  state: WizardState,
): void {
  if (!storage) return;
  try {
    storage.setItem(
      wizardStorageKey(scopeKey),
      JSON.stringify({ ...state, updatedAtIso: new Date().toISOString() }),
    );
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function computeWizardProgress(state: WizardState): {
  completedChecks: number;
  totalChecks: number;
  completedSteps: number;
  percent: number;
} {
  let completedChecks = 0;
  let totalChecks = 0;
  let completedSteps = 0;
  for (const step of PRODUCTION_SETUP_STEPS) {
    const items = step.enChecklist;
    totalChecks += items.length;
    let stepDone = 0;
    items.forEach((_, idx) => {
      if (state.checked[`${step.id}:${idx}`]) {
        completedChecks += 1;
        stepDone += 1;
      }
    });
    if (stepDone === items.length) completedSteps += 1;
  }
  const percent = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;
  return { completedChecks, totalChecks, completedSteps, percent };
}

interface ProductionSetupWizardProps {
  lang: LangCode;
  adminScopeKey: string;
}

export function ProductionSetupWizard({ lang, adminScopeKey }: ProductionSetupWizardProps) {
  const isVi = lang === 'vi';
  const storage = typeof window !== 'undefined' ? window.localStorage : undefined;
  const [state, setState] = useState<WizardState>(() => loadWizardState(storage, adminScopeKey));
  const serviceMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of listServiceAdapters()) map.set(s.id, s.displayName);
    return map;
  }, []);

  const progress = useMemo(() => computeWizardProgress(state), [state]);
  const activeStep =
    PRODUCTION_SETUP_STEPS.find((s) => s.step === state.currentStep) || PRODUCTION_SETUP_STEPS[0];
  const checklist = isVi ? activeStep.viChecklist : activeStep.enChecklist;

  const update = (next: WizardState) => {
    const stamped = { ...next, updatedAtIso: new Date().toISOString() };
    setState(stamped);
    saveWizardState(storage, adminScopeKey, stamped);
  };

  const toggleCheck = (stepId: string, idx: number) => {
    const key = `${stepId}:${idx}`;
    update({
      ...state,
      checked: { ...state.checked, [key]: !state.checked[key] },
    });
  };

  const resetDraft = () => {
    update({
      currentStep: 1,
      checked: {},
      notes: {},
      updatedAtIso: new Date().toISOString(),
    });
  };

  return (
    <div data-testid="production-setup-wizard" className="space-y-4">
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F294A] inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
            {isVi
              ? 'Trình hướng dẫn Cấu hình Production (10 bước)'
              : 'Guided Production Setup Wizard (10 Steps)'}
          </h3>
          <p className="text-[11px] text-slate-600 mt-0.5">
            {isVi
              ? 'Tự động lưu & tiếp tục cục bộ theo tài khoản quản trị. Không tự động bật bất kỳ dịch vụ trả phí hoặc thanh toán thật nào.'
              : 'Auto-saved locally per admin account. Never auto-activates paid or live commercial services.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-bold text-[#1D4ED8] font-mono-num">
              {progress.percent}% ({progress.completedSteps}/10)
            </div>
            <div className="text-[10px] text-slate-500">
              {progress.completedChecks}/{progress.totalChecks} {isVi ? 'hạng mục' : 'checks'}
            </div>
          </div>
          <button
            type="button"
            onClick={resetDraft}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            <RotateCcw className="w-3 h-3" />
            {isVi ? 'Đặt lại' : 'Reset'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
        {PRODUCTION_SETUP_STEPS.map((s) => {
          const allDone = s.enChecklist.every((_, i) => state.checked[`${s.id}:${i}`]);
          const isCurrent = s.step === activeStep.step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => update({ ...state, currentStep: s.step })}
              className={`px-2 py-2 rounded-lg text-[11px] font-bold border transition-colors ${
                isCurrent
                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                  : allDone
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {allDone && !isCurrent ? <CheckCircle2 className="w-3 h-3 inline mr-0.5" /> : null}
              S{s.step}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5 rounded-xl bg-white border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#0F294A]">
            {isVi ? activeStep.viTitle : activeStep.enTitle}
          </h4>
          {activeStep.commercialLocked && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <Lock className="w-3 h-3" />
              {isVi ? 'Khóa thương mại (Server-side)' : 'Commercial Lock (Server-side)'}
            </span>
          )}
        </div>

        <div className="space-y-2">
          {checklist.map((item, idx) => {
            const key = `${activeStep.id}:${idx}`;
            const checked = Boolean(state.checked[key]);
            return (
              <label
                key={key}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer text-xs ${
                  checked
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCheck(activeStep.id, idx)}
                  className="mt-0.5"
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>

        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">{isVi ? 'Khôi phục khi lỗi:' : 'Failure recovery:'}</span>{' '}
            {isVi ? activeStep.recoveryVi : activeStep.recoveryEn}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-600">
          <span className="font-bold text-[#0F294A]">{isVi ? 'Dịch vụ liên quan:' : 'Related services:'}</span>
          {activeStep.relatedServiceIds.map((id) => (
            <span key={id} className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
              {serviceMap.get(id) || id}
            </span>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#0F294A] mb-1">
            {isVi ? 'Ghi chú kiểm tra / bằng chứng vận hành' : 'Operator verification note / evidence'}
          </label>
          <textarea
            rows={2}
            value={state.notes[activeStep.step] || ''}
            onChange={(e) =>
              update({
                ...state,
                notes: { ...state.notes, [activeStep.step]: e.target.value.slice(0, 600) },
              })
            }
            placeholder={isVi ? 'Nhập mã deployment, ngày kiểm tra, người duyệt...' : 'Record deployment ID, check date, reviewer...'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={activeStep.step <= 1}
            onClick={() => update({ ...state, currentStep: Math.max(1, activeStep.step - 1) })}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {isVi ? 'Bước trước' : 'Previous'}
          </button>
          <button
            type="button"
            disabled={activeStep.step >= 10}
            onClick={() => update({ ...state, currentStep: Math.min(10, activeStep.step + 1) })}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#1D4ED8] text-white rounded-lg hover:bg-[#1E40AF] disabled:opacity-40"
          >
            {isVi ? 'Bước tiếp' : 'Next'}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
