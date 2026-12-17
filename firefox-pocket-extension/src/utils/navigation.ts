/**
 * Navigates the current extension page to another URL.
 *
 * Kept as its own module so tests can mock it: since Jest 30 (jsdom 26)
 * `window.location` can no longer be redefined or replaced in tests.
 * @param url - Relative or absolute URL to open in the current tab.
 */
export function navigateTo(url: string): void {
    window.location.href = url;
}
