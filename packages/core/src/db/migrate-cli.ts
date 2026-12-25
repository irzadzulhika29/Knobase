import { databaseUrl } from "../env.ts";
import { migrate } from "./migrate.ts";

await migrate(databaseUrl(process.env));
console.log("Migrasi database selesai.");
