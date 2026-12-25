import { searchIsSimulated } from "../ai/catalog.ts";
import type { Db } from "../db/client.ts";
import type { Env } from "../env.ts";
import { localVectors } from "./local.ts";
import { pineconeVectors } from "./pinecone.ts";
import type { VectorStore } from "./types.ts";

export const createVectors = (env: Env, db: Db): VectorStore =>
  searchIsSimulated(env) ? localVectors(db) : pineconeVectors({ apiKey: env.PINECONE_API_KEY!, index: env.PINECONE_INDEX });
