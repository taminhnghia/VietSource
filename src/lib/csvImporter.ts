/**
 * Safe CSV Parser, Validator, Deduplicator, Quality Scorer, Template Generator &
 * Tenant-Scoped Rollback Engine (V5.9 RC1).
 * Never executes spreadsheet formulas or unvalidated HTML.
 */
import {
  computeListingDataQualityScore,
  VALID_INDUSTRY_CODES,
} from '../data/vietnamMasterData';

export type CsvProvenance = 'sandbox' | 'demo_sample' | 'authorized_pilot';

export interface CsvProductRow {
  sku: string;
  title: string;
  industryCode: string;
  hsCode: string;
  moq: number;
  unit: string;
  fobPriceUsd: number;
  province: string;
  dataQualityScore: number;
  dataQualityGrade: 'A' | 'B' | 'C';
  provenance: CsvProvenance;
}

export interface CsvImportIssue {
  rowNumber: number;
  field: string;
  code: 'MISSING_FIELD' | 'INVALID_NUMBER' | 'INVALID_INDUSTRY' | 'DUPLICATE_SKU' | 'UNSAFE_FORMULA';
  message: string;
}

export interface CsvImportPreviewResult {
  validRows: CsvProductRow[];
  duplicates: CsvProductRow[];
  issues: CsvImportIssue[];
  sanitizedCount: number;
  averageQualityScore: number;
  totalRows: number;
}

export interface ImportBatchRecord {
  id: string;
  orgId: string;
  ownerUid: string;
  importedCount: number;
  duplicateCount: number;
  sanitizedCount: number;
  averageQualityScore: number;
  status: 'committed' | 'rolled_back';
  provenance: CsvProvenance;
  createdAtIso: string;
  rolledBackAtIso?: string;
}

/**
 * Prevents cross-tenant CSV rollback/history tampering on the client before Firestore rules verify it.
 */
export function assertImportBatchOwner(
  batch: Pick<ImportBatchRecord, 'ownerUid' | 'orgId'>,
  actorUid: string | undefined,
  actorOrgId: string | undefined,
): boolean {
  if (!actorUid || !actorOrgId) return false;
  return batch.ownerUid === actorUid && batch.orgId === actorOrgId;
}

/**
 * Neutralizes spreadsheet formula injection (CSV Injection: leading =, +, -, @, tab, CR).
 */
export function sanitizeCsvCell(raw: string): { value: string; sanitized: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: '', sanitized: false };
  const first = trimmed[0];
  if (first === '=' || first === '+' || first === '-' || first === '@' || first === '\t' || first === '\r') {
    return { value: `'${trimmed}`, sanitized: true };
  }
  return { value: trimmed, sanitized: false };
}

/**
 * Generates a standardized import template CSV matching the 18-industry Vietnam master schema.
 */
export function generateProductCsvTemplate(): string {
  return [
    'sku,title,industryCode,hsCode,moq,unit,fobPriceUsd,province',
    'PILOT-COF-001,Robusta Green Coffee Grade 1 (Authorized Template),IND-02,0901.11,1000,kg,4.25,Đắk Lắk',
    'PILOT-FUR-002,FSC Acacia Outdoor Dining Set (Template),IND-07,9403.60,50,set,185.00,Bình Dương',
    'PILOT-GAR-003,Organic Linen Resort Shirt (Template),IND-08,6205.20,200,pcs,14.50,Ho Chi Minh City',
  ].join('\n');
}

/**
 * Minimal RFC-4180 compliant line parser handling quoted commas and escaped double quotes.
 */
export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Parses, sanitizes, validates, scores quality, and deduplicates product CSV rows against existing SKUs.
 */
export function previewProductCsvImport(
  csvText: string,
  existingSkus: string[] = [],
  provenance: CsvProvenance = 'sandbox',
): CsvImportPreviewResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      validRows: [],
      duplicates: [],
      issues: [
        {
          rowNumber: 1,
          field: 'file',
          code: 'MISSING_FIELD',
          message: 'CSV must include a header row and at least one data row.',
        },
      ],
      sanitizedCount: 0,
      averageQualityScore: 0,
      totalRows: 0,
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);
  const skuIdx = idx('sku');
  const titleIdx = idx('title');
  const indIdx = idx('industrycode');
  const hsIdx = idx('hscode');
  const moqIdx = idx('moq');
  const unitIdx = idx('unit');
  const priceIdx = idx('fobpriceusd');
  const provIdx = idx('province');

  const seenSkus = new Set(existingSkus.map((s) => s.trim().toLowerCase()));
  const validRows: CsvProductRow[] = [];
  const duplicates: CsvProductRow[] = [];
  const issues: CsvImportIssue[] = [];
  let sanitizedCount = 0;

  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const rowNumber = r + 1;

    const read = (colIdx: number) => {
      const raw = colIdx >= 0 ? cols[colIdx] || '' : '';
      const res = sanitizeCsvCell(raw);
      if (res.sanitized) {
        sanitizedCount++;
        issues.push({
          rowNumber,
          field: headers[colIdx] || 'cell',
          code: 'UNSAFE_FORMULA',
          message: 'Leading spreadsheet formula character was neutralized.',
        });
      }
      return res.value;
    };

    const sku = read(skuIdx);
    const title = read(titleIdx);
    const rawInd = read(indIdx) || 'IND-18';
    const industryCode = VALID_INDUSTRY_CODES.has(rawInd) ? rawInd : 'IND-18';
    if (!VALID_INDUSTRY_CODES.has(rawInd)) {
      issues.push({
        rowNumber,
        field: 'industryCode',
        code: 'INVALID_INDUSTRY',
        message: `Unknown industry code "${rawInd}" mapped to IND-18.`,
      });
    }
    const hsCode = read(hsIdx);
    const unit = read(unitIdx) || 'pcs';
    const province = read(provIdx) || 'Ho Chi Minh City';
    const moq = Number(moqIdx >= 0 ? cols[moqIdx] : 1);
    const fobPriceUsd = Number(priceIdx >= 0 ? cols[priceIdx] : 0);

    if (!sku || !title) {
      issues.push({
        rowNumber,
        field: !sku ? 'sku' : 'title',
        code: 'MISSING_FIELD',
        message: 'Both sku and title are required.',
      });
      continue;
    }
    if (!Number.isFinite(moq) || moq < 1 || !Number.isFinite(fobPriceUsd) || fobPriceUsd < 0) {
      issues.push({
        rowNumber,
        field: 'moq/fobPriceUsd',
        code: 'INVALID_NUMBER',
        message: 'MOQ must be >= 1 and fobPriceUsd must be >= 0.',
      });
      continue;
    }

    const quality = computeListingDataQualityScore({
      sku,
      title,
      industryCode: VALID_INDUSTRY_CODES.has(rawInd) ? rawInd : undefined,
      hsCode,
      moq,
      unit,
      fobPriceUsd,
      province,
    });

    const row: CsvProductRow = {
      sku: sku.slice(0, 48),
      title: title.slice(0, 160),
      industryCode: industryCode.slice(0, 16),
      hsCode: hsCode.slice(0, 24),
      moq: Math.round(moq),
      unit: unit.slice(0, 24),
      fobPriceUsd: Math.round(fobPriceUsd * 100) / 100,
      province: province.slice(0, 60),
      dataQualityScore: quality.score,
      dataQualityGrade: quality.grade,
      provenance,
    };

    const skuKey = row.sku.toLowerCase();
    if (seenSkus.has(skuKey)) {
      duplicates.push(row);
      issues.push({
        rowNumber,
        field: 'sku',
        code: 'DUPLICATE_SKU',
        message: `Duplicate SKU "${row.sku}" skipped during preview.`,
      });
      continue;
    }

    seenSkus.add(skuKey);
    validRows.push(row);
  }

  const averageQualityScore =
    validRows.length > 0
      ? Math.round(validRows.reduce((sum, r) => sum + r.dataQualityScore, 0) / validRows.length)
      : 0;

  return {
    validRows,
    duplicates,
    issues,
    sanitizedCount,
    averageQualityScore,
    totalRows: lines.length - 1,
  };
}

/**
 * Simple in-memory rollback stack so authorized operators can revert the latest batch import.
 */
export interface ImportRollbackSnapshot<T> {
  batchId: string;
  previousState: T[];
  importedCount: number;
  importedSkus: string[];
  createdAtIso: string;
}

export function createImportSnapshot<T extends { sku?: string }>(
  batchId: string,
  currentState: T[],
  importedCount: number,
  importedSkus: string[] = [],
): ImportRollbackSnapshot<T> {
  return {
    batchId,
    previousState: [...currentState],
    importedCount,
    importedSkus: importedSkus.map((s) => s.toLowerCase()),
    createdAtIso: new Date().toISOString(),
  };
}

/**
 * Protects against overwriting subsequent legitimate edits during CSV rollback.
 * If any SKU touched outside this batch was edited after commit, rollback refuses
 * and requires an operator-reviewed reconciliation instead of silent overwrite.
 */
export function canSafelyRollbackBatch(
  batch: Pick<ImportBatchRecord, 'status'>,
  snapshotSkus: string[],
  subsequentlyEditedSkus: string[],
): { allowed: boolean; conflictingSkus: string[] } {
  if (batch.status === 'rolled_back') {
    return { allowed: false, conflictingSkus: [] };
  }
  const snapSet = new Set(snapshotSkus.map((s) => s.toLowerCase()));
  const conflicts = subsequentlyEditedSkus
    .map((s) => s.toLowerCase())
    .filter((sku) => snapSet.has(sku));
  return {
    allowed: conflicts.length === 0,
    conflictingSkus: [...new Set(conflicts)],
  };
}
