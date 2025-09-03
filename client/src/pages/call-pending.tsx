import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Phone, PhoneOff } from "lucide-react";

export default function CallPending() {
  const [, setLocation] = useLocation();
  const [timeRemaining, setTimeRemaining] = useState(60); // 1 minute countdown
  const [callStatus, setCallStatus] = useState<'ringing' | 'accepted' | 'declined' | 'timeout'>('ringing');

  // Get pending consultation
  const { data: pendingConsultations = [] } = useQuery({
    queryKey: ["/api/consultations/pending", "user"],
    queryFn: () => fetch("/api/consultations/pending?userType=user").then(res => res.json()),
    refetchInterval: 1000, // Poll every second to check for acceptance
  });

  // Also check for active consultations in case the call was just accepted
  const { data: activeConsultations = [] } = useQuery({
    queryKey: ["/api/consultations/active"],
    refetchInterval: 1000,
  });

  const pendingCall = pendingConsultations.find((c: any) => c.communicationMethod === 'voice');
  const activeCall = activeConsultations.find((c: any) => c.communicationMethod === 'voice');

  const cancelCallMutation = useMutation({
    mutationFn: async () => {
      if (!pendingCall) return;
      const response = await apiRequest(`/api/consultations/${pendingCall.id}/cancel`, "POST");
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/pending"] });
      setLocation("/dashboard/user");
    },
  });

  // Countdown timer
  useEffect(() => {
    if (callStatus !== 'ringing' || timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          setCallStatus('timeout');
          // Auto-cancel the call after timeout
          if (pendingCall) {
            cancelCallMutation.mutate();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, callStatus, pendingCall, cancelCallMutation]);

  // Check if call was accepted (either from pending status change or active consultation)
  useEffect(() => {
    if (pendingCall && pendingCall.status === 'active') {
      setCallStatus('accepted');
      setLocation('/call/active');
    } else if (activeCall && activeCall.status === 'active') {
      // Call found in active consultations - redirect immediately
      setCallStatus('accepted');
      setLocation('/call/active');
    }
  }, [pendingCall, activeCall, setLocation]);

  // If no pending call but we have an active call, redirect immediately
  useEffect(() => {
    if (!pendingCall && activeCall && activeCall.status === 'active') {
      setLocation('/call/active');
    }
  }, [pendingCall, activeCall, setLocation]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleCancelCall = () => {
    cancelCallMutation.mutate();
  };

  if (!pendingCall) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">No pending call found</p>
              <Button 
                onClick={() => setLocation("/dashboard/user")} 
                className="mt-4"
              >
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (callStatus === 'timeout') {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardContent className="p-6 text-center">
              <div className="mb-4">
                <PhoneOff className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Call Timeout</h2>
                <p className="text-muted-foreground">
                  {pendingCall.professional.user.firstName} {pendingCall.professional.user.lastName} didn't answer the call
                </p>
              </div>
              <Button 
                onClick={() => setLocation("/dashboard/user")} 
                className="w-full"
              >
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="p-6">
            <div className="text-center space-y-6">
              {/* Animated phone icon */}
              <div className="relative">
                <Phone className="w-20 h-20 mx-auto text-primary animate-pulse" />
              </div>
              
              {/* Call info */}
              <div>
                <h2 className="text-xl font-semibold mb-2">Calling...</h2>
                <p className="text-muted-foreground">
                  {pendingCall.professional.user.firstName} {pendingCall.professional.user.lastName}
                </p>
                <p className="text-sm text-muted-foreground">
                  {pendingCall.professional.profession}
                </p>
              </div>
              
              {/* Timer */}
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Time remaining</div>
                <div className="text-2xl font-mono font-bold">
                  {formatTime(timeRemaining)}
                </div>
              </div>
              
              {/* Rate info */}
              <div className="text-sm text-muted-foreground">
                Rate: ₱{pendingCall.rate}/minute
              </div>
              
              {/* Cancel button */}
              <Button
                onClick={handleCancelCall}
                variant="destructive"
                className="w-full"
                disabled={cancelCallMutation.isPending}
                data-testid="button-cancel-call"
              >
                <PhoneOff className="w-4 h-4 mr-2" />
                {cancelCallMutation.isPending ? "Cancelling..." : "Cancel Call"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}