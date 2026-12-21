ALTER TABLE `announcement_events` ADD `operation` text DEFAULT 'edit' NOT NULL;--> statement-breakpoint
ALTER TABLE `announcement_overrides` ADD `deleted_at` text;