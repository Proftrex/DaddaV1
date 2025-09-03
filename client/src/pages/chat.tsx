import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation, useParams } from "wouter";
import { useState, useEffect, useRef } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ChatBubble from "@/components/chat-bubble";
import { RatingModal } from "@/components/RatingModal";
import { PaymentConfirmationModal } from "@/components/PaymentConfirmationModal";
import { EndSessionConfirmationModal } from "@/components/EndSessionConfirmationModal";

export default function Chat() {
  const { consultationId } = useParams();
  console.log("Chat page - consultationId:", consultationId);
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<{ name: string; isUserRating: boolean } | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<{ paymentMessage: string; consultation: any } | null>(null);
  const [paymentModalTriggered, setPaymentModalTriggered] = useState(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState(false);
  const [hasShownRatingModal, setHasShownRatingModal] = useState(false);

  const { data: messages = [] } = useQuery({
    queryKey: [`/api/chat/${consultationId}/messages`],
    refetchInterval: 2000, // Poll for new messages every 2 seconds
  });

  // Fetch specific consultation by ID if not "pending"
  const { data: specificConsultation } = useQuery({
    queryKey: [`/api/consultations/${consultationId}`],
    enabled: consultationId !== "pending", // Only fetch if we have a specific ID
    refetchInterval: 2000,
  });

  // Fetch both active and pending consultations
  const { data: activeConsultations = [] } = useQuery({
    queryKey: ["/api/consultations/active"],
    refetchInterval: 2000, // Poll for updates
    staleTime: 0, // Always refetch
  });
  
  const { data: pendingConsultationsData = [], isError: pendingError } = useQuery({
    queryKey: ["/api/consultations/pending"], 
    queryFn: async () => {
      const response = await apiRequest("/api/consultations/pending?userType=user", "GET");
      const result = await response.json();
      console.log("API response for pending consultations:", result);
      return result;
    },
    refetchInterval: 2000, // Check for status updates frequently
    staleTime: 0, // Always refetch
    cacheTime: 0, // Don't cache
  });

  // Ensure data is properly parsed as arrays
  const safeActiveConsultations = Array.isArray(activeConsultations) ? activeConsultations : [];
  const safePendingConsultations = Array.isArray(pendingConsultationsData) ? pendingConsultationsData : [];
  
  console.log("Raw pending data:", pendingConsultationsData);
  console.log("Safe pending consultations:", safePendingConsultations);
  
  console.log("Active consultations:", safeActiveConsultations);
  console.log("Pending consultations:", safePendingConsultations);

  const consultations = [...safeActiveConsultations, ...safePendingConsultations];

  // Handle fallback case when consultationId is "pending"
  let consultation;
  if (consultationId === "pending") {
    // ONLY show pending consultations when on /chat/pending
    // This ensures we show the waiting screen, not old active sessions
    const userPendingConsultations = safePendingConsultations.filter((c: any) => c.userId === user?.id);
    
    console.log("User ID:", user?.id);
    console.log("User pending consultations found:", userPendingConsultations);
    
    if (userPendingConsultations.length > 0) {
      // Show the most recent pending consultation
      consultation = userPendingConsultations.sort((a: any, b: any) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      console.log("Selected pending consultation:", consultation);
    }
    // Do not fall back to active consultations - force user to create new request
  } else {
    // Use specific consultation if available, otherwise search in combined list
    consultation = specificConsultation || consultations.find((c: any) => c.id === consultationId);
    console.log("Looking for consultation ID:", consultationId);
    console.log("Found consultation:", consultation);
  }

  // Handle automatic redirect when consultation becomes active
  useEffect(() => {
    if (consultationId === "pending") {
      console.log("Checking for redirect - consultation:", consultation);
      
      // Check if current consultation became active
      if (consultation && consultation.status === "active") {
        console.log("Pending consultation accepted, redirecting to:", consultation.id);
        setTimeout(() => {
          setLocation(`/chat/${consultation.id}`);
        }, 1000);
        return;
      }
      
      // Also check active consultations for user's newest consultation
      const userActiveConsultation = safeActiveConsultations
        .filter((c: any) => c.userId === user?.id)
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        
      if (userActiveConsultation) {
        console.log("Found user's active consultation, redirecting to:", userActiveConsultation.id);
        setTimeout(() => {
          setLocation(`/chat/${userActiveConsultation.id}`);
        }, 1000);
      }
    }
  }, [consultationId, consultation, safeActiveConsultations, user?.id, setLocation]);

  // Handle pending consultation - show waiting state
  const isPending = consultation?.status === "pending";

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      await apiRequest(`/api/chat/${consultationId}/messages`, "POST", {
        message: messageText,
      });
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: [`/api/chat/${consultationId}/messages`] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const endConsultationMutation = useMutation({
    mutationFn: async () => {
      const startTime = new Date(consultation.startTime);
      const endTime = new Date();
      const durationMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / 60000);
      
      let totalCost = 0;
      // For testing: minimum 10 seconds billing for all consultation types
      const durationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
      const billingSeconds = Math.max(durationSeconds, 10); // Minimum 10 seconds
      
      if (consultation.communicationMethod === 'chat') {
        // For chat, charge per hour (convert seconds to hours)
        totalCost = (billingSeconds / 3600) * parseFloat(consultation.rate);
      } else {
        // For voice/video, charge per minute (convert seconds to minutes)
        totalCost = (billingSeconds / 60) * parseFloat(consultation.rate);
      }
      
      await apiRequest(`/api/consultations/${consultationId}/end`, "POST", {
        durationMinutes,
        totalCost,
      });
    },
    onSuccess: () => {
      // Close end confirmation modal
      setShowEndConfirmation(false);
      // The rating modal will appear automatically when status becomes "completed"
      // via the useEffect that detects completed status
    },
    onError: (error) => {
      toast({
        title: "Failed to end consultation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleEndSession = () => {
    setShowEndConfirmation(true);
  };

  const handleConfirmEndSession = () => {
    endConsultationMutation.mutate();
  };

  const handleRatingModalClose = () => {
    setShowRatingModal(false);
  };

  const handlePaymentProcessed = (data: { paymentProcessed: boolean; paymentMessage: string; consultation: any }) => {
    console.log("handlePaymentProcessed called with:", data);
    setPaymentData({
      paymentMessage: data.paymentMessage,
      consultation: data.consultation
    });
    setPaymentModalTriggered(true);
    setShowPaymentModal(true);
    setShowRatingModal(false);
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Reset rating modal flag when consultation changes
  useEffect(() => {
    setHasShownRatingModal(false);
  }, [consultationId]);

  // Handle automatic rating modal when session ends (by either party)
  useEffect(() => {
    if (!consultation || consultation.status !== "completed" || consultationId === "pending" || !user?.id || hasShownRatingModal) {
      return;
    }
    
    // Check if we haven't already rated
    const isUserSession = consultation.userId === user?.id;
    const hasUserRated = isUserSession ? consultation.userRating : consultation.professionalRating;
    
    // Only show rating modal if:
    // 1. We haven't rated yet
    // 2. No other modals are showing
    // 3. We haven't already shown the modal for this consultation
    if (!hasUserRated && !showRatingModal && !showEndConfirmation && !showPaymentModal) {
      // Mark that we're showing the modal
      setHasShownRatingModal(true);
      
      // Determine the target name and rating type
      const targetName = isUserSession 
        ? `${consultation.professional.user.firstName} ${consultation.professional.user.lastName}`
        : "Client";
      
      setRatingTarget({ 
        name: targetName, 
        isUserRating: isUserSession 
      });
      setShowRatingModal(true);
    }
  }, [
    consultation?.status, 
    consultation?.userRating, 
    consultation?.professionalRating, 
    user?.id, 
    hasShownRatingModal,
    showRatingModal,
    showEndConfirmation,
    showPaymentModal
  ]);

  // Handle redirect after both parties have rated and payment modal is closed
  useEffect(() => {
    if (!consultation || consultation.status !== "completed" || !user?.id) {
      return;
    }

    // Check if both parties have rated
    const bothPartiesRated = consultation.userRating && consultation.professionalRating;
    
    // Only redirect if both have rated, payment modal has been shown and closed
    if (bothPartiesRated && !showRatingModal && !showEndConfirmation && !showPaymentModal && paymentData) {
      const timer = setTimeout(() => {
        const isProfessional = (user as any)?.professional;
        const dashboardRoute = isProfessional ? "/dashboard/professional" : "/dashboard/user";
        setLocation(dashboardRoute);
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [
    consultation?.status,
    consultation?.userRating,
    consultation?.professionalRating,
    user?.id,
    showRatingModal,
    showEndConfirmation,
    showPaymentModal,
    paymentData,
    setLocation
  ]);

  // Handle redirect when no consultation found on pending route
  useEffect(() => {
    if (!consultation && consultationId === "pending") {
      // Add delay to allow React Query cache to update
      const timer = setTimeout(() => {
        if (!consultation) {
          // Check if user is a professional
          const isProfessional = (user as any)?.professional;
          const dashboardRoute = isProfessional ? "/dashboard/professional" : "/dashboard/user";
          setLocation(dashboardRoute);
        }
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [consultation, consultationId, setLocation, user]);

  if (!consultation) {    
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <p className="text-muted-foreground">Consultation not found</p>
        </div>
      </div>
    );
  }

  // Show pending consultation waiting screen
  if (isPending) {
    return <PendingConsultationScreen consultation={consultation} />;
  }

  const professional = consultation.professional;
  const startTime = new Date(consultation.startTime);
  const currentTime = new Date();
  const durationMinutes = Math.floor((currentTime.getTime() - startTime.getTime()) / 60000);
  
  // Calculate current cost with 10-second minimum billing (same as backend logic)
  const durationSeconds = Math.floor((currentTime.getTime() - startTime.getTime()) / 1000);
  const billingSeconds = Math.max(durationSeconds, 10); // Minimum 10 seconds
  
  let currentCost = 0;
  if (consultation.communicationMethod === 'chat') {
    // For chat, charge per hour (convert seconds to hours)
    currentCost = (billingSeconds / 3600) * parseFloat(consultation.rate);
  } else {
    // For voice/video, charge per minute (convert seconds to minutes)
    currentCost = (billingSeconds / 60) * parseFloat(consultation.rate);
  }

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen flex flex-col">
        {/* Chat Header */}
        <div className="bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation("/dashboard/user")}
                className="text-muted-foreground"
                data-testid="button-back"
              >
                ← Back
              </Button>
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {professional.user.firstName?.[0] || "P"}
              </div>
              <div>
                <h3 className="font-semibold" data-testid="text-professional-name">
                  {professional.user.firstName} {professional.user.lastName}
                </h3>
                <div className="flex items-center space-x-1">
                  <span className="w-2 h-2 bg-secondary rounded-full"></span>
                  <span className="text-sm text-muted-foreground">Online</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" className="text-muted-foreground">📞</Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground">📹</Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground">⋮</Button>
            </div>
          </div>
          
          {/* Session Info */}
          <Card className="mt-3 bg-accent/10">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-accent-foreground">
                  {consultation.communicationMethod} Session Started
                </span>
                <span className="font-semibold" data-testid="text-session-rate">
                  ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hour' : 'minute'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-muted-foreground" data-testid="text-session-duration">
                  Duration: {Math.max(Math.floor(durationSeconds), 10)} seconds
                </span>
                <span className="font-semibold text-green-600 dark:text-green-400" data-testid="text-session-cost">
                  Current: ₱{currentCost.toFixed(2)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground mt-1 text-center">
                Minimum billing: 10 seconds • Rate: ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hour' : 'minute'}
              </div>
              {billingSeconds >= 10 && (
                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1 text-center">
                  ⏱️ Billing Time: {Math.floor(billingSeconds / 60)}:{(billingSeconds % 60).toString().padStart(2, '0')}
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Payment Computation Card */}
          <Card className="mt-3 bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800">
            <CardContent className="p-3">
              <div className="text-sm">
                <div className="flex items-center justify-between font-medium text-yellow-800 dark:text-yellow-200">
                  <span>💰 Payment Computation</span>
                  <span>Live Update</span>
                </div>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-yellow-700 dark:text-yellow-300">Actual Duration:</span>
                    <span className="text-yellow-700 dark:text-yellow-300">{durationSeconds} seconds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-yellow-700 dark:text-yellow-300">Minimum Billing:</span>
                    <span className="text-yellow-700 dark:text-yellow-300">10 seconds</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span className="text-yellow-800 dark:text-yellow-200">Billable Time:</span>
                    <span className="text-yellow-800 dark:text-yellow-200">{billingSeconds} seconds</span>
                  </div>
                  <div className="border-t border-yellow-300 dark:border-yellow-700 pt-1 mt-1">
                    <div className="flex justify-between font-semibold">
                      <span className="text-yellow-900 dark:text-yellow-100">Total Cost:</span>
                      <span className="text-yellow-900 dark:text-yellow-100">₱{currentCost.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Chat Messages */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto" data-testid="chat-messages">
          {/* System Message */}
          <div className="text-center">
            <div className="inline-block bg-muted px-3 py-1 rounded-full text-sm text-muted-foreground">
              Chat session started at {startTime.toLocaleTimeString()}
            </div>
          </div>
          
          {messages.map((msg: any) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              isCurrentUser={msg.senderId === user?.id}
              data-testid={`message-${msg.id}`}
            />
          ))}
          
          {messages.length === 0 && (
            <div className="text-center">
              <p className="text-muted-foreground" data-testid="text-no-messages">
                Start the conversation by sending a message
              </p>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Chat Input */}
        <div className="border-t border-border p-4">
          <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground">📎</Button>
            <div className="flex-1 relative">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="pr-12"
                disabled={sendMessageMutation.isPending}
                data-testid="input-message"
              />
              <Button type="button" variant="ghost" size="sm" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                😊
              </Button>
            </div>
            <Button 
              type="submit"
              className="w-10 h-10 rounded-full flex items-center justify-center"
              disabled={!message.trim() || sendMessageMutation.isPending}
              data-testid="button-send-message"
            >
              →
            </Button>
          </form>
          
          {/* Session Actions */}
          <div className="flex justify-center mt-3">
            <Button
              variant="destructive"
              onClick={handleEndSession}
              disabled={endConsultationMutation.isPending}
              className="px-6 py-2 text-sm font-medium"
              data-testid="button-end-session"
            >
              {endConsultationMutation.isPending ? "Ending..." : "End Session"}
            </Button>
          </div>
        </div>

        {/* Rating Modal */}
        {showRatingModal && ratingTarget && (
          <RatingModal
            isOpen={showRatingModal}
            onClose={handleRatingModalClose}
            consultationId={consultationId!}
            targetName={ratingTarget.name}
            isUserRating={ratingTarget.isUserRating}
            onPaymentProcessed={handlePaymentProcessed}
          />
        )}

        {/* Payment Confirmation Modal */}
        <PaymentConfirmationModal
          isOpen={showPaymentModal && paymentModalTriggered && !!paymentData}
          onClose={() => {
            setShowPaymentModal(false);
            setPaymentModalTriggered(false);
            setPaymentData(null);
          }}
          consultation={paymentData?.consultation}
          isUserView={user?.id === paymentData?.consultation?.userId}
          paymentMessage={paymentData?.paymentMessage || ""}
        />

        {/* End Session Confirmation Modal */}
        <EndSessionConfirmationModal
          isOpen={showEndConfirmation}
          onClose={() => setShowEndConfirmation(false)}
          onConfirm={handleConfirmEndSession}
          isEnding={endConsultationMutation.isPending}
        />
      </div>
    </div>
  );
}

// Pending Consultation Waiting Screen Component
function PendingConsultationScreen({ consultation }: { consultation: any }) {
  const [, setLocation] = useLocation();
  const [timeLeft, setTimeLeft] = useState(5 * 60); // 5 minutes in seconds
  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Timer expired
          toast({
            title: "Request Timeout",
            description: "The professional didn't respond within 5 minutes. You can try another professional.",
            variant: "destructive",
          });
          setLocation("/dashboard/user");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [toast, setLocation]);

  const cancelMutation = useMutation({
    mutationFn: async () => {
      await apiRequest(`/api/consultations/${consultation.id}/cancel`, "POST");
    },
    onSuccess: () => {
      toast({
        title: "Request Cancelled",
        description: "Your consultation request has been cancelled.",
      });
      setLocation("/dashboard/user");
    },
  });

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const professional = consultation.professional || {
    user: { firstName: "Professional", lastName: "" }
  };

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation("/dashboard/user")}
                className="text-muted-foreground"
                data-testid="button-back"
              >
                ← Back
              </Button>
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {professional.user.firstName?.[0] || "P"}
              </div>
              <div>
                <h3 className="font-semibold" data-testid="text-professional-name">
                  {professional.user.firstName} {professional.user.lastName}
                </h3>
                <div className="flex items-center space-x-1">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                  <span className="text-sm text-muted-foreground">Pending Response</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Waiting Content */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-6">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <span className="text-2xl">⏳</span>
            </div>
            
            <h2 className="text-xl font-semibold">Waiting for Professional</h2>
            <p className="text-muted-foreground max-w-md">
              Your consultation request has been sent to the professional. They have been notified and will respond soon.
            </p>
            
            <Card className="bg-accent/5 border-accent/20">
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary mb-2">
                    {formatTime(timeLeft)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Time remaining for response
                  </p>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                The professional has up to 5 minutes to respond to your request.
              </p>
              
              <Button
                variant="outline"
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
                data-testid="button-cancel-request"
                className="w-full"
              >
                {cancelMutation.isPending ? "Cancelling..." : "Cancel Request & Find Another Professional"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
