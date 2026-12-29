import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import type { LangCode } from '../types';
import { db } from '../lib/firebase';
import { isUsingSupabase } from '../lib/supabase';
import { sbUpdateDoc, sbUpsertDoc } from '../lib/supabaseDb';
import { useAuth } from '../context/AuthContext';
import {
  assertImportBatchOwner,
  canSafelyRollbackBatch,
  createImportSnapshot,
  generateProductCsvTemplate,
  previewProductCsvImport,
  type CsvImportPreviewResult,
  type CsvProductRow,
  type ImportBatchRecord,
  type ImportRollbackSnapshot,
} from '../lib/csvImporter';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface CsvImportToolProps {
  lang: LangCode;
  existingSkus?: string[];
  orgId?: string;
}

const SAMPLE_CSV = generateProductCsvTemplate();

export function CsvImportTool({ lang, existingSkus = [], orgId = 'demo_org_01' }: CsvImportToolProps) {
  const { user } = useAuth();
  const isVi = lang === 'vi';
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [importedRows, setImportedRows] = useState<CsvProductRow[]>([]);
  const [snapshots, setSnapshots] = useState<ImportRollbackSnapshot<CsvProductRow>[]>([]);
  const [batchHistory, setBatchHistory] = useState<ImportBatchRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const canPersistToFirestore =
    Boolean(user) && !orgId.startsWith('demo_') && !orgId.startsWith('local_');

  const handleDownloadTemplate = () => {
    const blob = new Blob([generateProductCsvTemplate()], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vietsource_master_products_template.csv';
    link.click();
    URL.revokeObjectURL(url);
    setNotice(
      isVi ? 'Đã tải mẫu CSV chuẩn 18 ngành hàng.' : 'Downloaded 18-industry master CSV template.',
    );
  };

  const handlePreview = () => {
    setErrorMsg(null);
    const known = [...existingSkus, ...importedRows.map((r) => r.sku)];
    const result = previewProductCsvImport(csvText, known, 'sandbox');
    setPreview(result);
    setNotice(
      isVi
        ? `Xem trước: ${result.validRows.length} hợp lệ · ${result.duplicates.length} trùng SKU · Điểm chất lượng TB: ${result.averageQualityScore}/100 · ${result.issues.length} cảnh báo.`
        : `Preview: ${result.validRows.length} valid · ${result.duplicates.length} duplicates · Avg Quality: ${result.averageQualityScore}/100 · ${result.issues.length} notices.`,
    );
  };

  const handleCommitSandbox = async () => {
    if (!preview || preview.validRows.length === 0) return;
    setErrorMsg(null);
    setBusy(true);
    const batchId = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const ownerUid = user?.uid || 'demo';

    const record: ImportBatchRecord = {
      id: batchId,
      orgId,
      ownerUid,
      importedCount: preview.validRows.length,
      duplicateCount: preview.duplicates.length,
      sanitizedCount: preview.sanitizedCount,
      averageQualityScore: preview.averageQualityScore,
      status: 'committed',
      provenance: 'sandbox',
      createdAtIso: new Date().toISOString(),
    };

    try {
      if (canPersistToFirestore && user) {
        const batchPayload = {
          id: batchId,
          orgId,
          ownerUid: user.uid,
          importedCount: record.importedCount,
          duplicateCount: record.duplicateCount,
          sanitizedCount: record.sanitizedCount,
          averageQualityScore: record.averageQualityScore,
          status: 'committed',
          provenance: 'sandbox',
        };
        if (isUsingSupabase()) {
          await sbUpsertDoc(['import_batches', batchId], batchPayload);
        } else {
          await setDoc(doc(db, 'import_batches', batchId), {
            ...batchPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      const snap = createImportSnapshot(
        batchId,
        importedRows,
        preview.validRows.length,
        preview.validRows.map((r) => r.sku),
      );
      setSnapshots((prev) => [snap, ...prev.slice(0, 4)]);
      setBatchHistory((prev) => [record, ...prev.slice(0, 9)]);
      setImportedRows((prev) => [...preview.validRows, ...prev]);
      setPreview(null);
      setNotice(
        isVi
          ? `Đã nhập ${snap.importedCount} dòng (${batchId}${canPersistToFirestore ? ' · đã lưu nhật ký Firestore' : ' · Sandbox'}).`
          : `Imported ${snap.importedCount} rows (${batchId}${canPersistToFirestore ? ' · audit saved to Firestore' : ' · Sandbox'}).`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save import batch.');
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async () => {
    const latest = snapshots[0];
    if (!latest) return;
    const record = batchHistory.find((b) => b.id === latest.batchId);
    const actorUid = user?.uid || 'demo';
    if (record && !assertImportBatchOwner(record, actorUid, orgId)) {
      setErrorMsg(
        isVi
          ? 'Không được phép hoàn tác lô nhập của tổ chức khác.'
          : 'Cross-tenant rollback denied.',
      );
      return;
    }
    if (record) {
      const check = canSafelyRollbackBatch(record, latest.importedSkus, []);
      if (!check.allowed) {
        setErrorMsg(
          check.conflictingSkus.length > 0
            ? `Rollback blocked to protect subsequently edited SKUs: ${check.conflictingSkus.join(', ')}`
            : isVi
              ? 'Lô nhập này đã được hoàn tác trước đó.'
              : 'This batch was already rolled back.',
        );
        return;
      }
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      if (canPersistToFirestore) {
        if (isUsingSupabase()) {
          await sbUpdateDoc(['import_batches', latest.batchId], { status: 'rolled_back' });
        } else {
          await updateDoc(doc(db, 'import_batches', latest.batchId), {
            status: 'rolled_back',
            updatedAt: serverTimestamp(),
          });
        }
      }
      setImportedRows(latest.previousState);
      setSnapshots((prev) => prev.slice(1));
      setBatchHistory((prev) =>
        prev.map((b) =>
          b.id === latest.batchId
            ? { ...b, status: 'rolled_back', rolledBackAtIso: new Date().toISOString() }
            : b,
        ),
      );
      setNotice(
        isVi
          ? `Đã hoàn tác lô nhập ${latest.batchId} (${latest.importedCount} dòng).`
          : `Rolled back batch ${latest.batchId} (${latest.importedCount} rows).`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to rollback batch.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
          {isVi
            ? 'Quản trị CSV (Kiểm định, Điểm chất lượng, Nhật ký & Hoàn tác)'
            : 'CSV Governance (Validate, Quality Score, Audit & Rollback)'}
        </div>
        <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
      </div>

      <p className="text-[11px] text-slate-600">
        {isVi
          ? 'Tự động vô hiệu hóa công thức bảng tính (=, +, -, @), đối chiếu mã ngành 18 nhóm, tính điểm chất lượng dữ liệu (0–100) và cô lập theo tổ chức.'
          : 'Neutralizes spreadsheet formula injection (=, +, -, @), validates 18 Vietnam industry codes, computes Data Quality Score (0–100), and isolates batches by orgId.'}
      </p>

      <textarea
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        rows={4}
        aria-label={isVi ? 'Nội dung CSV sản phẩm' : 'Product CSV payload'}
        className="w-full p-2.5 text-[11px] font-mono border border-slate-300 rounded-lg bg-white"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handlePreview}
          disabled={busy}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Upload className="w-3.5 h-3.5" />
          {isVi ? 'Kiểm tra & Xem trước' : 'Validate & Preview'}
        </button>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-lg hover:border-[#1D4ED8] inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          {isVi ? 'Tải mẫu CSV' : 'Download Template'}
        </button>
        {preview && preview.validRows.length > 0 && (
          <button
            type="button"
            onClick={handleCommitSandbox}
            disabled={busy}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isVi
              ? `Xác nhận nhập (${preview.validRows.length} dòng)`
              : `Commit (${preview.validRows.length} rows)`}
          </button>
        )}
        {snapshots.length > 0 && (
          <button
            type="button"
            onClick={handleRollback}
            disabled={busy}
            className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-200 rounded-lg hover:bg-amber-200 inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isVi ? 'Hoàn tác lô gần nhất' : 'Rollback Last Batch'}
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-900">
          {errorMsg}
        </div>
      )}

      {notice && (
        <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
          {notice}
        </div>
      )}

      {preview && preview.issues.length > 0 && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-1 text-[11px] text-amber-900">
          {preview.issues.slice(0, 6).map((issue, idx) => (
            <div key={`${issue.rowNumber}_${idx}`} className="flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Row {issue.rowNumber} ({issue.code}): {issue.message}
              </span>
            </div>
          ))}
        </div>
      )}

      {importedRows.length > 0 && (
        <div className="overflow-x-auto">
          <div className="text-[11px] font-semibold text-[#0F294A] mb-1">
            {isVi
              ? `Danh sách đã nhập Sandbox (${importedRows.length})`
              : `Imported Sandbox Rows (${importedRows.length})`}
          </div>
          <table className="w-full text-[11px] border-collapse bg-white rounded-lg overflow-hidden border border-slate-200 min-w-[520px]">
            <thead>
              <tr className="bg-slate-100 text-left text-slate-600">
                <th className="py-1.5 px-2">SKU</th>
                <th className="py-1.5 px-2">{isVi ? 'Tên SP' : 'Title'}</th>
                <th className="py-1.5 px-2">{isVi ? 'Ngành' : 'Ind'}</th>
                <th className="py-1.5 px-2">HS</th>
                <th className="py-1.5 px-2 text-right">MOQ</th>
                <th className="py-1.5 px-2 text-right">FOB</th>
                <th className="py-1.5 px-2 text-right">{isVi ? 'Chất lượng' : 'Quality'}</th>
              </tr>
            </thead>
            <tbody>
              {importedRows.slice(0, 10).map((r) => (
                <tr key={r.sku} className="border-t border-slate-100">
                  <td className="py-1.5 px-2 font-mono">{r.sku}</td>
                  <td className="py-1.5 px-2">{r.title}</td>
                  <td className="py-1.5 px-2 font-mono">{r.industryCode}</td>
                  <td className="py-1.5 px-2 font-mono text-slate-500">{r.hsCode || '—'}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{r.moq}</td>
                  <td className="py-1.5 px-2 text-right font-mono">${r.fobPriceUsd.toFixed(2)}</td>
                  <td className="py-1.5 px-2 text-right font-mono font-bold text-[#1D4ED8]">
                    {r.dataQualityScore} ({r.dataQualityGrade})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {batchHistory.length > 0 && (
        <div className="pt-2 border-t border-slate-200 space-y-1.5">
          <div className="text-[11px] font-bold text-[#0F294A] inline-flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-[#0284C7]" />
            {isVi ? 'Lịch sử lô nhập (Audit History)' : 'Import Batch History (Audit Log)'}
          </div>
          <div className="space-y-1 text-[11px]">
            {batchHistory.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200"
              >
                <span className="font-mono text-[#0F294A]">{b.id}</span>
                <span className="text-slate-600">
                  {b.importedCount} rows · Q={b.averageQualityScore} · org={b.orgId}
                </span>
                <span
                  className={`font-semibold ${
                    b.status === 'committed' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
