// Shared settings and Qdrant client for the demo scripts.
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";

export const COLLECTION = "items";
// Qdrant Cloud inference embeds text server-side with this model (384-dim output).
export const EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2";
export const VECTOR_SIZE = 384;

export const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});
