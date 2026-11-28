# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A TypeScript library that converts HTML forms with their fields and values into multidimensional JavaScript objects. Supports PHP-style brackets (`name="field[]"`) and Spring MVC dot notation (`name="field.subfield"`).

## Commands

```bash
# Build (esbuild + TypeScript declarations)
npm run build

# Development mode with watch
npm run dev

# Lint
npm run lint

# Typecheck src and tests (no emit)
npm run typecheck

# Run the full suite: unit, browser and e2e (requires `npx playwright install chromium` once)
npm test

# Run unit tests only (pure logic, Vitest in Node, no DOM)
npm run test:unit

# Run browser tests only (Playwright + Chromium against the test bundle)
npm run test:browser

# Run e2e tests only (Playwright + Chromium against the published bundle; rebuilds it first)
npm run test:e2e

# Run a single unit test file
npx vitest run test/unit/extend.test.ts

# Run unit tests matching a pattern
npx vitest run --testNamePattern="dangerous"

# Run a single browser spec (build the test bundle first)
node esbuild.config.js --test && npx playwright test test/browser/unit/checkbox.spec.ts

# Run browser tests matching a title
node esbuild.config.js --test && npx playwright test test/browser -g "radio"

# Run unit tests in watch mode
npm run test:watch

# Run all pre-release checks
npm run prerelease
```

## Pre-release Checklist

Run `npm run prerelease` to execute all stages:

1. **install** - Clean install dependencies (`npm ci`)
2. **build** - Build UMD bundle and TypeScript declarations
3. **lint** - Run ESLint
4. **typecheck** - Typecheck src and tests with `tsc --noEmit`
5. **test:unit** - Run unit tests (Vitest, Node)
6. **test:browser** - Run browser tests (Playwright + Chromium, test bundle)
7. **test:e2e** - Run end-to-end tests (Playwright + Chromium, published bundle)

## Architecture

```
src/
├── index.ts          # Entry point - exports formToObject() function
├── FormToObject.ts   # Core class - form parsing and object construction
├── handlers.ts       # Element value extractors (radio, checkbox, select, etc.)
├── dom.ts            # DOM utilities and type guards (isRadio, isCheckbox, etc.)
├── types.ts          # TypeScript interfaces and types
└── utils.ts          # Helper functions (key parsing, object utilities)
```

**Flow:** `formToObject(selector)` → `FormToObject.initForm()` → `FormToObject.convertToObj()`:

1. `collectEntries()` reads the fields (`getAllFormElementsAsArray()` in `dom.ts`), skips excluded ones, parses each name with `parseFieldName()` (`utils.ts`) and reads values through `getNodeValues()` (handlers). One entry per radio group.
2. Fields that resolve to the same key path form a group. `getSingleValue()` (unique name) or `getGroupValue()` (shared name, `repeatedNames`) decides the value; `writeLeaf()` / `writePushEntry()` write it, `descend()` creates the containers.
3. `convertIndexedObjectsToArrays()` (`utils.ts`) turns containers with keys `0..n-1` into arrays.

**Deliberate differences from what a browser submits:** `false` for a single unchecked checkbox and for a radio group with nothing selected, `[]` for a checkbox group with none checked.

**Key Types:**
- `NodeResult` - The output object type with nested structure support
- `HTMLFormField` - Union of form element types (input, select, textarea, button)
- `NodeValueResult` - Value returned from handlers (`string | string[] | FileList | false`, where `false` means "no value")
- `FormFieldValue` - A value in the result (`string | FileList | string[] | false`, where `false` means "not checked / nothing selected")
- `KeyToken` - One segment of a parsed field name (`key`, `index` or `push`)
- `FieldEntry` - A field as read by `collectEntries()`

## Build Output

- `build/bundle/formToObject.min.js` - UMD bundle (~9KB minified)
- `build/src/*.d.ts` - TypeScript declarations

## Testing

- **Unit:** Vitest in Node, pure logic only, no DOM (`test/unit/`)
- **Browser:** Playwright + Chromium (`test/browser/`). Every test that touches the DOM lives here.
  Specs call the library inside the page through the `__fto` global of the test bundle
  (`build/test/formToObject.test.js`, built by `node esbuild.config.js --test` from `test/browser/entry.ts`).
- **Browser spec rule:** import `test` and `expect` from `test/browser/helpers.ts`, never from `@playwright/test`.
- **E2E:** Playwright + Chromium against the published bundle (`test/e2e/`)
- **Fixtures:** HTML form fixtures in `test/integration/fixtures/` (served at `/fixtures/`),
  browser-only pages in `test/browser/fixtures/` (served at `/browser/`)
- **Test server:** `test/e2e/server.mjs`, started by Playwright

## Options

| Option                                      | Default | Description                            |
|---------------------------------------------|---------|----------------------------------------|
| `includeEmptyValuedElements`                | `false` | Include fields with empty values       |
| `includeSubmitButton`                       | `false` | Include submit button in output        |
| `includeDisabledFields`                     | `false` | Include disabled fields in output      |
| `repeatedNames`                             | `'array'` | Fields sharing a name: `'array'` (all values) or `'last'` |
| `dotNotation`                               | `true`  | A dot in a field name separates keys   |

## Code Navigation

When searching for files, classes, references, or methods, use LSP (Language Server Protocol) tools instead of grep/glob when available.
