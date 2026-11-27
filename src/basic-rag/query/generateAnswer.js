// Builds the RAG prompt from the retrieved chunks and asks a local Ollama chat model to answer.

import { OLLAMA_URL, CHAT_MODEL } from "../config.js";

const OLLAMA_CHAT_URL = `${OLLAMA_URL}/api/chat`;

// Turn Qdrant search results into a numbered context block the model can read.
function buildContext(points) {
  return points
    .map(
      (point, i) =>
        `[${i + 1}] (source: ${point.payload.name}.txt)\n${point.payload.text}`,
    )
    .join("\n\n");
}

export function buildMessages(question, points) {
  const system =
    "You are a helpful assistant. Answer the question using ONLY the context provided. " +
    'If the answer is not in the context, say "I don\'t know based on the provided documents." ' +
    "Cite the sources you used, like [1].";

  const user = `Context:\n${buildContext(points)}\n\nQuestion: ${question}`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export async function generateAnswer(question, points) {
  const response = await fetch(OLLAMA_CHAT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: buildMessages(question, points),
      stream: false, // return one JSON object instead of a stream of tokens
      options: { temperature: 0 }, // keep answers factual and repeatable
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(`Ollama chat failed: ${data.error}`);
  return data.message.content;
}
