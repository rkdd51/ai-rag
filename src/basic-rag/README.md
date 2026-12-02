Indexing phase

1. Create a few txt files as RAG docs
2. Load the files (keep filename as metadata)
3. Split into chunks (pick chunk size and overlap)
4. Create two vectors for each chunk:
   - dense: an embedding (captures meaning)
   - sparse: BM25 term weights (captures exact keywords, names, numbers)
5. Store both vectors + chunk text + metadata in the vector DB

Query phase

1. Write query
2. Turn the query into a dense embedding and/or a BM25 sparse vector
3. Search the vector DB for the top-k chunks:
   - dense:  nearest embeddings
   - bm25:   best keyword matches (Qdrant adds IDF via modifier "idf")
   - hybrid: run both, merge rankings with Reciprocal Rank Fusion (default)
4. Build a prompt: instructions + retrieved chunks + query
5. Send the prompt to the LLM to generate the answer
6. Return the answer with its sources (grounding)

Compare retrievers:

    npm run query -- --mode=dense  "question"
    npm run query -- --mode=bm25   "question"
    npm run query -- --mode=hybrid "question"

Files

- config.js            shared settings + Qdrant client
- embeddings.js        Ollama embeddings (used by both phases)
- bm25.js              tokenizer + BM25 sparse vectors (used by both phases)
- docs/                source .txt files
- indexing/index.js    indexing entry point   (npm run index)
- indexing/loadFile.js, indexing/chunk.js
- query/query.js       query entry point      (npm run query -- "question")
- query/generateAnswer.js
