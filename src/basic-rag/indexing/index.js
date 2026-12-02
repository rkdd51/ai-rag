// Indexing phase: load docs -> chunk -> embed (dense + BM25) -> store in Qdrant.
// Run with: npm run index
import { readdir } from "node:fs/promises";
import { loadFile } from "./loadFile.js";
import { splitTextIntoChunks } from "./chunk.js";
import { embedDocuments } from "../embeddings.js";
import { bm25DocumentVectors } from "../bm25.js";
import {
  qdrant,
  COLLECTION,
  DOCS_DIR,
  VECTOR_SIZE,
  DENSE_VECTOR,
  SPARSE_VECTOR,
} from "../config.js";

// Start from an empty collection on every run, so chunks from an older run
// (different chunking, deleted docs) never linger and pollute search results.
async function recreateCollection() {
  const { exists } = await qdrant.collectionExists(COLLECTION);
  if (exists) await qdrant.deleteCollection(COLLECTION);

  await qdrant.createCollection(COLLECTION, {
    vectors: {
      [DENSE_VECTOR]: { size: VECTOR_SIZE, distance: "Cosine" },
    },
    sparse_vectors: {
      // "idf" makes Qdrant compute inverse document frequency across the
      // collection at query time, which completes the BM25 formula (see bm25.js).
      [SPARSE_VECTOR]: { modifier: "idf" },
    },
  });
}

await recreateCollection();

// Every .txt file in docs/ is indexed; the filename (without .txt) is the person's name.
const docNames = (await readdir(DOCS_DIR))
  .filter((file) => file.endsWith(".txt"))
  .map((file) => file.slice(0, -".txt".length));

// First collect every chunk from every doc. BM25 needs the average chunk length
// of the whole corpus, so sparse vectors can only be built once all chunks exist.
const chunks = [];

for (const name of docNames) {
  const text = await loadFile(new URL(`${name}.txt`, DOCS_DIR));
  splitTextIntoChunks(text).forEach((chunk, chunkIndex) => {
    // Prefix each chunk with its source so a paragraph like "He was born in..."
    // still carries who it is about. Only the indexed text gets the prefix;
    // the payload keeps the original chunk for the LLM prompt.
    chunks.push({ name, chunkIndex, text: chunk, indexText: `${name}: ${chunk}` });
  });
}

const indexTexts = chunks.map((chunk) => chunk.indexText);
const denseVectors = await embedDocuments(indexTexts);
const sparseVectors = bm25DocumentVectors(indexTexts);

// Qdrant stores "points": each has a unique id, its named vectors, and a payload.
const points = chunks.map(({ name, chunkIndex, text }, id) => ({
  id,
  vector: {
    [DENSE_VECTOR]: denseVectors[id],
    [SPARSE_VECTOR]: sparseVectors[id],
  },
  payload: { name, chunkIndex, text },
}));

for (const name of docNames) {
  const count = chunks.filter((chunk) => chunk.name === name).length;
  console.log(`Embedded ${name}: ${count} chunks`);
}

await qdrant.upsert(COLLECTION, { wait: true, points });
console.log(`Indexed ${points.length} chunks into "${COLLECTION}".`);
