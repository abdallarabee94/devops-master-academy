// Builds the website into web-build/. Usage: node scripts/build-web.mjs [/folder-name]
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), out = join(root, 'web-build');
const base = (process.argv[2] ?? process.env.BASE_URL ?? '').replace(/^\/?/, '/').replace(/\/+$/, '');
rmSync(out, { recursive: true, force: true });
const run = spawnSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', out], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, BASE_URL: base } });
if (run.status) process.exit(run.status);

const { expo } = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
cpSync(join(root, 'assets/web'), join(out, 'icons'), { recursive: true });
writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({
  name: expo.name, short_name: 'DevOps Academy', lang: 'ar', dir: 'rtl', start_url: base + '/', scope: base + '/', display: 'standalone',
  background_color: '#0F1B3D', theme_color: '#0F1B3D', description: 'رحلة تعلم من أساسيات IT لحد DevOps',
  icons: [192, 512].map((n) => ({ src: `${base}/icons/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })),
}));

let html = readFileSync(join(out, 'index.html'), 'utf8');
html = html.replace('<html lang="en">', '<html lang="ar" dir="rtl">').replace('</head>', [
  `<link rel="manifest" href="${base}/manifest.webmanifest">`, '<meta name="theme-color" content="#0F1B3D">', `<link rel="apple-touch-icon" href="${base}/icons/icon-192.png">`,
  '<meta name="robots" content="noindex">', `<script>if('serviceWorker'in navigator)addEventListener('load',function(){navigator.serviceWorker.register('${base}/sw.js')})</script>`,
].join('') + '</head>');
writeFileSync(join(out, 'index.html'), html);

const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (!f.endsWith('.map')) files.push(relative(out, p).split(sep).join('/')); else rmSync(p); } })(out);
const hash = createHash('sha256'); for (const f of files.sort()) hash.update(f).update(readFileSync(join(out, f)));
// Everything is kept on the device after the first visit, so the site opens with no internet.
const sw = readFileSync(join(root, 'scripts/sw.js'), 'utf8').replace('__BASE__', base).replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('[/*FILES*/]', JSON.stringify(files.filter((f) => f !== 'index.html')));
writeFileSync(join(out, 'sw.js'), sw);
copyFileSync(join(out, 'index.html'), join(out, '404.html')); // GitHub Pages shows this for an address like /lesson/it-01
writeFileSync(join(out, '.nojekyll'), '');
const mb = files.reduce((n, f) => n + statSync(join(out, f)).size, 0) / 1e6;
console.log(`web-build/ is ready: version ${expo.version}, ${files.length} files, ${mb.toFixed(1)} MB, opens at ${base || ''}/`);
