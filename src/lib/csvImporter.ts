/**
 * Safe CSV Parser, Validator, Deduplicator, Preview & Rollback Snapshot Engine
 * Used for authorized sandbox/catalog CSV imports without executing formulas or unvalidated HTML.
 */

export interface CsvProductRow {
  sku: string;
  title: string;
  industryCode: string;
  moq: number;
  unit: string;
  fobPriceUsd: number;
  province: string;
}

export interface CsvImportIssue {
  rowNumber: number;
  field: string;
  code: 'MISSING_FIELD' | 'INVALID_NUMBER' | 'DUPLICATE_SKU' | 'UNSAFE_FORMULA';
  message: string;
}

export interface CsvImportPreviewResult {
  validRows: CsvProductRow[];
  duplicates: CsvProductRow[];
  issues: CsvImportIssue[];
  sanitizedCount: number;
  totalRows: number;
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
 * Parses, sanitizes, validates, and deduplicates product CSV rows against existing SKUs.
 */
export function previewProductCsvImport(
  csvText: string,
  existingSkus: string[] = [],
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
      totalRows: 0,
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);
  const skuIdx = idx('sku');
  const titleIdx = idx('title');
  const indIdx = idx('industrycode');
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
    const industryCode = read(indIdx) || 'IND-18';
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

    const row: CsvProductRow = {
      sku: sku.slice(0, 48),
      title: title.slice(0, 160),
      industryCode: industryCode.slice(0, 16),
      moq: Math.round(moq),
      unit: unit.slice(0, 24),
      fobPriceUsd: Math.round(fobPriceUsd * 100) / 100,
      province: province.slice(0, 60),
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

  return {
    validRows,
    duplicates,
    issues,
    sanitizedCount,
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
  createdAtIso: string;
}

export function createImportSnapshot<T>(
  batchId: string,
  currentState: T[],
  importedCount: number,
): ImportRollbackSnapshot<T> {
  return {
    batchId,
    previousState: [...currentState],
    importedCount,
    createdAtIso: new Date().toISOString(),
  };
}
