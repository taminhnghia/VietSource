/**
 * Domain service facade: Supplier Storefronts, Staff RBAC, Tours, Watchlist & Compliance
 */
export {
  registerSupplierStorefront,
  updateSupplierByOwner,
  updateSupplierDecoration,
  moderateSupplierAsAdmin,
  fetchSupplierStaff,
  addSupplierStaff,
  updateSupplierStaff,
  removeSupplierStaff,
  bookFactoryTour,
  updateFactoryTour,
  saveSupplierToWatchlist,
  updateSupplierWatchlistItem,
  removeSupplierWatchlistItem,
  getDemoComplianceCerts,
  subscribeToComplianceCerts,
  registerComplianceCert,
  renewComplianceCert,
} from './tradeService';
