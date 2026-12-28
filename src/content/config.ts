import { defineCollection, z } from 'astro:content';

// Ein Blog-Artikel. Deutsche Artikel liegen in blog/de/, englische in blog/en/.
// Beide Sprachversionen teilen denselben `translationKey`, damit der
// Sprachumschalter das jeweilige Gegenstück findet.
const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(), // Meta-Description für Google (150-160 Zeichen)
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    heroImage: z.string().optional(),
    heroImageAlt: z.string().optional(),
    // Sichtbare Zeile unter dem Titelbild, z. B. "KI-generiertes Bild" (22.12.2026)
    heroImageCaption: z.string().optional(),
    category: z.enum(['Geschichte', 'Mythologie', 'Runen & Symbole', 'Alltag & Kultur', 'Krieger & Schlachten', 'Rezepte', 'Musik']),
    tags: z.array(z.string()).default([]),
    author: z.string().default('Die Nordweg-Redaktion'),
    // Verbindet DE- und EN-Version desselben Artikels
    translationKey: z.string(),
    // Verknüpfter Artist (Backlink-Ziel + Musik-Embed). Details in src/data/artists.ts
    artistKey: z.enum(['domsgard', 'eldruna']).optional(),
    trackTitle: z.string().optional(), // optionale Beschriftung ("Stimmung: episch")
    // Kochbuch-Kasten zusaetzlich im Artikel zeigen, vor der mittleren H2 (23.12.2026).
    // Nur fuer Artikel mit Essensbezug und mindestens einer H2. Rezepte haben den
    // Kasten immer, dort nicht noetig.
    kochbuch: z.boolean().default(false),
    draft: z.boolean().default(false),
    readingTime: z.number().optional(),
    // Zeiten und Ergiebigkeit eines Rezepts, als ISO-8601-Dauer (PT35M, PT2H20M).
    // Ergaenzt am 28.12.2026: Diese Werte standen bisher AUSSCHLIESSLICH im
    // Recipe-JSON-LD im Artikeltext und waren fuer Leser nirgends zu sehen.
    // Google verlangt aber, dass markierte Daten auf der Seite sichtbar sind.
    // Jetzt stehen sie hier und werden von RecipeFacts.astro ausgegeben.
    recipe: z
      .object({
        prepTime: z.string().optional(),
        cookTime: z.string().optional(),
        totalTime: z.string().optional(),
        yield: z.string().optional(),
      })
      .optional(),
  }),
});

export const collections = { blog };
