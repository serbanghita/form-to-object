import { createCoverageReport, isCoverageEnabled } from './coverage';

/**
 * Remove the coverage cache of a previous run before any worker starts adding to it.
 */
export default async function globalSetup(): Promise<void> {
  if (isCoverageEnabled) {
    createCoverageReport().cleanCache();
  }
}
