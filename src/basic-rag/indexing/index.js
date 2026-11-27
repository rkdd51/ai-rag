// Indexing phase: load docs -> chunk -> embed -> store in Qdrant.
// Run with: npm run index
import { readdir } from "node:fs/promises";
import { loadFile } from "./loadFile.js";
import { splitTextIntoChunks } from "./chunk.js";
import { embedDocuments } from "../embeddings.js";
import { qdrant, COLLECTION, DOCS_DIR, VECTOR_SIZE } from "../config.js";

// Start from an empty collection on every run, so chunks from an older run
// (different chunking, deleted docs) never linger and pollute search results.
async function recreateCollection() {
  const { exists } = await qdrant.collectionExists(COLLECTION);
  if (exists) await qdrant.deleteCollection(COLLECTION);

  await qdrant.createCollection(COLLECTION, {
    vectors: { size: VECTOR_SIZE, distance: "Cosine" },
  });
}

await recreateCollection();

// Every .txt file in docs/ is indexed; the filename (without .txt) is the person's name.
const docNames = (await readdir(DOCS_DIR))
  .filter((file) => file.endsWith(".txt"))
  .map((file) => file.slice(0, -".txt".length));

// Qdrant stores "points": each has a unique id, a vector, and a payload.
const points = [];

for (const name of docNames) {
  const text = await loadFile(new URL(`${name}.txt`, DOCS_DIR));
  const chunks = splitTextIntoChunks(text);

  // Prefix each chunk with its source so a paragraph like "He was born in..."
  // still carries who it is about. Only the embedded text gets the prefix;
  // the payload keeps the original chunk for the LLM prompt.
  const vectors = await embedDocuments(
    chunks.map((chunk) => `${name}: ${chunk}`),
  );

  chunks.forEach((chunk, chunkIndex) => {
    points.push({
      id: points.length,
      vector: vectors[chunkIndex],
      payload: { name, chunkIndex, text: chunk },
    });
  });

  console.log(`Embedded ${name}: ${chunks.length} chunks`);
}

await qdrant.upsert(COLLECTION, { wait: true, points });
console.log(`Indexed ${points.length} chunks into "${COLLECTION}".`);
