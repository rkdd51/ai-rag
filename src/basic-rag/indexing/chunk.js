// Paragraphs shorter than this are merged into the next one. Very short chunks
// (headings, infobox fragments) produce vague vectors that match almost anything.
const MIN_CHUNK_CHARS = 200;

export function splitTextIntoChunks(text) {
  const paragraphs = text
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);

  const chunks = [];
  let buffer = "";

  for (const paragraph of paragraphs) {
    buffer = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
    if (buffer.length >= MIN_CHUNK_CHARS) {
      chunks.push(buffer);
      buffer = "";
    }
  }

  // A short leftover at the end joins the previous chunk instead of standing alone.
  if (buffer) {
    if (chunks.length > 0) chunks[chunks.length - 1] += `\n\n${buffer}`;
    else chunks.push(buffer);
  }

  return chunks;
}
