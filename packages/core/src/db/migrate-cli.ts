import { loadEnv } from "../env.ts";
import { migrate } from "./migrate.ts";

await migrate(loadEnv().DATABASE_URL);
console.log("Migrasi database selesai.");
