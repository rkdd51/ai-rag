// Query phase: embed the question -> search Qdrant -> answer from the retrieved chunks.
// Run with: npm run query -- "When was Elon born?"
import { embedQuery } from "../embeddings.js";
import { qdrant, COLLECTION } from "../config.js";
import { generateAnswer } from "./generateAnswer.js";

const TOP_K = 2;

const SCORE_THRESHOLD = 0.65;

const query = process.argv.slice(2).join(" ") || "When was Elon born?";

const queryVector = await embedQuery(query);

// client.query returns { points: [...] }, each point has a score and the payload we stored.
const { points } = await qdrant.query(COLLECTION, {
  query: queryVector,
  limit: TOP_K,
  with_payload: true,
  score_threshold: SCORE_THRESHOLD,
});

console.log("Query:", query);
console.log(
  "Retrieved chunks:",
  points.map((p) => ({ score: p.score, name: p.payload.name })),
);

if (points.length === 0) {
  console.log("No relevant chunks found, so there is nothing to answer from.");
} else {
  console.log("\nAnswer:", await generateAnswer(query, points));
}
