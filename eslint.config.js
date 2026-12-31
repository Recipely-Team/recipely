// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const { default: sharedKernel } = require('@shared-kernel/eslint-plugin');
const oneDeclarationPerFile = require('./eslint-rules/one-declaration-per-file');
const noFoldingView = require('./eslint-rules/no-folding-view');

// Expo inlines EXPO_PUBLIC_* variables only when read with a dot (`process.env.EXPO_PUBLIC_X`); a
// bracket read compiles and ships undefined. They are declared in src/types/process-env.d.ts, so the dot form type-checks.
const EXPO_PUBLIC_BRACKET_READ = {
  selector:
    "MemberExpression[computed=true][object.type='MemberExpression'][object.object.name='process'][object.property.name='env'][property.value=/^EXPO_PUBLIC_/]",
  message: 'Read EXPO_PUBLIC_* with a dot (process.env.EXPO_PUBLIC_X): Expo does not inline bracket reads.',
};

/** The verbs a boolean we name ourselves starts with. */
const BOOLEAN_PREFIXES = ['is', 'has', 'have', 'can', 'should', 'did', 'does', 'do', 'will', 'was', 'were', 'had', 'are', 'needs', 'allows', 'shows'];

const VECTOR_ICONS_ROOT = {
  name: '@expo/vector-icons',
  message: "Import the family's own path, e.g. '@expo/vector-icons/Ionicons' — the root index bundles every icon font.",
};

// The assistant sees and presses what the user can: a Pressable from
// react-native is invisible to it. The app's own wrapper is the same component.
const NATIVE_PRESSABLE = {
  name: 'react-native',
  importNames: ['Pressable'],
  message: "Import Pressable from '@presentation/base/widgets/buttons/pressable' so the assistant can see and press it.",
};

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'public/**', 'eslint-rules/**'],
  },
  {
    // Repo standard (CLAUDE.md §Mandatory coding standards #1): one top-level
    // class / interface / type alias / enum per file.
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {
      recipely: {
        rules: { 'one-declaration-per-file': oneDeclarationPerFile, 'no-folding-view': noFoldingView },
      },
    },
    rules: {
      'recipely/one-declaration-per-file': 'error',
      'recipely/no-folding-view': 'error',
    },
  },
  {
    files: ['*.ts'],
    rules: { 'no-restricted-syntax': ['error', EXPO_PUBLIC_BRACKET_READ] },
  },
  {
    // An assistant action's failure reason is a vocabulary the model reads and
    // the app branches on (AssistantActionError / DiaryArgError); spelled as a
    // string at a call site, a typo was a silently different reason. Tests may
    // still assert the wire value.
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/__fixtures__/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        EXPO_PUBLIC_BRACKET_READ,
        {
          selector: "Property[key.name='error'] > Literal[value=/^[a-z]+(_[a-z]+)*$/]",
          message: 'Use AssistantActionError.* (or the feature vocabulary) instead of a string literal for an error reason.',
        },
      ],
    },
  },
  {
    // What every app shares comes from shared-kernel: no second copy of its characters, types or failure codes.
    // Something a second app could use is added there, not here. `strict` adds one class per file and 300 lines of code.
    ...sharedKernel.configs.strict,
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/__fixtures__/**', '**/__mocks__/**', 'src/presentation/i18n/locales/**'],
  },
  {
    // Rule 5: a number in code is a named value. Literals live only where values
    // are DEFINED — theme tokens, constants modules, a page's model/, and files
    // that are themselves a named table (*-metrics, *-sizes, *-geometry,
    // *-limits, *-constants, *-defaults, *-animation). Everywhere else reads
    // Numbers of shared-kernel (zero / one / two / three / minusOne / hundred) or a name.
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: [
      '**/__tests__/**',
      '**/__fixtures__/**',
      '**/__mocks__/**',
      'src/presentation/i18n/locales/**',
      'src/presentation/base/theme/**',
      'src/core/constants/**',
      'src/infrastructure/constants/**',
      'src/presentation/base/constants/**',
      '**/model/**',
      '**/*-metrics.ts',
      '**/*-sizes.ts',
      '**/*-geometry.ts',
      '**/*-limits.ts',
      '**/*-constants.ts',
      '**/*-defaults.ts',
      '**/*-animation.ts',
    ],
    rules: {
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: [],
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
        },
      ],
    },
  },
  {
    // Icon fonts are bundled per family IMPORTED, not per glyph used: the root
    // `@expo/vector-icons` index pulls in every family, so importing Ionicons
    // from it shipped all 19 fonts (4.1 MB in the iOS build; 0.4 MB are used).
    // Import the family from its own path: `@expo/vector-icons/Ionicons`.
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'no-restricted-imports': ['error', { paths: [VECTOR_ICONS_ROOT] }],
    },
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/__mocks__/**', 'src/presentation/base/test-support/**'],
    rules: {
      'no-restricted-imports': ['error', { paths: [VECTOR_ICONS_ROOT, NATIVE_PRESSABLE] }],
    },
  },
  {
    // The language is state. A component, hook or text helper that reads it
    // from the global `t()` during render is cached by the React Compiler on
    // its other inputs and keeps the old language after a switch. Components
    // and hooks read `useTranslations()`; helpers take the catalogue as their
    // first parameter. Only code that runs at event time — toasts, alerts, the
    // alarm notifications, the class error boundary — reads the global.
    files: ['src/presentation/**/*.ts', 'src/presentation/**/*.tsx'],
    ignores: [
      '**/__tests__/**',
      '**/__mocks__/**',
      'src/presentation/base/test-support/**',
      'src/presentation/i18n/**',
      'src/presentation/base/feedback/show-toast.ts',
      'src/presentation/base/feedback/photo-pick-feedback.ts',
      'src/presentation/base/hooks/recipes/owner-status-toast.ts',
      'src/presentation/base/timers/timer-controls.ts',
      'src/presentation/base/utils/ask-pick-source.ts',
      'src/presentation/base/widgets/feedback/app-error-boundary.tsx',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            VECTOR_ICONS_ROOT,
            NATIVE_PRESSABLE,
            ...['@presentation/i18n', '@presentation/i18n/i18n'].map((name) => ({
              name,
              importNames: ['t'],
              message: 'Read text with useTranslations() in a component or hook, or take the catalogue as a parameter in a helper.',
            })),
          ],
        },
      ],
    },
  },
  {
    // Type-aware rules for app code. A boolean we name ourselves (a variable or
    // a parameter) reads as a question: isLoading, hasMore, canSave,
    // shouldReduceMotion, wasSent. Props and fields keep the names of the API
    // they mirror (React Native's `visible`, `disabled`; the backend's
    // `likedByMe`), so destructured names and properties are left alone, as are
    // SCREAMING_CASE constants.
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    ignores: ['**/__tests__/**', '**/__fixtures__/**', '**/__mocks__/**', 'src/presentation/base/test-support/**'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    rules: {
      // A promise nobody awaits or voids is a failure nobody hears about.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      // require-await stays off on purpose: an `async` handler with no await still turns a throw into a
      // rejection the caller's catch sees (the assistant registry relies on that).
      // A switch over a union handles every member, so a new one is a compile-time question.
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      // App code handles the missing case instead of asserting it away (tests may assert).
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      // `if (x === null) x = …` stays allowed: it reads as the explicit null sentinel it is.
      '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignoreIfStatements: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'variable', types: ['boolean'], format: ['PascalCase'], prefix: BOOLEAN_PREFIXES },
        { selector: 'parameter', types: ['boolean'], format: ['PascalCase'], prefix: BOOLEAN_PREFIXES },
        { selector: 'variable', modifiers: ['destructured'], types: ['boolean'], format: null },
        { selector: 'parameter', modifiers: ['destructured'], types: ['boolean'], format: null },
        { selector: 'variable', types: ['boolean'], format: null, filter: { regex: '^[A-Z0-9_]+$', match: true } },
      ],
    },
  },
  {
    // The React Compiler's rules (`refs`, `immutability`, `set-state-in-effect`,
    // `preserve-manual-memoization`, `purity`, `globals`, …) are ON everywhere in
    // src/: the compiler skips any component they would flag, so a finding is a
    // component left unoptimised. Tests are the exception below — a harness that
    // counts renders or captures `rerender` writes outside the component on purpose.
    files: ['**/__tests__/**', '**/*.test.ts', '**/*.test.tsx'],
    rules: {
      'react-hooks/globals': 'off',
      // A render-count probe increments a counter from inside a component on purpose.
      'react-hooks/immutability': 'off',
    },
  },
  {
    // Test scaffolding (local stub configs, harness option interfaces) is not
    // part of the layered architecture; declaration files carry no runtime code.
    files: [
      '**/__tests__/**',
      '**/*.test.ts',
      '**/*.test.tsx',
      '**/*.spec.ts',
      '**/*.spec.tsx',
      '**/*.d.ts',
    ],
    rules: {
      'recipely/one-declaration-per-file': 'off',
      'recipely/no-folding-view': 'off',
    },
  },
]);
