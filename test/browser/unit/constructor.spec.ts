import { test, expect, mountForm } from '../helpers';

test.describe('constructor', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('An invalid or non existing selector', () => {
    test('null, should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          new __fto.FormToObject(null);
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('No selector was passed.');
    });

    test('empty string, should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          new __fto.FormToObject('');
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('No selector was passed.');
    });

    test('undefined, should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          new __fto.FormToObject();
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('No selector was passed.');
    });

    test('non-existent selector should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          new __fto.FormToObject('non-existing-selector');
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('The <form> DOM element could not be found.');
    });

    test('invalid DOM element ref should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          new __fto.FormToObject(document.createTextNode('text'));
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('The <form> DOM element could not be found.');
    });

    test('invalid class should throw error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          new __fto.FormToObject({nodeType: 1});
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      // An object that only looks like a node is not a DOM node.
      expect(message).toContain('The <form> DOM element could not be found.');
    });

    test('invalid CSS selector syntax should throw standard form not found error', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          new __fto.FormToObject(':invalid[');
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('The <form> DOM element could not be found.');
    });

    test('non-SyntaxError exceptions thrown during querySelector are re-thrown', async ({ page }) => {
      const errorName = await page.evaluate(() => {
        const originalQuerySelector = document.querySelector;
        try {
          document.querySelector = () => {
            throw new TypeError('Unexpected DOM error');
          };
          try {
            new __fto.FormToObject('#myForm');
            return 'did not throw';
          } catch (e) {
            // `toThrow(TypeError)` is evaluated in the page: the error class cannot cross the page boundary.
            return e instanceof TypeError ? 'TypeError' : (e as Error).name;
          }
        } finally {
          document.querySelector = originalQuerySelector;
        }
      });

      expect(errorName).toBe('TypeError');
    });

  });

  test.describe('An empty HTML form', () => {
    // Requirement change (4.0.0): an empty form no longer throws, it converts to {}.
    test('should not throw and should return {}', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        const formToObject = new __fto.FormToObject($form);
        return formToObject.convertToObj();
      });

      expect(result).toEqual({});
    });
  });

  test.describe('CSS selectors', () => {
    test('should find form by ID selector with #', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.id = 'testForm';
        $form.innerHTML = '<input type="text" name="field" value="test">';
        document.body.appendChild($form);

        const formToObject = new __fto.FormToObject('#testForm');
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ field: 'test' });
    });

    test('should find form by class selector', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.className = 'my-form';
        $form.innerHTML = '<input type="text" name="field" value="test">';
        document.body.appendChild($form);

        const formToObject = new __fto.FormToObject('.my-form');
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ field: 'test' });
    });

    test('should find form by attribute selector', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.setAttribute('data-form', 'test');
        $form.innerHTML = '<input type="text" name="field" value="test">';
        document.body.appendChild($form);

        const formToObject = new __fto.FormToObject('form[data-form="test"]');
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ field: 'test' });
    });

    // Requirement change (4.0.0): a string is always a CSS selector. A bare word is a tag selector, not an ID.
    test('should not find form by plain ID', async ({ page }) => {
      const message = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.id = 'myForm';
        $form.innerHTML = '<input type="text" name="field" value="test">';
        document.body.appendChild($form);

        try {
          new __fto.FormToObject('myForm');
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('The <form> DOM element could not be found.');
    });

    test('should find the first form by the tag selector "form"', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $first = document.createElement('form');
        $first.innerHTML = '<input type="text" name="field" value="first">';
        document.body.appendChild($first);
        const $second = document.createElement('form');
        $second.innerHTML = '<input type="text" name="field" value="second">';
        document.body.appendChild($second);

        const formToObject = new __fto.FormToObject('form');
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ field: 'first' });
    });

    test('should find form by an escaped ID that contains a selector character', async ({ page }) => {
      const result = await page.evaluate(() => {
        const $form = document.createElement('form');
        $form.id = 'my:form';
        $form.innerHTML = '<input type="text" name="field" value="test">';
        document.body.appendChild($form);

        const formToObject = new __fto.FormToObject('#my\\:form');
        return formToObject.convertToObj();
      });

      expect(result).toEqual({ field: 'test' });
    });
  });
});
