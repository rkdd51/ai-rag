import { OLLAMA_URL, EMBED_MODEL } from "./config.js";

// nomic-embed-text was trained with task prefixes. Documents and queries need
// different prefixes, otherwise similarity scores are noisy and bunched together.
const DOCUMENT_PREFIX = "search_document: ";
const QUERY_PREFIX = "search_query: ";

// Ollama's /api/embed accepts an array, so many texts can be embedded in one request.
async function embed(inputs) {
  const response = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: EMBED_MODEL, input: inputs }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(`Ollama embedding failed: ${data.error}`);
  return data.embeddings;
}

// Indexing: embed many chunks in one batch.
export function embedDocuments(texts) {
  return embed(texts.map((text) => DOCUMENT_PREFIX + text));
}

// Querying: embed the user's question.
export async function embedQuery(text) {
  const [vector] = await embed([QUERY_PREFIX + text]);
  return vector;
}
