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

    // Requirement change (4.0.0): a form that contains only a <button> no longer throws, it converts to {}.
    test('button', async ({ page }) => {
        const result = await page.evaluate(() => {
            const $form = document.createElement('form');
            $form.innerHTML = `
              <button type="submit" name="submit">go</button>
            `;
            const formToObject = new __fto.FormToObject($form);
            return formToObject.convertToObj();
        });

        expect(result).toEqual({});
    });
});
