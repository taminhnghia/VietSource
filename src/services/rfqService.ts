/**
 * Domain service facade: RFQ, Matching & Reverse Auctions
 */
export {
  createRfqRequest,
  submitRfqQuote,
  fetchQuotesForRfq,
  acceptRfqQuote,
  dispatchRfqMatchesToSuppliers,
  subscribeToIncomingRfqMatches,
  markRfqMatchStatus,
  getDemoReverseAuctions,
  createReverseAuction,
  placeReverseAuctionBid,
  awardReverseAuction,
  subscribeToReverseAuctions,
  subscribeToAuctionBids,
} from './tradeService';
