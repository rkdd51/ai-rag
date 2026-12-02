// Query phase: search Qdrant (dense, BM25 or hybrid) -> answer from the retrieved chunks.
// Run with:
//   npm run query -- "When was Elon born?"                 (hybrid, the default)
//   npm run query -- --mode=dense "When was Elon born?"
//   npm run query -- --mode=bm25 "When was Elon born?"
import { embedQuery } from "../embeddings.js";
import { bm25QueryVector } from "../bm25.js";
import { qdrant, COLLECTION, DENSE_VECTOR, SPARSE_VECTOR } from "../config.js";
import { generateAnswer } from "./generateAnswer.js";

const TOP_K = 2;

// Each retriever's candidate pool in hybrid mode. Bigger than TOP_K so fusion
// can promote a chunk that is, say, 4th for dense but 1st for BM25.
const PREFETCH_LIMIT = 10;

// Cosine similarity cut-off for dense results. BM25 and RRF scores are on
// different scales, so this threshold only ever applies to the dense vector.
const DENSE_SCORE_THRESHOLD = 0.6;

const MODES = ["hybrid", "dense", "bm25"];

const args = process.argv.slice(2);
const modeArg = args.find((arg) => arg.startsWith("--mode="));
const mode = modeArg ? modeArg.slice("--mode=".length) : "hybrid";
if (!MODES.includes(mode)) {
  throw new Error(`Unknown mode "${mode}". Use one of: ${MODES.join(", ")}`);
}
const query =
  args.filter((arg) => !arg.startsWith("--")).join(" ") || "When was Elon born?";

// Dense search: nearest neighbours of the query embedding (matches meaning).
async function denseSearch(limit) {
  return {
    query: await embedQuery(query),
    using: DENSE_VECTOR,
    limit,
    score_threshold: DENSE_SCORE_THRESHOLD,
  };
}

// BM25 search: dot product of the sparse query and chunk vectors (matches exact words).
function bm25Search(limit) {
  return { query: bm25QueryVector(query), using: SPARSE_VECTOR, limit };
}

// Hybrid: run both searches as prefetches, then merge their rankings with
// Reciprocal Rank Fusion. RRF scores a chunk by sum(1 / (k + rank)) over both
// lists, so it only uses ranks and never has to compare cosine to BM25 scores.
async function hybridSearch(limit) {
  return {
    prefetch: [await denseSearch(PREFETCH_LIMIT), bm25Search(PREFETCH_LIMIT)],
    query: { fusion: "rrf" },
    limit,
  };
}

const searches = { dense: denseSearch, bm25: bm25Search, hybrid: hybridSearch };
const request = await searches[mode](TOP_K);

// client.query returns { points: [...] }, each point has a score and the payload we stored.
const { points } = await qdrant.query(COLLECTION, {
  ...request,
  with_payload: true,
});

console.log("Query:", query);
console.log("Mode:", mode);
console.log(
  "Retrieved chunks:",
  points.map((p) => ({
    score: p.score,
    name: p.payload.name,
    chunkIndex: p.payload.chunkIndex,
  })),
);

if (points.length === 0) {
  console.log("No relevant chunks found, so there is nothing to answer from.");
} else {
  console.log("\nAnswer:", await generateAnswer(query, points));
}
