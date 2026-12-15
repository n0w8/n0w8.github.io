// Erzeugt aus jedem Bild in public/images/ verkleinerte WebP-Fassungen
// (480/640/800/1200 px breit, nie groesser als das Original) nach public/_img/
// und schreibt public/_img/manifest.json mit Originalgroesse und Varianten.
//
// Warum (15.12.2026): Die Titelbilder waren bis 839 KB grosse JPGs in voller
// Breite, auch auf dem Handy. Mobil lag der LCP bei ca. 11 s (PageSpeed).
// Die Seiten bauen daraus jetzt <picture> mit srcset (src/lib/img.mjs in den
// Komponenten, src/lib/rehype-media.mjs fuer Bilder im Artikeltext).
//
// Laeuft automatisch vor jedem "npm run build" (prebuild). Bereits erzeugte
// Varianten werden nur neu gebaut, wenn das Original neuer ist. public/_img/
// ist in .gitignore - es wird bei jedem Build (auch in GitHub Actions) erzeugt.
// Fehlt ein Bild im Manifest, fallen alle Seiten still auf das Original zurueck.
import { readdir, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';

const SRC = path.resolve('public/images');
const OUT = path.resolve('public/_img');
const WIDTHS = [480, 640, 800, 1200];
const QUALITY = 72;

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(jpe?g|png|webp)$/i.test(e.name)) out.push(p);
  }
  return out;
}

async function mtime(p) {
  try { return (await stat(p)).mtimeMs; } catch { return 0; }
}

const start = Date.now();
const files = await walk(SRC);
const manifest = {};
let built = 0;

async function work(file) {
  const rel = path.relative(SRC, file).split(path.sep).join('/');
  const key = '/images/' + rel;
  const base = rel.replace(/\.[^.]+$/, '');
  try {
    const meta = await sharp(file).metadata();
    const w = meta.width, h = meta.height;
    if (!w || !h) return;
    const srcTime = await mtime(file);
    const widths = WIDTHS.filter((x) => x < w);
    // Original-Breite als groesste Stufe, wenn es hoechstens 1200 breit ist
    if (w <= 1200 && !widths.includes(w)) widths.push(w);
    const variants = [];
    for (const vw of widths) {
      const outRel = `${base}-${vw}.webp`;
      const outPath = path.join(OUT, outRel);
      if ((await mtime(outPath)) < srcTime) {
        await mkdir(path.dirname(outPath), { recursive: true });
        await sharp(file)
          .resize({ width: vw, withoutEnlargement: true })
          .webp({ quality: QUALITY, effort: 4 })
          .toFile(outPath);
        built++;
      }
      variants.push([vw, '/_img/' + outRel]);
    }
    manifest[key] = { w, h, v: variants };
  } catch (err) {
    console.warn('[optimize-images] uebersprungen:', key, String(err?.message || err));
  }
}

// Parallel, aber begrenzt (sharp nutzt selbst mehrere Threads)
const queue = [...files];
const n = Math.max(2, Math.min(8, os.cpus().length));
await Promise.all(Array.from({ length: n }, async () => {
  while (queue.length) await work(queue.shift());
}));

await mkdir(OUT, { recursive: true });
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(sorted));
console.log(`[optimize-images] ${files.length} Bilder, ${built} Varianten neu erzeugt, ${((Date.now() - start) / 1000).toFixed(1)} s`);
