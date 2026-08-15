const expoConfig = require('eslint-config-expo/flat');

/** توابع Node المتاحة في السكربتات وملفات الإعداد */
const nodeGlobals = {
  require: 'readonly',
  module: 'writable',
  process: 'readonly',
  console: 'readonly',
  __dirname: 'readonly',
  __filename: 'readonly',
  Buffer: 'readonly',
};

/** توابع jest المتاحة في ملفات الاختبار وتهيئتها */
const jestGlobals = {
  jest: 'readonly',
  describe: 'readonly',
  it: 'readonly',
  test: 'readonly',
  expect: 'readonly',
  beforeEach: 'readonly',
  afterEach: 'readonly',
  beforeAll: 'readonly',
  afterAll: 'readonly',
};

module.exports = [
  ...expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'node_modules/*', 'scripts/.cache-*'],
  },
  {
    files: ['scripts/**/*.{js,mjs}', '*.config.js', 'jest.setup.js'],
    languageOptions: { globals: nodeGlobals },
  },
  {
    files: ['jest.setup.js', '**/__tests__/**/*.{ts,tsx,js}', '**/*.test.{ts,tsx,js}'],
    languageOptions: { globals: { ...nodeGlobals, ...jestGlobals } },
  },
  {
    // عامل الخدمة يعمل في سياق ServiceWorkerGlobalScope لا في الصفحة،
    // و __PRECACHE_ASSETS__ موضع حقن يستبدله سكربت ما بعد البناء
    files: ['public/sw.js'],
    languageOptions: {
      globals: {
        self: 'readonly',
        caches: 'readonly',
        fetch: 'readonly',
        Request: 'readonly',
        Response: 'readonly',
        URL: 'readonly',
        Promise: 'readonly',
        __PRECACHE_ASSETS__: 'readonly',
      },
    },
  },
];
