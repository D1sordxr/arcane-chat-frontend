import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { globalIgnores } from 'eslint/config'

const publicApiPatterns = [
  {
    regex: '^@/(shared|entities|features|widgets|pages)/[^/]+/.+',
    message: 'Import from slice Public API (index.ts) only.',
  },
]

export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    rules: {
      'no-restricted-imports': ['error', { patterns: publicApiPatterns }],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...publicApiPatterns,
            {
              regex: '^@/(entities|features|widgets|pages|app)(/|$)',
              message: 'shared layer cannot import from higher FSD layers.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...publicApiPatterns,
            {
              regex: '^@/(entities|features|widgets|pages|app)(/|$)',
              message: 'entities layer can only import from shared layer.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...publicApiPatterns,
            {
              regex: '^@/(features|widgets|pages|app)(/|$)',
              message: 'features layer can only import from shared and entities.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/widgets/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...publicApiPatterns,
            {
              regex: '^@/(widgets|pages|app)(/|$)',
              message: 'widgets layer can only import from shared, entities, and features.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...publicApiPatterns,
            {
              regex: '^@/(pages|app)(/|$)',
              message: 'pages layer can only import from shared, entities, features, and widgets.',
            },
          ],
        },
      ],
    },
  },
])
