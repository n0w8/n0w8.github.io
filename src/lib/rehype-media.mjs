// rehype-Plugin fuer den Artikeltext (Markdown/MDX), eingebunden in astro.config.mjs.
//
// 1) Bilder aus /images/ -> <picture> mit WebP-srcset, width/height (kein
//    Nachrutschen), loading="lazy". Das Original bleibt im <img src>.
// 2) YouTube-iframes -> Knopf "Video laden" (Fassade). Erst der Klick setzt das
//    iframe ein (Handler in src/scripts/motion.js). Vorher lud jeder Artikel
//    ca. 1 MB YouTube-Code sofort und schickte Daten an Google ohne Zutun.
//
// Seit 15.12.2026. Fehlt das Bild-Manifest, bleiben Bilder unveraendert.
import { responsive } from './img.mjs';

const PROSE_SIZES = '(max-width: 760px) calc(100vw - 3rem), 720px';

function walk(node, parent, fn) {
  if (node.children) {
    // Rueckwaerts, damit ersetzte Knoten die Zaehlung nicht stoeren
    for (let i = node.children.length - 1; i >= 0; i--) walk(node.children[i], node, fn);
  }
  if (parent) fn(node, parent);
}

function text(value) {
  return { type: 'text', value };
}
function el(tagName, properties, children = []) {
  return { type: 'element', tagName, properties, children };
}

function ytId(src) {
  const m = /youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{6,})/.exec(src || '');
  return m ? m[1] : null;
}

function esc(v) {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function decodeEntities(v) {
  return String(v).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
function hinweisText(en) {
  return en
    ? 'Play video (YouTube). Only then is data sent to YouTube.'
    : 'Video abspielen (YouTube). Erst dann gehen Daten an YouTube.';
}
const YT_ALLOW = 'accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture';
function ytEmbed(id) {
  return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
}
function facadeHtml(id, titel, en) {
  return `<div class="embed-facade embed-facade--yt"><button type="button" class="embed-facade-btn" data-embed-src="${esc(ytEmbed(id))}" data-embed-title="${esc(titel)}" data-embed-allow="${YT_ALLOW}">`
    + `<span class="embed-facade-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>`
    + `<span class="embed-facade-text"><span class="embed-facade-title">${esc(titel)}</span><span class="embed-facade-hint">${esc(hinweisText(en))}</span></span>`
    + `</button></div>`;
}

export default function rehypeMedia() {
  return (tree, file) => {
    const pfad = String(file?.path || file?.history?.[0] || '').replace(/\\/g, '/');
    const en = /\/blog\/en\//.test(pfad);

    walk(tree, null, (node, parent) => {
      // Rohes HTML im Markdown (so stehen die YouTube-iframes in den Artikeln)
      // kommt bei Astro als "raw"-Knoten an, nicht als Element.
      if (node.type === 'raw' && /<iframe/i.test(node.value)) {
        node.value = node.value.replace(/<iframe\b[^>]*>\s*<\/iframe>/gi, (tag) => {
          const src = (/\ssrc=["']([^"']+)["']/i.exec(tag) || [])[1];
          const id = ytId(src);
          if (!id) return tag;
          const titel = (/\stitle=["']([^"']*)["']/i.exec(tag) || [])[1] || 'YouTube';
          return facadeHtml(id, decodeEntities(titel), en);
        });
        return;
      }
      if (node.type !== 'element') return;
      const idx = parent.children.indexOf(node);
      if (idx < 0) return;

      // --- Bilder ---
      if (node.tagName === 'img') {
        const p = node.properties || {};
        const src = typeof p.src === 'string' ? p.src : '';
        if (parent.tagName === 'picture') return;
        if (!p.loading) p.loading = 'lazy';
        if (!p.decoding) p.decoding = 'async';
        const r = responsive(src);
        if (!r) return;
        if (p.width == null && p.height == null) { p.width = r.w; p.height = r.h; }
        node.properties = p;
        parent.children[idx] = el('picture', {}, [
          el('source', { type: 'image/webp', srcSet: r.srcset, sizes: PROSE_SIZES }),
          node,
        ]);
        return;
      }

      // --- YouTube ---
      if (node.tagName === 'iframe') {
        const p = node.properties || {};
        const id = ytId(String(p.src || ''));
        if (!id) return;
        const titel = String(p.title || 'YouTube');
        const embed = ytEmbed(id);
        const hinweis = hinweisText(en);
        parent.children[idx] = el('div', { className: ['embed-facade', 'embed-facade--yt'] }, [
          el('button', {
            type: 'button',
            className: ['embed-facade-btn'],
            dataEmbedSrc: embed,
            dataEmbedTitle: titel,
            dataEmbedAllow: YT_ALLOW,
          }, [
            el('span', { className: ['embed-facade-play'], ariaHidden: 'true' }, [
              el('svg', { viewBox: '0 0 24 24', width: '22', height: '22' }, [
                el('path', { d: 'M8 5v14l11-7z', fill: 'currentColor' }),
              ]),
            ]),
            el('span', { className: ['embed-facade-text'] }, [
              el('span', { className: ['embed-facade-title'] }, [text(titel)]),
              el('span', { className: ['embed-facade-hint'] }, [text(hinweis)]),
            ]),
          ]),
        ]);
      }
    });
  };
}
