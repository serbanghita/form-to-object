import { test, expect, mountForm, convert } from '../helpers';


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

    test.describe('button-like inputs', () => {
        const html = `
          <form id="f">
            <input type="text" name="a" value="1">
            <input type="button" name="b" value="Click">
            <input type="reset" name="r" value="Reset">
          </form>
        `;

        test('input type button and reset are never included', async ({ page }) => {
            await mountForm(page, html);

            expect(await convert(page, '#f')).toEqual({ a: '1' });
        });

        test('input type button and reset are not included with includeSubmitButton and includeEmptyValuedElements', async ({ page }) => {
            await mountForm(page, html);

            expect(await convert(page, '#f', { includeSubmitButton: true, includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });

        test('input type image is never included (non-form container)', async ({ page }) => {
            // A <form> does not list image inputs in its elements collection, a plain container does.
            await mountForm(page, '<div id="d"><input type="text" name="a" value="1"><input type="image" name="img" value="v" alt=""></div>');

            expect(await convert(page, '#d', { includeSubmitButton: true, includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });

        test('input type submit is not included as an empty string with includeEmptyValuedElements', async ({ page }) => {
            await mountForm(page, '<form id="f"><input type="text" name="a" value="1"><input type="submit" name="sub" value="Send"></form>');

            expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });

        test('input type submit is included with includeSubmitButton and includeEmptyValuedElements', async ({ page }) => {
            await mountForm(page, '<form id="f"><input type="text" name="a" value="1"><input type="submit" name="sub" value="Send"></form>');

            expect(await convert(page, '#f', { includeSubmitButton: true, includeEmptyValuedElements: true })).toEqual({ a: '1', sub: 'Send' });
        });
    });

    test.describe('button element', () => {
        test('submit button with a value is included with includeSubmitButton', async ({ page }) => {
            await mountForm(page, '<form id="f"><button name="b" value="go">Go</button></form>');

            expect(await convert(page, '#f', { includeSubmitButton: true })).toEqual({ b: 'go' });
        });

        test('submit button is not included by default', async ({ page }) => {
            await mountForm(page, '<form id="f"><input name="a" value="1"><button name="b" value="go">Go</button></form>');

            expect(await convert(page, '#f')).toEqual({ a: '1' });
        });

        test('submit button without a value falls back to its text with includeSubmitButton', async ({ page }) => {
            await mountForm(page, '<form id="f"><button name="b">Go</button></form>');

            expect(await convert(page, '#f', { includeSubmitButton: true })).toEqual({ b: 'Go' });
        });

        test('button with an explicit type submit is included with includeSubmitButton', async ({ page }) => {
            await mountForm(page, '<form id="f"><button type="submit" name="b" value="go">Go</button></form>');

            expect(await convert(page, '#f', { includeSubmitButton: true })).toEqual({ b: 'go' });
        });

        test('button type button and reset are never included', async ({ page }) => {
            await mountForm(page, `
              <form id="f">
                <input name="a" value="1">
                <button type="button" name="x" value="v">X</button>
                <button type="reset" name="y" value="w">Y</button>
              </form>
            `);

            expect(await convert(page, '#f', { includeSubmitButton: true, includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });

        test('submit button is not included as an empty string with includeEmptyValuedElements', async ({ page }) => {
            await mountForm(page, '<form id="f"><input name="a" value="1"><button name="b" value="go">Go</button></form>');

            expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });

        test('button type button is not included as an empty string with includeEmptyValuedElements', async ({ page }) => {
            await mountForm(page, '<form id="f"><input name="a" value="1"><button type="button" name="x">X</button></form>');

            expect(await convert(page, '#f', { includeEmptyValuedElements: true })).toEqual({ a: '1' });
        });
    });
});
