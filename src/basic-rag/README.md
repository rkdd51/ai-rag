Indexing phase

1. Create a few txt files as RAG docs
2. Load the files (keep filename as metadata)
3. Split into chunks (pick chunk size and overlap)
4. Create embeddings for each chunk
5. Store embeddings + chunk text + metadata in the vector DB

Query phase

1. Write query
2. Embed the query (same model as indexing)
3. Search the vector DB for the top-k similar chunks
4. Build a prompt: instructions + retrieved chunks + query
5. Send the prompt to the LLM to generate the answer
6. Return the answer with its sources (grounding)

Files

- config.js            shared settings + Qdrant client
- embeddings.js        Ollama embeddings (used by both phases)
- docs/                source .txt files
- indexing/index.js    indexing entry point   (npm run index)
- indexing/loadFile.js, indexing/chunk.js
- query/query.js       query entry point      (npm run query -- "question")
- query/generateAnswer.js
