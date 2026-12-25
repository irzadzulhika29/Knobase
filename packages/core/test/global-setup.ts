import { recreateLocalDatabase } from "../src/db/local.ts";

/** Database terpisah, dibuat ulang setiap kali tes dijalankan; data pengembangan tidak tersentuh. */
export default async function setup() {
  process.env.TEST_DATABASE_URL = await recreateLocalDatabase("knobase_test");
}
