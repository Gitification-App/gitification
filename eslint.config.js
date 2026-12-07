import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: ['src-tauri/target/**', 'src-tauri/gen/**'],
  rules: {
    'no-console': 'off',
    // The lint preset should not set the workspace's installation policy.
    'pnpm/yaml-enforce-settings': 'off',
    'ts/consistent-type-definitions': ['error', 'type'],
    'style/arrow-parens': ['error', 'always'],
    'curly': ['error', 'all'],
    'brace-style': ['error', 'stroustrup', { allowSingleLine: false }],
  },
})
