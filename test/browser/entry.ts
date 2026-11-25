// Entry point of the test-only bundle (build/test/formToObject.test.js).
// Exposes the public function plus internals as the global `__fto` for browser specs.
import formToObject from '../../src/index';

export default formToObject;
export { FormToObject } from '../../src/FormToObject';
export * from '../../src/handlers';
export * from '../../src/dom';
export * from '../../src/utils';
