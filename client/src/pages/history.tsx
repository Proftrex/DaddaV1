import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Star } from "lucide-react";
import { useState } from "react";
import { RatingModal } from "@/components/RatingModal";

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
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedConsultation, setSelectedConsultation] = useState<Consultation | null>(null);

  const { data: consultations = [], isLoading } = useQuery({
    queryKey: ["/api/consultations/history"],
    enabled: !!user,
  });

  const isProfessional = user?.userType === 'professional';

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
    if (!rating) return <span className="text-muted-foreground text-sm">Not rated</span>;
    
    return (
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
            }`}
          />
        ))}
        <span className="text-sm text-muted-foreground ml-1">({rating})</span>
      </div>
    );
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
              : { firstName: "Client", lastName: "" }; // For professionals viewing client sessions

            const myRating = isUserSession ? consultation.userRating : consultation.professionalRating;
            const otherRating = isUserSession ? consultation.professionalRating : consultation.userRating;
            const myReview = isUserSession ? consultation.userReview : consultation.professionalReview;
            const otherReview = isUserSession ? consultation.professionalReview : consultation.userReview;

            return (
              <Card key={consultation.id} className="border border-border" data-testid={`card-consultation-${consultation.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg" data-testid="text-other-party-name">
                        {isProfessional ? "Client Consultation" : `${otherParty.firstName} ${otherParty.lastName}`}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {consultation.professional.profession} • {consultation.professional.expertise}
                      </p>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Badge variant="outline" className="text-xs">
                          {consultation.communicationMethod}
                        </Badge>
                        <span>{formatDate(consultation.endTime)}</span>
                        <span>•</span>
                        <span>{formatDuration(consultation.durationMinutes)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-primary" data-testid="text-total-cost">
                        ₱{parseFloat(consultation.totalCost).toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hr' : 'min'}
                      </p>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0 space-y-4">
                  {/* Ratings Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Your Rating:</p>
                        {renderStars(myRating)}
                      </div>
                      {!myRating && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRateClick(consultation)}
                          data-testid={`button-rate-${consultation.id}`}
                        >
                          Rate Now
                        </Button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {isUserSession ? "Professional's Rating:" : "Client's Rating:"}
                      </p>
                      {renderStars(otherRating)}
                    </div>
                  </div>

                  {/* Reviews Section */}
                  {(myReview || otherReview) && (
                    <div className="space-y-3 pt-3 border-t border-border">
                      {myReview && (
                        <div className="space-y-1">
                          <p className="text-sm font-medium">Your Review:</p>
                          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg" data-testid="text-my-review">
                            "{myReview}"
                          </p>
                        </div>
                      )}
                      
                      {otherReview && (
                        <div className="space-y-1">
                          <p className="text-sm font-medium">
                            {isUserSession ? "Professional's Review:" : "Client's Review:"}
                          </p>
                          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg" data-testid="text-other-review">
                            "{otherReview}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}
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
      </div>
    </div>
  );
}