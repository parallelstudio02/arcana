CREATE TABLE `card_notes` (
	`user_id` text NOT NULL,
	`card_id` text NOT NULL,
	`orientation` text NOT NULL,
	`text` text DEFAULT '' NOT NULL,
	`strokes` text DEFAULT '[]' NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `card_id`, `orientation`)
);
