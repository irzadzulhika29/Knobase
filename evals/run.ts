/**
 * Mengukur pencarian dan jawaban terhadap dokumen contoh.
 *   npm run eval -- --retrieval      hanya pencarian
 *   npm run eval                     pencarian + jawaban semua model yang tersedia
 *   npm run eval -- --model <id>     satu model saja
 * Memakai database terpisah "knobase_eval", jadi data pengembangan tidak tersentuh.
 */
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import pg from "pg";
import { chatIsSimulated, isAvailable, MODEL_CATALOG, searchIsSimulated } from "../packages/core/src/ai/catalog.ts";
import { createAi } from "../packages/core/src/ai/index.ts";
import { chat } from "../packages/core/src/chat/engine.ts";
import { createDb } from "../packages/core/src/db/client.ts";
import { migrate } from "../packages/core/src/db/migrate.ts";
import { organization } from "../packages/core/src/db/schema/index.ts";
import { listDocuments, uploadDocument } from "../packages/core/src/documents.ts";
import { loadEnv } from "../packages/core/src/env.ts";
import { createProject, updateProject } from "../packages/core/src/projects.ts";
import { ingestDocument } from "../packages/core/src/rag/ingest.ts";
import { retrieve } from "../packages/core/src/rag/retrieve.ts";
import { createDiskStore } from "../packages/core/src/storage.ts";

type Question = { q: string; find?: string; expect?: string[] };

const { values: args } = parseArgs({ options: { retrieval: { type: "boolean" }, model: { type: "string" } } });
const env = loadEnv();
const ai = createAi(env);
const here = import.meta.dirname;

const admin = new pg.Client({ connectionString: env.DATABASE_URL });
await admin.connect();
await admin.query("DROP DATABASE IF EXISTS knobase_eval WITH (FORCE)");
await admin.query("CREATE DATABASE knobase_eval");
await admin.end();
const url = new URL(env.DATABASE_URL);
url.pathname = "/knobase_eval";
await migrate(url.href);

const { db, pool } = createDb(url.href);
const folder = await mkdtemp(join(tmpdir(), "knobase-eval-"));
let failed = false;
try {
  const store = createDiskStore(folder);
  const workspaceId = randomUUID();
  await db.insert(organization).values({ id: workspaceId, name: "Evaluasi", slug: workspaceId, createdAt: new Date() });
  const { id: projectId } = await createProject(db, workspaceId, { name: "Kopi Sinar Pagi" });
  const queue = { enqueue: (id: string) => ingestDocument({ db, ai, store }, id) };
  for (const name of await readdir(join(here, "docs"))) {
    await uploadDocument({ db, store, queue }, workspaceId, projectId, { name, bytes: await readFile(join(here, "docs", name)) });
  }
  const documents = await listDocuments(db, workspaceId, projectId);
  const broken = documents.filter((d) => d.status !== "ready");
  if (broken.length) throw new Error(`File gagal diproses: ${broken.map((d) => `${d.name} (${d.error})`).join(", ")}`);

  const questions: Question[] = JSON.parse(await readFile(join(here, "questions.json"), "utf8"));
  const answerable = questions.filter((q) => q.find);
  const unanswerable = questions.filter((q) => !q.find);
  console.log(`${documents.length} file, ${documents.reduce((n, d) => n + d.chunkCount, 0)} potongan, ${questions.length} pertanyaan`);

  const missed: string[] = [];
  for (const { q, find } of answerable) {
    const chunks = await retrieve({ db, ai }, { workspaceId, projectId, query: q });
    if (!chunks.some((c) => c.text.includes(find!))) missed.push(q);
  }
  const hits = answerable.length - missed.length;
  const rate = hits / answerable.length;
  console.log(`\nPencarian (${searchIsSimulated(env) ? "SIMULASI" : ai.embedder.model}): hit@6 ${hits}/${answerable.length} = ${Math.round(rate * 100)}%, target 90%`);
  for (const q of missed) console.log(`  meleset: ${q}`);
  // Mode simulasi hanya mencocokkan kata, jadi angkanya tidak dipakai untuk menilai lulus atau tidak.
  if (!searchIsSimulated(env) && rate < 0.9) failed = true;

  const models = args.retrieval ? [] : MODEL_CATALOG.filter((m) => isAvailable(env, m) && (!args.model || m.id === args.model));
  for (const model of chatIsSimulated(env) ? models.slice(0, 1) : models) {
    await updateProject(db, workspaceId, projectId, { chatModel: model.id });
    const ask = async (question: string) => {
      let text = "";
      for await (const event of chat({ db, ai, monthlyCredits: 1_000_000 }, { workspaceId, projectId, channel: "api", message: question })) {
        if (event.type === "delta") text += event.text;
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "done") return { text, answered: event.answered };
      }
      throw new Error("Jawaban terputus.");
    };
    const wrong: string[] = [];
    let [correct, refused] = [0, 0];
    for (const { q, expect } of answerable) {
      const { text, answered } = await ask(q);
      if (answered && expect!.some((e) => text.toLowerCase().includes(e.toLowerCase()))) correct++;
      else wrong.push(`  salah: ${q}\n         ${text.replace(/\s+/g, " ").slice(0, 160)}`);
    }
    for (const { q } of unanswerable) {
      const { text, answered } = await ask(q);
      if (!answered) refused++;
      else wrong.push(`  seharusnya tidak tahu: ${q}\n         ${text.replace(/\s+/g, " ").slice(0, 160)}`);
    }
    const label = chatIsSimulated(env) ? "SIMULASI" : model.label;
    console.log(`\nJawaban (${label}): benar ${correct}/${answerable.length}, menolak dengan benar ${refused}/${unanswerable.length}, target 7/8`);
    for (const line of wrong) console.log(line);
    if (!chatIsSimulated(env) && refused < unanswerable.length - 1) failed = true;
  }
} finally {
  await pool.end();
  await rm(folder, { recursive: true, force: true });
}
if (failed) process.exitCode = 1;
