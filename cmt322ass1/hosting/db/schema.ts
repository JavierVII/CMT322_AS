// Drizzle source corresponding to schema.sql; root deployment generates migrations.
import { sql } from 'drizzle-orm';
import { sqliteTable, text, integer, index, uniqueIndex, primaryKey, check } from 'drizzle-orm/sqlite-core';

export const accountUsers = sqliteTable('account_users', {
  id: text('id').primaryKey(), authIssuer: text('auth_issuer').notNull(), authUid: text('auth_uid').notNull(),
  role: text('role').notNull().default('user'), status: text('status').notNull().default('active'),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
}, table => [
  uniqueIndex('account_user_identity_idx').on(table.authIssuer, table.authUid),
  check('account_role_check', sql`${table.role} IN ('user','admin')`),
  check('account_status_check', sql`${table.status} IN ('active','disabled')`),
]);
export const userProfiles = sqliteTable('user_profiles', {
  userId: text('user_id').primaryKey().references(() => accountUsers.id),
  displayName: text('display_name').notNull().default(''), email: text('email').notNull(),
  locale: text('locale').notNull().default('en'), profileComplete: integer('profile_complete').notNull().default(0),
  updatedAt: text('updated_at').notNull(),
}, table => [check('profile_complete_check', sql`${table.profileComplete} IN (0,1)`)]);
export const userStakeholders = sqliteTable('user_stakeholders', {
  userId: text('user_id').notNull().references(() => accountUsers.id), stakeholder: text('stakeholder').notNull(),
}, table => [primaryKey({ columns: [table.userId, table.stakeholder] }),
  check('stakeholder_check', sql`${table.stakeholder} IN ('resident','commuter','visitor','business','customer','project-team','contractor','other')`)]);
export const accountSessions = sqliteTable('account_sessions', {
  tokenHash: text('token_hash').primaryKey(), userId: text('user_id').notNull().references(() => accountUsers.id),
  authUid: text('auth_uid').notNull(), expiresAt: integer('expires_at').notNull(),
  recoveryUntil: integer('recovery_until').notNull().default(0), createdAt: text('created_at').notNull(),
  lastActivityAt: integer('last_activity_at').notNull().default(0),
}, table => [index('account_sessions_user_idx').on(table.userId), index('account_sessions_expiry_idx').on(table.expiresAt)]);
export const feedback = sqliteTable('feedback', {
  id: text('id').primaryKey(), requestId: text('request_id').notNull().unique(),
  payloadHash: text('payload_hash').notNull(), queryTokenHash: text('query_token_hash').notNull(),
  category: text('category').notNull(), title: text('title').notNull(), description: text('description').notNull(),
  email: text('email'), ownerUserId: text('owner_user_id').references(() => accountUsers.id), locationId: text('location_id').notNull(), locationNameSnapshot: text('location_name_snapshot').notNull(),
  source: text('source').notNull(), locale: text('locale').notNull(),
  submittedAt: text('submitted_at').notNull(), consentAcceptedAt: text('consent_accepted_at').notNull(), updatedAt: text('updated_at').notNull(),
  status: text('status').notNull(), version: integer('version').notNull().default(1),
  assignedTo: text('assigned_to').notNull().default(''), lastActionId: text('last_action_id').notNull(),
}, table => [
  index('feedback_submitted_idx').on(table.submittedAt, table.id),
  index('feedback_status_idx').on(table.status, table.submittedAt),
  index('feedback_source_location_idx').on(table.source, table.locationId),
  index('feedback_owner_idx').on(table.ownerUserId, table.submittedAt),
  check('feedback_category_check', sql`${table.category} IN ('complaint', 'enquiry', 'suggestion')`),
  check('feedback_source_check', sql`${table.source} IN ('demo', 'official')`),
  check('feedback_status_check', sql`${table.status} IN ('Submitted', 'In Review', 'In Progress', 'Resolved')`),
  check('feedback_version_check', sql`${table.version} >= 1`),
]);
export const feedbackEvents = sqliteTable('feedback_events', {
  feedbackId: text('feedback_id').notNull().references(() => feedback.id),
  actionId: text('action_id').notNull(), actionHash: text('action_hash').notNull(), version: integer('version').notNull(),
  status: text('status').notNull(), previousStatus: text('previous_status'), timestamp: text('timestamp').notNull(),
  publicReply: text('public_reply').notNull().default(''), internalNote: text('internal_note').notNull().default(''),
  assignedTo: text('assigned_to').notNull().default(''), actorId: text('actor_id'), actorEmail: text('actor_email'),
  isPublic: integer('is_public').notNull(),
}, table => [
  primaryKey({ columns: [table.feedbackId, table.actionId] }),
  uniqueIndex('feedback_event_revision_idx').on(table.feedbackId, table.version),
  check('feedback_event_public_check', sql`${table.isPublic} IN (0, 1)`),
]);
export const feedbackRateLimits = sqliteTable('feedback_rate_limits', {
  key: text('key').primaryKey(), count: integer('count').notNull(), expiresAt: integer('expires_at').notNull(),
}, table => [index('feedback_rate_expiry_idx').on(table.expiresAt)]);

export const announcementOverrides = sqliteTable('announcement_overrides', {
  id: text('id').primaryKey(), valuesJson: text('values_json').notNull(), version: integer('version').notNull(),
  updatedAt: text('updated_at').notNull(), lastActionId: text('last_action_id').notNull(), deletedAt: text('deleted_at'),
}, table => [check('announcement_version_check', sql`${table.version} >= 1`)]);
export const announcementEvents = sqliteTable('announcement_events', {
  announcementId: text('announcement_id').notNull().references(() => announcementOverrides.id),
  actionId: text('action_id').notNull(), actionHash: text('action_hash').notNull(), version: integer('version').notNull(),
  timestamp: text('timestamp').notNull(), actorId: text('actor_id').notNull().references(() => accountUsers.id),
  actorEmail: text('actor_email').notNull(), changedFields: text('changed_fields').notNull(), valuesJson: text('values_json').notNull(), operation: text('operation').notNull().default('edit'),
}, table => [
  primaryKey({ columns: [table.announcementId, table.actionId] }),
  uniqueIndex('announcement_event_revision_idx').on(table.announcementId, table.version),
  check('announcement_event_version_check', sql`${table.version} >= 1`),
]);

export const businessOverrides = sqliteTable('business_overrides', {
  id: text('id').primaryKey(), valuesJson: text('values_json').notNull(), version: integer('version').notNull(),
  updatedAt: text('updated_at').notNull(), lastActionId: text('last_action_id').notNull(), deletedAt: text('deleted_at'),
}, table => [check('business_version_check', sql`${table.version} >= 1`)]);
export const businessEvents = sqliteTable('business_events', {
  businessId: text('business_id').notNull().references(() => businessOverrides.id),
  actionId: text('action_id').notNull(), actionHash: text('action_hash').notNull(), version: integer('version').notNull(),
  timestamp: text('timestamp').notNull(), actorId: text('actor_id').notNull().references(() => accountUsers.id),
  actorEmail: text('actor_email').notNull(), changedFields: text('changed_fields').notNull(), valuesJson: text('values_json').notNull(), operation: text('operation').notNull().default('edit'),
}, table => [
  primaryKey({ columns: [table.businessId, table.actionId] }),
  uniqueIndex('business_event_revision_idx').on(table.businessId, table.version),
  check('business_event_version_check', sql`${table.version} >= 1`),
]);

export const scenarioOverrides = sqliteTable('scenario_overrides', {
  id: text('id').primaryKey(), valuesJson: text('values_json').notNull(), version: integer('version').notNull(),
  updatedAt: text('updated_at').notNull(), lastActionId: text('last_action_id').notNull(),
}, table => [check('scenario_version_check', sql`${table.version} >= 1`)]);
export const scenarioEvents = sqliteTable('scenario_events', {
  scenarioId: text('scenario_id').notNull().references(() => scenarioOverrides.id),
  actionId: text('action_id').notNull(), actionHash: text('action_hash').notNull(), version: integer('version').notNull(),
  timestamp: text('timestamp').notNull(), actorId: text('actor_id').notNull().references(() => accountUsers.id),
  actorEmail: text('actor_email').notNull(), changedFields: text('changed_fields').notNull(), valuesJson: text('values_json').notNull(),
}, table => [
  primaryKey({ columns: [table.scenarioId, table.actionId] }),
  uniqueIndex('scenario_event_revision_idx').on(table.scenarioId, table.version),
  check('scenario_event_version_check', sql`${table.version} >= 1`),
]);
