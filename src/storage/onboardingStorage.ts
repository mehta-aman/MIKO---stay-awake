import {
  createDefaultOnboardingProgress,
  type OnboardingProgress,
} from '@/domain/models/onboarding';
import { defaultOnboardingDriver, type OnboardingStoreDriver } from './onboardingDriver';

export type { OnboardingStoreDriver };

export interface OnboardingStorage {
  load(scopeKey: string): Promise<OnboardingProgress>;
  save(progress: OnboardingProgress): Promise<void>;
  clear(scopeKey: string): Promise<void>;
}

/**
 * Creates a persistent onboarding progress store backed by expo-sqlite on iOS/Android
 * and localStorage fallback during Expo Web preview.
 */
export function createOnboardingStorage(
  driver: OnboardingStoreDriver = defaultOnboardingDriver,
): OnboardingStorage {
  let initialized = false;

  async function ensureReady() {
    if (!initialized) {
      await driver.ensureTable();
      initialized = true;
    }
  }

  return {
    async load(scopeKey: string): Promise<OnboardingProgress> {
      await ensureReady();
      const raw = await driver.readPayload(scopeKey);
      if (!raw) {
        return createDefaultOnboardingProgress(scopeKey);
      }

      try {
        const parsed = JSON.parse(raw) as Partial<OnboardingProgress>;
        const defaults = createDefaultOnboardingProgress(scopeKey);
        return {
          ...defaults,
          ...parsed,
          scopeKey,
          preferences: {
            ...defaults.preferences,
            ...(parsed.preferences ?? {}),
          },
          consents: {
            ...defaults.consents,
            ...(parsed.consents ?? {}),
          },
        };
      } catch {
        return createDefaultOnboardingProgress(scopeKey);
      }
    },

    async save(progress: OnboardingProgress): Promise<void> {
      await ensureReady();
      const next: OnboardingProgress = {
        ...progress,
        updatedAt: new Date().toISOString(),
      };
      await driver.writePayload(next.scopeKey, JSON.stringify(next), next.updatedAt);
    },

    async clear(scopeKey: string): Promise<void> {
      await ensureReady();
      await driver.deletePayload(scopeKey);
    },
  };
}

export const onboardingStorage = createOnboardingStorage();
