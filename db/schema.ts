import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const applications = sqliteTable("applications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  jobId: text("job_id").notNull(),
  jobTitle: text("job_title").notNull(),
  company: text("company").notNull(),
  status: text("status").notNull().default("submitted"),
  matchScore: integer("match_score").notNull(),
  reviewScore: integer("review_score").notNull(),
  source: text("source").notNull(),
  contactEmail: text("contact_email").notNull().default(""),
  approvedSuggestionIds: text("approved_suggestion_ids").notNull().default("[]"),
  appliedAt: text("applied_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("applications_user_job_unique").on(table.userId, table.jobId),
]);

export const suggestionDecisions = sqliteTable("suggestion_decisions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  suggestionId: text("suggestion_id").notNull(),
  decision: text("decision", { enum: ["accepted", "rejected"] }).notNull(),
  decidedAt: text("decided_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("suggestion_decisions_user_suggestion_unique").on(table.userId, table.suggestionId),
]);

export const cvDocuments = sqliteTable("cv_documents", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  fileName: text("file_name").notNull(),
  objectKey: text("object_key").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  rawText: text("raw_text").notNull(),
  skillsJson: text("skills_json").notNull().default("[]"),
  experienceSummary: text("experience_summary").notNull().default(""),
  status: text("status").notNull().default("analyzed"),
  shareWithAdmin: integer("share_with_admin", { mode: "boolean" }).notNull().default(false),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("cv_documents_user_object_unique").on(table.userId, table.objectKey),
]);

export const jobListings = sqliteTable("job_listings", {
  id: text("id").primaryKey(),
  externalId: text("external_id").notNull(),
  source: text("source").notNull(),
  title: text("title").notNull(),
  company: text("company").notNull(),
  location: text("location").notNull().default("Remote"),
  remote: integer("remote", { mode: "boolean" }).notNull().default(false),
  url: text("url").notNull(),
  description: text("description").notNull().default(""),
  tagsJson: text("tags_json").notNull().default("[]"),
  publishedAt: text("published_at"),
  fetchedAt: text("fetched_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("job_listings_source_external_unique").on(table.source, table.externalId),
]);

export const emailConnections = sqliteTable("email_connections", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  provider: text("provider", { enum: ["gmail", "outlook"] }).notNull(),
  emailAddress: text("email_address").notNull(),
  status: text("status", { enum: ["saved", "connected"] }).notNull().default("saved"),
  accessTokenCipher: text("access_token_cipher"),
  refreshTokenCipher: text("refresh_token_cipher"),
  tokenExpiresAt: text("token_expires_at"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("email_connections_user_unique").on(table.userId),
]);

export const emailMessages = sqliteTable("email_messages", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  provider: text("provider").notNull(),
  externalId: text("external_id").notNull(),
  subject: text("subject").notNull(),
  sender: text("sender").notNull(),
  snippet: text("snippet").notNull().default(""),
  receivedAt: text("received_at").notNull(),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("email_messages_user_external_unique").on(table.userId, table.externalId),
]);

export const oauthStates = sqliteTable("oauth_states", {
  stateHash: text("state_hash").primaryKey(),
  userId: text("user_id").notNull(),
  provider: text("provider").notNull(),
  expiresAt: text("expires_at").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const applicationQueueItems = sqliteTable("application_queue_items", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  jobId: text("job_id").notNull(),
  jobTitle: text("job_title").notNull(),
  company: text("company").notNull(),
  jobUrl: text("job_url").notNull(),
  source: text("source").notNull(),
  matchScore: integer("match_score").notNull(),
  coverLetter: text("cover_letter").notNull(),
  screeningAnswersJson: text("screening_answers_json").notNull().default("[]"),
  status: text("status", { enum: ["prepared", "approved", "opened", "submitted", "skipped"] }).notNull().default("prepared"),
  batchId: text("batch_id"),
  preparedAt: text("prepared_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  approvedAt: text("approved_at"),
  submittedAt: text("submitted_at"),
}, (table) => [
  uniqueIndex("application_queue_user_job_unique").on(table.userId, table.jobId),
]);

export const applicationApprovalBatches = sqliteTable("application_approval_batches", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  consentText: text("consent_text").notNull(),
  snapshotHash: text("snapshot_hash").notNull(),
  itemCount: integer("item_count").notNull(),
  approvedAt: text("approved_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
