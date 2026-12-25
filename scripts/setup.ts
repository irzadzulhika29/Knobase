import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env sudah ada, tidak diubah.");
} else {
  const secret = randomBytes(32).toString("base64url");
  writeFileSync(".env", readFileSync(".env.example", "utf8").replace("BETTER_AUTH_SECRET=", `BETTER_AUTH_SECRET=${secret}`));
  console.log(".env dibuat. Isi API key bila ingin memakai AI sungguhan.");
}
