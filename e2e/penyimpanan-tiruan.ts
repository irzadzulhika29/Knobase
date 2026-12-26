import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

/** Tiruan Supabase Storage di memori, supaya unggah langsung dari browser ikut diuji tanpa layanan asli. */
const files = new Map<string, Buffer>();
const PUBLIC = "/storage/v1/object/public/knobase-assets/";
const SIGNED = "/storage/v1/object/upload/sign/knobase-files/";

createServer(async (req, res) => {
  const parts: Buffer[] = [];
  for await (const part of req) parts.push(part);
  const body = Buffer.concat(parts);
  const url = new URL(req.url!, "http://x");
  const path = decodeURIComponent(url.pathname);
  const send = (status: number, value: unknown) => {
    res.writeHead(status, {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "PUT",
      "access-control-allow-headers": "content-type",
    });
    res.end(JSON.stringify(value));
  };
  if (req.method === "OPTIONS" || path === "/") return send(200, {});
  if (path.startsWith(SIGNED)) {
    if (req.method === "POST") return send(200, { url: `${path.replace("/storage/v1", "")}?token=uji` });
    if (url.searchParams.get("token") !== "uji") return send(400, { message: "token salah" });
    files.set(path.slice(SIGNED.length), body);
    return send(200, {});
  }
  if (path.startsWith(PUBLIC)) {
    res.writeHead(200, { "content-type": "image/webp" });
    return void res.end(await readFile(`apps/web/public/${path.slice(PUBLIC.length)}`));
  }
  if (path.includes("/object/list/")) return send(200, []);
  if (req.method === "DELETE") {
    for (const key of JSON.parse(body.toString()).prefixes) files.delete(key);
    return send(200, []);
  }
  const file = files.get(path.replace(/^.*\/knobase-files\//, ""));
  if (!file) return send(400, { statusCode: "404", error: "not_found", message: "Object not found" });
  res.end(file);
}).listen(5503);
