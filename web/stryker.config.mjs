// Mutation testing (bonus): mutates the PURE logic and checks the Vitest suite kills the mutants.
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  vitest: { configFile: "vitest.config.mts" },
  mutate: ["src/lib/analysis/**/*.ts", "src/lib/snapshot/**/*.ts", "src/lib/auth/policy.ts"],
  reporters: ["clear-text", "progress", "html", "json"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  coverageAnalysis: "perTest",
  thresholds: { high: 85, low: 70, break: 70 },
  tempDirName: ".stryker-tmp",
  concurrency: 4,
};

export default config;
