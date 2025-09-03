import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Phone, PhoneOff, Mic, MicOff } from "lucide-react";
import { RatingModal } from "@/components/RatingModal";
import { PaymentConfirmationModal } from "@/components/PaymentConfirmationModal";
import { useAuth } from "@/hooks/useAuth";

export default function CallActive() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [callStartTime] = useState(Date.now());
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<{ name: string; isUserRating: boolean } | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [hasShownRatingModal, setHasShownRatingModal] = useState(false);

  // Get active consultation
  const { data: activeConsultations = [] } = useQuery({
    queryKey: ["/api/consultations/active"],
    refetchInterval: 2000, // Poll every 2 seconds
  });

  const activeCall = activeConsultations.find((c: any) => c.communicationMethod === 'voice');

  const endCallMutation = useMutation({
    mutationFn: async () => {
      if (!activeCall) return;
      
      const durationMinutes = Math.ceil(callDuration / 60);
      const rate = parseFloat(activeCall.rate);
      const totalCost = durationMinutes * rate;
      
      const response = await apiRequest(`/api/consultations/${activeCall.id}/end`, "POST", {
        durationMinutes,
        totalCost,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/history"] });
      
      // Don't redirect immediately - let the rating modal show first
      console.log("Call ended successfully, rating modal should appear");
    },
    onError: (error) => {
      console.error("Failed to end call:", error);
      alert("Failed to end call. Please try again.");
    },
  });

  // Call duration timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration(Math.floor((Date.now() - callStartTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [callStartTime]);

  // Check if call ended and show rating modal
  useEffect(() => {
    if (!activeCall || !user?.id || hasShownRatingModal) return;
    
    // Check if the consultation was completed (ended)
    const completedCall = activeCall.status === 'completed';
    if (completedCall) {
      const isUserSession = activeCall.userId === user.id;
      const hasUserRated = isUserSession ? activeCall.userRating : activeCall.professionalRating;
      
      if (!hasUserRated && !showRatingModal) {
        setHasShownRatingModal(true);
        const targetName = isUserSession 
          ? `${activeCall.professional.user.firstName} ${activeCall.professional.user.lastName}`
          : "Client";
        
        setRatingTarget({ 
          name: targetName, 
          isUserRating: isUserSession 
        });
        setShowRatingModal(true);
      }
    }
  }, [activeCall, user?.id, hasShownRatingModal, showRatingModal]);
  
  // Check if call ended by other party and no active call
  useEffect(() => {
    if (!activeCall && callDuration > 0 && !showRatingModal && !showPaymentModal) {
      // Call was ended by the other party, go to history
      setLocation("/history");
    }
  }, [activeCall, callDuration, showRatingModal, showPaymentModal, setLocation]);

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    endCallMutation.mutate();
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const handlePaymentProcessed = (data: any) => {
    setPaymentData(data);
    setShowPaymentModal(true);
  };

  const handleRatingModalClose = () => {
    setShowRatingModal(false);
    setRatingTarget(null);
  };

  const handlePaymentModalClose = () => {
    setShowPaymentModal(false);
    setPaymentData(null);
    setLocation("/history");
  };

  if (!activeCall) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground mb-4">No active call found</p>
              <Button 
                onClick={() => setLocation("/dashboard/user")} 
                className="w-full"
              >
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentCost = Math.ceil(callDuration / 60) * parseFloat(activeCall.rate);

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="p-6">
            <div className="text-center space-y-6">
              {/* Call status */}
              <div className="mb-4">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-2xl mx-auto mb-4">
                    {activeCall.professional.user.firstName[0]}{activeCall.professional.user.lastName[0]}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-green-500 w-6 h-6 rounded-full border-2 border-white">
                    <Phone className="w-3 h-3 text-white m-0.5" />
                  </div>
                </div>
                
                <h2 className="text-xl font-semibold mb-1">
                  {activeCall.professional.user.firstName} {activeCall.professional.user.lastName}
                </h2>
                <p className="text-sm text-muted-foreground mb-2">
                  {activeCall.professional.profession}
                </p>
                <div className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                  Connected
                </div>
              </div>
              
              {/* Call duration */}
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Call Duration</div>
                <div className="text-3xl font-mono font-bold">
                  {formatDuration(callDuration)}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  Current cost: ₱{currentCost.toFixed(2)}
                </div>
              </div>
              
              {/* Call controls */}
              <div className="flex items-center justify-center space-x-6">
                <Button
                  onClick={toggleMute}
                  variant="outline"
                  size="lg"
                  className="w-16 h-16 rounded-full"
                  data-testid="button-mute-toggle"
                >
                  {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </Button>
                
                <Button
                  onClick={handleEndCall}
                  variant="destructive"
                  size="lg"
                  className="w-16 h-16 rounded-full"
                  disabled={endCallMutation.isPending}
                  data-testid="button-end-call"
                >
                  <PhoneOff className="w-6 h-6" />
                </Button>
              </div>
              
              {/* Rate info */}
              <div className="text-sm text-muted-foreground">
                Rate: ₱{activeCall.rate}/minute
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Modal */}
      {showRatingModal && ratingTarget && activeCall && (
        <RatingModal
          isOpen={showRatingModal}
          onClose={handleRatingModalClose}
          consultationId={activeCall.id}
          targetName={ratingTarget.name}
          isUserRating={ratingTarget.isUserRating}
          onPaymentProcessed={handlePaymentProcessed}
        />
      )}

      {/* Payment Confirmation Modal */}
      {showPaymentModal && paymentData && (
        <PaymentConfirmationModal
          isOpen={showPaymentModal}
          onClose={handlePaymentModalClose}
          consultation={paymentData.consultation}
          isUserView={user?.id === paymentData.consultation?.userId}
          paymentMessage={paymentData.paymentMessage || ""}
        />
      )}
    </div>
  );
}