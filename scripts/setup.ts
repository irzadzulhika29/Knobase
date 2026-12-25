import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

const example = readFileSync(".env.example", "utf8");
const nameOf = (line: string) => /^([A-Z_]+)=/.exec(line)?.[1];

if (existsSync(".env")) {
  const existing = readFileSync(".env", "utf8");
  const present = new Set(existing.split(/\r?\n/).map(nameOf));
  const missing = example.split(/\r?\n/).filter((line) => nameOf(line) && !present.has(nameOf(line)));
  if (missing.length) {
    appendFileSync(".env", `${existing.endsWith("\n") ? "" : "\n"}\n# Ditambahkan oleh npm run setup, keterangannya ada di .env.example\n${missing.join("\n")}\n`);
    console.log(`.env dilengkapi: ${missing.map(nameOf).join(", ")}. Isi yang sudah ada tidak diubah.`);
  } else {
    console.log(".env sudah lengkap, tidak diubah.");
  }
} else {
  const secret = randomBytes(32).toString("base64url");
  writeFileSync(".env", example.replace("BETTER_AUTH_SECRET=", `BETTER_AUTH_SECRET=${secret}`));
  console.log(".env dibuat. Isi API key bila ingin memakai AI sungguhan.");
}
