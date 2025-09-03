import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import BottomNav from "@/components/bottom-nav";

export default function ProfessionalDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [availabilityStatus, setAvailabilityStatus] = useState<"available" | "busy" | "offline">("offline");

  const { data: wallet } = useQuery({
    queryKey: ["/api/wallet"],
  });

  // Check KYC verification status
  const { data: kycStatus } = useQuery<{
    status: "pending" | "approved" | "rejected" | null;
    reviewNotes?: string;
  }>({
    queryKey: ["/api/kyc/status"],
    retry: false,
  });

  const { data: activeConsultations = [] } = useQuery<Array<{
    id: string;
    user?: { firstName?: string };
    communicationMethod: string;
    status: string;
    createdAt: string;
  }>>({
    queryKey: ["/api/consultations/active"],
  });

  const { data: pendingConsultations = [] } = useQuery<Array<{
    id: string;
    user?: { firstName?: string };
    communicationMethod: string;
    status: string;
    createdAt: string;
  }>>({
    queryKey: ["/api/consultations/pending"],
    refetchInterval: 2000, // Check for new requests frequently
  });
  
  const { data: transactions = [] } = useQuery<Array<{
    id: string;
    amount: string;
    type: string;
    createdAt: string;
  }>>({
    queryKey: ["/api/transactions"],
  });
  
  // Calculate today's earnings
  const todaysEarnings = transactions
    .filter(t => {
      const transactionDate = new Date(t.createdAt).toDateString();
      const today = new Date().toDateString();
      return transactionDate === today && t.type === 'earning';
    })
    .reduce((total, t) => total + parseFloat(t.amount), 0);
    
  // Get professional data from user
  const professional = (user as any)?.professional;
  
  useEffect(() => {
    if (professional?.availabilityStatus) {
      setAvailabilityStatus(professional.availabilityStatus);
    }
  }, [professional]);

  const updateAvailabilityMutation = useMutation({
    mutationFn: async (status: "available" | "busy" | "offline") => {
      if (!professional?.id) throw new Error("Professional profile not found");
      
      await apiRequest(`/api/professionals/${professional.id}/availability`, "PATCH", {
        status,
      });
    },
    onSuccess: (_, status) => {
      setAvailabilityStatus(status);
      queryClient.invalidateQueries({ queryKey: ["/api/professionals/available"] });
      toast({
        title: "Availability updated",
        description: `You are now ${status}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAvailabilityToggle = (checked: boolean) => {
    const newStatus = checked ? "available" : "offline";
    updateAvailabilityMutation.mutate(newStatus);
  };

  const stats = [
    {
      value: professional?.totalConsultations || 0,
      label: "Total Consultations",
      color: "text-primary",
    },
    {
      value: professional?.averageRating ? parseFloat(professional.averageRating).toFixed(1) : "0.0",
      label: "Average Rating",
      color: "text-secondary",
    },
    {
      value: `₱${todaysEarnings.toFixed(2)}`,
      label: "Today's Earnings",
      color: "text-accent",
    },
    {
      value: pendingConsultations.length.toString(),
      label: "Pending Requests",
      color: "text-primary",
    },
  ];

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="bg-card border-b border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <Avatar className="w-16 h-16" data-testid="avatar-professional">
                <AvatarImage 
                  src={user?.profileImageUrl} 
                  alt={`${user?.firstName || 'Professional'}'s profile`}
                />
                <AvatarFallback className="text-lg font-semibold bg-primary/10 text-primary">
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold" data-testid="text-professional-name">
                  {user?.firstName && user?.lastName 
                    ? `${user.firstName} ${user.lastName}`
                    : "Professional"
                  }
                </h1>
                <p className="text-muted-foreground" data-testid="text-profession">
                  {professional?.profession || "Professional"}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="bg-muted px-3 py-1 rounded-full" data-testid="earnings-balance">
                <span className="text-sm font-medium">
                  ₱{parseFloat(wallet?.balance || "0").toFixed(2)}
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/settings")}
                className="w-10 h-10 bg-muted rounded-full flex items-center justify-center"
                data-testid="button-settings"
              >
                ⚙️
              </Button>
            </div>
          </div>
          
          {/* Availability Toggle */}
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Availability Status</h3>
                  <p className="text-sm text-muted-foreground">Toggle to receive client requests</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Label htmlFor="availability" className="sr-only">Availability</Label>
                  <Switch
                    id="availability"
                    checked={availabilityStatus === "available"}
                    onCheckedChange={handleAvailabilityToggle}
                    disabled={updateAvailabilityMutation.isPending}
                    data-testid="switch-availability"
                  />
                </div>
              </div>
              
              {kycStatus?.status !== "approved" && (
                <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      ⚠️ You need to complete verification to go LIVE
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLocation("/kyc")}
                      className="ml-3 border-amber-300 text-amber-700 hover:bg-amber-100 dark:border-amber-600 dark:text-amber-300 dark:hover:bg-amber-900/30"
                      data-testid="button-verify-now"
                    >
                      Verify Now
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        
        {/* Stats Cards */}
        <div className="p-6 grid grid-cols-2 gap-4">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className={`text-2xl font-bold mb-1 ${stat.color}`} data-testid={`stat-value-${index}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground" data-testid={`stat-label-${index}`}>
                  {stat.label}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {/* Active Sessions */}
        <div className="px-6 mb-6">
          <h3 className="font-semibold mb-4">Active Sessions</h3>
          {activeConsultations.length > 0 ? (
            <div className="space-y-3">
              {activeConsultations.map((consultation: any) => (
                <Card key={consultation.id} className="bg-accent/10 border-accent/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center text-sm font-semibold">
                          {consultation.user?.firstName?.[0] || "U"}
                        </div>
                        <div>
                          <p className="font-medium" data-testid={`consultation-user-${consultation.id}`}>
                            {consultation.user?.firstName || "User"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {consultation.communicationMethod} consultation
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-accent">Active</p>
                        <p className="text-sm text-muted-foreground">
                          ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hr' : 'min'}
                        </p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => setLocation(`/chat/${consultation.id}`)} 
                      className="w-full bg-accent text-accent-foreground font-medium"
                      data-testid={`button-continue-chat-${consultation.id}`}
                    >
                      Continue {consultation.communicationMethod === 'chat' ? 'Chat' : 'Call'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-4">
                <p className="text-center text-muted-foreground" data-testid="text-no-active-sessions">
                  No active sessions
                </p>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Pending Consultation Requests */}
        <div className="px-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Pending Requests</h3>
            {pendingConsultations.length > 0 && (
              <span className="bg-primary text-primary-foreground px-2 py-1 rounded-full text-xs">
                {pendingConsultations.length}
              </span>
            )}
          </div>
          
          {pendingConsultations.length > 0 ? (
            <div className="space-y-3">
              {pendingConsultations.map((consultation: any) => (
                <PendingRequestCard key={consultation.id} consultation={consultation} />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-muted-foreground" data-testid="text-no-pending-requests">
                  No pending requests
                </p>
              </CardContent>
            </Card>
          )}
        </div>
        
        <BottomNav activeTab="dashboard" userType="professional" />
        
        <div className="h-20"></div> {/* Spacer for fixed bottom nav */}
      </div>
    </div>
  );
}

// Pending Request Card Component
function PendingRequestCard({ consultation }: { consultation: any }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const acceptMutation = useMutation({
    mutationFn: async () => {
      await apiRequest(`/api/consultations/${consultation.id}/accept`, "POST");
    },
    onSuccess: () => {
      toast({
        title: "Request Accepted",
        description: "Starting consultation session...",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/active"] });
      
      // Add a small delay to ensure queries are updated before redirect
      setTimeout(() => {
        // Redirect based on communication method
        if (consultation.communicationMethod === 'voice') {
          console.log('Redirecting professional to voice call active page');
          setLocation('/call/active');
        } else if (consultation.communicationMethod === 'video') {
          setLocation('/video/active');
        } else {
          setLocation(`/chat/${consultation.id}`);
        }
      }, 100);
    },
    onError: (error) => {
      toast({
        title: "Failed to Accept",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const declineMutation = useMutation({
    mutationFn: async () => {
      await apiRequest(`/api/consultations/${consultation.id}/cancel`, "POST");
    },
    onSuccess: () => {
      toast({
        title: "Request Declined",
        description: "The user will be notified.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/pending"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to Decline",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    return `${diffInHours} hr ago`;
  };

  return (
    <Card className="bg-yellow-50 border-yellow-200">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white font-semibold text-sm">
              {consultation.user?.firstName?.[0] || "U"}
            </div>
            <div>
              <p className="font-medium" data-testid={`pending-user-${consultation.id}`}>
                {consultation.user?.firstName || "User"} {consultation.user?.lastName || ""}
              </p>
              <p className="text-sm text-muted-foreground">
                {consultation.communicationMethod} consultation • {timeAgo(consultation.createdAt)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-semibold text-yellow-600">Pending</p>
            <p className="text-sm text-muted-foreground">
              ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hr' : 'min'}
            </p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <Button 
            onClick={() => acceptMutation.mutate()}
            disabled={acceptMutation.isPending}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            data-testid={`button-accept-${consultation.id}`}
          >
            {acceptMutation.isPending ? "Accepting..." : "Accept"}
          </Button>
          <Button 
            onClick={() => declineMutation.mutate()}
            disabled={declineMutation.isPending}
            variant="outline"
            className="flex-1"
            data-testid={`button-decline-${consultation.id}`}
          >
            {declineMutation.isPending ? "Declining..." : "Decline"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
