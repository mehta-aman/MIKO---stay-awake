import type { OnboardingStoreDriver } from './onboardingDriver';

const WEB_PREFIX = 'miko_onboarding_';
const webMemoryStore = new Map<string, string>();

/** Web-safe onboarding storage driver avoiding native SQLite WASM bundling issues. */
export const defaultOnboardingDriver: OnboardingStoreDriver = {
  async ensureTable() {},
  async readPayload(scopeKey: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(`${WEB_PREFIX}${scopeKey}`);
    }
    return webMemoryStore.get(scopeKey) ?? null;
  },
  async writePayload(scopeKey: string, payloadJson: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`${WEB_PREFIX}${scopeKey}`, payloadJson);
      return;
    }
    webMemoryStore.set(scopeKey, payloadJson);
  },
  async deletePayload(scopeKey: string) {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(`${WEB_PREFIX}${scopeKey}`);
      return;
    }
    webMemoryStore.delete(scopeKey);
  },
};
