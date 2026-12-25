ALTER TABLE "document" ADD COLUMN "indexed_with" text;--> statement-breakpoint
ALTER TABLE "chunk" DROP COLUMN "embedding_model";