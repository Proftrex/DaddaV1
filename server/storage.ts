import {
  users,
  professionals,
  kycDocuments,
  wallets,
  consultations,
  chatMessages,
  transactions,
  reports,
  workHistory,
  userFavorites,
  type User,
  type UpsertUser,
  type Professional,
  type InsertProfessional,
  type KycDocument,
  type InsertKycDocument,
  type Wallet,
  type Consultation,
  type InsertConsultation,
  type ChatMessage,
  type InsertChatMessage,
  type Transaction,
  type InsertTransaction,
  type Report,
  type InsertReport,
  type WorkHistory,
  type InsertWorkHistory,
  type UserFavorite,
  type InsertUserFavorite,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, isNotNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProfile(id: string, profileData: Partial<UpsertUser>): Promise<User>;
  
  // Professional operations
  createProfessional(professionalData: InsertProfessional & { userId: string }): Promise<Professional>;
  getProfessional(id: string): Promise<Professional | undefined>;
  getProfessionalByUserId(userId: string): Promise<Professional | undefined>;
  getProfessionalWithUserByUserId(userId: string): Promise<(Professional & { user: User }) | undefined>;
  getAvailableProfessionals(): Promise<(Professional & { user: User })[]>;
  updateProfessionalAvailability(id: string, status: "available" | "busy" | "offline"): Promise<void>;
  
  // Wallet operations
  getOrCreateWallet(userId: string): Promise<Wallet>;
  updateWalletBalance(userId: string, balance: number, escrowBalance?: number): Promise<void>;
  
  // KYC operations
  createKycDocument(kycData: InsertKycDocument & { userId: string }): Promise<KycDocument>;
  getKycDocumentByUserId(userId: string): Promise<KycDocument | undefined>;
  getPendingKycDocuments(): Promise<(KycDocument & { user: User })[]>;
  updateKycStatus(id: string, status: "approved" | "rejected", reviewerId: string, notes?: string): Promise<void>;
  
  // Consultation operations
  createConsultation(consultationData: InsertConsultation): Promise<Consultation>;
  getActiveConsultations(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]>;
  getPendingConsultations(professionalUserId: string): Promise<(Consultation & { user: User })[]>;
  getUserPendingConsultations(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]>;
  acceptConsultation(consultationId: string): Promise<void>;
  cancelConsultation(consultationId: string): Promise<void>;
  getConsultationHistory(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]>;
  endConsultation(id: string, durationMinutes: number, totalCost: number): Promise<void>;
  rateConsultation(id: string, rating: number, review: string, isFromUser: boolean): Promise<void>;
  processConsultationPayment(consultationId: string): Promise<{ userPaid: boolean; professionalPaid: boolean }>;
  
  // Chat operations
  addChatMessage(messageData: InsertChatMessage): Promise<ChatMessage>;
  getChatMessages(consultationId: string): Promise<(ChatMessage & { sender: User })[]>;
  
  // Transaction operations
  createTransaction(transactionData: InsertTransaction): Promise<Transaction>;
  getTransactions(userId?: string): Promise<(Transaction & { user: User })[]>;
  updateTransactionStatus(id: string, status: "completed" | "failed" | "cancelled"): Promise<void>;
  
  // Report operations
  createReport(reportData: InsertReport): Promise<Report>;
  getReports(status?: "pending" | "investigating" | "resolved" | "dismissed"): Promise<(Report & { reporter: User; reportedUser: User })[]>;
  updateReportStatus(id: string, status: "investigating" | "resolved" | "dismissed", reviewerId: string, resolution?: string): Promise<void>;
  
  // User type management
  updateUserType(id: string, userType: "personal" | "professional" | "admin"): Promise<void>;
  
  // Work History operations
  createWorkHistory(workHistoryData: InsertWorkHistory): Promise<WorkHistory>;
  getWorkHistory(professionalId: string): Promise<WorkHistory[]>;
  updateWorkHistory(id: string, workHistoryData: Partial<InsertWorkHistory>): Promise<WorkHistory>;
  deleteWorkHistory(id: string): Promise<void>;
  
  // User profile and consultation history operations
  checkConsultationHistoryBetweenUsers(userId1: string, userId2: string): Promise<boolean>;
  getConsultationHistoryBetweenUsers(userId1: string, userId2: string): Promise<(Consultation & { professional: Professional & { user: User } })[]>;
  
  // Favorites operations
  addToFavorites(userId: string, professionalId: string): Promise<UserFavorite>;
  removeFromFavorites(userId: string, professionalId: string): Promise<void>;
  getUserFavorites(userId: string): Promise<(Professional & { user: User })[]>;
  isFavorite(userId: string, professionalId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // Helper function to calculate actual ratings and consultation counts
  private async calculateProfessionalStats(professionalId: string): Promise<{ totalConsultations: number; averageRating: string }> {
    const statsResult = await db
      .select({
        totalConsultations: sql<number>`COUNT(*)::int`,
        averageRating: sql<number>`COALESCE(AVG(user_rating::numeric), 0)::numeric`,
      })
      .from(consultations)
      .where(
        and(
          eq(consultations.professionalId, professionalId),
          eq(consultations.status, "completed"),
          isNotNull(consultations.userRating)
        )
      );

    const stats = statsResult[0] || { totalConsultations: 0, averageRating: 0 };
    return {
      totalConsultations: stats.totalConsultations,
      averageRating: Number(stats.averageRating).toFixed(1),
    };
  }

  // Helper function to enrich a single professional with real stats
  private async enrichProfessionalWithStats(professional: Professional & { user: User }): Promise<Professional & { user: User }> {
    const stats = await this.calculateProfessionalStats(professional.id);
    return {
      ...professional,
      totalConsultations: stats.totalConsultations,
      averageRating: stats.averageRating,
    };
  }
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }
  
  async updateUserType(id: string, userType: "personal" | "professional" | "admin"): Promise<void> {
    await db
      .update(users)
      .set({ userType, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async updateUserProfile(id: string, profileData: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(profileData)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Professional operations
  async createProfessional(professionalData: InsertProfessional & { userId: string }): Promise<Professional> {
    const [professional] = await db
      .insert(professionals)
      .values(professionalData)
      .returning();
    return professional;
  }

  async getProfessional(id: string): Promise<Professional | undefined> {
    const [professional] = await db
      .select()
      .from(professionals)
      .where(eq(professionals.id, id));
    return professional;
  }

  async getProfessionalByUserId(userId: string): Promise<Professional | undefined> {
    const [professional] = await db
      .select()
      .from(professionals)
      .where(eq(professionals.userId, userId));
    return professional;
  }

  async getProfessionalWithUserByUserId(userId: string): Promise<(Professional & { user: User }) | undefined> {
    const results = await db
      .select()
      .from(professionals)
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(eq(professionals.userId, userId));
    
    if (results.length === 0) {
      return undefined;
    }
    
    const result = results[0];
    const professional = {
      ...result.professionals,
      user: result.users,
    };
    
    return await this.enrichProfessionalWithStats(professional);
  }

  async getAvailableProfessionals(): Promise<(Professional & { user: User })[]> {
    const results = await db
      .select()
      .from(professionals)
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(eq(professionals.availabilityStatus, "available"))
      .orderBy(desc(professionals.averageRating));
    
    // Calculate actual ratings and consultation counts for all professionals
    const professionalsWithStats = await Promise.all(
      results.map(async (result) => {
        return await this.enrichProfessionalWithStats({
          ...result.professionals,
          user: result.users,
        });
      })
    );
    
    // Re-sort by actual average rating
    return professionalsWithStats.sort((a, b) => 
      parseFloat(b.averageRating) - parseFloat(a.averageRating)
    );
  }

  async updateProfessionalAvailability(id: string, status: "available" | "busy" | "offline"): Promise<void> {
    await db
      .update(professionals)
      .set({ availabilityStatus: status, updatedAt: new Date() })
      .where(eq(professionals.id, id));
  }
  
  async updateProfessionalProfile(id: string, data: Partial<Professional>): Promise<void> {
    await db
      .update(professionals)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(professionals.id, id));
  }

  // Wallet operations
  async getOrCreateWallet(userId: string): Promise<Wallet> {
    const [existingWallet] = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, userId));
    
    if (existingWallet) {
      return existingWallet;
    }

    const [newWallet] = await db
      .insert(wallets)
      .values({ userId })
      .returning();
    return newWallet;
  }

  async updateWalletBalance(userId: string, balance: number, escrowBalance?: number): Promise<void> {
    const updateData: any = { balance: balance.toString(), updatedAt: new Date() };
    if (escrowBalance !== undefined) {
      updateData.escrowBalance = escrowBalance.toString();
    }

    await db
      .update(wallets)
      .set(updateData)
      .where(eq(wallets.userId, userId));
  }

  // KYC operations
  async createKycDocument(kycData: InsertKycDocument & { userId: string }): Promise<KycDocument> {
    const [kycDoc] = await db
      .insert(kycDocuments)
      .values(kycData)
      .returning();
    return kycDoc;
  }

  async getKycDocumentByUserId(userId: string): Promise<KycDocument | undefined> {
    const [kycDoc] = await db
      .select()
      .from(kycDocuments)
      .where(eq(kycDocuments.userId, userId));
    return kycDoc;
  }

  async getPendingKycDocuments(): Promise<(KycDocument & { user: User })[]> {
    const results = await db
      .select()
      .from(kycDocuments)
      .innerJoin(users, eq(kycDocuments.userId, users.id))
      .where(eq(kycDocuments.kycStatus, "pending"))
      .orderBy(desc(kycDocuments.submittedAt));
    
    return results.map(result => ({
      ...result.kyc_documents,
      user: result.users,
    }));
  }

  async updateKycStatus(id: string, status: "approved" | "rejected", reviewerId: string, notes?: string): Promise<void> {
    await db
      .update(kycDocuments)
      .set({
        kycStatus: status,
        reviewedBy: reviewerId,
        reviewNotes: notes,
        reviewedAt: new Date(),
      })
      .where(eq(kycDocuments.id, id));
  }

  // Consultation operations
  async createConsultation(consultationData: InsertConsultation): Promise<Consultation> {
    const [consultation] = await db
      .insert(consultations)
      .values(consultationData)
      .returning();
    return consultation;
  }

  async getActiveConsultations(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]> {
    const results = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(and(
        or(
          eq(consultations.userId, userId), // User's consultations
          eq(professionals.userId, userId)  // Professional's consultations
        ),
        eq(consultations.status, "active") // Only truly active consultations
      ))
      .orderBy(desc(consultations.startTime));
    
    return results.map(result => ({
      ...result.consultations,
      professional: {
        ...result.professionals,
        user: result.users,
      },
    }));
  }

  async getConsultationsForRating(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]> {
    const results = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(and(
        or(
          eq(consultations.userId, userId), // User's consultations
          eq(professionals.userId, userId)  // Professional's consultations
        ),
        eq(consultations.status, "completed") // Completed consultations needing rating
      ))
      .orderBy(desc(consultations.startTime));
    
    return results.map(result => ({
      ...result.consultations,
      professional: {
        ...result.professionals,
        user: result.users,
      },
    }));
  }

  async getPendingConsultations(professionalUserId: string): Promise<(Consultation & { user: User })[]> {
    // First get the professional record for this user
    const professional = await this.getProfessionalByUserId(professionalUserId);
    if (!professional) {
      return [];
    }

    const results = await db
      .select()
      .from(consultations)
      .innerJoin(users, eq(consultations.userId, users.id))
      .where(and(
        eq(consultations.professionalId, professional.id),
        eq(consultations.status, "pending")
      ))
      .orderBy(desc(consultations.createdAt));
    
    return results.map(result => ({
      ...result.consultations,
      user: result.users,
    }));
  }

  async getUserPendingConsultations(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]> {
    const results = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(and(
        eq(consultations.userId, userId),
        eq(consultations.status, "pending")
      ))
      .orderBy(desc(consultations.createdAt));
    
    return results.map(result => ({
      ...result.consultations,
      professional: {
        ...result.professionals,
        user: result.users,
      },
    }));
  }

  async acceptConsultation(consultationId: string): Promise<void> {
    await db
      .update(consultations)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(consultations.id, consultationId));
  }

  async cancelConsultation(consultationId: string): Promise<void> {
    await db
      .update(consultations)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(consultations.id, consultationId));
  }

  async getConsultationById(consultationId: string, userId: string): Promise<(Consultation & { professional: Professional & { user: User } }) | null> {
    const results = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(and(
        eq(consultations.id, consultationId),
        or(
          eq(consultations.userId, userId), // User is participant
          eq(professionals.userId, userId) // User is the professional
        )
      ));
    
    if (results.length === 0) {
      return null;
    }
    
    const result = results[0];
    return {
      ...result.consultations,
      professional: {
        ...result.professionals,
        user: result.users,
      },
    };
  }

  async getConsultationHistory(userId: string): Promise<(Consultation & { professional: Professional & { user: User } })[]> {
    const results = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(users, eq(professionals.userId, users.id))
      .where(and(
        or(
          eq(consultations.userId, userId), // User's consultations
          eq(professionals.userId, userId)  // Professional's consultations
        ),
        eq(consultations.status, "completed")
      ))
      .orderBy(desc(consultations.endTime));
    
    // Enrich professionals with actual stats
    const consultationsWithStats = await Promise.all(
      results.map(async (result) => {
        const enrichedProfessional = await this.enrichProfessionalWithStats({
          ...result.professionals,
          user: result.users,
        });
        
        return {
          ...result.consultations,
          professional: enrichedProfessional,
        };
      })
    );
    
    return consultationsWithStats;
  }

  async endConsultation(id: string, durationMinutes: number, totalCost: number): Promise<void> {
    await db
      .update(consultations)
      .set({
        status: "completed",
        endTime: new Date(),
        durationMinutes,
        totalCost: totalCost.toString(),
        updatedAt: new Date(),
      })
      .where(eq(consultations.id, id));
  }

  async rateConsultation(id: string, rating: number, review: string, isFromUser: boolean): Promise<void> {
    const updateData = isFromUser
      ? { userRating: rating, userReview: review }
      : { professionalRating: rating, professionalReview: review };
    
    await db
      .update(consultations)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(consultations.id, id));
  }

  async processConsultationPayment(consultationId: string): Promise<{ userPaid: boolean; professionalPaid: boolean }> {
    console.log('Processing consultation payment for:', consultationId);
    
    // Get consultation details with all necessary information
    const [consultation] = await db
      .select()
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .where(eq(consultations.id, consultationId));

    if (!consultation) {
      throw new Error("Consultation not found");
    }

    const totalCost = parseFloat(consultation.consultations.totalCost || "0");
    const userId = consultation.consultations.userId;
    const professionalUserId = consultation.professionals.userId;

    console.log('Payment details:', {
      totalCost,
      userRating: consultation.consultations.userRating,
      professionalRating: consultation.consultations.professionalRating,
      bothRated: consultation.consultations.userRating && consultation.consultations.professionalRating
    });

    // Check if both parties have rated each other
    const bothRated = consultation.consultations.userRating && consultation.consultations.professionalRating;

    if (!bothRated) {
      console.log('Both parties have not rated yet, skipping payment');
      return { userPaid: false, professionalPaid: false };
    }
    
    if (totalCost <= 0) {
      console.log('Total cost is 0, skipping payment');
      return { userPaid: false, professionalPaid: false };
    }

    // Get user and professional wallets
    const [userWallet] = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, userId));

    const [professionalWallet] = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, professionalUserId));

    if (!userWallet || !professionalWallet) {
      throw new Error("Wallet not found");
    }

    const userBalance = parseFloat(userWallet.balance);

    // Check if user has sufficient balance
    if (userBalance < totalCost) {
      throw new Error("Insufficient balance");
    }

    // Transfer funds: Deduct from user, add to professional
    await db
      .update(wallets)
      .set({ 
        balance: (userBalance - totalCost).toString(),
        updatedAt: new Date() 
      })
      .where(eq(wallets.userId, userId));

    const professionalBalance = parseFloat(professionalWallet.balance);
    await db
      .update(wallets)
      .set({ 
        balance: (professionalBalance + totalCost).toString(),
        updatedAt: new Date() 
      })
      .where(eq(wallets.userId, professionalUserId));

    // Create transaction records
    await this.createTransaction({
      userId: userId,
      consultationId: consultationId,
      type: "payment",
      amount: `-${totalCost}`,
      status: "completed",
      description: `Payment for consultation with professional`,
    });

    await this.createTransaction({
      userId: professionalUserId,
      consultationId: consultationId,
      type: "payment",
      amount: totalCost.toString(),
      status: "completed",
      description: `Payment received from consultation`,
    });

    console.log('Payment processing completed successfully. Funds transferred:', totalCost);
    return { userPaid: true, professionalPaid: true };
  }

  // Chat operations
  async addChatMessage(messageData: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db
      .insert(chatMessages)
      .values(messageData)
      .returning();
    return message;
  }

  async getChatMessages(consultationId: string): Promise<(ChatMessage & { sender: User })[]> {
    const results = await db
      .select()
      .from(chatMessages)
      .innerJoin(users, eq(chatMessages.senderId, users.id))
      .where(eq(chatMessages.consultationId, consultationId))
      .orderBy(chatMessages.sentAt);
    
    return results.map(result => ({
      ...result.chat_messages,
      sender: result.users,
    }));
  }

  // Transaction operations
  async createTransaction(transactionData: InsertTransaction): Promise<Transaction> {
    const [transaction] = await db
      .insert(transactions)
      .values(transactionData)
      .returning();
    return transaction;
  }

  async getTransactions(userId?: string): Promise<(Transaction & { user: User })[]> {
    const results = await db
      .select()
      .from(transactions)
      .innerJoin(users, eq(transactions.userId, users.id))
      .where(userId ? eq(transactions.userId, userId) : sql`true`)
      .orderBy(desc(transactions.createdAt));
    
    return results.map(result => ({
      ...result.transactions,
      user: result.users,
    }));
  }

  async updateTransactionStatus(id: string, status: "completed" | "failed" | "cancelled"): Promise<void> {
    await db
      .update(transactions)
      .set({ status, updatedAt: new Date() })
      .where(eq(transactions.id, id));
  }

  // Report operations
  async createReport(reportData: InsertReport): Promise<Report> {
    const [report] = await db
      .insert(reports)
      .values(reportData)
      .returning();
    return report;
  }

  async getReports(status?: "pending" | "investigating" | "resolved" | "dismissed"): Promise<(Report & { reporter: User; reportedUser: User })[]> {
    const reporterUser = alias(users, 'reporter_user');
    const reportedUserAlias = alias(users, 'reported_user');
    
    const results = await db
      .select({
        report: reports,
        reporter: reporterUser,
        reportedUser: reportedUserAlias,
      })
      .from(reports)
      .innerJoin(reporterUser, eq(reports.reporterId, reporterUser.id))
      .innerJoin(reportedUserAlias, eq(reports.reportedUserId, reportedUserAlias.id))
      .where(status ? eq(reports.status, status) : sql`true`)
      .orderBy(desc(reports.createdAt));
    
    return results.map(result => ({
      ...result.report,
      reporter: result.reporter,
      reportedUser: result.reportedUser,
    }));
  }

  async updateReportStatus(id: string, status: "investigating" | "resolved" | "dismissed", reviewerId: string, resolution?: string): Promise<void> {
    await db
      .update(reports)
      .set({
        status,
        reviewedBy: reviewerId,
        resolution,
        updatedAt: new Date(),
      })
      .where(eq(reports.id, id));
  }

  // Work History operations
  async createWorkHistory(workHistoryData: InsertWorkHistory): Promise<WorkHistory> {
    const [workHistoryEntry] = await db
      .insert(workHistory)
      .values(workHistoryData)
      .returning();
    return workHistoryEntry;
  }

  async getWorkHistory(professionalId: string): Promise<WorkHistory[]> {
    return await db
      .select()
      .from(workHistory)
      .where(eq(workHistory.professionalId, professionalId))
      .orderBy(desc(workHistory.startDate));
  }

  async updateWorkHistory(id: string, workHistoryData: Partial<InsertWorkHistory>): Promise<WorkHistory> {
    const [updatedWorkHistory] = await db
      .update(workHistory)
      .set({
        ...workHistoryData,
        updatedAt: new Date(),
      })
      .where(eq(workHistory.id, id))
      .returning();
    return updatedWorkHistory;
  }

  async deleteWorkHistory(id: string): Promise<void> {
    await db
      .delete(workHistory)
      .where(eq(workHistory.id, id));
  }

  // User profile and consultation history operations
  async checkConsultationHistoryBetweenUsers(userId1: string, userId2: string): Promise<boolean> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(consultations)
      .where(
        or(
          and(eq(consultations.userId, userId1), eq(consultations.professionalId, userId2)),
          and(eq(consultations.userId, userId2), eq(consultations.professionalId, userId1))
        )
      );
    
    return (result[0]?.count || 0) > 0;
  }

  async getConsultationHistoryBetweenUsers(userId1: string, userId2: string): Promise<(Consultation & { professional: Professional & { user: User } })[]> {
    const professionalUsers = alias(users, "professionalUsers");
    
    return await db
      .select({
        id: consultations.id,
        userId: consultations.userId,
        professionalId: consultations.professionalId,
        communicationMethod: consultations.communicationMethod,
        status: consultations.status,
        startTime: consultations.startTime,
        endTime: consultations.endTime,
        durationMinutes: consultations.durationMinutes,
        rate: consultations.rate,
        totalCost: consultations.totalCost,
        userRating: consultations.userRating,
        professionalRating: consultations.professionalRating,
        userReview: consultations.userReview,
        professionalReview: consultations.professionalReview,
        createdAt: consultations.createdAt,
        updatedAt: consultations.updatedAt,
        professional: {
          id: professionals.id,
          userId: professionals.userId,
          profession: professionals.profession,
          expertise: professionals.expertise,
          yearsOfExperience: professionals.yearsOfExperience,
          bio: professionals.bio,
          chatRate: professionals.chatRate,
          voiceRate: professionals.voiceRate,
          videoRate: professionals.videoRate,
          communicationMethods: professionals.communicationMethods,
          availabilityStatus: professionals.availabilityStatus,
          totalConsultations: professionals.totalConsultations,
          averageRating: professionals.averageRating,
          createdAt: professionals.createdAt,
          updatedAt: professionals.updatedAt,
          user: {
            id: professionalUsers.id,
            email: professionalUsers.email,
            firstName: professionalUsers.firstName,
            lastName: professionalUsers.lastName,
            profileImageUrl: professionalUsers.profileImageUrl,
            userType: professionalUsers.userType,
            mobileNumber: professionalUsers.mobileNumber,
            dateOfBirth: professionalUsers.dateOfBirth,
            mothersMaidenName: professionalUsers.mothersMaidenName,
            region: professionalUsers.region,
            province: professionalUsers.province,
            municipality: professionalUsers.municipality,
            barangay: professionalUsers.barangay,
            houseNumberStreet: professionalUsers.houseNumberStreet,
            location: professionalUsers.location,
            createdAt: professionalUsers.createdAt,
            updatedAt: professionalUsers.updatedAt,
          }
        }
      })
      .from(consultations)
      .innerJoin(professionals, eq(consultations.professionalId, professionals.id))
      .innerJoin(professionalUsers, eq(professionals.userId, professionalUsers.id))
      .where(
        and(
          or(
            and(eq(consultations.userId, userId1), eq(consultations.professionalId, userId2)),
            and(eq(consultations.userId, userId2), eq(consultations.professionalId, userId1))
          ),
          eq(consultations.status, "completed")
        )
      )
      .orderBy(desc(consultations.endTime));
  }

  // Favorites operations
  async addToFavorites(userId: string, professionalId: string): Promise<UserFavorite> {
    const [favorite] = await db
      .insert(userFavorites)
      .values({ userId, professionalId })
      .returning();
    return favorite;
  }

  async removeFromFavorites(userId: string, professionalId: string): Promise<void> {
    await db
      .delete(userFavorites)
      .where(
        and(
          eq(userFavorites.userId, userId),
          eq(userFavorites.professionalId, professionalId)
        )
      );
  }

  async getUserFavorites(userId: string): Promise<(Professional & { user: User })[]> {
    const favoriteUsers = alias(users, 'favoriteUsers');
    
    const result = await db
      .select()
      .from(userFavorites)
      .innerJoin(professionals, eq(userFavorites.professionalId, professionals.id))
      .innerJoin(favoriteUsers, eq(professionals.userId, favoriteUsers.id))
      .where(eq(userFavorites.userId, userId))
      .orderBy(desc(userFavorites.createdAt));
    
    // Calculate actual ratings and consultation counts for all favorite professionals
    const favoritesWithStats = await Promise.all(
      result.map(async (row) => {
        return await this.enrichProfessionalWithStats({
          ...row.professionals,
          user: row.favoriteUsers
        });
      })
    );
    
    return favoritesWithStats;
  }

  async isFavorite(userId: string, professionalId: string): Promise<boolean> {
    const [favorite] = await db
      .select()
      .from(userFavorites)
      .where(
        and(
          eq(userFavorites.userId, userId),
          eq(userFavorites.professionalId, professionalId)
        )
      );
    return !!favorite;
  }
}

export const storage = new DatabaseStorage();
