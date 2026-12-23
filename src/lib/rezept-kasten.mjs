// Teilt den fertigen HTML-Text eines Rezeptartikels an der Stelle, an der der
// Kochbuch-Kasten (BookPromo) stehen soll: direkt NACH der Zutatenliste, also
// vor der naechsten H2 (meist "Zubereitung" / "Instructions").
//
// Warum (22.12.2026): Der Kasten stand ganz oben vor dem ersten Satz. Wer ueber
// Pinterest kommt, scrollt sofort zu den Zutaten und sah ihn nicht mehr.
//
// Seit 23.12.2026 auch fuer Artikel mit "kochbuch: true" im Frontmatter. Sie haben
// keine Zutatenliste, dort greift die Teilung vor der mittleren H2.
//
// Rueckgabe [davor, danach]. Ohne Zutaten-Ueberschrift wird vor der mittleren
// H2 geteilt. Ohne jede H2 kommt null zurueck, dann bleibt der Kasten oben.
const ZUTATEN = /<h2\b[^>]*\bid="(?:zutaten|ingredients)(?:-[^"]*)?"[^>]*>/i;

export function teileFuerKasten(html) {
  const text = String(html ?? '');
  const start = ZUTATEN.exec(text);
  if (start) {
    const ab = start.index + start[0].length;
    const naechste = text.slice(ab).search(/<h2\b/i);
    if (naechste >= 0) return [text.slice(0, ab + naechste), text.slice(ab + naechste)];
  }
  const alle = [...text.matchAll(/<h2\b/gi)].map((m) => m.index);
  if (!alle.length) return null;
  const mitte = alle[Math.floor(alle.length / 2)];
  return [text.slice(0, mitte), text.slice(mitte)];
}
