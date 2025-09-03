import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// Enums
export const userTypeEnum = pgEnum("user_type", ["personal", "professional", "admin"]);
export const accountStatusEnum = pgEnum("account_status", ["pending", "active", "suspended", "rejected"]);
export const kycStatusEnum = pgEnum("kyc_status", ["pending", "approved", "rejected"]);
export const communicationMethodEnum = pgEnum("communication_method", ["chat", "voice", "video"]);
export const consultationStatusEnum = pgEnum("consultation_status", ["pending", "active", "completed", "cancelled"]);
export const transactionTypeEnum = pgEnum("transaction_type", ["deposit", "withdrawal", "payment", "refund"]);
export const transactionStatusEnum = pgEnum("transaction_status", ["pending", "completed", "failed", "cancelled"]);
export const reportStatusEnum = pgEnum("report_status", ["pending", "investigating", "resolved", "dismissed"]);
export const availabilityStatusEnum = pgEnum("availability_status", ["available", "busy", "offline"]);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  userType: userTypeEnum("user_type").notNull().default("personal"),
  accountStatus: accountStatusEnum("account_status").notNull().default("pending"),
  mobileNumber: varchar("mobile_number"),
  dateOfBirth: varchar("date_of_birth"),
  mothersMaidenName: varchar("mothers_maiden_name"),
  region: varchar("region"),
  province: varchar("province"),
  municipality: varchar("municipality"),
  barangay: varchar("barangay"),
  houseNumberStreet: text("house_number_street"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Professional profiles
export const professionals = pgTable("professionals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  profession: text("profession").notNull(),
  expertise: text("expertise").notNull(),
  yearsOfExperience: integer("years_of_experience").notNull(),
  bio: text("bio"),
  chatRate: decimal("chat_rate", { precision: 10, scale: 2 }).notNull(), // per hour
  voiceRate: decimal("voice_rate", { precision: 10, scale: 2 }).notNull(), // per minute  
  videoRate: decimal("video_rate", { precision: 10, scale: 2 }).notNull(), // per minute
  communicationMethods: communicationMethodEnum("communication_methods").array().notNull(),
  availabilityStatus: availabilityStatusEnum("availability_status").notNull().default("offline"),
  totalConsultations: integer("total_consultations").notNull().default(0),
  averageRating: decimal("average_rating", { precision: 3, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Work History
export const workHistory = pgTable("work_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  professionalId: varchar("professional_id").references(() => professionals.id).notNull(),
  companyName: text("company_name").notNull(),
  jobTitle: text("job_title").notNull(),
  startDate: varchar("start_date").notNull(), // YYYY-MM format
  endDate: varchar("end_date"), // YYYY-MM format, null for current job
  description: text("description"),
  isCurrentJob: boolean("is_current_job").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// KYC Documents
export const kycDocuments = pgTable("kyc_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  idDocumentUrl: text("id_document_url"),
  selfieUrl: text("selfie_url"),
  professionalCredentialUrl: text("professional_credential_url"),
  kycStatus: kycStatusEnum("kyc_status").notNull().default("pending"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewNotes: text("review_notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

// Wallets/Balance tracking
export const wallets = pgTable("wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  balance: decimal("balance", { precision: 15, scale: 2 }).notNull().default("0.00"),
  escrowBalance: decimal("escrow_balance", { precision: 15, scale: 2 }).notNull().default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Consultations
export const consultations = pgTable("consultations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  professionalId: varchar("professional_id").references(() => professionals.id).notNull(),
  communicationMethod: communicationMethodEnum("communication_method").notNull(),
  status: consultationStatusEnum("status").notNull().default("pending"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  durationMinutes: integer("duration_minutes"),
  rate: decimal("rate", { precision: 10, scale: 2 }).notNull(),
  totalCost: decimal("total_cost", { precision: 10, scale: 2 }),
  userRating: integer("user_rating"), // 1-5 stars
  professionalRating: integer("professional_rating"), // 1-5 stars
  userReview: text("user_review"),
  professionalReview: text("professional_review"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Chat messages
export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  consultationId: varchar("consultation_id").references(() => consultations.id).notNull(),
  senderId: varchar("sender_id").references(() => users.id).notNull(),
  message: text("message").notNull(),
  sentAt: timestamp("sent_at").defaultNow(),
});

// Transactions
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  consultationId: varchar("consultation_id").references(() => consultations.id),
  type: transactionTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  status: transactionStatusEnum("status").notNull().default("pending"),
  description: text("description"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User Favorites
export const userFavorites = pgTable("user_favorites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  professionalId: varchar("professional_id").references(() => professionals.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueUserProfessional: unique().on(table.userId, table.professionalId),
}));

// Reports
export const reports = pgTable("reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reporterId: varchar("reporter_id").references(() => users.id).notNull(),
  reportedUserId: varchar("reported_user_id").references(() => users.id).notNull(),
  consultationId: varchar("consultation_id").references(() => consultations.id),
  reason: text("reason").notNull(),
  description: text("description"),
  evidenceUrl: text("evidence_url"),
  status: reportStatusEnum("status").notNull().default("pending"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  resolution: text("resolution"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  professional: one(professionals, { fields: [users.id], references: [professionals.userId] }),
  wallet: one(wallets, { fields: [users.id], references: [wallets.userId] }),
  kycDocument: one(kycDocuments, { fields: [users.id], references: [kycDocuments.userId] }),
  consultations: many(consultations),
  sentMessages: many(chatMessages),
  transactions: many(transactions),
  favorites: many(userFavorites),
  reportsMade: many(reports, { relationName: "reporter" }),
  reportsReceived: many(reports, { relationName: "reported" }),
}));

export const professionalsRelations = relations(professionals, ({ one, many }) => ({
  user: one(users, { fields: [professionals.userId], references: [users.id] }),
  consultations: many(consultations),
  favoritedBy: many(userFavorites),
}));

export const consultationsRelations = relations(consultations, ({ one, many }) => ({
  user: one(users, { fields: [consultations.userId], references: [users.id] }),
  professional: one(professionals, { fields: [consultations.professionalId], references: [professionals.id] }),
  messages: many(chatMessages),
  transactions: many(transactions),
  reports: many(reports),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  consultation: one(consultations, { fields: [chatMessages.consultationId], references: [consultations.id] }),
  sender: one(users, { fields: [chatMessages.senderId], references: [users.id] }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, { fields: [transactions.userId], references: [users.id] }),
  consultation: one(consultations, { fields: [transactions.consultationId], references: [consultations.id] }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  reporter: one(users, { fields: [reports.reporterId], references: [users.id], relationName: "reporter" }),
  reportedUser: one(users, { fields: [reports.reportedUserId], references: [users.id], relationName: "reported" }),
  consultation: one(consultations, { fields: [reports.consultationId], references: [consultations.id] }),
  reviewer: one(users, { fields: [reports.reviewedBy], references: [users.id] }),
}));

export const kycDocumentsRelations = relations(kycDocuments, ({ one }) => ({
  user: one(users, { fields: [kycDocuments.userId], references: [users.id] }),
  reviewer: one(users, { fields: [kycDocuments.reviewedBy], references: [users.id] }),
}));

export const walletsRelations = relations(wallets, ({ one }) => ({
  user: one(users, { fields: [wallets.userId], references: [users.id] }),
}));

export const userFavoritesRelations = relations(userFavorites, ({ one }) => ({
  user: one(users, { fields: [userFavorites.userId], references: [users.id] }),
  professional: one(professionals, { fields: [userFavorites.professionalId], references: [professionals.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProfessionalSchema = createInsertSchema(professionals).omit({
  id: true,
  userId: true,
  totalConsultations: true,
  averageRating: true,
  createdAt: true,
  updatedAt: true,
});

export const insertKycDocumentSchema = createInsertSchema(kycDocuments).omit({
  id: true,
  kycStatus: true,
  reviewedBy: true,
  reviewNotes: true,
  submittedAt: true,
  reviewedAt: true,
});

export const insertConsultationSchema = createInsertSchema(consultations).omit({
  id: true,
  status: true,
  endTime: true,
  durationMinutes: true,
  totalCost: true,
  userRating: true,
  professionalRating: true,
  userReview: true,
  professionalReview: true,
  createdAt: true,
  updatedAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  sentAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReportSchema = createInsertSchema(reports).omit({
  id: true,
  status: true,
  reviewedBy: true,
  resolution: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWorkHistorySchema = createInsertSchema(workHistory).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Professional = typeof professionals.$inferSelect;
export type InsertProfessional = z.infer<typeof insertProfessionalSchema>;

export type KycDocument = typeof kycDocuments.$inferSelect;
export type InsertKycDocument = z.infer<typeof insertKycDocumentSchema>;

export type Wallet = typeof wallets.$inferSelect;

export type Consultation = typeof consultations.$inferSelect;
export type InsertConsultation = z.infer<typeof insertConsultationSchema>;

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Report = typeof reports.$inferSelect;
export type InsertReport = z.infer<typeof insertReportSchema>;

export type WorkHistory = typeof workHistory.$inferSelect;
export type InsertWorkHistory = z.infer<typeof insertWorkHistorySchema>;

export const insertUserFavoriteSchema = createInsertSchema(userFavorites).omit({
  id: true,
  createdAt: true,
});
export type UserFavorite = typeof userFavorites.$inferSelect;
export type InsertUserFavorite = z.infer<typeof insertUserFavoriteSchema>;
