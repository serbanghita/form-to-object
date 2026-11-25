import { test, expect, mountForm } from '../helpers';

test.describe('dom', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });


  test.describe('getAllFormElementsAsArray', () => {
    test('querySelectorAll', async ({ page }) => {
      const value = await page.evaluate(() => {
        const $form = {querySelectorAll: () => ['a','b','c']};
        // @ts-expect-error testing invalid input
        const value = __fto.getAllFormElementsAsArray($form);
        return value;
      });

      expect(value).toEqual(['a', 'b', 'c']);
    });
    test('getElementsByTagName', async ({ page }) => {
      const value = await page.evaluate(() => {
        const $form = {getElementsByTagName: (tagName: string) => [tagName, tagName]};
        // @ts-expect-error testing invalid input
        const value = __fto.getAllFormElementsAsArray($form);
        return value;
      });

      expect(value).toEqual(['input', 'input', 'textarea', 'textarea', 'select', 'select']);
    });
    test('invalid DOM element', async ({ page }) => {
      const message = await page.evaluate(() => {
        try {
          const $form = {};
          // @ts-expect-error testing invalid input
          __fto.getAllFormElementsAsArray($form)
          return 'did not throw';
        } catch (e) {
          return (e as Error).message;
        }
      });

      expect(message).toContain('The <form> is either not a valid DOM element or the browser is very old.');
    });
  });

  test.describe('isDomElementNode', () => {
    test('returns true for real DOM element nodes', async ({ page }) => {
      const [value1, value2, value3] = await page.evaluate(() => {
        const value1 = __fto.isDomElementNode(<HTMLFormElement>document.body);
        const value2 = __fto.isDomElementNode(<HTMLFormElement><unknown>document.createElement('div'));
        const value3 = __fto.isDomElementNode(document.createElement('form'));
        return [value1, value2, value3];
      });

      expect(value1).toBe(true);
      expect(value2).toBe(true);
      expect(value3).toBe(true);
    });

    test('returns false for real DOM nodes that are not elements', async ({ page }) => {
      const [value1, value2] = await page.evaluate(() => {
        const value1 = __fto.isDomElementNode(document as never);
        const value2 = __fto.isDomElementNode(window as never);
        return [value1, value2];
      });

      expect(value1).toBe(false);
      expect(value2).toBe(false);
    });

    test('returns false for falsy nodes', async ({ page }) => {
      const [value1, value2, value3, value4, value5] = await page.evaluate(() => {
        const value1 = __fto.isDomElementNode(null as never);
        const value2 = __fto.isDomElementNode(false as never);
        const value3 = __fto.isDomElementNode(true as never);
        const value4 = __fto.isDomElementNode({} as never);
        const value5 = __fto.isDomElementNode([] as never);
        return [value1, value2, value3, value4, value5];
      });

      expect(value1).toBe(false);
      expect(value2).toBe(false);
      expect(value3).toBe(false);
      expect(value4).toBe(false);
      expect(value5).toBe(false);
    });

    test('returns true for a form with a field named nodeType', async ({ page }) => {
      const value = await page.evaluate(() => {
        const $form = document.createElement('form');
        // A field named "nodeType" replaces the form's own nodeType property.
        $form.innerHTML = '<input name="nodeType" value="1">';
        return __fto.isDomElementNode($form);
      });

      expect(value).toBe(true);
    });

    test('returns true for a form element taken from an iframe', async ({ page }) => {
      await page.evaluate(() => new Promise<void>((resolve) => {
        const iframe = document.createElement('iframe');
        iframe.onload = () => resolve();
        iframe.srcdoc = '<form id="inner"><input name="a" value="1"></form>';
        document.body.appendChild(iframe);
      }));

      const value = await page.evaluate(() => {
        const iframe = document.querySelector('iframe') as HTMLIFrameElement;
        const $form = iframe.contentDocument!.getElementById('inner') as HTMLFormElement;
        return __fto.isDomElementNode($form);
      });

      expect(value).toBe(true);
    });
  });

  test.describe('isUploadForm', () => {
    test('returns true when enctype is multipart/form-data', async ({ page }) => {
      const value = await page.evaluate(() => {
        const form = { enctype: 'multipart/form-data' } as HTMLFormElement;
        const value = __fto.isUploadForm(form);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false when enctype is not multipart/form-data', async ({ page }) => {
      const value = await page.evaluate(() => {
        const form = { enctype: 'application/x-www-form-urlencoded' } as HTMLFormElement;
        const value = __fto.isUploadForm(form);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when enctype is empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const form = { enctype: '' } as HTMLFormElement;
        const value = __fto.isUploadForm(form);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isFileList', () => {
    test('returns true when files is a FileList', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'file';
        // In jsdom, the files property is a FileList
        const value = __fto.isFileList(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false when FileList is not available', async ({ page }) => {
      const value = await page.evaluate(() => {
        const originalFileList = window.FileList;
        // @ts-expect-error - testing when FileList is unavailable
        delete window.FileList;

        const input = { files: [] } as unknown as HTMLInputElement;
        // When FileList is undefined, the function returns falsy (undefined)
        const value = __fto.isFileList(input);

        // Restore
        (window as unknown as { FileList: typeof FileList }).FileList = originalFileList;
        return value;
      });

      expect(value).toBeFalsy();
    });
  });

  test.describe('isRadio', () => {
    test('returns true for radio input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'radio';
        const value = __fto.isRadio(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for non-radio input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'text';
        const value = __fto.isRadio(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isCheckbox', () => {
    test('returns true for checkbox input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'checkbox';
        const value = __fto.isCheckbox(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for non-checkbox input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'text';
        const value = __fto.isCheckbox(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isFileField', () => {
    test('returns true for file input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'file';
        const value = __fto.isFileField(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for non-file input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'text';
        const value = __fto.isFileField(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isTextarea', () => {
    test('returns true for textarea', async ({ page }) => {
      const value = await page.evaluate(() => {
        const textarea = document.createElement('textarea');
        const value = __fto.isTextarea(textarea);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for non-textarea', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        const value = __fto.isTextarea(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isSelectSimple', () => {
    test('returns true for single select', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = document.createElement('select');
        const value = __fto.isSelectSimple(select);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for multiple select', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = document.createElement('select');
        select.multiple = true;
        const value = __fto.isSelectSimple(select);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isSelectMultiple', () => {
    test('returns true for multiple select', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = document.createElement('select');
        select.multiple = true;
        const value = __fto.isSelectMultiple(select);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for single select', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = document.createElement('select');
        const value = __fto.isSelectMultiple(select);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isSubmitButton', () => {
    test('returns true for submit input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'submit';
        const value = __fto.isSubmitButton(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns true for submit button', async ({ page }) => {
      const value = await page.evaluate(() => {
        const button = document.createElement('button');
        button.type = 'submit';
        const value = __fto.isSubmitButton(button);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false for non-submit input', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'text';
        const value = __fto.isSubmitButton(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('isChecked', () => {
    test('returns true when checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = true;
        const value = __fto.isChecked(input);
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns false when not checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = false;
        const value = __fto.isChecked(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });
});
