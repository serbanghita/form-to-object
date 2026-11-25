import { test, expect, mountForm } from '../helpers';


test.describe('submit', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

    test('input with includeSubmitButton: true', async ({ page }) => {
      const result = await page.evaluate(() => {
          const $form = document.createElement('form');
          $form.innerHTML = `
            <input type="submit" name="submit" value="go">
          `;
          const formToObject = new __fto.FormToObject($form, {includeSubmitButton: true});
        return formToObject.convertToObj();
      });

        expect(result).toEqual({'submit':'go'});
    });

    test('input with includeSubmitButton: false (default)', async ({ page }) => {
      const result = await page.evaluate(() => {
          const $form = document.createElement('form');
          $form.innerHTML = `
            <input type="submit" name="submit" value="go">
          `;
          const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

        expect(result).toEqual({});
    });

    test('input with name a.b and includeSubmitButton: true', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.innerHTML = `
              <input type="submit" name="a.b" value="go">
            `;
        const formToObject = new __fto.FormToObject($form, {includeSubmitButton: true});
        return formToObject.convertToObj();
      });

      expect(result).toEqual({
        'a': {
          'b': 'go'
        }
      });
    });

    // Currently we don't support <button>. Should we?
    test('button', async ({ page }) => {
        const message = await page.evaluate(() => {
            try {
                const $form = document.createElement('form');
                $form.innerHTML = `
                  <button type="submit" name="submit">go</button>
                `;
                new __fto.FormToObject($form);
                return 'did not throw';
            } catch (e) {
                return (e as Error).message;
            }
        });

        expect(message).toContain('No <form> DOM elements were found. Form is empty.');
    });
});
