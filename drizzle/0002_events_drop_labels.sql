ALTER TABLE "events" ALTER COLUMN "starts_at" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "events_starts_at_idx" ON "events" USING btree ("starts_at");--> statement-breakpoint
ALTER TABLE "events" DROP COLUMN "date_label";--> statement-breakpoint
ALTER TABLE "events" DROP COLUMN "time_label";--> statement-breakpoint
ALTER TABLE "events" DROP COLUMN "upcoming";