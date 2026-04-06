module.exports = {
  env: {
    node: true,
    es2021: true,
  },
  settings: {
    node: {
      version: '>=18.0.0',
    },
  },
  extends: ['eslint:recommended', 'plugin:node/recommended', 'prettier'],
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  rules: {
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
};
