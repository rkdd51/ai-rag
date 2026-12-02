// Shared settings and clients for both phases.
// Keep this file side-effect free (no indexing work here) so any script can import it cheaply.
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";

export const COLLECTION = "people";
export const DOCS_DIR = new URL("./docs/", import.meta.url);

export const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
export const EMBED_MODEL = "nomic-embed-text";
export const VECTOR_SIZE = 768; // nomic-embed-text output size
export const CHAT_MODEL = "qwen2.5-coder";

// Each point stores two named vectors: a dense embedding (meaning) and a
// sparse BM25 vector (exact keywords). Hybrid search queries both.
export const DENSE_VECTOR = "dense";
export const SPARSE_VECTOR = "bm25";

export const qdrant = new QdrantClient({
  url: process.env.QDRANT_HOST,
  apiKey: process.env.QDRANT_API_KEY,
});
