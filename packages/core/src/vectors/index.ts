import type { Db } from "../db/client.ts";
import type { Env } from "../env.ts";
import { localVectors } from "./local.ts";
import type { VectorStore } from "./types.ts";

export function createVectors(_env: Env, db: Db): VectorStore {
  return localVectors(db);
}
