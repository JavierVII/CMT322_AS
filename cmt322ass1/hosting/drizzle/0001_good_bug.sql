CREATE TABLE `account_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`auth_uid` text NOT NULL,
	`expires_at` integer NOT NULL,
	`recovery_until` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `account_users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `account_sessions_user_idx` ON `account_sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `account_sessions_expiry_idx` ON `account_sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `account_users` (
	`id` text PRIMARY KEY NOT NULL,
	`auth_issuer` text NOT NULL,
	`auth_uid` text NOT NULL,
	`role` text DEFAULT 'user' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "account_role_check" CHECK("account_users"."role" IN ('user','admin')),
	CONSTRAINT "account_status_check" CHECK("account_users"."status" IN ('active','disabled'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `account_user_identity_idx` ON `account_users` (`auth_issuer`,`auth_uid`);--> statement-breakpoint
CREATE TABLE `user_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text DEFAULT '' NOT NULL,
	`email` text NOT NULL,
	`locale` text DEFAULT 'en' NOT NULL,
	`profile_complete` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `account_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "profile_complete_check" CHECK("user_profiles"."profile_complete" IN (0,1))
);
--> statement-breakpoint
CREATE TABLE `user_stakeholders` (
	`user_id` text NOT NULL,
	`stakeholder` text NOT NULL,
	PRIMARY KEY(`user_id`, `stakeholder`),
	FOREIGN KEY (`user_id`) REFERENCES `account_users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "stakeholder_check" CHECK("user_stakeholders"."stakeholder" IN ('resident','commuter','visitor','business','customer','project-team','contractor','other'))
);
--> statement-breakpoint
ALTER TABLE `feedback` ADD `owner_user_id` text REFERENCES account_users(id);--> statement-breakpoint
CREATE INDEX `feedback_owner_idx` ON `feedback` (`owner_user_id`,`submitted_at`);