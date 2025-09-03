import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star, Heart, Flag, BookOpen, MessageSquare, Phone, Video } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { RatingModal } from "@/components/RatingModal";
import BottomNav from "@/components/bottom-nav";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Consultation {
  id: string;
  userId: string;
  communicationMethod: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  rate: string;
  totalCost: string;
  userRating: number | null;
  professionalRating: number | null;
  userReview: string | null;
  professionalReview: string | null;
  professional: {
    id: string;
    userId: string;
    profession: string;
    expertise: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  };
}

export default function History() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);
  const { toast } = useToast();

  const { data: consultations = [], isLoading } = useQuery({
    queryKey: ["/api/consultations/history"],
    enabled: !!user,
  });

  const isProfessional = user?.userType === 'professional';

  // Add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: (professionalId: string) => apiRequest('/api/favorites', 'POST', { professionalId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/favorites'] });
      toast({
        title: "Added to favorites",
        description: "Professional added to your favorites list.",
      });
    },
    onError: (error: any) => {
      if (error.message?.includes("Already in favorites")) {
        toast({
          title: "Already favorited",
          description: "This professional is already in your favorites.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to add to favorites. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleRateClick = (consultation: Consultation) => {
    setSelectedConsultation(consultation);
    setShowRatingModal(true);
  };

  const handleRatingModalClose = () => {
    setShowRatingModal(false);
    setSelectedConsultation(null);
  };

  if (isLoading) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen p-4">
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (consultations.length === 0) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen p-4">
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">📋</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">No Consultation History</h3>
            <p className="text-muted-foreground">
              {isProfessional ? "You haven't completed any consultations yet." : "You haven't completed any consultations yet."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const renderStars = (rating: number | null) => {
    if (!rating) return <span className="text-muted-foreground text-xs">No rating</span>;
    
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3 h-3 ${
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
            }`}
          />
        ))}
        <span className="text-xs text-muted-foreground ml-1">{rating}</span>
      </div>
    );
  };

  const getCommunicationIcon = (method: string) => {
    switch (method) {
      case 'chat':
        return <MessageSquare className="w-3 h-3" />;
      case 'voice':
        return <Phone className="w-3 h-3" />;
      case 'video':
        return <Video className="w-3 h-3" />;
      default:
        return <MessageSquare className="w-3 h-3" />;
    }
  };

  const handleCardClick = (consultation: Consultation) => {
    // Navigate to profile page based on user type
    const isUserSession = consultation.userId === user?.id;
    if (isUserSession) {
      // User viewing professional's profile
      setLocation(`/professional/${consultation.professional.id}`);
    } else {
      // Professional viewing user's profile (we'll create this later)
      setLocation(`/user-profile/${consultation.userId}`);
    }
  };

  const handleFavoriteClick = (e: React.MouseEvent, consultation: Consultation) => {
    e.stopPropagation();
    // Add professional to favorites - only works for users viewing professionals
    const isUserSession = consultation.userId === user?.id;
    if (isUserSession) {
      console.log('Add to favorites:', consultation.professional.id);
      addToFavoritesMutation.mutate(consultation.professional.id);
    }
  };

  const handleReportClick = (e: React.MouseEvent, consultationId: string) => {
    e.stopPropagation();
    // TODO: Implement report functionality
    console.log('Report:', consultationId);
  };

  const handleBookAgainClick = (e: React.MouseEvent, consultation: Consultation) => {
    e.stopPropagation();
    // Navigate to professional booking page
    setLocation(`/professional/${consultation.professional.id}`);
  };

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen p-4">
        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4" data-testid="heading-consultation-history">
            Consultation History
          </h2>

          {consultations.map((consultation: Consultation) => {
            const isUserSession = consultation.userId === user?.id;
            const otherParty = isUserSession 
              ? consultation.professional.user
              : { firstName: "Client", lastName: "" };

            const otherRating = isUserSession ? consultation.professionalRating : consultation.userRating;
            const displayName = isProfessional ? "Client" : `${otherParty.firstName} ${otherParty.lastName}`;
            // Calculate amount - ensure it's properly parsed
            const rawAmount = consultation.totalCost;
            const amount = rawAmount && rawAmount !== "0.00" && rawAmount !== null 
              ? Number(rawAmount) 
              : 0;
            
            const amountText = isUserSession 
              ? `Amount Spent: ₱${amount.toFixed(2)}`
              : `Amount Earned: ₱${amount.toFixed(2)}`;

            return (
              <Card 
                key={consultation.id} 
                className="border border-border cursor-pointer hover:bg-muted/20 transition-colors" 
                onClick={() => handleCardClick(consultation)}
                data-testid={`card-consultation-${consultation.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    {/* Left side: Name, Rating, Date/Time + Mode */}
                    <div className="flex-1 space-y-2">
                      {/* Name */}
                      <h3 className="font-semibold text-base" data-testid="text-other-party-name">
                        {displayName}
                      </h3>
                      
                      {/* Rating */}
                      <div className="flex items-center space-x-1">
                        <span className="text-xs text-muted-foreground">Rating:</span>
                        {renderStars(otherRating)}
                      </div>
                      
                      {/* Date/Time + Mode */}
                      <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          {getCommunicationIcon(consultation.communicationMethod)}
                          <span className="capitalize">{consultation.communicationMethod}</span>
                        </div>
                        <span>•</span>
                        <span>{formatDate(consultation.endTime || consultation.startTime)}</span>
                      </div>
                      
                      {/* Amount */}
                      <p className="text-sm font-medium text-primary" data-testid="text-amount">
                        {amountText}
                      </p>
                    </div>

                    {/* Right side: Action Icons */}
                    <div className="flex flex-col space-y-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-600"
                        onClick={(e) => handleFavoriteClick(e, consultation)}
                        data-testid={`button-favorite-${consultation.id}`}
                      >
                        <Heart className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-orange-50 hover:text-orange-600"
                        onClick={(e) => handleReportClick(e, consultation.id)}
                        data-testid={`button-report-${consultation.id}`}
                      >
                        <Flag className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                        onClick={(e) => handleBookAgainClick(e, consultation)}
                        data-testid={`button-book-again-${consultation.id}`}
                      >
                        <BookOpen className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Rating Modal */}
        {showRatingModal && selectedConsultation && (
          <RatingModal
            isOpen={showRatingModal}
            onClose={handleRatingModalClose}
            consultationId={selectedConsultation.id}
            targetName={
              selectedConsultation.userId === user?.id
                ? `${selectedConsultation.professional.user.firstName} ${selectedConsultation.professional.user.lastName}`
                : "Client"
            }
            isUserRating={selectedConsultation.userId === user?.id}
          />
        )}
        
        <BottomNav activeTab="history" userType={isProfessional ? "professional" : "personal"} />
        
        <div className="h-20"></div> {/* Spacer for fixed bottom nav */}
      </div>
    </div>
  );
}