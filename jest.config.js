/** Jest config: pure ESM, no transpilation needed on Node 20+. */
export default {
  testEnvironment: 'node',
  transform: {},
  setupFiles: ['<rootDir>/test/setup-env.js'],
};
