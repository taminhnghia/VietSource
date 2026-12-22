/**
 * Scalable i18n Locale Registry for VietSource Global V4.4
 * Complete UI coverage: vi, en
 * Core marketplace coverage: zh, ja, ko
 * Drop-in ready placeholders (fallback to en): fr, de, es
 */

export type ExtendedLocaleCode = 'vi' | 'en' | 'zh' | 'ja' | 'ko' | 'fr' | 'de' | 'es';

export interface LocaleRegistryEntry {
  code: ExtendedLocaleCode;
  nativeLabel: string;
  intlLocale: string;
  coverage: 'complete' | 'core' | 'planned';
  defaultCurrency: 'VND' | 'USD' | 'CNY' | 'JPY' | 'KRW' | 'EUR';
}

export const LOCALE_REGISTRY: LocaleRegistryEntry[] = [
  { code: 'vi', nativeLabel: 'Tiếng Việt', intlLocale: 'vi-VN', coverage: 'complete', defaultCurrency: 'VND' },
  { code: 'en', nativeLabel: 'English', intlLocale: 'en-US', coverage: 'complete', defaultCurrency: 'USD' },
  { code: 'zh', nativeLabel: '中文', intlLocale: 'zh-CN', coverage: 'core', defaultCurrency: 'CNY' },
  { code: 'ja', nativeLabel: '日本語', intlLocale: 'ja-JP', coverage: 'core', defaultCurrency: 'JPY' },
  { code: 'ko', nativeLabel: '한국어', intlLocale: 'ko-KR', coverage: 'core', defaultCurrency: 'KRW' },
  { code: 'fr', nativeLabel: 'Français (Planned)', intlLocale: 'fr-FR', coverage: 'planned', defaultCurrency: 'EUR' },
  { code: 'de', nativeLabel: 'Deutsch (Planned)', intlLocale: 'de-DE', coverage: 'planned', defaultCurrency: 'EUR' },
  { code: 'es', nativeLabel: 'Español (Planned)', intlLocale: 'es-ES', coverage: 'planned', defaultCurrency: 'EUR' },
];

export function formatTradeNumber(value: number, locale: string = 'vi-VN', decimals = 0): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatTradeDate(dateInput: Date | string | number, locale: string = 'vi-VN'): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}
