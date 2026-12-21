CREATE TABLE `feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`payload_hash` text NOT NULL,
	`query_token_hash` text NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`email` text,
	`location_id` text NOT NULL,
	`location_name_snapshot` text NOT NULL,
	`source` text NOT NULL,
	`locale` text NOT NULL,
	`submitted_at` text NOT NULL,
	`consent_accepted_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`status` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`assigned_to` text DEFAULT '' NOT NULL,
	`last_action_id` text NOT NULL,
	CONSTRAINT "feedback_category_check" CHECK("feedback"."category" IN ('complaint', 'enquiry', 'suggestion')),
	CONSTRAINT "feedback_source_check" CHECK("feedback"."source" IN ('demo', 'official')),
	CONSTRAINT "feedback_status_check" CHECK("feedback"."status" IN ('Submitted', 'In Review', 'In Progress', 'Resolved')),
	CONSTRAINT "feedback_version_check" CHECK("feedback"."version" >= 1)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feedback_request_id_unique` ON `feedback` (`request_id`);--> statement-breakpoint
CREATE INDEX `feedback_submitted_idx` ON `feedback` (`submitted_at`,`id`);--> statement-breakpoint
CREATE INDEX `feedback_status_idx` ON `feedback` (`status`,`submitted_at`);--> statement-breakpoint
CREATE INDEX `feedback_source_location_idx` ON `feedback` (`source`,`location_id`);--> statement-breakpoint
CREATE TABLE `feedback_events` (
	`feedback_id` text NOT NULL,
	`action_id` text NOT NULL,
	`action_hash` text NOT NULL,
	`version` integer NOT NULL,
	`status` text NOT NULL,
	`previous_status` text,
	`timestamp` text NOT NULL,
	`public_reply` text DEFAULT '' NOT NULL,
	`internal_note` text DEFAULT '' NOT NULL,
	`assigned_to` text DEFAULT '' NOT NULL,
	`actor_id` text,
	`actor_email` text,
	`is_public` integer NOT NULL,
	PRIMARY KEY(`feedback_id`, `action_id`),
	FOREIGN KEY (`feedback_id`) REFERENCES `feedback`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "feedback_event_public_check" CHECK("feedback_events"."is_public" IN (0, 1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `feedback_event_revision_idx` ON `feedback_events` (`feedback_id`,`version`);--> statement-breakpoint
CREATE TABLE `feedback_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `feedback_rate_expiry_idx` ON `feedback_rate_limits` (`expires_at`);