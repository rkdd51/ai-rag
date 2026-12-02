// BM25 as Qdrant sparse vectors.
//
// BM25 score of a document for a query = sum over query terms of:
//   IDF(term) * tf * (k1 + 1) / (tf + k1 * (1 - b + b * docLength / avgDocLength))
//
// The work is split between us and Qdrant:
// - We compute the term-frequency part (everything after IDF) per document and
//   store it as a sparse vector: { indices: [termId...], values: [weight...] }.
// - Qdrant computes IDF itself from the whole collection, because the sparse
//   vector is configured with modifier: "idf" (see indexing/index.js).
// - The query vector is just 1 for each unique query term, so the dot product
//   Qdrant takes is exactly the BM25 sum above.

const K1 = 1.2; // how quickly repeated terms stop adding score (term saturation)
const B = 0.75; // how much long chunks are penalised (length normalisation)

// Common words carry no meaning for keyword search, they only add noise.
const STOPWORDS = new Set(
  (
    "a an and are as at be been but by for from had has have he her his i if in into is it its " +
    "of on or she so that the their them then there these they this to was were which while who " +
    "whom will with what when where why how do does did not no than too very can just about"
  ).split(" "),
);

// Lowercase, split on anything that is not a letter or digit, drop stopwords.
export function tokenize(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (token) => !STOPWORDS.has(token),
  );
}

// Sparse vector indices must be unsigned 32-bit integers, so each term is hashed
// (FNV-1a) to a number. There is no vocabulary to store, and the same term always
// maps to the same index at indexing and query time.
function termId(term) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < term.length; i++) {
    hash ^= term.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

// Collect weights per term id. Qdrant rejects duplicate indices, so in the rare
// case two terms hash to the same id their weights are added together.
function toSparseVector(weightsByTerm) {
  const byId = new Map();
  for (const [term, weight] of weightsByTerm) {
    const id = termId(term);
    byId.set(id, (byId.get(id) ?? 0) + weight);
  }
  return { indices: [...byId.keys()], values: [...byId.values()] };
}

// Indexing: one sparse vector per chunk. avgDocLength is needed for length
// normalisation, so all chunks of the corpus are passed in together.
export function bm25DocumentVectors(texts) {
  const tokenLists = texts.map(tokenize);
  const avgDocLength =
    tokenLists.reduce((sum, tokens) => sum + tokens.length, 0) /
    Math.max(tokenLists.length, 1);

  return tokenLists.map((tokens) => {
    const termFrequencies = new Map();
    for (const token of tokens) {
      termFrequencies.set(token, (termFrequencies.get(token) ?? 0) + 1);
    }

    const lengthNorm = 1 - B + B * (tokens.length / avgDocLength);
    const weights = [...termFrequencies].map(([term, tf]) => [
      term,
      (tf * (K1 + 1)) / (tf + K1 * lengthNorm),
    ]);
    return toSparseVector(weights);
  });
}

// Querying: weight 1 per unique term, so every query term counts once.
export function bm25QueryVector(text) {
  const uniqueTerms = new Set(tokenize(text));
  return toSparseVector([...uniqueTerms].map((term) => [term, 1]));
}
