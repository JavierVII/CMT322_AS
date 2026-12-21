CREATE TABLE `business_events` (
	`business_id` text NOT NULL,
	`action_id` text NOT NULL,
	`action_hash` text NOT NULL,
	`version` integer NOT NULL,
	`timestamp` text NOT NULL,
	`actor_id` text NOT NULL,
	`actor_email` text NOT NULL,
	`changed_fields` text NOT NULL,
	`values_json` text NOT NULL,
	`operation` text DEFAULT 'edit' NOT NULL,
	PRIMARY KEY(`business_id`, `action_id`),
	FOREIGN KEY (`business_id`) REFERENCES `business_overrides`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`actor_id`) REFERENCES `account_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "business_event_version_check" CHECK("business_events"."version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `business_event_revision_idx` ON `business_events` (`business_id`,`version`);--> statement-breakpoint
CREATE TABLE `business_overrides` (
	`id` text PRIMARY KEY NOT NULL,
	`values_json` text NOT NULL,
	`version` integer NOT NULL,
	`updated_at` text NOT NULL,
	`last_action_id` text NOT NULL,
	`deleted_at` text,
	CONSTRAINT "business_version_check" CHECK("business_overrides"."version" >= 1)
);
