import { test, expect, openPage, convert } from './helpers';

// In a document served as application/xhtml+xml, nodeName is lowercase ("input", not "INPUT").
test.describe('XHTML document', () => {
  test.beforeEach(async ({ page }) => {
    await openPage(page, '/browser/xhtml-form.xhtml');
  });

  test('the page is an XML document with lowercase node names', async ({ page }) => {
    const info = await page.evaluate(() => ({
      contentType: document.contentType,
      nodeName: document.querySelector('input')!.nodeName,
    }));

    expect(info).toEqual({ contentType: 'application/xhtml+xml', nodeName: 'input' });
  });

  test('converts radios, checkboxes, textarea, selects and buttons like in an HTML document', async ({ page }) => {
    expect(await convert(page, '#f')).toEqual({
      r: '2',
      // Requirement change (4.0.0): the unchecked checkbox `c` is reported as false.
      c: false,
      t: 'text',
      one: 'b',
      s: ['1', '2'],
    });
  });

  test('type guards recognise the elements', async ({ page }) => {
    const guards = await page.evaluate(() => {
      const $form = document.getElementById('f') as HTMLFormElement;
      const field = (selector: string) => $form.querySelector(selector) as HTMLInputElement;
      return {
        radio: __fto.isRadio(field('[name="r"]')),
        checkbox: __fto.isCheckbox(field('[name="c"]')),
        textarea: __fto.isTextarea(field('[name="t"]')),
        selectSimple: __fto.isSelectSimple(field('[name="one"]')),
        selectMultiple: __fto.isSelectMultiple(field('[name="s"]')),
        submit: __fto.isSubmitButton(field('[name="sub"]')),
        nonSubmitButton: __fto.isNonSubmitButton(field('[name="btn"]')),
      };
    });

    expect(guards).toEqual({
      radio: true,
      checkbox: true,
      textarea: true,
      selectSimple: true,
      selectMultiple: true,
      submit: true,
      nonSubmitButton: true,
    });
  });
});
