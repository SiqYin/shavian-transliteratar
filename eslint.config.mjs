// Flat config for ESLint 9. No external globals package on purpose: the
// browser + Node globals used by this repo are listed explicitly.
const sharedGlobals = {
  window: "readonly", document: "readonly", navigator: "readonly", location: "readonly",
  localStorage: "readonly", console: "readonly", setTimeout: "readonly", clearTimeout: "readonly",
  fetch: "readonly", AbortController: "readonly", Response: "readonly", caches: "readonly",
  self: "readonly", module: "writable", require: "readonly", __dirname: "readonly",
  process: "readonly", globalThis: "readonly", global: "readonly", Map: "readonly", Set: "readonly",
  SHAVIAN_TABLES: "readonly", SHAVIAN_DATA: "readonly", SHAVIAN_LTS: "readonly", SHAVIAN_REVERSE: "readonly"
};

export default [
  {
    files: ["web/**/*.js", "tools/**/*.js", "tests/**/*.js", "electron-main.js", "sw.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: sharedGlobals
    },
    rules: {
      "no-unused-vars": ["error", { args: "none", caughtErrors: "none" }],
      "no-undef": "error",
      "no-redeclare": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "no-constant-condition": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }]
    }
  }
];
