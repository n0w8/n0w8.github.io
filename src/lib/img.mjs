// Liest das von scripts/optimize-images.mjs erzeugte Manifest und liefert
// srcset-Angaben fuer ein Bild aus public/images/. Fehlt das Manifest (z. B.
// im Dev-Server ohne vorherigen Build) oder das Bild darin, kommt null zurueck
// und die Seite nutzt einfach das Original - nichts geht kaputt.
import { readFileSync } from 'node:fs';
import path from 'node:path';

let cache;
function manifest() {
  if (cache !== undefined) return cache;
  try {
    cache = JSON.parse(readFileSync(path.resolve('public/_img/manifest.json'), 'utf8'));
  } catch {
    cache = null;
  }
  return cache;
}

/**
 * @param {string | undefined} src  z. B. "/images/odin.jpg"
 * @returns {{ w: number, h: number, srcset: string, smallest: string } | null}
 */
export function responsive(src) {
  if (!src || !src.startsWith('/images/')) return null;
  const m = manifest();
  const e = m && m[src];
  if (!e || !e.v?.length) return null;
  return {
    w: e.w,
    h: e.h,
    srcset: e.v.map(([w, p]) => `${p} ${w}w`).join(', '),
    smallest: e.v[0][1],
  };
}

/**
 * srcset der Miniaturen (nur Buchcover, siehe MINI in optimize-images.mjs).
 * Ohne Manifest null, dann zeigt die Seite das Original in fester Groesse.
 * @param {string | undefined} src
 * @returns {string | null}
 */
export function miniatur(src) {
  const m = manifest();
  const e = src && m ? m[src] : null;
  return e?.s?.length ? e.s.map(([w, p]) => `${p} ${w}w`).join(', ') : null;
}
