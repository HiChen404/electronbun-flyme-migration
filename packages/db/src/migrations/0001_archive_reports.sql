CREATE TABLE IF NOT EXISTS `archive_reports` (
	`created` integer NOT NULL,
	`data` text NOT NULL,
	`id` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `archive_reports_created_idx` ON `archive_reports` (`created`);
--> statement-breakpoint
DROP TABLE IF EXISTS `todos`;
