import { test, expect, mountForm } from '../helpers';


test.describe('handlers', () => {
  test.beforeEach(async ({ page }) => {
    await mountForm(page, '');
  });

  test.describe('getRadioValue', () => {
    test('returns value when checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { checked: true, value: 'test' } as HTMLInputElement;
        const value = __fto.getRadioValue(input);
        return value;
      });

      expect(value).toBe('test');
    });

    test('returns false when not checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { checked: false, value: 'test' } as HTMLInputElement;
        const value = __fto.getRadioValue(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getCheckboxValue', () => {
    test('returns value when checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { checked: true, value: 'yes' } as HTMLInputElement;
        const value = __fto.getCheckboxValue(input);
        return value;
      });

      expect(value).toBe('yes');
    });

    test('returns false when not checked', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { checked: false, value: 'yes' } as HTMLInputElement;
        const value = __fto.getCheckboxValue(input);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getFileValue', () => {
    test('returns false when form is null', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: 'file.txt' } as HTMLInputElement;
        const value = __fto.getFileValue(input, null);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when form is not an upload form', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: 'file.txt' } as HTMLInputElement;
        const form = { enctype: 'application/x-www-form-urlencoded' } as HTMLFormElement;
        const value = __fto.getFileValue(input, form);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns FileList when form is upload form and files exist', async ({ page }) => {
      const value = await page.evaluate(() => {
        const mockFileList = { length: 1 } as FileList;
        const input = {
          value: 'C:\\fakepath\\file.txt',
          files: mockFileList
        } as HTMLInputElement;
        const form = { enctype: 'multipart/form-data' } as HTMLFormElement;

        // Mock window.FileList
        const originalFileList = window.FileList;
        (window as unknown as { FileList: typeof FileList }).FileList = function() {} as unknown as typeof FileList;
        Object.defineProperty(input, 'files', {
          value: mockFileList,
          writable: true
        });
        // Make files instanceof FileList work
        Object.setPrototypeOf(mockFileList, (window as unknown as { FileList: { prototype: object } }).FileList.prototype);

        const result = __fto.getFileValue(input, form);
        // Object identity cannot cross the page boundary, so `toBe(mockFileList)` is evaluated in the page.
        const value = result === mockFileList;

        // Restore
        (window as unknown as { FileList: typeof FileList | undefined }).FileList = originalFileList;
        return value;
      });

      expect(value).toBe(true);
    });

    test('returns value string when form is upload form but FileList is not available', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: 'file.txt', files: null } as unknown as HTMLInputElement;
        const form = { enctype: 'multipart/form-data' } as HTMLFormElement;

        // Mock window.FileList to be undefined
        const originalFileList = window.FileList;
        (window as unknown as { FileList: undefined }).FileList = undefined;

        const result = __fto.getFileValue(input, form);
        const value = result;

        // Restore
        (window as unknown as { FileList: typeof FileList | undefined }).FileList = originalFileList;
        return value;
      });

      expect(value).toBe('file.txt');
    });

    test('returns false when form is upload form but value is empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: '', files: null } as unknown as HTMLInputElement;
        const form = { enctype: 'multipart/form-data' } as HTMLFormElement;

        // Mock window.FileList to be undefined
        const originalFileList = window.FileList;
        (window as unknown as { FileList: undefined }).FileList = undefined;

        const result = __fto.getFileValue(input, form);
        const value = result;

        // Restore
        (window as unknown as { FileList: typeof FileList | undefined }).FileList = originalFileList;
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getTextareaValue', () => {
    test('returns value when non-empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const textarea = { value: 'hello' } as HTMLTextAreaElement;
        const value = __fto.getTextareaValue(textarea);
        return value;
      });

      expect(value).toBe('hello');
    });

    test('returns false when empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const textarea = { value: '' } as HTMLTextAreaElement;
        const value = __fto.getTextareaValue(textarea);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getSelectSimpleValue', () => {
    test('returns value when selected', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = { value: 'option1' } as HTMLSelectElement;
        const value = __fto.getSelectSimpleValue(select);
        return value;
      });

      expect(value).toBe('option1');
    });

    // Requirement change (4.0.0): no fallback to the first option when the selected value is empty.
    test('returns false when no value selected even if the first option has a value', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          value: '',
          options: [{ value: 'first' }, { value: 'second' }]
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 2;
        const value = __fto.getSelectSimpleValue(select);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when no value and first option is empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          value: '',
          options: [{ value: '' }]
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 1;
        const value = __fto.getSelectSimpleValue(select);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when no options', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          value: '',
          options: []
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 0;
        const value = __fto.getSelectSimpleValue(select);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getSelectMultipleValue', () => {
    test('returns array of selected values', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          options: [
            { value: 'a', selected: true },
            { value: 'b', selected: false },
            { value: 'c', selected: true }
          ]
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 3;
        const value = __fto.getSelectMultipleValue(select, false);
        return value;
      });

      expect(value).toEqual(['a', 'c']);
    });

    test('returns empty array when includeEmptyValuedElements is true and nothing selected', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          options: [
            { value: 'a', selected: false },
            { value: 'b', selected: false }
          ]
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 2;
        const value = __fto.getSelectMultipleValue(select, true);
        return value;
      });

      expect(value).toEqual([]);
    });

    test('returns false when nothing selected and includeEmptyValuedElements is false', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {
          options: [
            { value: 'a', selected: false },
            { value: 'b', selected: false }
          ]
        } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 2;
        const value = __fto.getSelectMultipleValue(select, false);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when no options exist', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = { options: [] } as unknown as HTMLSelectElement;
        (select.options as unknown as { length: number }).length = 0;
        const value = __fto.getSelectMultipleValue(select, false);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when options is undefined', async ({ page }) => {
      const value = await page.evaluate(() => {
        const select = {} as HTMLSelectElement;
        const value = __fto.getSelectMultipleValue(select, false);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getSubmitButtonValue', () => {
    test('returns false when includeSubmitButton is false', async ({ page }) => {
      const value = await page.evaluate(() => {
        const button = { value: 'Submit' } as HTMLButtonElement;
        const value = __fto.getSubmitButtonValue(button, false);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns value when includeSubmitButton is true and value exists', async ({ page }) => {
      const value = await page.evaluate(() => {
        const button = { value: 'Submit', innerText: 'Click Me' } as HTMLButtonElement;
        const value = __fto.getSubmitButtonValue(button, true);
        return value;
      });

      expect(value).toBe('Submit');
    });

    test('returns innerText when includeSubmitButton is true and value is empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const button = { value: '', innerText: 'Click Me' } as HTMLButtonElement;
        const value = __fto.getSubmitButtonValue(button, true);
        return value;
      });

      expect(value).toBe('Click Me');
    });

    test('returns false when includeSubmitButton is true but both value and innerText are empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const button = { value: '', innerText: '' } as HTMLButtonElement;
        const value = __fto.getSubmitButtonValue(button, true);
        return value;
      });

      expect(value).toBe(false);
    });
  });

  test.describe('getInputValue', () => {
    test('returns value when non-empty', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: 'test' } as HTMLInputElement;
        const value = __fto.getInputValue(input, false);
        return value;
      });

      expect(value).toBe('test');
    });

    test('returns empty string when value is empty and includeEmptyValuedElements is true', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: '' } as HTMLInputElement;
        const value = __fto.getInputValue(input, true);
        return value;
      });

      expect(value).toBe('');
    });

    test('returns false when value is empty and includeEmptyValuedElements is false', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = { value: '' } as HTMLInputElement;
        const value = __fto.getInputValue(input, false);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when value is undefined', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = {} as HTMLInputElement;
        const value = __fto.getInputValue(input, false);
        return value;
      });

      expect(value).toBe(false);
    });

    test('returns false when value is undefined even with includeEmptyValuedElements true', async ({ page }) => {
      const value = await page.evaluate(() => {
        const input = {} as HTMLInputElement;
        const value = __fto.getInputValue(input, true);
        return value;
      });

      expect(value).toBe(false);
    });
  });
});
