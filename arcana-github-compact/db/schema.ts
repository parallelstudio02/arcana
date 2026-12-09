import {
  integer,
  sqliteTable,
  text,
  index,
  primaryKey,
} from "drizzle-orm/sqlite-core";
export const readings = sqliteTable(
  "readings",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    title: text("title").notNull(),
    date: text("date").notNull(),
    spread: text("spread").notNull(),
    payload: text("payload").notNull(),
    revision: integer("revision").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("readings_user_date_idx").on(table.userId, table.date)],
);

export const cardNotes = sqliteTable(
  "card_notes",
  {
    userId: text("user_id").notNull(),
    cardId: text("card_id").notNull(),
    orientation: text("orientation").notNull(),
    text: text("text").notNull().default(""),
    strokes: text("strokes").notNull().default("[]"),
    revision: integer("revision").notNull().default(1),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.cardId, table.orientation] }),
  ],
);

export const journalUsers = sqliteTable("journal_users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  salt: text("salt").notNull(),
  codeHash: text("code_hash").notNull(),
  createdAt: integer("created_at").notNull(),
});
export const journalSessions = sqliteTable(
  "journal_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => journalUsers.id),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [index("journal_sessions_user_idx").on(table.userId)],
);
export const authLimits = sqliteTable("auth_limits", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull(),
  windowStarted: integer("window_started").notNull(),
});
export const authSetup = sqliteTable("auth_setup", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at").notNull(),
});
export const cardLearning = sqliteTable("card_learning", {
  userId: text("user_id").notNull(),
  cardId: text("card_id").notNull(),
  learnedOn: text("learned_on").notNull(),
}, table => [primaryKey({columns: [table.userId, table.cardId]})]);
export const generalNotes = sqliteTable("general_notes", {
  userId: text("user_id").primaryKey(),
  payload: text("payload").notNull(),
  revision: integer("revision").notNull().default(1),
  updatedAt: text("updated_at").notNull(),
});
