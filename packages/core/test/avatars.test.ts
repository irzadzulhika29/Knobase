import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import { AVATARS, avatarUrl } from "../src/avatars.ts";

const BETTER_AUTH_URL = "http://localhost:3001/";

test("avatar disajikan Supabase bila dipakai, dan server web bila tidak", () => {
  expect(avatarUrl({ BETTER_AUTH_URL, SUPABASE_URL: "https://abc.supabase.co/" }, "robot-3")).toBe(
    "https://abc.supabase.co/storage/v1/object/public/knobase-assets/avatar/robot-3.webp",
  );
  expect(avatarUrl({ BETTER_AUTH_URL, SUPABASE_URL: undefined }, "robot-1")).toBe("http://localhost:3001/avatar/robot-1.webp");
});

test("setiap avatar punya gambarnya", async () => {
  for (const { id } of AVATARS) {
    const image = await readFile(new URL(`../../../apps/web/public/avatar/${id}.webp`, import.meta.url));
    expect(image.subarray(8, 12).toString()).toBe("WEBP");
  }
});
