// Runs after the build: tells the service worker which build it belongs to and which files that build needs offline.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const assets = readdirSync('out/_next/static', { recursive: true })
    .map((file) => `/_next/static/${String(file).replaceAll('\\', '/')}`)
    .filter((file) => /\.(js|css|woff2)$/.test(file))
    .sort();
const source = readFileSync('out/sw.js', 'utf8');
const stamped = source
    .replace("const BUILD = 'dev';", `const BUILD = ${JSON.stringify(readFileSync('.next/BUILD_ID', 'utf8').trim())};`)
    .replace('const ASSETS = [];', `const ASSETS = ${JSON.stringify(assets)};`);
if (!assets.length || stamped.includes("'dev'") || stamped.includes('ASSETS = [];')) throw new Error('sw.js was not stamped');
writeFileSync('out/sw.js', stamped);
console.log(`sw.js stamped with ${assets.length} files`);
