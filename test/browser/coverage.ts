import { CoverageReport, type CoverageReportOptions } from 'monocart-coverage-reports';

/**
 * Coverage of src/ collected from the browser specs. Enabled with COVERAGE=1.
 *
 * Playwright workers are separate processes: each one adds its raw V8 coverage to the cache
 * under `outputDir`, and the report is generated once in global-teardown.ts.
 */
export const isCoverageEnabled = process.env.COVERAGE === '1';

export const coverageOptions: CoverageReportOptions = {
  name: 'formToObject browser coverage',
  outputDir: '.tmp/coverage-browser',
  reports: ['lcovonly', 'console-details'],
  // Only the test bundle. The minified e2e bundle (/js/) has no sourcemap and is excluded.
  entryFilter: (entry) => entry.url.includes('/test-js/'),
  // Only library sources unpacked from the sourcemap, not test/browser/entry.ts.
  sourceFilter: (sourcePath) => sourcePath.includes('src/'),
};

export function createCoverageReport(): CoverageReport {
  return new CoverageReport(coverageOptions);
}
