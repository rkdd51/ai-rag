// Indexing: (re)create the collection and upsert the menu items.
// Run with: npm run qdrant:index
import { qdrant, COLLECTION, EMBED_MODEL, VECTOR_SIZE } from "./client.ts";
import { menuItems } from "./menuItems.ts";

const { exists } = await qdrant.collectionExists(COLLECTION);
if (exists) await qdrant.deleteCollection(COLLECTION);

await qdrant.createCollection(COLLECTION, {
  vectors: { size: VECTOR_SIZE, distance: "Cosine" },
});

// Each point's vector is given as text + model; Qdrant creates the embedding.
const points = menuItems.map(([itemName, description, price, category], id) => ({
  id,
  vector: { text: `${itemName} ${description}`, model: EMBED_MODEL },
  payload: { item_name: itemName, description, price, category },
}));

await qdrant.upsert(COLLECTION, { wait: true, points });
console.log(`Indexed ${points.length} menu items into "${COLLECTION}".`);
