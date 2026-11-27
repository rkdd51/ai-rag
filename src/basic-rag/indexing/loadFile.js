import { readFile } from "node:fs/promises";

export async function loadFile(filePath) {
  try {
    const fileContent = await readFile(filePath, "utf-8");
    return fileContent;
  } catch (error) {
    console.error(`Error loading file at ${filePath}:`, error);
    throw error;
  }
}
