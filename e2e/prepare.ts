/** Membuat ulang database "knobase_e2e", supaya uji browser tidak menyentuh data pengembangan. */
import { recreateLocalDatabase } from "../packages/core/src/db/local.ts";

await recreateLocalDatabase("knobase_e2e");
