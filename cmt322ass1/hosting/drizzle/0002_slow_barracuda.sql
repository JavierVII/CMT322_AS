CREATE TABLE `announcement_events` (
	`announcement_id` text NOT NULL,
	`action_id` text NOT NULL,
	`action_hash` text NOT NULL,
	`version` integer NOT NULL,
	`timestamp` text NOT NULL,
	`actor_id` text NOT NULL,
	`actor_email` text NOT NULL,
	`changed_fields` text NOT NULL,
	`values_json` text NOT NULL,
	PRIMARY KEY(`announcement_id`, `action_id`),
	FOREIGN KEY (`announcement_id`) REFERENCES `announcement_overrides`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor_id`) REFERENCES `account_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "announcement_event_version_check" CHECK("announcement_events"."version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `announcement_event_revision_idx` ON `announcement_events` (`announcement_id`,`version`);--> statement-breakpoint
CREATE TABLE `announcement_overrides` (
	`id` text PRIMARY KEY NOT NULL,
	`values_json` text NOT NULL,
	`version` integer NOT NULL,
	`updated_at` text NOT NULL,
	`last_action_id` text NOT NULL,
	CONSTRAINT "announcement_version_check" CHECK("announcement_overrides"."version" >= 1)
);
