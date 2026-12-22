import next from 'eslint-config-next/core-web-vitals';

const config = [
  { ignores: ['.next/**', 'next-env.d.ts'] },
  ...next,
  {
    rules: {
      // Section labels such as "// Community" are part of the design.
      'react/jsx-no-comment-textnodes': 'off',
      // React shows plain quotes and apostrophes correctly.
      'react/no-unescaped-entities': 'off',
      // Advice for the React compiler, which this project does not use.
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
];

export default config;
