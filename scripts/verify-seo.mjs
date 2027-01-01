// Reads the built site the way a search engine does. Run after a build: pnpm verify:seo
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const SITE = 'https://emushaf.net';
const NOT_LISTED = ['/settings/', '/sayfa/', '/404/', '/_not-found/'];
const problems = [];
const check = (ok, path, what) => ok || problems.push(`${path}: ${what}`);
const decode = (s) => s?.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');

const paths = readdirSync('out', { recursive: true }).map(String).filter((f) => f === 'index.html' || f.endsWith('/index.html')).map((f) => `/${f.slice(0, -10)}`);
const sitemap = readFileSync('out/sitemap.xml', 'utf8');
const listed = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace(SITE, '')));
const robots = readFileSync('out/robots.txt', 'utf8');
check(robots.includes(`Sitemap: ${SITE}/sitemap.xml`), '/robots.txt', 'sitemap missing');
for (const [, image] of sitemap.matchAll(/<image:loc>(.*?)<\/image:loc>/g)) check(existsSync(`out${image.replace(SITE, '')}`), '/sitemap.xml', `no such image ${image}`);

const seen = { title: new Map(), description: new Map() };
const links = new Map();
for (const path of paths) {
    const html = readFileSync(`out${path}index.html`, 'utf8');
    const meta = (key) => decode(html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1]);
    const body = html.replace(/<script[\s\S]*?<\/script>/g, '');
    links.set(path, [...body.matchAll(/<a [^>]*?href="(\/[^"#?]*)/g)].map((m) => m[1]));
    if (NOT_LISTED.includes(path)) {
        check(!listed.has(path), path, 'should not be in the sitemap');
        continue;
    }
    check(listed.has(path), path, 'not in the sitemap');
    check(!/noindex/.test(meta('robots') ?? ''), path, 'noindex');
    const title = decode(html.match(/<title>(.*?)<\/title>/)?.[1]) ?? '';
    const description = meta('description') ?? '';
    check(title.length >= 15 && title.length <= 75, path, `title is ${title.length} characters`);
    check(description.length >= 70 && description.length <= 175, path, `description is ${description.length} characters`);
    for (const [kind, text] of Object.entries({ title, description })) {
        check(!seen[kind].has(text), path, `same ${kind} as ${seen[kind].get(text)}`);
        seen[kind].set(text, path);
    }
    const canonical = html.match(/<link rel="canonical" href="(.*?)"/)?.[1];
    check(canonical?.replace(/\/$/, '') === (SITE + path).replace(/\/$/, ''), path, `canonical is ${canonical}`);
    check(meta('og:url')?.replace(/\/$/, '') === (SITE + path).replace(/\/$/, ''), path, `og:url is ${meta('og:url')}`);
    check(existsSync(`out${meta('og:image')?.replace(SITE, '')}`), path, `no share image ${meta('og:image')}`);
    check((body.match(/<h1[ >]/g) ?? []).length === 1, path, 'needs exactly one h1');
    check(!/<img (?![^>]*alt=")/.test(body), path, 'image without alt'); // empty is fine: decoration
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) {
        const data = JSON.parse(json);
        for (const item of data.itemListElement ?? []) check(existsSync(`out${item.item.replace(SITE, '')}index.html`), path, `breadcrumb to ${item.item}`);
    }
}
for (const path of listed) check(paths.includes(path || '/'), path, 'in the sitemap but not built');

// Every listed page must be reachable from the home page by links alone.
const depth = new Map([['/', 0]]);
for (const path of depth.keys()) {
    for (const to of links.get(path) ?? []) {
        check(links.has(to), path, `broken link to ${to}`);
        if (!depth.has(to) && links.has(to)) depth.set(to, depth.get(path) + 1);
    }
}
for (const path of listed) check(depth.has(path || '/'), path, 'no link leads here');

if (problems.length) {
    console.error(problems.slice(0, 40).join('\n'), `\n${problems.length} problems`);
    process.exit(1);
}
console.log(`${listed.size} pages: titles, descriptions, canonicals, share images, breadcrumbs and links OK; furthest is ${Math.max(...depth.values())} clicks from home`);
