import { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, RotateCcw, Upload } from 'lucide-react';
import type { LangCode } from '../types';
import {
  createImportSnapshot,
  previewProductCsvImport,
  type CsvImportPreviewResult,
  type CsvProductRow,
  type ImportRollbackSnapshot,
} from '../lib/csvImporter';
import { DataProvenanceBadge } from './DataProvenanceBadge';

interface CsvImportToolProps {
  lang: LangCode;
  existingSkus?: string[];
}

const SAMPLE_CSV = `sku,title,industryCode,moq,unit,fobPriceUsd,province
VS-COF-001,Robusta Green Coffee Grade 1 (Sample),IND-02,1000,kg,4.25,Đắk Lắk
VS-FUR-002,FSC Acacia Outdoor Dining Set (Sample),IND-07,50,set,185.00,Bình Dương
VS-GAR-003,Organic Linen Resort Shirt (Sample),IND-08,200,pcs,14.50,Ho Chi Minh City`;

export function CsvImportTool({ lang, existingSkus = [] }: CsvImportToolProps) {
  const isVi = lang === 'vi';
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [importedRows, setImportedRows] = useState<CsvProductRow[]>([]);
  const [snapshots, setSnapshots] = useState<ImportRollbackSnapshot<CsvProductRow>[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePreview = () => {
    const known = [...existingSkus, ...importedRows.map((r) => r.sku)];
    const result = previewProductCsvImport(csvText, known);
    setPreview(result);
    setNotice(
      isVi
        ? `Xem trước: ${result.validRows.length} hợp lệ · ${result.duplicates.length} trùng SKU · ${result.issues.length} cảnh báo.`
        : `Preview: ${result.validRows.length} valid · ${result.duplicates.length} duplicates · ${result.issues.length} notices.`,
    );
  };

  const handleCommitSandbox = () => {
    if (!preview || preview.validRows.length === 0) return;
    const snap = createImportSnapshot(
      `batch_${Date.now()}`,
      importedRows,
      preview.validRows.length,
    );
    setSnapshots((prev) => [snap, ...prev.slice(0, 4)]);
    setImportedRows((prev) => [...preview.validRows, ...prev]);
    setPreview(null);
    setNotice(
      isVi
        ? `Đã nhập ${snap.importedCount} dòng vào danh sách Sandbox (có thể hoàn tác).`
        : `Imported ${snap.importedCount} rows into Sandbox catalog (rollback available).`,
    );
  };

  const handleRollback = () => {
    const latest = snapshots[0];
    if (!latest) return;
    setImportedRows(latest.previousState);
    setSnapshots((prev) => prev.slice(1));
    setNotice(
      isVi
        ? `Đã hoàn tác lô nhập ${latest.batchId} (${latest.importedCount} dòng).`
        : `Rolled back batch ${latest.batchId} (${latest.importedCount} rows).`,
    );
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
          <FileSpreadsheet className="w-4 h-4 text-[#1D4ED8]" />
          {isVi ? 'Nhập dữ liệu CSV (Xem trước, Khử trùng & Hoàn tác)' : 'CSV Import (Preview, Dedupe & Rollback)'}
        </div>
        <DataProvenanceBadge provenance="sandbox" lang={lang} compact />
      </div>

      <p className="text-[11px] text-slate-600">
        {isVi
          ? 'Tự động vô hiệu hóa ký tự công thức bảng tính (=, +, -, @), kiểm tra kiểu dữ liệu, lọc trùng SKU và giữ bản sao hoàn tác.'
          : 'Automatically neutralizes spreadsheet formula injection (=, +, -, @), validates required fields, deduplicates SKUs, and supports one-click rollback.'}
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
          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-lg hover:bg-[#1E3A5F] inline-flex items-center gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          {isVi ? 'Kiểm tra & Xem trước' : 'Validate & Preview'}
        </button>
        {preview && preview.validRows.length > 0 && (
          <button
            type="button"
            onClick={handleCommitSandbox}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isVi ? `Xác nhận nhập (${preview.validRows.length} dòng)` : `Commit (${preview.validRows.length} rows)`}
          </button>
        )}
        {snapshots.length > 0 && (
          <button
            type="button"
            onClick={handleRollback}
            className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-200 rounded-lg hover:bg-amber-200 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {isVi ? 'Hoàn tác lô gần nhất' : 'Rollback Last Batch'}
          </button>
        )}
      </div>

      {notice && (
        <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
          {notice}
        </div>
      )}

      {preview && preview.issues.length > 0 && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 space-y-1 text-[11px] text-amber-900">
          {preview.issues.slice(0, 5).map((issue, idx) => (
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
            {isVi ? `Danh sách đã nhập Sandbox (${importedRows.length})` : `Imported Sandbox Rows (${importedRows.length})`}
          </div>
          <table className="w-full text-[11px] border-collapse bg-white rounded-lg overflow-hidden border border-slate-200">
            <thead>
              <tr className="bg-slate-100 text-left text-slate-600">
                <th className="py-1.5 px-2">SKU</th>
                <th className="py-1.5 px-2">{isVi ? 'Tên SP' : 'Title'}</th>
                <th className="py-1.5 px-2">{isVi ? 'Ngành' : 'Ind'}</th>
                <th className="py-1.5 px-2 text-right">MOQ</th>
                <th className="py-1.5 px-2 text-right">FOB USD</th>
              </tr>
            </thead>
            <tbody>
              {importedRows.slice(0, 10).map((r) => (
                <tr key={r.sku} className="border-t border-slate-100">
                  <td className="py-1.5 px-2 font-mono">{r.sku}</td>
                  <td className="py-1.5 px-2">{r.title}</td>
                  <td className="py-1.5 px-2 font-mono">{r.industryCode}</td>
                  <td className="py-1.5 px-2 text-right font-mono">{r.moq}</td>
                  <td className="py-1.5 px-2 text-right font-mono">${r.fobPriceUsd.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
