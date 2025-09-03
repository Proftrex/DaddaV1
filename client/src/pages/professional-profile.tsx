import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation, useParams } from "wouter";
import { apiRequest } from "@/lib/queryClient";

export default function ProfessionalProfile() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  const { data: professionals = [] } = useQuery({
    queryKey: ["/api/professionals/available"],
  });

  const { data: wallet } = useQuery({
    queryKey: ["/api/wallet"],
  });

  const professional = professionals.find((p: any) => p.id === id);

  const startChatMutation = useMutation({
    mutationFn: async () => {
      if (!professional) {
        throw new Error('Professional not found');
      }
      const response = await apiRequest("/api/consultations/start", "POST", {
        professionalId: professional.id,
        communicationMethod: "chat",
        rate: professional.chatRate,
      });
      return await response.json();
    },
    onSuccess: (consultation) => {
      console.log("Created consultation:", consultation);
      
      // Always redirect to pending, the chat page will handle the rest
      setLocation(`/chat/pending`);
    },
    onError: (error) => {
      console.error("Failed to start chat:", error);
      // Show specific error message
      let errorMessage = "Failed to start chat. Please try again.";
      
      if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      alert(errorMessage);
    },
  });

  const startVoiceCallMutation = useMutation({
    mutationFn: async () => {
      if (!professional) {
        throw new Error('Professional not found');
      }
      const response = await apiRequest("/api/consultations/start", "POST", {
        professionalId: professional.id,
        communicationMethod: "voice",
        rate: professional.voiceRate,
      });
      return await response.json();
    },
    onSuccess: (consultation) => {
      console.log("Created voice consultation:", consultation);
      
      // Redirect to voice call pending page
      setLocation(`/call/pending`);
    },
    onError: (error) => {
      console.error("Failed to start voice call:", error);
      let errorMessage = "Failed to start voice call. Please try again.";
      
      if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }
      
      alert(errorMessage);
    },
  });

  const handleStartChat = () => {
    if (!professional) {
      alert("Professional not found.");
      return;
    }
    
    // Check if wallet exists and has sufficient balance
    if (!wallet) {
      alert("Please wait while we load your wallet information.");
      return;
    }
    
    const currentBalance = parseFloat(wallet.balance) || 0;
    const chatRate = parseFloat(professional.chatRate) || 0;
    
    // Require at least 1 hour worth of chat rate as minimum balance
    if (currentBalance < chatRate) {
      alert(`Insufficient balance. You need at least ₱${chatRate} to start a chat consultation. Please deposit funds to your wallet first.`);
      setLocation("/wallet");
      return;
    }
    
    startChatMutation.mutate();
  };

  const handleStartVoiceCall = () => {
    if (!professional) {
      alert("Professional not found.");
      return;
    }
    
    // Check if wallet exists and has sufficient balance
    if (!wallet) {
      alert("Please wait while we load your wallet information.");
      return;
    }
    
    const currentBalance = parseFloat(wallet.balance) || 0;
    const voiceRate = parseFloat(professional.voiceRate) || 0;
    
    // Require at least 5 minutes worth of voice rate as minimum balance
    const minimumBalance = voiceRate * 5;
    if (currentBalance < minimumBalance) {
      alert(`Insufficient balance. You need at least ₱${minimumBalance.toFixed(2)} (5 minutes) to start a voice call consultation. Please deposit funds to your wallet first.`);
      setLocation("/wallet");
      return;
    }
    
    startVoiceCallMutation.mutate();
  };

  const initials = professional ? `${professional.user.firstName?.[0] || ''}${professional.user.lastName?.[0] || ''}` : '';

  const renderStars = (rating: string) => {
    const numRating = parseFloat(rating);
    const fullStars = Math.floor(numRating);
    const hasHalfStar = numRating % 1 !== 0;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return (
      <span className="text-accent">
        {"★".repeat(fullStars)}
        {hasHalfStar && "☆"}
        {"☆".repeat(emptyStars)}
      </span>
    );
  };

  if (!professional) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <p className="text-muted-foreground">Professional not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-primary to-secondary p-6 text-white">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              onClick={() => setLocation("/dashboard/user")}
              className="text-white/80 hover:bg-white/10"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <div className="flex items-center space-x-3">
              <Button variant="ghost" size="sm" className="text-white/80 hover:bg-white/10">⚠️</Button>
            </div>
          </div>
          
          <div className="flex items-start space-x-4">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold">
              {initials}
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-2xl font-bold" data-testid="text-professional-name">
                  {professional.user.firstName} {professional.user.lastName}
                </h1>
                <span className="w-2 h-2 bg-secondary rounded-full" data-testid="availability-indicator"></span>
              </div>
              <p className="text-white/90 mb-1" data-testid="text-profession">{professional.profession}</p>
              <p className="text-white/80 text-sm mb-2" data-testid="text-location">
                {professional.user.location || "Manila, Philippines"}
              </p>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center">
                  {renderStars(professional.averageRating || "0.0")}
                  <span className="ml-1">({professional.averageRating || "0.0"})</span>
                </div>
                <span data-testid="text-experience">{professional.yearsOfExperience} years exp.</span>
                <span data-testid="text-consultations">{professional.totalConsultations} consultations</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Profile Content */}
        <div className="p-6 space-y-6">
          {/* About */}
          {professional.bio && (
            <div>
              <h3 className="font-semibold mb-3">About</h3>
              <p className="text-muted-foreground leading-relaxed" data-testid="text-bio">
                {professional.bio}
              </p>
            </div>
          )}
          
          {/* Industry */}
          <div>
            <h3 className="font-semibold mb-3">Industry</h3>
            <div className="flex flex-wrap gap-2">
              <span
                className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm"
                data-testid="industry-tag"
              >
                Public Servant (Government)
              </span>
            </div>
          </div>
          
          {/* Communication & Rates */}
          <div>
            <h3 className="font-semibold mb-3">Services & Rates</h3>
            <div className="space-y-3">
              {professional.communicationMethods.includes('chat') && (
                <Card className="hover:border-primary transition-colors">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">💬</span>
                        <div>
                          <p className="font-medium">Text Chat</p>
                          <p className="text-sm text-muted-foreground">Real-time messaging</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold" data-testid="text-chat-rate">₱{professional.chatRate}/hour</p>
                        <Button
                          onClick={handleStartChat}
                          variant="link"
                          className="text-primary text-sm font-medium p-0"
                          data-testid="button-start-chat"
                          disabled={startChatMutation.isPending}
                        >
                          {startChatMutation.isPending ? "Starting..." : "Start Chat"}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {professional.communicationMethods.includes('voice') && (
                <Card className="hover:border-primary transition-colors">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">📞</span>
                        <div>
                          <p className="font-medium">Voice Call</p>
                          <p className="text-sm text-muted-foreground">Audio consultation</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold" data-testid="text-voice-rate">₱{professional.voiceRate}/minute</p>
                        <Button
                          onClick={handleStartVoiceCall}
                          variant="link"
                          className="text-primary text-sm font-medium p-0"
                          data-testid="button-call-now"
                          disabled={startVoiceCallMutation.isPending}
                        >
                          {startVoiceCallMutation.isPending ? "Calling..." : "Call Now"}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              {professional.communicationMethods.includes('video') && (
                <Card className="hover:border-primary transition-colors">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">📹</span>
                        <div>
                          <p className="font-medium">Video Call</p>
                          <p className="text-sm text-muted-foreground">Face-to-face consultation</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold" data-testid="text-video-rate">₱{professional.videoRate}/minute</p>
                        <Button
                          variant="link"
                          className="text-primary text-sm font-medium p-0"
                          data-testid="button-video-call"
                        >
                          Video Call
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
          
          {/* Location */}
          <div>
            <h3 className="font-semibold mb-3">Location</h3>
            <div className="flex items-center space-x-2 text-muted-foreground">
              <span>📍</span>
              <span data-testid="text-location">
                {professional.user.barangay && professional.user.municipality && professional.user.province
                  ? `${professional.user.barangay}, ${professional.user.municipality}, ${professional.user.province}`
                  : professional.user.location || "Location not specified"}
              </span>
            </div>
          </div>
          
          {/* Placeholder for reviews */}
          <div>
            <h3 className="font-semibold mb-3">Recent Reviews</h3>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-muted-foreground" data-testid="text-no-reviews">
                  No reviews yet
                </p>
              </CardContent>
            </Card>
          </div>
          
          {/* Work History */}
          <WorkHistorySection />
          
        </div>
        
        <div className="h-20"></div> {/* Spacer */}
      </div>
    </div>
  );
}

// Work History Component
function WorkHistorySection() {
  const { data: workHistory = [] } = useQuery<Array<{
    id: string;
    companyName: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    description: string;
    isCurrentJob: boolean;
  }>>({
    queryKey: ["/api/professionals/work-history"],
  });

  return (
    <div>
      <h3 className="font-semibold mb-3">Work Experience</h3>
      {workHistory.length === 0 ? (
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-muted-foreground" data-testid="text-no-work-history">
              No work experience added yet
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {workHistory.map((work, index) => (
            <Card key={work.id} className="border">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-medium text-lg" data-testid={`work-job-title-${index}`}>
                      {work.jobTitle}
                    </h4>
                    <p className="text-muted-foreground" data-testid={`work-company-${index}`}>
                      {work.companyName}
                    </p>
                  </div>
                  <div className="text-sm text-muted-foreground text-right">
                    <p data-testid={`work-dates-${index}`}>
                      {work.startDate} - {work.isCurrentJob ? 'Present' : work.endDate}
                    </p>
                  </div>
                </div>
                {work.description && (
                  <p className="text-sm text-muted-foreground mt-2" data-testid={`work-description-${index}`}>
                    {work.description}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
