export interface CompanyBrandIdentity {
  domain: string;
  shortMark: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
}

// Official corporate domains & brand palettes for all 50 real Vietnamese export enterprises
export const COMPANY_BRAND_REGISTRY: Record<string, CompanyBrandIdentity> = {
  // 1. Nông sản, Cà phê, Thủy sản & Thực phẩm (12)
  sup_trungnguyen_legend: {
    domain: 'trungnguyenlegend.com',
    shortMark: 'TN',
    bgHex: '#1C1917',
    fgHex: '#F59E0B',
    accentHex: '#B45309',
  },
  sup_intimex_group: {
    domain: 'intimexhcm.com',
    shortMark: 'IMX',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },
  sup_phucsinh_corp: {
    domain: 'phucsinh.com',
    shortMark: 'PS',
    bgHex: '#14532D',
    fgHex: '#FFFFFF',
    accentHex: '#16A34A',
  },
  sup_angimex_rice: {
    domain: 'angimex.com.vn',
    shortMark: 'AGM',
    bgHex: '#166534',
    fgHex: '#FEF08A',
    accentHex: '#CA8A04',
  },
  sup_luongquoi_vietcoco: {
    domain: 'vietcoco.vn',
    shortMark: 'VC',
    bgHex: '#047857',
    fgHex: '#FFFFFF',
    accentHex: '#10B981',
  },
  sup_doveco_food: {
    domain: 'doveco.com.vn',
    shortMark: 'DV',
    bgHex: '#15803D',
    fgHex: '#FFFFFF',
    accentHex: '#EAB308',
  },
  sup_vinhhoan_corp: {
    domain: 'vinhhoan.com',
    shortMark: 'VHC',
    bgHex: '#0369A1',
    fgHex: '#FFFFFF',
    accentHex: '#38BDF8',
  },
  sup_minhphu_seafood: {
    domain: 'minhphu.com',
    shortMark: 'MPC',
    bgHex: '#0C4A6E',
    fgHex: '#FFFFFF',
    accentHex: '#0EA5E9',
  },
  sup_vinamilk_export: {
    domain: 'vinamilk.com.vn',
    shortMark: 'VNM',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#60A5FA',
  },
  sup_th_group: {
    domain: 'thmilk.vn',
    shortMark: 'TH',
    bgHex: '#0284C7',
    fgHex: '#FFFFFF',
    accentHex: '#38BDF8',
  },
  sup_lafooco_cashew: {
    domain: 'lafooco.vn',
    shortMark: 'LAF',
    bgHex: '#9A3412',
    fgHex: '#FFFFFF',
    accentHex: '#F97316',
  },
  sup_simexco_daklak: {
    domain: 'simexcodl.com.vn',
    shortMark: 'SMX',
    bgHex: '#3F6212',
    fgHex: '#FFFFFF',
    accentHex: '#84CC16',
  },

  // 2. Đồ gỗ & Nội thất (8)
  sup_phutai_wood: {
    domain: 'phutai.com.vn',
    shortMark: 'PTB',
    bgHex: '#78350F',
    fgHex: '#FFFFFF',
    accentHex: '#D97706',
  },
  sup_ancuong_wood: {
    domain: 'ancuong.com',
    shortMark: 'AC',
    bgHex: '#1E293B',
    fgHex: '#FFFFFF',
    accentHex: '#E11D48',
  },
  sup_truongthanh_ttf: {
    domain: 'truongthanh.com',
    shortMark: 'TTF',
    bgHex: '#451A03',
    fgHex: '#FDE68A',
    accentHex: '#B45309',
  },
  sup_ducthanh_wood: {
    domain: 'goducthanh.com',
    shortMark: 'GDT',
    bgHex: '#7C2D12',
    fgHex: '#FFFFFF',
    accentHex: '#EA580C',
  },
  sup_woodsland_vn: {
    domain: 'woodsland.com.vn',
    shortMark: 'WL',
    bgHex: '#14532D',
    fgHex: '#FFFFFF',
    accentHex: '#22C55E',
  },
  sup_savimex_furniture: {
    domain: 'savimex.com',
    shortMark: 'SAV',
    bgHex: '#1E3A8A',
    fgHex: '#FFFFFF',
    accentHex: '#3B82F6',
  },
  sup_aa_corporation: {
    domain: 'aacorporation.com',
    shortMark: 'AA',
    bgHex: '#0F172A',
    fgHex: '#E2E8F0',
    accentHex: '#64748B',
  },
  sup_scansia_pacific: {
    domain: 'scansiapacific.com',
    shortMark: 'SP',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },

  // 3. Dệt may & Thời trang (9)
  sup_garco10: {
    domain: 'garco10.com.vn',
    shortMark: 'M10',
    bgHex: '#1E3A8A',
    fgHex: '#FFFFFF',
    accentHex: '#DC2626',
  },
  sup_viettien_garment: {
    domain: 'viettien.com.vn',
    shortMark: 'VT',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#1D4ED8',
  },
  sup_thanhcong_tcm: {
    domain: 'thanhcong.com.vn',
    shortMark: 'TCM',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#38BDF8',
  },
  sup_tng_thainguyen: {
    domain: 'tng.vn',
    shortMark: 'TNG',
    bgHex: '#0369A1',
    fgHex: '#FFFFFF',
    accentHex: '#0EA5E9',
  },
  sup_nhabe_nbc: {
    domain: 'nhabe.com.vn',
    shortMark: 'NBC',
    bgHex: '#1E40AF',
    fgHex: '#FFFFFF',
    accentHex: '#60A5FA',
  },
  sup_may_song_hong: {
    domain: 'maysonghong.vn',
    shortMark: 'MSH',
    bgHex: '#991B1B',
    fgHex: '#FFFFFF',
    accentHex: '#EF4444',
  },
  sup_detmay_hoatho: {
    domain: 'hoatho.com.vn',
    shortMark: 'HTG',
    bgHex: '#1E3A8A',
    fgHex: '#FFFFFF',
    accentHex: '#2563EB',
  },
  sup_phongphu_corp: {
    domain: 'phongphucorp.com',
    shortMark: 'PPC',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },
  sup_may_bacgiang_lgg: {
    domain: 'lgg.com.vn',
    shortMark: 'LGG',
    bgHex: '#0369A1',
    fgHex: '#FFFFFF',
    accentHex: '#38BDF8',
  },

  // 4. Cơ khí CNC, Điện tử & Vật liệu (9)
  sup_hoaphat_group: {
    domain: 'hoaphat.com.vn',
    shortMark: 'HPG',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#3B82F6',
  },
  sup_rangdong_led: {
    domain: 'rangdong.com.vn',
    shortMark: 'RAL',
    bgHex: '#B91C1C',
    fgHex: '#FFFFFF',
    accentHex: '#F59E0B',
  },
  sup_cadivi_cables: {
    domain: 'cadivi.vn',
    shortMark: 'CDV',
    bgHex: '#1E40AF',
    fgHex: '#FFFFFF',
    accentHex: '#FACC15',
  },
  sup_thaco_industries: {
    domain: 'thacoindustries.com',
    shortMark: 'THC',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#2563EB',
  },
  sup_binhminh_plastics: {
    domain: 'nhuabinhminh.com.vn',
    shortMark: 'BMP',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#0EA5E9',
  },
  sup_dienquang_group: {
    domain: 'dienquang.com',
    shortMark: 'DQ',
    bgHex: '#0369A1',
    fgHex: '#FFFFFF',
    accentHex: '#F97316',
  },
  sup_kimtin_group: {
    domain: 'kimtingroup.com',
    shortMark: 'KT',
    bgHex: '#1E293B',
    fgHex: '#F59E0B',
    accentHex: '#D97706',
  },
  sup_hanel_pt: {
    domain: 'hanelpt.com.vn',
    shortMark: 'HPT',
    bgHex: '#0F294A',
    fgHex: '#38BDF8',
    accentHex: '#0284C7',
  },
  sup_hoasen_group: {
    domain: 'hoasengroup.vn',
    shortMark: 'HSG',
    bgHex: '#9A3412',
    fgHex: '#FFFFFF',
    accentHex: '#F59E0B',
  },

  // 5. Gốm sứ & Thủ công Mỹ nghệ (7)
  sup_minhlong_ceramic: {
    domain: 'minhlong.com',
    shortMark: 'ML1',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#2563EB',
  },
  sup_quangvinh_battrang: {
    domain: 'gomsuquangvinh.vn',
    shortMark: 'QV',
    bgHex: '#92400E',
    fgHex: '#FFFFFF',
    accentHex: '#D97706',
  },
  sup_hoanglienson_ceramic: {
    domain: 'hoanglienson.com.vn',
    shortMark: 'HLS',
    bgHex: '#334155',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },
  sup_ducphong_rattan: {
    domain: 'ducphong.com.vn',
    shortMark: 'DP',
    bgHex: '#713F12',
    fgHex: '#FEF3C7',
    accentHex: '#CA8A04',
  },
  sup_cuongphat_ceramic: {
    domain: 'cuongphat.com',
    shortMark: 'CP',
    bgHex: '#7C2D12',
    fgHex: '#FFFFFF',
    accentHex: '#EA580C',
  },
  sup_chudau_ceramic: {
    domain: 'chudauceramic.vn',
    shortMark: 'CD',
    bgHex: '#1E3A8A',
    fgHex: '#FDE68A',
    accentHex: '#D97706',
  },
  sup_ngocdong_rattan: {
    domain: 'ngocdong.com.vn',
    shortMark: 'ND',
    bgHex: '#3F6212',
    fgHex: '#FFFFFF',
    accentHex: '#84CC16',
  },

  // 6. Bao bì & Logistics (5)
  sup_anphat_bio: {
    domain: 'anphatbioplastics.com',
    shortMark: 'AAA',
    bgHex: '#047857',
    fgHex: '#FFFFFF',
    accentHex: '#10B981',
  },
  sup_sovi_packaging: {
    domain: 'sovi.com.vn',
    shortMark: 'SVI',
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },
  sup_liksin_packaging: {
    domain: 'liksin.vn',
    shortMark: 'LKS',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#38BDF8',
  },
  sup_gemadept_logistics: {
    domain: 'gemadept.com.vn',
    shortMark: 'GMD',
    bgHex: '#0C4A6E',
    fgHex: '#FFFFFF',
    accentHex: '#0EA5E9',
  },
  sup_duytan_packaging: {
    domain: 'duytan.com',
    shortMark: 'DT',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#0284C7',
  },
};

export function resolveCompanyBrand(supplierId: string, companyName: string): CompanyBrandIdentity {
  const exact = COMPANY_BRAND_REGISTRY[supplierId];
  if (exact) return exact;

  // Deterministic clean corporate monogram for newly registered live factories
  const cleaned = companyName
    .replace(/Công ty|Cổ phần|TNHH|Tập đoàn|Tổng Công ty|MTV|XNK|CP/gi, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const shortMark =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : (cleaned.slice(0, 2) || 'VN').toUpperCase();

  return {
    domain: '',
    shortMark,
    bgHex: '#0F294A',
    fgHex: '#FFFFFF',
    accentHex: '#1D4ED8',
  };
}

export function getCompanyLogoUrl(_domain: string): string {
  // Zero-network local corporate monogram fallback prevents third-party favicon
  // HTTP 404 errors (e.g. Google s2/favicons misses for .vn domains) and keeps
  // offline PWA rendering deterministic. Verified local logo assets can be
  // wired explicitly here once stored under /public or /src/assets.
  return '';
}
