import { pgTable, uuid, text, timestamptz, pgEnum, boolean } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const memberRoleEnum = pgEnum('member_role', ['coach', 'captain', 'member'])

export const seasons = pgTable('seasons', {
  id:         uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name:       text('name').notNull(),
  isActive:   boolean('is_active').notNull().default(false),
  createdAt:  timestamptz('created_at').notNull().defaultNow(),
  archivedAt: timestamptz('archived_at'),
})

export const profiles = pgTable('profiles', {
  id:         uuid('id').primaryKey(),   // references auth.users(id) — FK in SQL migration
  fullName:   text('full_name').notNull(),
  role:       memberRoleEnum('role').notNull().default('member'),
  seasonId:   uuid('season_id').references(() => seasons.id),
  createdAt:  timestamptz('created_at').notNull().defaultNow(),
  archivedAt: timestamptz('archived_at'),
})
