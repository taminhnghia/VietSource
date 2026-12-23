/**
 * Thin compatibility facade re-exporting from the canonical adapter module
 * `src/lib/ecosystemAdapters.ts` to avoid duplicate adapter definitions.
 */
import {
  listEcosystemAdapters,
  type EcosystemAdapter as CanonicalAdapter,
  type EcosystemAdapterId,
  type SyncEntityType,
} from '../lib/ecosystemAdapters';

export type { EcosystemAdapterId, SyncEntityType };
export { ECOSYSTEM_ADAPTERS as CANONICAL_ECOSYSTEM_ADAPTERS, getEcosystemSyncHistory, listEcosystemAdapters } from '../lib/ecosystemAdapters';

export interface LegacyCompatibleAdapter {
  config: {
    id: EcosystemAdapterId;
    name: string;
    descriptionVi: string;
    descriptionEn: string;
    supportedEntities: SyncEntityType[];
    permissionScopes: string[];
    retryPolicy: { maxRetries: number; backoffMs: number };
    featureFlagEnv: string;
    mode: 'sandbox_disabled';
    status: 'contract_ready';
  };
  testConnection: () => Promise<{ ok: boolean; mode: 'sandbox_disabled'; detail: string }>;
  canonical: CanonicalAdapter;
}

export const ECOSYSTEM_ADAPTERS: LegacyCompatibleAdapter[] = listEcosystemAdapters().map((adapter) => ({
  config: {
    id: adapter.id,
    name: adapter.isPilotSupplier ? `${adapter.displayName} (Pilot)` : adapter.displayName,
    descriptionVi: adapter.scopeSummaryVi,
    descriptionEn: adapter.scopeSummaryEn,
    supportedEntities: adapter.supportedEntities,
    permissionScopes: adapter.permissionScopes,
    retryPolicy: adapter.retryPolicy,
    featureFlagEnv: adapter.featureFlagEnv,
    mode: 'sandbox_disabled',
    status: 'contract_ready',
  },
  async testConnection() {
    const h = adapter.checkHealth();
    return { ok: h.ok, mode: h.mode, detail: h.detail };
  },
  canonical: adapter,
}));
