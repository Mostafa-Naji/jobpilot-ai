CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`job_id` text NOT NULL,
	`job_title` text NOT NULL,
	`company` text NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`match_score` integer NOT NULL,
	`review_score` integer NOT NULL,
	`source` text NOT NULL,
	`approved_suggestion_ids` text DEFAULT '[]' NOT NULL,
	`applied_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `applications_user_job_unique` ON `applications` (`user_id`,`job_id`);
CREATE TABLE `suggestion_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`suggestion_id` text NOT NULL,
	`decision` text NOT NULL,
	`decided_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `suggestion_decisions_user_suggestion_unique` ON `suggestion_decisions` (`user_id`,`suggestion_id`);
CREATE TABLE `cv_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`file_name` text NOT NULL,
	`object_key` text NOT NULL,
	`mime_type` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`raw_text` text NOT NULL,
	`skills_json` text DEFAULT '[]' NOT NULL,
	`experience_summary` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'analyzed' NOT NULL,
	`share_with_admin` integer DEFAULT false NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `cv_documents_object_key_unique` ON `cv_documents` (`object_key`);
CREATE UNIQUE INDEX `cv_documents_user_object_unique` ON `cv_documents` (`user_id`,`object_key`);
CREATE TABLE `email_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`email_address` text NOT NULL,
	`status` text DEFAULT 'saved' NOT NULL,
	`access_token_cipher` text,
	`refresh_token_cipher` text,
	`token_expires_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `email_connections_user_unique` ON `email_connections` (`user_id`);
CREATE TABLE `email_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`external_id` text NOT NULL,
	`subject` text NOT NULL,
	`sender` text NOT NULL,
	`snippet` text DEFAULT '' NOT NULL,
	`received_at` text NOT NULL,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `email_messages_user_external_unique` ON `email_messages` (`user_id`,`external_id`);
CREATE TABLE `job_listings` (
	`id` text PRIMARY KEY NOT NULL,
	`external_id` text NOT NULL,
	`source` text NOT NULL,
	`title` text NOT NULL,
	`company` text NOT NULL,
	`location` text DEFAULT 'Remote' NOT NULL,
	`remote` integer DEFAULT false NOT NULL,
	`url` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`tags_json` text DEFAULT '[]' NOT NULL,
	`published_at` text,
	`fetched_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE UNIQUE INDEX `job_listings_source_external_unique` ON `job_listings` (`source`,`external_id`);
CREATE TABLE `oauth_states` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

ALTER TABLE `applications` ADD `contact_email` text DEFAULT '' NOT NULL;
CREATE TABLE `application_approval_batches` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`consent_text` text NOT NULL,
	`snapshot_hash` text NOT NULL,
	`item_count` integer NOT NULL,
	`approved_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE TABLE `application_queue_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`job_id` text NOT NULL,
	`job_title` text NOT NULL,
	`company` text NOT NULL,
	`job_url` text NOT NULL,
	`source` text NOT NULL,
	`match_score` integer NOT NULL,
	`cover_letter` text NOT NULL,
	`screening_answers_json` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'prepared' NOT NULL,
	`batch_id` text,
	`prepared_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`approved_at` text,
	`submitted_at` text
);

CREATE UNIQUE INDEX `application_queue_user_job_unique` ON `application_queue_items` (`user_id`,`job_id`);