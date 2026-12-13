CREATE TABLE `todos` (
	`completed` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`updated_at` integer NOT NULL
);
