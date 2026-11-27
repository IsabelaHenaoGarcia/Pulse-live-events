// Configuración ESLint 9 para revisar TypeScript y JSX del frontend.
import tsParser from '@typescript-eslint/parser';

export default [
  // Omite archivos generados y dependencias instaladas.
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    // Aplica el analizador de TypeScript a los componentes y módulos React.
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module', ecmaVersion: 'latest', ecmaFeatures: { jsx: true } },
    },
    // Señala variables sin uso y deja los logs visibles durante el desarrollo.
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }], 'no-console': 'warn' },
  },
];
