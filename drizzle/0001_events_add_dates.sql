ALTER TABLE "events" ADD COLUMN "starts_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "ends_at" timestamp with time zone;--> statement-breakpoint
-- Hand-written backfill: parse the legacy display labels ("19 Des 2026" + "17.00 WIB") as Asia/Jakarta time.
-- Accepts Indonesian and English month abbreviations. Rows that don't parse fall back to now(),
-- so the NOT NULL step in the next migration can't fail.
UPDATE "events" SET "starts_at" = make_timestamptz(
  split_part(trim("date_label"), ' ', 3)::int,
  CASE lower(left(split_part(trim("date_label"), ' ', 2), 3))
    WHEN 'jan' THEN 1 WHEN 'feb' THEN 2 WHEN 'mar' THEN 3 WHEN 'apr' THEN 4
    WHEN 'mei' THEN 5 WHEN 'may' THEN 5 WHEN 'jun' THEN 6 WHEN 'jul' THEN 7
    WHEN 'agu' THEN 8 WHEN 'aug' THEN 8 WHEN 'sep' THEN 9 WHEN 'okt' THEN 10 WHEN 'oct' THEN 10
    WHEN 'nov' THEN 11 WHEN 'des' THEN 12 WHEN 'dec' THEN 12
  END,
  split_part(trim("date_label"), ' ', 1)::int,
  COALESCE(NULLIF(split_part(replace(split_part(trim("time_label"), ' ', 1), ':', '.'), '.', 1), '')::int, 0),
  COALESCE(NULLIF(split_part(replace(split_part(trim("time_label"), ' ', 1), ':', '.'), '.', 2), '')::int, 0),
  0,
  'Asia/Jakarta'
)
WHERE "starts_at" IS NULL
  AND trim("date_label") ~ '^[0-9]{1,2} [A-Za-z]{3,9} [0-9]{4}$'
  AND lower(left(split_part(trim("date_label"), ' ', 2), 3)) IN
    ('jan','feb','mar','apr','mei','may','jun','jul','agu','aug','sep','okt','oct','nov','des','dec')
  AND (trim("time_label") = '' OR trim("time_label") ~ '^[0-9]{1,2}[.:][0-9]{2}');--> statement-breakpoint
UPDATE "events" SET "starts_at" = now() WHERE "starts_at" IS NULL;
