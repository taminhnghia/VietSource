/**
 * Domain service facade: Public Catalog & Seeding
 * Preserves full backward compatibility with tradeService.ts.
 */
export {
  DEMO_GROUP_BUYS,
  fetchPublicCatalog,
  seedCatalogAsAdmin,
  createProductListing,
  bulkCreateProductListings,
  updateProductStatus,
  deleteProductListing,
  createGroupBuyPool,
  joinGroupBuyPool,
  saveDropshipListing,
  deleteDropshipListing,
} from './tradeService';
