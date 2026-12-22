import type { SupplierStorefront, SupplierType } from '../types';

export interface SupplierTypeMeta {
  id: SupplierType;
  labelVi: string;
  labelEn: string;
  shortVi: string;
  shortEn: string;
}

export const SUPPLIER_TYPES: SupplierTypeMeta[] = [
  { id: 'direct_manufacturer', labelVi: 'Nhà sản xuất trực tiếp', labelEn: 'Direct Manufacturer', shortVi: 'Nhà máy', shortEn: 'Manufacturer' },
  { id: 'oem_odm_factory', labelVi: 'Xưởng gia công OEM / ODM', labelEn: 'OEM / ODM Factory', shortVi: 'OEM/ODM', shortEn: 'OEM/ODM' },
  { id: 'cooperative', labelVi: 'Hợp tác xã nông / công nghiệp', labelEn: 'Cooperative', shortVi: 'HTX', shortEn: 'Co-op' },
  { id: 'brand_owner', labelVi: 'Chủ sở hữu thương hiệu', labelEn: 'Brand Owner', shortVi: 'Thương hiệu', shortEn: 'Brand Owner' },
  { id: 'trading_company', labelVi: 'Công ty thương mại', labelEn: 'Trading Company', shortVi: 'Thương mại', shortEn: 'Trading Co.' },
  { id: 'distributor', labelVi: 'Nhà phân phối', labelEn: 'Distributor', shortVi: 'Phân phối', shortEn: 'Distributor' },
  { id: 'exporter', labelVi: 'Đơn vị xuất khẩu', labelEn: 'Exporter', shortVi: 'Xuất khẩu', shortEn: 'Exporter' },
  { id: 'sourcing_agent', labelVi: 'Đại lý tìm nguồn hàng', labelEn: 'Sourcing Agent', shortVi: 'Sourcing Agent', shortEn: 'Sourcing Agent' },
];

export function resolveSupplierType(supplier: SupplierStorefront): SupplierType {
  if (supplier.supplierType) return supplier.supplierType;
  const name = `${supplier.companyName} ${supplier.description}`.toLowerCase();
  if (name.includes('hợp tác xã') || name.includes('htx') || name.includes('cooperative')) return 'cooperative';
  if (name.includes('tập đoàn') || name.includes('group') || name.includes('brand')) return 'brand_owner';
  if (supplier.oemOdm) return 'oem_odm_factory';
  if (name.includes('thương mại') || name.includes('trading')) return 'trading_company';
  if (name.includes('phân phối') || name.includes('distributor')) return 'distributor';
  if (name.includes('xuất khẩu') || name.includes('export')) return 'exporter';
  if (name.includes('sourcing') || name.includes('đại lý')) return 'sourcing_agent';
  return 'direct_manufacturer';
}

export function getSupplierTypeMeta(type: SupplierType): SupplierTypeMeta {
  return SUPPLIER_TYPES.find((t) => t.id === type) || SUPPLIER_TYPES[0];
}
