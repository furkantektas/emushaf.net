import next from 'eslint-config-next/core-web-vitals';

const config = [
    { ignores: ['.next/**', 'out/**', 'public/**', 'next-env.d.ts'] },
    ...next,
    { settings: { react: { version: '19.2' } }, rules: { 'react/no-unescaped-entities': 'off' } },
];

export default config;
