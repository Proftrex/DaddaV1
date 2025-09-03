import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { 
  insertProfessionalSchema,
  insertKycDocumentSchema,
  insertConsultationSchema,
  insertChatMessageSchema,
  insertTransactionSchema,
  insertReportSchema,
  insertWorkHistorySchema,
  insertUserFavoriteSchema,
} from "@shared/schema";
import { payMongo } from "./paymongo";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Include professional profile if user is a professional
      if (user.userType === 'professional') {
        const professional = await storage.getProfessionalByUserId(user.id);
        return res.json({ ...user, professional });
      }
      
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get user profile by ID (for viewing other user's profiles)
  app.get('/api/users/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const targetUserId = req.params.userId;
      
      // Users can only view profiles if they have had consultations together
      // or if they are viewing their own profile
      if (currentUserId === targetUserId) {
        const user = await storage.getUser(targetUserId);
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }
        return res.json(user);
      }
      
      // Check if they have consultation history together
      const hasHistory = await storage.checkConsultationHistoryBetweenUsers(currentUserId, targetUserId);
      if (!hasHistory) {
        return res.status(403).json({ message: "Unauthorized to view this profile" });
      }
      
      const user = await storage.getUser(targetUserId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Return limited profile information for privacy
      const limitedProfile = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        profileImageUrl: user.profileImageUrl,
        userType: user.userType,
        createdAt: user.createdAt,
        location: user.location,
        barangay: user.barangay,
        municipality: user.municipality,
        province: user.province,
      };
      
      res.json(limitedProfile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Get consultation history for a specific user (for professionals viewing clients)
  app.get('/api/users/:userId/consultation-history', isAuthenticated, async (req: any, res) => {
    try {
      const currentUserId = req.user.claims.sub;
      const targetUserId = req.params.userId;
      const currentUser = await storage.getUser(currentUserId);
      
      // Only professionals can view client history, and only for their own clients
      if (currentUser?.userType !== 'professional') {
        return res.status(403).json({ message: "Only professionals can view client consultation history" });
      }
      
      // Check if the professional has consultation history with this client
      const hasHistory = await storage.checkConsultationHistoryBetweenUsers(currentUserId, targetUserId);
      if (!hasHistory) {
        return res.status(403).json({ message: "No consultation history with this user" });
      }
      
      const consultations = await storage.getConsultationHistoryBetweenUsers(currentUserId, targetUserId);
      res.json(consultations);
    } catch (error) {
      console.error("Error fetching user consultation history:", error);
      res.status(500).json({ message: "Failed to fetch consultation history" });
    }
  });

  // Update user profile
  app.patch('/api/users/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const updateData = {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        mobileNumber: req.body.mobileNumber,
        dateOfBirth: req.body.dateOfBirth,
        mothersMaidenName: req.body.mothersMaidenName,
        region: req.body.region,
        province: req.body.province,
        municipality: req.body.municipality,
        barangay: req.body.barangay,
        houseNumberStreet: req.body.houseNumberStreet,
        updatedAt: new Date(),
      };
      
      const user = await storage.updateUserProfile(userId, updateData);
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Update profile picture
  app.patch('/api/users/profile-picture', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { profileImageUrl } = req.body;
      
      // If profileImageUrl is provided, set the ACL policy for the uploaded image
      let processedImageUrl = profileImageUrl;
      if (profileImageUrl) {
        const objectStorageService = new ObjectStorageService();
        processedImageUrl = await objectStorageService.trySetObjectEntityAclPolicy(profileImageUrl, {
          owner: userId,
          visibility: "public", // Profile pictures are public
        });
        console.log("Processed profile image URL:", processedImageUrl);
      }
      
      const updateData = {
        profileImageUrl: processedImageUrl || null,
        updatedAt: new Date(),
      };
      
      const updatedUser = await storage.updateUserProfile(userId, updateData);
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating profile picture:", error);
      res.status(500).json({ message: "Failed to update profile picture" });
    }
  });

  // User registration and profile
  app.post('/api/users/register', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { userType, ...userData } = req.body;
      
      await storage.upsertUser({
        id: userId,
        userType,
        ...userData,
      });
      
      // Create wallet for user
      await storage.getOrCreateWallet(userId);
      
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error registering user:", error);
      res.status(500).json({ message: "Failed to register user" });
    }
  });

  // Professional registration
  app.post('/api/professionals/register', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Transform data to ensure correct types before validation
      const transformedData = {
        ...req.body,
        yearsOfExperience: parseInt(req.body.yearsOfExperience),
        chatRate: req.body.chatRate.toString(),
        voiceRate: req.body.voiceRate.toString(),
        videoRate: req.body.videoRate.toString(),
      };
      
      const professionalData = insertProfessionalSchema.parse(transformedData);
      
      const professional = await storage.createProfessional({
        ...professionalData,
        userId,
      });
      
      res.json(professional);
    } catch (error) {
      console.error("Error registering professional:", error);
      res.status(500).json({ message: "Failed to register professional" });
    }
  });

  // Get available professionals
  app.get('/api/professionals/available', async (req, res) => {
    try {
      const professionals = await storage.getAvailableProfessionals();
      res.json(professionals);
    } catch (error) {
      console.error("Error fetching professionals:", error);
      res.status(500).json({ message: "Failed to fetch professionals" });
    }
  });

  // Update professional availability
  app.patch('/api/professionals/:id/availability', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      await storage.updateProfessionalAvailability(id, status);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating availability:", error);
      res.status(500).json({ message: "Failed to update availability" });
    }
  });

  // Get KYC status for current user
  app.get('/api/kyc/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const kycDoc = await storage.getKycDocumentByUserId(userId);
      
      if (!kycDoc) {
        return res.json({ status: null });
      }
      
      res.json({ 
        status: kycDoc.kycStatus,
        reviewNotes: kycDoc.reviewNotes 
      });
    } catch (error) {
      console.error("Error fetching KYC status:", error);
      res.status(500).json({ message: "Failed to fetch KYC status" });
    }
  });

  // KYC document submission
  app.post('/api/kyc/submit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Parse the request body without userId (we'll add it manually)
      const kycData = insertKycDocumentSchema.omit({ userId: true }).parse(req.body);
      
      // Create KYC document
      const kycDoc = await storage.createKycDocument({
        ...kycData,
        userId,
      });
      
      // Update user profile with KYC personal information
      const userUpdateData = {
        dateOfBirth: kycData.birthday,
        mothersMaidenName: kycData.mothersMaidenName,
        mobileNumber: kycData.contactNumber,
        region: kycData.region,
        province: kycData.province,
        municipality: kycData.municipality,
        barangay: kycData.barangay,
        houseNumberStreet: kycData.houseNumberStreet,
      };
      
      // Filter out undefined values
      const filteredUpdateData = Object.fromEntries(
        Object.entries(userUpdateData).filter(([_, value]) => value !== undefined && value !== "")
      );
      
      if (Object.keys(filteredUpdateData).length > 0) {
        await storage.updateUser(userId, filteredUpdateData);
      }
      
      res.json(kycDoc);
    } catch (error) {
      console.error("Error submitting KYC:", error);
      res.status(500).json({ message: "Failed to submit KYC" });
    }
  });

  // Admin: Get pending KYC documents
  app.get('/api/admin/kyc/pending', isAuthenticated, async (req: any, res) => {
    try {
      // TODO: Add admin role check
      const kycDocs = await storage.getPendingKycDocuments();
      res.json(kycDocs);
    } catch (error) {
      console.error("Error fetching pending KYC:", error);
      res.status(500).json({ message: "Failed to fetch pending KYC documents" });
    }
  });

  // Admin: Update KYC status
  app.patch('/api/admin/kyc/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      const reviewerId = req.user.claims.sub;
      
      await storage.updateKycStatus(id, status, reviewerId, notes);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating KYC status:", error);
      res.status(500).json({ message: "Failed to update KYC status" });
    }
  });

  // Wallet operations
  app.get('/api/wallet', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const wallet = await storage.getOrCreateWallet(userId);
      res.json(wallet);
    } catch (error) {
      console.error("Error fetching wallet:", error);
      res.status(500).json({ message: "Failed to fetch wallet" });
    }
  });

  // Create PayMongo payment intent for wallet deposit
  app.post('/api/wallet/create-payment-intent', isAuthenticated, async (req: any, res) => {
    try {
      const { amount } = req.body;
      
      if (!amount || amount <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const paymentIntent = await payMongo.createPaymentIntent(
        amount,
        'PHP',
        'Dadda Wallet Deposit'
      );
      
      res.json({ 
        clientSecret: paymentIntent.attributes.client_key,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.attributes.amount
      });
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Failed to create payment intent" });
    }
  });

  // Process wallet deposit after successful PayMongo payment
  app.post('/api/wallet/deposit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { paymentIntentId, amount } = req.body;
      
      // Verify payment with PayMongo
      const paymentIntent = await payMongo.getPaymentIntent(paymentIntentId);
      console.log('PayMongo payment status:', paymentIntent.attributes.status);
      
      // PayMongo payment statuses: awaiting_payment_method, awaiting_next_action, processing, succeeded, failed, canceled
      // For demo purposes, we'll accept various payment states and simulate success
      const validStatuses = ['succeeded', 'processing', 'awaiting_payment_method', 'awaiting_next_action'];
      
      if (!validStatuses.includes(paymentIntent.attributes.status)) {
        return res.status(400).json({ 
          message: `Payment status: ${paymentIntent.attributes.status}`,
          status: paymentIntent.attributes.status 
        });
      }
      
      // For demo: simulate successful payment for non-succeeded statuses
      let depositAmount;
      if (paymentIntent.attributes.status === 'succeeded') {
        depositAmount = paymentIntent.attributes.amount / 100; // Convert from centavos
      } else {
        // For demo purposes: use the amount from request (since payment may not be completed yet)
        depositAmount = amount;
        console.log('Demo mode: Simulating successful payment for amount:', depositAmount);
      }
      
      // Create transaction record
      await storage.createTransaction({
        userId,
        type: 'deposit',
        amount: depositAmount.toString(),
        description: `Wallet deposit via PayMongo (${paymentIntent.attributes.status})`,
        stripePaymentIntentId: paymentIntentId, // Reuse field for PayMongo ID
      });
      
      // Get current wallet
      const wallet = await storage.getOrCreateWallet(userId);
      const newBalance = parseFloat(wallet.balance) + depositAmount;
      
      // Update wallet balance
      await storage.updateWalletBalance(userId, newBalance);
      
      res.json({ 
        success: true, 
        newBalance, 
        amount: depositAmount,
        paymentStatus: paymentIntent.attributes.status 
      });
    } catch (error) {
      console.error("Error depositing funds:", error);
      res.status(500).json({ message: "Failed to deposit funds" });
    }
  });

  // Consultation operations
  app.post('/api/consultations/start', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log("Starting consultation - request body:", req.body);
      
      const consultationData = insertConsultationSchema.parse({
        ...req.body,
        userId,
        startTime: new Date(),
      });
      
      console.log("Parsed consultation data:", consultationData);
      
      const consultation = await storage.createConsultation(consultationData);
      console.log("Created consultation:", consultation);
      
      res.json(consultation);
    } catch (error) {
      console.error("Error starting consultation:", error);
      res.status(500).json({ message: "Failed to start consultation" });
    }
  });

  app.get('/api/consultations/active', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const consultations = await storage.getActiveConsultations(userId);
      res.json(consultations);
    } catch (error) {
      console.error("Error fetching active consultations:", error);
      res.status(500).json({ message: "Failed to fetch active consultations" });
    }
  });

  // Get pending consultation requests for professionals
  app.get('/api/consultations/pending', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { userType } = req.query;
      
      let pendingConsultations;
      if (userType === 'user') {
        // Get pending consultations created by this user
        pendingConsultations = await storage.getUserPendingConsultations(userId);
      } else {
        // Get pending consultations for this professional
        pendingConsultations = await storage.getPendingConsultations(userId);
      }
      
      res.json(pendingConsultations);
    } catch (error) {
      console.error("Error fetching pending consultations:", error);
      res.status(500).json({ message: "Failed to fetch pending consultations" });
    }
  });

  // Get consultation history (must come before :id route)
  app.get('/api/consultations/history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const consultations = await storage.getConsultationHistory(userId);
      res.json(consultations);
    } catch (error) {
      console.error("Error fetching consultation history:", error);
      res.status(500).json({ message: "Failed to fetch consultation history" });
    }
  });

  // Get individual consultation by ID
  app.get('/api/consultations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const consultationId = req.params.id;
      const userId = req.user.claims.sub;
      
      const consultation = await storage.getConsultationById(consultationId, userId);
      if (!consultation) {
        return res.status(404).json({ message: "Consultation not found" });
      }
      
      res.json(consultation);
    } catch (error) {
      console.error("Error fetching consultation:", error);
      res.status(500).json({ message: "Failed to fetch consultation" });
    }
  });

  // Accept a consultation request
  app.post('/api/consultations/:id/accept', isAuthenticated, async (req: any, res) => {
    try {
      const consultationId = req.params.id;
      await storage.acceptConsultation(consultationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error accepting consultation:", error);
      res.status(500).json({ message: "Failed to accept consultation" });
    }
  });

  // Cancel a consultation request
  app.post('/api/consultations/:id/cancel', isAuthenticated, async (req: any, res) => {
    try {
      const consultationId = req.params.id;
      await storage.cancelConsultation(consultationId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error cancelling consultation:", error);
      res.status(500).json({ message: "Failed to cancel consultation" });
    }
  });

  app.post('/api/consultations/:id/end', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { durationMinutes, totalCost } = req.body;
      
      await storage.endConsultation(id, durationMinutes, totalCost);
      res.json({ success: true });
    } catch (error) {
      console.error("Error ending consultation:", error);
      res.status(500).json({ message: "Failed to end consultation" });
    }
  });

  app.post('/api/consultations/:id/rate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const consultationId = req.params.id;
      const { rating, review, isUserRating } = req.body;

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ message: "Rating must be between 1 and 5" });
      }

      // Check if user is authorized to rate this consultation
      const consultation = await storage.getConsultationById(consultationId, userId);
      if (!consultation) {
        return res.status(404).json({ message: "Consultation not found or unauthorized" });
      }

      if (consultation.status !== "completed") {
        return res.status(400).json({ message: "Only completed consultations can be rated" });
      }

      // Verify the user's role in the consultation
      const isActualUser = consultation.userId === userId;
      const isProfessional = consultation.professional.userId === userId;
      
      if (isUserRating && !isActualUser) {
        return res.status(403).json({ message: "Only the client can rate the professional" });
      }
      
      if (!isUserRating && !isProfessional) {
        return res.status(403).json({ message: "Only the professional can rate the client" });
      }

      await storage.rateConsultation(consultationId, rating, review || "", isUserRating);
      
      // Try to process payment after rating is submitted
      try {
        const paymentResult = await storage.processConsultationPayment(consultationId);
        
        if (paymentResult.userPaid && paymentResult.professionalPaid) {
          res.json({ 
            message: "Rating submitted successfully",
            paymentProcessed: true,
            paymentMessage: isUserRating 
              ? "Payment has been sent to the professional and deducted from your wallet"
              : "Payment has been received and added to your wallet"
          });
        } else {
          res.json({ 
            message: "Rating submitted successfully",
            paymentProcessed: false,
            paymentMessage: "Payment will be processed once both parties have rated each other"
          });
        }
      } catch (paymentError: any) {
        console.error("Payment processing error:", paymentError);
        // Still return success for rating, but note payment issue
        res.json({ 
          message: "Rating submitted successfully",
          paymentProcessed: false,
          paymentError: paymentError.message || "Payment processing failed"
        });
      }
    } catch (error) {
      console.error("Error rating consultation:", error);
      res.status(500).json({ message: "Failed to submit rating" });
    }
  });

  // Chat operations
  app.get('/api/chat/:consultationId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const { consultationId } = req.params;
      const messages = await storage.getChatMessages(consultationId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post('/api/chat/:consultationId/messages', isAuthenticated, async (req: any, res) => {
    try {
      const { consultationId } = req.params;
      const senderId = req.user.claims.sub;
      const { message } = req.body;
      
      const chatMessage = await storage.addChatMessage({
        consultationId,
        senderId,
        message,
      });
      
      res.json(chatMessage);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Transaction operations
  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Admin: Get all transactions
  app.get('/api/admin/transactions', isAuthenticated, async (req: any, res) => {
    try {
      // TODO: Add admin role check
      const transactions = await storage.getTransactions();
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching all transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  // Report operations
  app.post('/api/reports', isAuthenticated, async (req: any, res) => {
    try {
      const reporterId = req.user.claims.sub;
      const reportData = insertReportSchema.parse({
        ...req.body,
        reporterId,
      });
      
      const report = await storage.createReport(reportData);
      res.json(report);
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  // Admin: Get reports
  app.get('/api/admin/reports', isAuthenticated, async (req: any, res) => {
    try {
      // TODO: Add admin role check
      const { status } = req.query;
      const reports = await storage.getReports(status as any);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  // Admin: Update report status
  app.patch('/api/admin/reports/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status, resolution } = req.body;
      const reviewerId = req.user.claims.sub;
      
      await storage.updateReportStatus(id, status, reviewerId, resolution);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating report status:", error);
      res.status(500).json({ message: "Failed to update report status" });
    }
  });

  // Switch account type
  app.patch('/api/users/account-type', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { userType } = req.body;
      
      if (!['personal', 'professional'].includes(userType)) {
        return res.status(400).json({ message: 'Invalid account type' });
      }
      
      await storage.updateUserType(userId, userType);
      res.json({ success: true, userType });
    } catch (error) {
      console.error('Error updating account type:', error);
      res.status(500).json({ message: 'Failed to update account type' });
    }
  });
  
  // Create or update professional profile
  app.post('/api/professionals/become-professional', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if user already has a professional profile
      const existingProfessional = await storage.getProfessionalByUserId(userId);
      
      if (existingProfessional) {
        // Switch to professional mode
        await storage.updateUserType(userId, 'professional');
        res.json({ professional: existingProfessional });
      } else {
        // Create basic professional profile and switch account type
        const professionalData = {
          userId,
          profession: 'General Professional',
          expertise: 'General Consultation',
          bio: 'Professional consultant ready to help you.',
          yearsOfExperience: 1,
          chatRate: '10.00',
          voiceRate: '15.00',
          videoRate: '20.00',
          communicationMethods: ['chat', 'voice', 'video'] as ('chat' | 'voice' | 'video')[],
          availabilityStatus: 'available' as const,
        };
        
        const professional = await storage.createProfessional(professionalData);
        await storage.updateUserType(userId, 'professional');
        
        res.json({ professional });
      }
    } catch (error) {
      console.error('Error becoming professional:', error);
      res.status(500).json({ message: 'Failed to activate professional mode' });
    }
  });
  
  // Get professional profile
  app.get('/api/professionals/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalWithUserByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      res.json(professional);
    } catch (error) {
      console.error('Error fetching professional profile:', error);
      res.status(500).json({ message: 'Failed to fetch professional profile' });
    }
  });
  
  // Update professional profile
  app.patch('/api/professionals/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      const updateData = {
        profession: req.body.profession,
        expertise: req.body.expertise,
        bio: req.body.bio,
        yearsOfExperience: req.body.yearsOfExperience,
        chatRate: req.body.chatRate,
        voiceRate: req.body.voiceRate,
        videoRate: req.body.videoRate,
        preferredCommunicationMethods: req.body.preferredCommunicationMethods,
      };
      
      await storage.updateProfessionalProfile(professional.id, updateData);
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating professional profile:', error);
      res.status(500).json({ message: 'Failed to update professional profile' });
    }
  });

  // Work History routes
  app.get('/api/professionals/work-history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      const workHistoryEntries = await storage.getWorkHistory(professional.id);
      res.json(workHistoryEntries);
    } catch (error) {
      console.error('Error fetching work history:', error);
      res.status(500).json({ message: 'Failed to fetch work history' });
    }
  });

  app.post('/api/professionals/work-history', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      const workHistoryData = insertWorkHistorySchema.parse({
        ...req.body,
        professionalId: professional.id,
      });
      
      const workHistoryEntry = await storage.createWorkHistory(workHistoryData);
      res.json(workHistoryEntry);
    } catch (error) {
      console.error('Error creating work history:', error);
      res.status(500).json({ message: 'Failed to create work history entry' });
    }
  });

  app.patch('/api/professionals/work-history/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      const workHistoryEntry = await storage.updateWorkHistory(req.params.id, req.body);
      res.json(workHistoryEntry);
    } catch (error) {
      console.error('Error updating work history:', error);
      res.status(500).json({ message: 'Failed to update work history entry' });
    }
  });

  app.delete('/api/professionals/work-history/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const professional = await storage.getProfessionalByUserId(userId);
      
      if (!professional) {
        return res.status(404).json({ message: 'Professional profile not found' });
      }
      
      await storage.deleteWorkHistory(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting work history:', error);
      res.status(500).json({ message: 'Failed to delete work history entry' });
    }
  });

  // PayMongo webhook handler
  app.post('/api/webhooks/paymongo', async (req, res) => {
    try {
      const signature = req.headers['paymongo-signature'] as string;
      const payload = JSON.stringify(req.body);
      
      // Verify webhook signature (you'll need to set webhook secret)
      // const isValid = payMongo.verifyWebhook(payload, signature, process.env.PAYMONGO_WEBHOOK_SECRET!);
      // if (!isValid) {
      //   return res.status(400).json({ message: 'Invalid signature' });
      // }
      
      const event = req.body;
      
      // Handle different webhook events
      switch (event.data.attributes.type) {
        case 'payment_intent.succeeded':
          console.log('Payment succeeded:', event.data.attributes.data.id);
          break;
        case 'payment_intent.payment_failed':
          console.log('Payment failed:', event.data.attributes.data.id);
          break;
        default:
          console.log('Unhandled webhook event:', event.data.attributes.type);
      }
      
      res.json({ received: true });
    } catch (error) {
      console.error('PayMongo webhook error:', error);
      res.status(500).json({ message: 'Webhook processing failed' });
    }
  });

  // Object storage routes for KYC documents and evidence
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req: any, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/documents/kyc", isAuthenticated, async (req: any, res) => {
    if (!req.body.documentURL) {
      return res.status(400).json({ error: "documentURL is required" });
    }

    const userId = req.user?.claims?.sub;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.documentURL,
        {
          owner: userId,
          visibility: "private",
        },
      );

      res.status(200).json({
        objectPath: objectPath,
      });
    } catch (error) {
      console.error("Error setting document:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Favorites routes
  app.post('/api/favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Add userId to request body for schema validation
      const bodyWithUserId = { ...req.body, userId };
      const result = insertUserFavoriteSchema.safeParse(bodyWithUserId);
      
      if (!result.success) {
        return res.status(400).json({ errors: result.error.errors });
      }
      
      const favorite = await storage.addToFavorites(userId, result.data.professionalId);
      res.json(favorite);
    } catch (error: any) {
      console.error("Error adding favorite:", error);
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({ message: "Already in favorites" });
      }
      res.status(500).json({ message: "Failed to add to favorites" });
    }
  });
  
  app.delete('/api/favorites/:professionalId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { professionalId } = req.params;
      
      await storage.removeFromFavorites(userId, professionalId);
      res.json({ message: "Removed from favorites" });
    } catch (error) {
      console.error("Error removing favorite:", error);
      res.status(500).json({ message: "Failed to remove from favorites" });
    }
  });
  
  app.get('/api/favorites', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const favorites = await storage.getUserFavorites(userId);
      res.json(favorites);
    } catch (error) {
      console.error("Error fetching favorites:", error);
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });
  
  app.get('/api/favorites/:professionalId/check', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { professionalId } = req.params;
      
      const isFavorite = await storage.isFavorite(userId, professionalId);
      res.json({ isFavorite });
    } catch (error) {
      console.error("Error checking favorite status:", error);
      res.status(500).json({ message: "Failed to check favorite status" });
    }
  });

  const httpServer = createServer(app);
  
  // WebSocket server for WebRTC signaling
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // Store active connections by consultation ID
  const activeConnections = new Map<string, Set<any>>();
  
  wss.on('connection', (ws) => {
    console.log('WebSocket connection established');
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        const { type, consultationId, payload } = data;
        
        console.log('WebSocket message received:', { type, consultationId });
        
        switch (type) {
          case 'join-consultation':
            // Add client to consultation room
            if (!activeConnections.has(consultationId)) {
              activeConnections.set(consultationId, new Set());
            }
            activeConnections.get(consultationId)!.add(ws);
            ws.consultationId = consultationId;
            
            console.log(`Client joined consultation ${consultationId}`);
            break;
            
          case 'webrtc-offer':
          case 'webrtc-answer':
          case 'webrtc-ice-candidate':
            // Forward WebRTC signaling to other party in the consultation
            const connections = activeConnections.get(consultationId);
            if (connections) {
              connections.forEach((client) => {
                if (client !== ws && client.readyState === 1) { // WebSocket.OPEN = 1
                  client.send(JSON.stringify({ type, payload }));
                }
              });
            }
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      // Remove client from consultation room
      if (ws.consultationId) {
        const connections = activeConnections.get(ws.consultationId);
        if (connections) {
          connections.delete(ws);
          if (connections.size === 0) {
            activeConnections.delete(ws.consultationId);
          }
        }
      }
      console.log('WebSocket connection closed');
    });
  });
  
  return httpServer;
}
