import { isAvailable, MODEL_CATALOG } from "@knobase/core/ai/catalog";
import { services } from "./server";

/** Seluruh katalog, ditandai mana yang key-nya sudah terpasang di server. */
export const modelOptions = () => MODEL_CATALOG.map((model) => ({ ...model, available: isAvailable(services().env, model) }));
