import { describe, expect, it } from 'bun:test';
import {
  resolveRuntimeMode,
  SERVER_COMMERCIAL_LOCK_FLAGS,
} from '../../src/lib/configContract';
import {
  evaluateServiceAdapter,
  listServiceAdapters,
} from '../../src/lib/serviceAdapters';
import { clearUserLocalState } from '../../src/lib/sessionCleanup';
import {
  computeWizardProgress,
  loadWizardState,
  PRODUCTION_SETUP_STEPS,
  saveWizardState,
  wizardStorageKey,
} from '../../src/components/ProductionSetupWizard';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

describe('SMP14 — Canonical 23-Service Registry & Dependency Integrity', () => {
  it('ensures unique IDs and valid dependency mappings across all 23 services', () => {
    const services = listServiceAdapters();
    expect(services.length).toBe(23);
    const idSet = new Set(services.map((s) => s.id));
    expect(idSet.size).toBe(23);
    for (const svc of services) {
      for (const dep of svc.dependencies ?? []) {
        expect(idSet.has(dep)).toBe(true);
      }
      if (svc.commercialLockFlag) {
        expect((SERVER_COMMERCIAL_LOCK_FLAGS as readonly string[]).includes(svc.commercialLockFlag)).toBe(true);
      }
    }
  });

  it('keeps ROAR Coffee and TIM TECH HUB locked server-side until explicitly approved', () => {
    const roar = evaluateServiceAdapter(
      'roar_coffee',
      {
        VITE_FLAG_ROAR_COFFEE: 'true',
        ROAR_COFFEE_BASE_URL: 'https://roar.example.com',
        ROAR_COFFEE_API_KEY: 'configured-key-1234',
      },
      'operational',
    );
    expect(roar.state).toBe('blocked');
    expect(roar.commercialLockFlag).toBe('ROAR_COFFEE_LIVE_ENABLED');

    const tim = evaluateServiceAdapter(
      'tim_tech_hub',
      {
        TIM_TECH_HUB_BASE_URL: 'https://tim.example.com',
        TIM_TECH_HUB_API_KEY: 'configured-key-5678',
      },
      'operational',
    );
    expect(tim.state).toBe('blocked');
    expect(tim.commercialLockFlag).toBe('TIM_TECH_HUB_LIVE_ENABLED');
  });

  it('isolates demo and production runtime modes strictly', () => {
    expect(resolveRuntimeMode({})).toBe('demo');
    expect(resolveRuntimeMode({ APP_RUNTIME_MODE: 'staging' })).toBe('demo');
    expect(resolveRuntimeMode({ APP_RUNTIME_MODE: 'production' })).toBe('production');
  });
});

describe('SMP14 — Guided 10-Step Production Setup Wizard', () => {
  it('defines 10 ordered bilingual steps with save/resume persistence', () => {
    expect(PRODUCTION_SETUP_STEPS.length).toBe(10);
    expect(PRODUCTION_SETUP_STEPS.map((s) => s.step)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

    const store = createMemoryStorage();
    saveWizardState(store, 'admin_uid_1', {
      currentStep: 4,
      checked: { 'env_validation:0': true, 'env_validation:1': true, 'env_validation:2': true },
      notes: { 4: 'SPF/DKIM verified' },
      updatedAtIso: '2026-12-26T00:00:00Z',
    });

    const loaded = loadWizardState(store, 'admin_uid_1');
    expect(loaded.currentStep).toBe(4);
    expect(loaded.notes[4]).toBe('SPF/DKIM verified');

    const progress = computeWizardProgress(loaded);
    expect(progress.completedSteps).toBe(1);
    expect(progress.completedChecks).toBe(3);
    expect(progress.percent).toBeGreaterThan(0);

    // Other admin accounts do not inherit draft state
    expect(loadWizardState(store, 'admin_uid_2').currentStep).toBe(1);
    expect(wizardStorageKey('admin_uid_1')).not.toBe(wizardStorageKey('admin_uid_2'));
  });
});

describe('SMP14 — Logout Session Cleanup', () => {
  it('removes user-scoped localStorage keys while preserving global preferences', () => {
    const store = createMemoryStorage();
    store.setItem('vietsource_saved_searches_user1', '["coffee"]');
    store.setItem('vietsource_setup_wizard_admin1', '{"currentStep":3}');
    store.setItem('vietsource_recent_org_user1', 'org_123');
    store.setItem('vietsource_lang', 'vi');

    const removed = clearUserLocalState(store);
    expect(removed.sort()).toEqual([
      'vietsource_recent_org_user1',
      'vietsource_saved_searches_user1',
      'vietsource_setup_wizard_admin1',
    ]);
    expect(store.getItem('vietsource_lang')).toBe('vi');
  });
});
