/** Membuat index Pinecone dengan schema yang cocok. Aman diulang; index yang sudah ada tidak pernah diubah. */
import { ensureIndex } from "../packages/core/src/vectors/pinecone.ts";

const { PINECONE_API_KEY: apiKey, PINECONE_INDEX: index = "knobase" } = process.env;
try {
  if (!apiKey) throw new Error("PINECONE_API_KEY di .env masih kosong.");
  console.log(`Index "${index}" ${await ensureIndex({ apiKey, index })} dan siap dipakai.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
