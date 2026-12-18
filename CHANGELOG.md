# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [4.0.1] - 2026-12-18

Maintenance release. The published bundle and type declarations are the same as in 4.0.0.

### Changed
- Upgraded devDependencies: `@playwright/test` 1.66.0, `vitest` and `@vitest/coverage-v8` 5.1.2, `eslint` 10.17.0, `typescript-eslint` 8.76.0, `globals` 17.15.0, `monocart-coverage-reports` 3.3.1, `@types/node` 24.19.5

### Security
- Resolved Dependabot alerts in devDependencies: `vite` 8.3.5 → 8.4.4 (critical, GHSA-p4f5-76q4-ffq7), `cross-spawn` 7.0.6 → 7.1.2 (critical and high, GHSA-ghv9-86vm-4v8m, GHSA-w3gc-668g-rf8f, GHSA-m6qr-m48x-3xhh) and `minimatch` 11.0.9 → 11.0.17 (low, GHSA-3924-r96c-gp9w)
- Upgraded transitive `semver` to 7.8.6 (moderate, ReDoS in range parsing, GHSA-rfgr-cjwv-66j6)
- Clean `npm audit` across all dependencies

## [4.0.0] - 2026-11-28

Major release. The output of `formToObject()` changed in several places to match what a browser does with a form,
and field names are parsed with one grammar. Read the migration notes before upgrading from 3.x.

### Migration from 3.x

Form lookup:
- A string argument is always a CSS selector. `formToObject('myForm')` no longer finds the element with the ID `myForm`; use `formToObject('#myForm')`. A bare word is now a tag selector, so `formToObject('form')` finds the first `<form>`.
- A form that is found always returns an object. An empty form returns `{}`; before, it returned `undefined` and logged "Form is empty". `undefined` now only means the form was not found.

Which fields are read:
- Fields come from the form's control list. A field outside the `<form>` with `form="id"` is included; a field inside it that points to another form is excluded.
- Fields inside `<fieldset disabled>` are skipped, like fields with their own `disabled` attribute.
- `<button>` is now read. Like `<input type="submit">`, it is included only with `includeSubmitButton: true`.
- `<input type="button">`, `<input type="reset">` and `<input type="image">` are never included. Before, they were included with their value.
- With `includeEmptyValuedElements: true`, a submit input without `includeSubmitButton` is no longer included as `""`.

Values:
- A single `<select>` no longer falls back to its first option. If the selected option has an empty value, or nothing is selected in a list box, the field is omitted (or `""` with `includeEmptyValuedElements`).
- Selected `<option>` elements that are disabled, directly or through `<optgroup disabled>`, are left out (kept with `includeDisabledFields: true`).
- A checked checkbox or radio with `value=""` is included as `""` with `includeEmptyValuedElements: true`. Before, it was always dropped.

Checkboxes and radio buttons (deliberate differences from what a browser submits):
- A checkbox with a unique name that is not checked gives `false`. Before, the key was absent.
- A radio group with no option selected gives `false`. Before, the key was absent.
- Two or more checkboxes that share a name give an array also when none is checked: `[]`. Before, the key was absent.

Field names and shapes:
- Dots and brackets are parsed together: `items[0].name` gives `{items: [{name: ...}]}`. Before, it gave `{"items[0]": {name: ...}}`.
- A name with `[]` gives a real array for every field type: `tags[]` on two text inputs gives `{tags: ["a", "b"]}`. Before, it gave `{tags: {"0": "a", "1": "b"}}`.
- Numeric indexes `0..n-1` give a real array: `items[0][name]`, `items[1][name]` gives `{items: [{name: ...}, {name: ...}]}`. Sparse or mixed keys stay an object.
- `items[][name]`, `items[][qty]`, `items[][name]`, `items[][qty]` gives two rows `[{name, qty}, {name, qty}]`. Before, each field started a new element.
- Fields that share a name give an array, for every field type and for plain, dotted and bracketed names: two inputs named `t` give `{t: ["1", "2"]}`. Before, the last one won, except for checkboxes. Whether the result is an array depends on how many fields have the name, not on how many have a value: a hidden input and an unchecked checkbox named `agree` give `{agree: ["0"]}`.
- Set `repeatedNames: 'last'` to get the value of the last field that has one instead of an array.
- `d[x][]` on a multiple select gives `{d: {x: ["1", "2"]}}`. Before, it gave `{d: {x: [["1", "2"]]}}`.
- Quotes in a bracket key are stripped: `attrs['color']` gives `{attrs: {color: ...}}`.
- A malformed name (unbalanced bracket, empty segment such as `a..b`) is one literal key.
- A multiple select that shares its name with other fields adds each selected option to the array of the group.
- Fields that are left out (disabled fields, buttons) do not count as fields with the name: a disabled checkbox next to a checked one named `c` gives `{c: "b"}`, not `{c: ["b"]}`.

TypeScript:
- `IFormToObjectOptions` no longer accepts arbitrary keys. Passing a removed or unknown option is now a compile error; at run time it is ignored.
- `FormFieldValue` includes `false`, so a typed result must allow `false` for a checkbox with a unique name and for a radio group.

### Added
- `repeatedNames` option: `'array'` (default) or `'last'`
- `dotNotation` option (default `true`); with `false`, a dot is part of the key
- `<button>` support under `includeSubmitButton`
- XHTML documents (`application/xhtml+xml`) are supported
- A form field named `nodeType`, `querySelectorAll` or `elements` no longer breaks the conversion
- A hidden input and a checkbox that share a name no longer make the whole conversion return `undefined`

### Changed
- All the behaviour listed under "Migration from 3.x"
- Options are copied by name; keys that are not options are ignored, and an option set to `undefined` keeps its default
- The minified bundle grew from about 6 kB to about 9 kB (3.5 kB gzipped)
- README is short; the full documentation is a new page, `docs/index.md`. The two follow the ASD-STE100 writing rules
- Repository links point to `serbanghita/form-to-object`
- Tests that touch the DOM run in Chromium with Playwright (`test/browser/`) instead of jsdom; pure logic tests stay in Vitest
- Coverage is collected from both test runs (`monocart-coverage-reports` for the browser run); `npm test` runs unit, browser and e2e tests
- New `test:browser` script; `test:e2e` rebuilds the bundle first
- Upgraded `eslint` to 10.15.0 and `typescript-eslint` to 8.73.0

### Removed
- Options `selectNameWithEmptyBracketsReturnsArray` and `checkBoxNameWithEmptyBracketsReturnsArray`: a name with `[]` always gives an array
- Options `w3cSuccessfulControlsOnly` and `debug`, which did nothing
- Looking up a form by a bare ID string
- The fallback for browsers without `querySelectorAll`
- The `test:integration` script; its tests moved to `test/browser/`
- devDependencies `jsdom`, `@testing-library/jest-dom` and `@testing-library/user-event`

### Security
- Resolved the `minimatch` advisory GHSA-g3hv-75wg-m249 in devDependencies (through `eslint` and `typescript-eslint`)

## [3.2.3] - 2026-10-29

### Changed
- Upgraded `vitest` and `@vitest/coverage-v8` to `5.0.5`
- Raised the Node engine range to `^24.15.0 || >=26.0.0` to match the upgraded devDependency tree; CI installs with `--engine-strict` and tests Node 24.15.0, 24.x and 26.x
- Test files are now typechecked (`npm run typecheck`, also run in `prerelease` and CI)
- Upgraded devDependencies to latest majors: `eslint` 10, `@eslint/js` 10, `jsdom` 30, `@testing-library/jest-dom` 7, `typescript` 6.0, `esbuild` 0.28, `@playwright/test` 1.63

### Security
- Resolved Dependabot high-severity alerts in devDependencies: `vite` 8.3.1 → 8.3.5 (launch-editor `fs.existsSync()` bypass on Windows, GHSA-587h-7wmj-h5pm) and `source-map-js` 1.2.1 → 1.2.2 (event-loop denial of service, GHSA-68fv-2mgg-jv7q)
- Resolved the remaining `vite` and `@vitest/mocker` medium/low alerts (GHSA-qxg6-89mg-rqv8, GHSA-xp26-3454-mjgp, GHSA-rq7h-c2jc-7f22, GHSA-vfpm-58rq-9qcg, GHSA-r825-w8mm-5pxw, GHSA-698v-4r3x-3vcv, GHSA-9jrq-w75r-8gcw)
- Upgraded transitive `undici` to 8.12.3 (via `jsdom`), fixing eight advisories reported by `npm audit`
- Clean `npm audit` across all dependencies

## [3.2.2] - 2026-08-02

### Added
- Prototype pollution defense-in-depth protection:
  - Added `isDangerousKey()` validator and runtime-frozen `DANGEROUS_KEYS` (`Object.freeze(['__proto__', 'constructor', 'prototype'])`)
  - Sanitized `extend()` and `convertFieldNameToArrayOfKeys()` in `src/utils.ts`
  - Guarded `processSingleLevelNode()` and `processMultiLevelNode()` in `src/FormToObject.ts`
  - Comprehensive unit tests covering prototype pollution vectors and runtime immutability

### Fixed
- Robust CSS selector error handling in `initForm()`: invalid CSS selector syntax (e.g. `:invalid[`) is caught gracefully as `SyntaxError` without throwing unhandled `DOMException`, while re-throwing unexpected runtime errors
- Modernized CI/CD workflow actions to `@v4` (`actions/checkout@v4`, `actions/setup-node@v4`, `codecov/codecov-action@v4`)
- Upgraded `vitest` and `@vitest/coverage-v8` to `4.1.10`, resolving all 7 devDependencies vulnerabilities (0 vulnerabilities found on audit)

### Security
- Hardened against prototype pollution payload injections via malicious input field names or option objects
- Clean `npm audit` across all dependencies

## [3.2.1] - 2026-05-13

### Changed
- Migrated E2E test runner from WebdriverIO + Mocha to Playwright + Chromium
- Replaced `@wdio/static-server-service` with a tiny built-in Node static server (`test/e2e/server.mjs`)
- Pinned every `devDependency` to an exact version for reproducible installs (no `^`/`~` ranges)
- Switched the npm package to an explicit `files:` whitelist (only `build/bundle/`, `build/index.d.ts`, `build/types.d.ts`, `CHANGELOG.md` plus the npm defaults are shipped)

### Added
- `playwright.config.ts` and `test/e2e/smoke.spec.ts` (Playwright port of the previous smoke test)
- `permissions: contents: read` block in the GitHub Actions workflow (CodeQL hardening, alert #2)

### Removed
- `@wdio/cli`, `@wdio/local-runner`, `@wdio/mocha-framework`, `@wdio/spec-reporter`, `@wdio/static-server-service`, `@wdio/types`, `@types/mocha`, `ts-node` dev dependencies
- `serialize-javascript` `overrides` entry (vulnerability source removed with the mocha chain)
- `wdio.conf.ts` and the old `test/e2e/smoke.test.ts`
- Internal declaration files (`build/FormToObject.d.ts`, `build/dom.d.ts`, `build/handlers.d.ts`, `build/utils.d.ts`) from the published tarball — only the public surface ships

### Fixed
- Resolved 3 high-severity `serialize-javascript` advisories (GHSA-5c6j-r48x-rmvq, GHSA-qj8w-gfj5-8c6v) inherited from `mocha` via WebdriverIO
- `package.json` `types` field pointed at `build/src/index.d.ts`, which never existed — corrected to `build/index.d.ts` so type resolution actually works for consumers
- Excluded Playwright runtime artifacts (`test-results/`, `playwright-report/`) from git and the npm tarball

### Security
- GitHub Actions workflow now declares least-privilege `GITHUB_TOKEN` permissions

## [3.2.0] - 2026-01-09

### Added
- CSS selector support in `initForm()` - now accepts any valid CSS selector (`.myForm`, `#myForm`, `form[data-test]`, etc.)
- New `src/handlers.ts` module with 8 specialized value extraction functions:
  - `getRadioValue()`, `getCheckboxValue()`, `getFileValue()`, `getTextareaValue()`
  - `getSelectSimpleValue()`, `getSelectMultipleValue()`, `getSubmitButtonValue()`, `getInputValue()`
- Comprehensive test coverage (158 tests, 100% line coverage)
- New test files: `handlers.test.ts`, `index.test.ts`, `file.test.ts`, `FormToObject.test.ts`
- `esbuild.config.js` - Fast bundler configuration
- `eslint.config.mjs` - ESLint 9 flat config
- `tsconfig.build.json` - Build-only TypeScript configuration
- `vitest.config.mts` and `vitest-setup.mts` - Vitest test runner configuration
- `prerelease` npm script - runs all checks (install, build, lint, test:unit, test:integration, test:e2e)
- `release:patch`, `release:minor`, `release:major` npm scripts for publishing to npm
- `test:unit` and `test:integration` npm scripts for granular test execution
- `engines` field requiring Node.js >= 24.11.0

### Changed
- Migrated build system from Webpack to esbuild (214x faster: 1499ms → 7ms)
- Migrated test runner from Jest to Vitest (faster execution, native ESM support)
- Updated ESLint 8 → 9 with new flat config format
- Updated TypeScript 5.2 → 5.8
- Updated GitHub Actions workflow to Node.js 24.x
- Updated all dev dependencies to latest versions
- Improved type definitions with proper `NodeResult`, `FormFieldValue`, `NodeValueResult` types
- Refactored `getNodeValues()` method to delegate to specialized handlers
- Plain ID strings (e.g., `'myForm'`) still work for backward compatibility

### Removed
- Webpack configuration files (`webpack.common.js`, `webpack.dev.js`, `webpack.prod.js`)
- Legacy ESLint config (`.eslintrc.cjs`)
- Jest configuration files (`jest.config.js`, `jest-setup.js`, `jest.d.ts`)
- Jest dependencies (`@jest/globals`, `jest`, `jest-environment-jsdom`, `ts-jest`)
- Unused dependencies (`@testing-library/webdriverio`, `wdio-wait-for`)
- Unused `HandlerContext` interface from handlers.ts

### Fixed
- Resolved 33 security vulnerabilities in dev dependencies

### Security
- Updated all dev dependencies to resolve known vulnerabilities
- Zero production dependencies (no supply chain risk)

## [3.1.0] - 2024-01-15

### Added
- TypeScript support with full type definitions
- UMD bundle for browser, CommonJS, and ES modules

## [3.0.0] - 2023-06-01

### Changed
- Complete rewrite in TypeScript
- Modern ES6+ syntax
- New modular architecture

### Removed
- Legacy ES5 code
- jQuery dependency
