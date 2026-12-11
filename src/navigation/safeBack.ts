export interface SafeBackRouter {
  canGoBack?: () => boolean;
  back: () => void;
  replace: (href: never) => void;
}

/**
 * Navigates back cleanly when a prior route exists in the stack, or falls back to a safe
 * deterministic route so deep links, tab replacements, and web refreshes never dead-end.
 */
export function navigateBackSafely(router: SafeBackRouter, fallbackRoute: string): void {
  if (typeof router.canGoBack === 'function' && router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallbackRoute as never);
}
