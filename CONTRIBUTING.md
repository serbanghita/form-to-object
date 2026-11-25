# How to run the tests?

```
npx playwright install chromium   # once
npm test                          # unit + browser + e2e
```

- `npm run test:unit`: pure logic tests, Vitest in Node (`test/unit/`).
- `npm run test:browser`: every test that touches the DOM, Playwright + Chromium (`test/browser/`).
- `npm run test:e2e`: the published bundle in a real page, Playwright + Chromium (`test/e2e/`).

New tests that need a form or any DOM API go in `test/browser/` and import `test` and `expect`
from `test/browser/helpers.ts`.

# How to release an RC version?

See [Updating your published package version number](https://docs.npmjs.com/updating-your-published-package-version-number) 
and [npm-version](https://docs.npmjs.com/cli/v10/commands/npm-version#workspace)


```
npm version preminor --preid rc
npm login
npm publish
```