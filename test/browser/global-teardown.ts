import { createCoverageReport, isCoverageEnabled } from './coverage';

/**
 * Generate the coverage report once, from the cache every worker added to.
 */
export default async function globalTeardown(): Promise<void> {
  if (isCoverageEnabled) {
    await createCoverageReport().generate();
  }
}
