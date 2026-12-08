CREATE TABLE `card_learning` (
	`user_id` text NOT NULL,
	`card_id` text NOT NULL,
	`learned_on` text NOT NULL,
	PRIMARY KEY(`user_id`, `card_id`)
);
