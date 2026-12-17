import { ProductCategory } from '../types';

export interface FtaTariffProfile {
  id: string;
  marketLabel: string;
  agreement: string;
  coForm: string;
  mfnRates: Record<ProductCategory, number>;
  ftaRates: Record<ProductCategory, number>;
}

export const VIETNAM_FTA_MARKETS: FtaTariffProfile[] = [
  {
    id: 'eu_evfta',
    marketLabel: 'European Union (Rotterdam / Hamburg)',
    agreement: 'EVFTA (EU–Vietnam FTA)',
    coForm: 'REX / C/O Form EUR.1',
    mfnRates: {
      agri_coffee: 7.5,
      wood_furniture: 5.6,
      garment_textile: 12.0,
      cnc_electronics: 4.2,
      ceramics_craft: 12.0,
      packaging_logistics: 6.5,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 0,
      garment_textile: 2.0,
      cnc_electronics: 0,
      ceramics_craft: 1.5,
      packaging_logistics: 0,
    },
  },
  {
    id: 'jp_cptpp',
    marketLabel: 'Japan (Yokohama / Osaka)',
    agreement: 'CPTPP / VJEPA / RCEP',
    coForm: 'C/O Form CPTPP / VJ',
    mfnRates: {
      agri_coffee: 12.0,
      wood_furniture: 3.8,
      garment_textile: 10.9,
      cnc_electronics: 3.5,
      ceramics_craft: 6.0,
      packaging_logistics: 4.8,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 0,
      garment_textile: 0,
      cnc_electronics: 0,
      ceramics_craft: 0,
      packaging_logistics: 0,
    },
  },
  {
    id: 'uk_ukvfta',
    marketLabel: 'United Kingdom (Felixstowe / London)',
    agreement: 'UKVFTA (UK–Vietnam FTA)',
    coForm: 'C/O Form EUR.1 UK',
    mfnRates: {
      agri_coffee: 8.0,
      wood_furniture: 4.5,
      garment_textile: 12.0,
      cnc_electronics: 4.0,
      ceramics_craft: 10.0,
      packaging_logistics: 6.0,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 0,
      garment_textile: 1.8,
      cnc_electronics: 0,
      ceramics_craft: 1.0,
      packaging_logistics: 0,
    },
  },
  {
    id: 'kr_vkfta',
    marketLabel: 'South Korea (Busan / Incheon)',
    agreement: 'VKFTA / RCEP',
    coForm: 'C/O Form VK / RCEP',
    mfnRates: {
      agri_coffee: 8.0,
      wood_furniture: 8.0,
      garment_textile: 13.0,
      cnc_electronics: 8.0,
      ceramics_craft: 8.0,
      packaging_logistics: 6.5,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 0,
      garment_textile: 0,
      cnc_electronics: 0,
      ceramics_craft: 0,
      packaging_logistics: 0,
    },
  },
  {
    id: 'au_cptpp',
    marketLabel: 'Australia / Canada (Sydney / Vancouver)',
    agreement: 'CPTPP / AANZFTA',
    coForm: 'C/O Form CPTPP / AANZ',
    mfnRates: {
      agri_coffee: 5.0,
      wood_furniture: 5.0,
      garment_textile: 10.0,
      cnc_electronics: 5.0,
      ceramics_craft: 5.0,
      packaging_logistics: 5.0,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 0,
      garment_textile: 0,
      cnc_electronics: 0,
      ceramics_craft: 0,
      packaging_logistics: 0,
    },
  },
  {
    id: 'us_mfn',
    marketLabel: 'United States (Long Beach / Savannah)',
    agreement: 'US MFN Direct Vietnam Origin',
    coForm: 'C/O Form B (Vietnam Origin)',
    mfnRates: {
      agri_coffee: 0,
      wood_furniture: 2.5,
      garment_textile: 16.5,
      cnc_electronics: 2.6,
      ceramics_craft: 9.8,
      packaging_logistics: 3.5,
    },
    ftaRates: {
      agri_coffee: 0,
      wood_furniture: 2.5,
      garment_textile: 16.5,
      cnc_electronics: 2.6,
      ceramics_craft: 9.8,
      packaging_logistics: 3.5,
    },
  },
];

export interface CartonSpec {
  unitsPerCarton: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  cartonGrossKg: number;
}

export const CATEGORY_CARTON_DEFAULTS: Record<ProductCategory, CartonSpec> = {
  agri_coffee: { unitsPerCarton: 12, lengthCm: 42, widthCm: 32, heightCm: 28, cartonGrossKg: 13.2 },
  wood_furniture: { unitsPerCarton: 2, lengthCm: 72, widthCm: 60, heightCm: 88, cartonGrossKg: 19.5 },
  garment_textile: { unitsPerCarton: 40, lengthCm: 60, widthCm: 40, heightCm: 36, cartonGrossKg: 14.8 },
  cnc_electronics: { unitsPerCarton: 10, lengthCm: 48, widthCm: 36, heightCm: 26, cartonGrossKg: 16.5 },
  ceramics_craft: { unitsPerCarton: 4, lengthCm: 52, widthCm: 42, heightCm: 34, cartonGrossKg: 18.0 },
  packaging_logistics: { unitsPerCarton: 50, lengthCm: 58, widthCm: 44, heightCm: 40, cartonGrossKg: 12.0 },
};

export interface ContainerLoadResult {
  cartons: number;
  totalCbm: number;
  totalWeightKg: number;
  recommendedContainer: 'LCL Consolidated' | '20ft Standard (28 CBM)' | '40ft Standard (58 CBM)' | '40ft High Cube (68 CBM)';
  fill20ftPct: number;
  fill40hqPct: number;
  maxUnits20ft: number;
  maxUnits40hq: number;
}

export function calculateContainerLoad(quantity: number, category: ProductCategory): ContainerLoadResult {
  const spec = CATEGORY_CARTON_DEFAULTS[category];
  const cartonCbm = (spec.lengthCm * spec.widthCm * spec.heightCm) / 1_000_000;
  const cartons = Math.max(1, Math.ceil(quantity / spec.unitsPerCarton));
  const totalCbm = Number((cartons * cartonCbm).toFixed(2));
  const totalWeightKg = Number((cartons * spec.cartonGrossKg).toFixed(1));

  const maxCartons20ft = Math.max(1, Math.floor(Math.min(28 / cartonCbm, 21500 / spec.cartonGrossKg)));
  const maxCartons40hq = Math.max(1, Math.floor(Math.min(68 / cartonCbm, 26500 / spec.cartonGrossKg)));

  const fill20ftPct = Math.min(100, Math.round((totalCbm / 28) * 100));
  const fill40hqPct = Math.min(100, Math.round((totalCbm / 68) * 100));

  let recommendedContainer: ContainerLoadResult['recommendedContainer'] = 'LCL Consolidated';
  if (totalCbm >= 55) recommendedContainer = '40ft High Cube (68 CBM)';
  else if (totalCbm >= 29) recommendedContainer = '40ft Standard (58 CBM)';
  else if (totalCbm >= 14) recommendedContainer = '20ft Standard (28 CBM)';

  return {
    cartons,
    totalCbm,
    totalWeightKg,
    recommendedContainer,
    fill20ftPct,
    fill40hqPct,
    maxUnits20ft: maxCartons20ft * spec.unitsPerCarton,
    maxUnits40hq: maxCartons40hq * spec.unitsPerCarton,
  };
}
