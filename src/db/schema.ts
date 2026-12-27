import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const playerClassEnum = pgEnum("player_class", [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
]);

export const sessionStatusEnum = pgEnum("session_status", [
  "open",
  "ongoing",
  "completed",
]);

export const matchStatusEnum = pgEnum("match_status", ["ongoing", "completed"]);

export const teamSideEnum = pgEnum("team_side", ["A", "B"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const mabarSessions = pgTable("mabar_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  location: text("location"),
  sessionDate: timestamp("session_date", { withTimezone: true })
    .notNull()
    .defaultNow(),
  courtCount: integer("court_count").notNull().default(2),
  status: sessionStatusEnum("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessionPlayers = pgTable("session_players", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => mabarSessions.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  playerClass: playerClassEnum("player_class").notNull(),
  checked: boolean("checked").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const matches = pgTable("matches", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => mabarSessions.id, { onDelete: "cascade" }),
  roundNumber: integer("round_number").notNull().default(1),
  courtNumber: integer("court_number").notNull(),
  status: matchStatusEnum("status").notNull().default("ongoing"),
  scoreDiff: integer("score_diff").notNull().default(0),
  teamAScore: integer("team_a_score"),
  teamBScore: integer("team_b_score"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const matchPlayers = pgTable(
  "match_players",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    playerId: uuid("player_id")
      .notNull()
      .references(() => sessionPlayers.id, { onDelete: "cascade" }),
    team: teamSideEnum("team").notNull(),
    slot: integer("slot").notNull(),
  },
  (table) => [
    uniqueIndex("match_players_match_player_idx").on(
      table.matchId,
      table.playerId
    ),
    uniqueIndex("match_players_match_team_slot_idx").on(
      table.matchId,
      table.team,
      table.slot
    ),
  ]
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(mabarSessions),
}));

export const mabarSessionsRelations = relations(
  mabarSessions,
  ({ one, many }) => ({
    admin: one(users, {
      fields: [mabarSessions.adminId],
      references: [users.id],
    }),
    players: many(sessionPlayers),
    matches: many(matches),
  })
);

export const sessionPlayersRelations = relations(
  sessionPlayers,
  ({ one, many }) => ({
    session: one(mabarSessions, {
      fields: [sessionPlayers.sessionId],
      references: [mabarSessions.id],
    }),
    matchAppearances: many(matchPlayers),
  })
);

export const matchesRelations = relations(matches, ({ one, many }) => ({
  session: one(mabarSessions, {
    fields: [matches.sessionId],
    references: [mabarSessions.id],
  }),
  players: many(matchPlayers),
}));

export const matchPlayersRelations = relations(matchPlayers, ({ one }) => ({
  match: one(matches, {
    fields: [matchPlayers.matchId],
    references: [matches.id],
  }),
  player: one(sessionPlayers, {
    fields: [matchPlayers.playerId],
    references: [sessionPlayers.id],
  }),
}));

export const PLAYER_CLASSES = ["A", "B", "C", "D", "E", "F"] as const;
export type PlayerClass = (typeof PLAYER_CLASSES)[number];
export type SessionStatus = "open" | "ongoing" | "completed";
export type MatchStatus = "ongoing" | "completed";
export type TeamSide = "A" | "B";
