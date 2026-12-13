// Macht HTML zu reinem ASCII, ohne die Darstellung zu ändern. Grund: Safari/Quick Look lesen lokale Dateien
// ohne Zeichensatz-Angabe als Mac Roman → Umlaute werden zu Zeichensalat. ASCII ist in jedem Zeichensatz gleich.
//   <script>: Nicht-ASCII → \uXXXX   <style>: → \XXXXXX   übriges HTML: → &#xXXXX;
const js = s => s.replace(/[^\x00-\x7F]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
const css = s => Array.from(s, ch => (ch.codePointAt(0) < 128 ? ch : '\\' + ch.codePointAt(0).toString(16).padStart(6, '0'))).join('');
const html = s => Array.from(s, ch => (ch.codePointAt(0) < 128 ? ch : `&#x${ch.codePointAt(0).toString(16)};`)).join('');

export function asciify(text) {
  const parts = text.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/);
  const out = parts.map(p => (p.startsWith('<script') ? js(p) : p.startsWith('<style') ? css(p) : html(p))).join('');
  if (/[^\x00-\x7F]/.test(out)) throw new Error('asciify: Nicht-ASCII übrig');
  return out;
}
