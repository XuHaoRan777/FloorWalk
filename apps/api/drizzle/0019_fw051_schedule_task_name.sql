ALTER TABLE "floorwalk"."schedule_tasks" ADD COLUMN "name" text;--> statement-breakpoint
UPDATE "floorwalk"."schedule_tasks" AS task
SET "name" = template."name"
FROM "floorwalk"."templates" AS template
WHERE template."id" = task."template_id" AND template."org_id" = task."org_id";--> statement-breakpoint
ALTER TABLE "floorwalk"."schedule_tasks" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "floorwalk"."schedule_tasks" ADD CONSTRAINT "schedule_tasks_name_nonempty_check" CHECK (char_length(btrim("floorwalk"."schedule_tasks"."name")) > 0);--> statement-breakpoint
ALTER TABLE "floorwalk"."inspection_tasks" ADD COLUMN "name" text;--> statement-breakpoint
UPDATE "floorwalk"."inspection_tasks" AS task
SET "name" = template."name"
FROM "floorwalk"."templates" AS template
WHERE template."id" = task."template_id" AND template."org_id" = task."org_id";--> statement-breakpoint
ALTER TABLE "floorwalk"."inspection_tasks" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "floorwalk"."inspection_tasks" ADD CONSTRAINT "inspection_tasks_name_nonempty_check" CHECK (char_length(btrim("floorwalk"."inspection_tasks"."name")) > 0);
