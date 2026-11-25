import { test as base, expect, type Page } from '@playwright/test';
import { createCoverageReport, isCoverageEnabled } from './coverage';

declare global {
  // The test-only bundle (build/test/formToObject.test.js) defines this global in the page.
  const __fto: typeof import('./entry');
}

type Fixtures = {
  autoFixture: void;
};

/**
 * Every spec under test/browser/ must import `test` and `expect` from this module,
 * never from '@playwright/test', so the auto fixture below runs for all of them.
 */
export const test = base.extend<Fixtures>({
  // Runs for every test. Collects V8 coverage of the page when COVERAGE=1.
  autoFixture: [async ({ page }, use) => {
    if (isCoverageEnabled) {
      // A test may navigate more than once (mountForm, openPage): keep coverage across navigations.
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
    }
    await use();
    if (isCoverageEnabled) {
      const entries = await page.coverage.stopJSCoverage();
      await createCoverageReport().add(entries);
    }
  }, { auto: true }],
});

export { expect };

const BLANK_PAGE = '/browser/blank.html';
const TEST_BUNDLE = '/test-js/formToObject.test.js';

/**
 * Load the blank page, set the body markup and load the test bundle (global `__fto`).
 */
export async function mountForm(page: Page, html: string): Promise<void> {
  await page.goto(BLANK_PAGE);
  await page.evaluate((markup) => {
    document.body.innerHTML = markup;
  }, html);
  await page.addScriptTag({ url: TEST_BUNDLE });
}

/**
 * Open a page served by the test server (for example a fixture under /fixtures/) and load the test bundle.
 */
export async function openPage(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.addScriptTag({ url: TEST_BUNDLE });
}

/**
 * Call formToObject(selector, options) in the page and return the result as plain JSON.
 * An `undefined` result is returned as the string "undefined".
 */
export async function convert(page: Page, selector: string, options?: Record<string, unknown>): Promise<unknown> {
  return page.evaluate(([sel, opts]) => {
    const result = __fto.default(sel as string, opts as Parameters<typeof __fto.default>[1]);
    return result === undefined ? 'undefined' : JSON.parse(JSON.stringify(result));
  }, [selector, options] as const);
}

/**
 * Return what the browser itself would submit for the form: [...new FormData(form)].
 * File values are returned as "File(name)".
 */
export async function formDataEntries(page: Page, selector: string): Promise<[string, string][]> {
  return page.evaluate((sel) => {
    const form = document.querySelector(sel) as HTMLFormElement;
    const entries: [string, string][] = [];
    new FormData(form).forEach((value, name) => {
      entries.push([name, typeof value === 'string' ? value : `File(${value.name})`]);
    });
    return entries;
  }, selector);
}

/**
 * Start collecting console output of the page. Call before the code that logs.
 * Returns a live array of message texts.
 */
export function consoleMessages(page: Page): string[] {
  const messages: string[] = [];
  page.on('console', (message) => messages.push(message.text()));
  return messages;
}
