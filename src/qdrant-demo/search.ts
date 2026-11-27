// Search: embed the query text and return the closest menu items.
// Run with: npm run qdrant:search -- "sushi dishes"
import { qdrant, COLLECTION, EMBED_MODEL } from "./client.ts";

const queryText = process.argv.slice(2).join(" ") || "sushi dishes";

const results = await qdrant.query(COLLECTION, {
  query: { text: queryText, model: EMBED_MODEL },
  with_payload: true,
  limit: 3,
});

for (const result of results.points) {
  console.log(`Item: ${result.payload?.item_name ?? "N/A"}`);
  console.log(`Score: ${result.score}`);
  console.log(`Description: ${result.payload?.description ?? "N/A"}`);
  console.log(`Price: ${result.payload?.price ?? "N/A"}`);
  console.log("--------------------------------------------");
}
