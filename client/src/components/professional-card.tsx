import { Card, CardContent } from "@/components/ui/card";

interface Professional {
  id: string;
  profession: string;
  yearsOfExperience: number;
  chatRate: string;
  voiceRate: string;
  videoRate: string;
  totalConsultations: number;
  averageRating: string;
  availabilityStatus: "available" | "busy" | "offline";
  communicationMethods: string[];
  user: {
    firstName: string;
    lastName: string;
    location?: string;
  };
}

interface ProfessionalCardProps {
  professional: Professional;
  onClick: () => void;
}

export default function ProfessionalCard({ professional, onClick }: ProfessionalCardProps) {
  const initials = `${professional.user.firstName[0]}${professional.user.lastName[0]}`;
  
  const getAvailabilityColor = (status: string) => {
    switch (status) {
      case "available": return "bg-secondary";
      case "busy": return "bg-destructive";
      case "offline": return "bg-muted-foreground";
      default: return "bg-muted-foreground";
    }
  };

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

  return (
    <Card 
      className="cursor-pointer hover:border-primary transition-colors"
      onClick={onClick}
      data-testid={`professional-card-${professional.id}`}
    >
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          {/* Professional profile image placeholder */}
          <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold">
            {initials}
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="font-semibold" data-testid={`professional-name-${professional.id}`}>
                {professional.user.firstName} {professional.user.lastName}
              </h4>
              <span 
                className={`w-2 h-2 rounded-full ${getAvailabilityColor(professional.availabilityStatus)}`}
                data-testid={`availability-${professional.id}`}
              ></span>
            </div>
            <p className="text-sm text-muted-foreground mb-1" data-testid={`profession-${professional.id}`}>
              {professional.profession} • {professional.yearsOfExperience} years exp.
            </p>
            <p className="text-xs text-muted-foreground mb-2" data-testid={`location-${professional.id}`}>
              {professional.user.location || "San Jose Del Monte, Bulacan"}
            </p>
            <div className="flex items-center space-x-2 mb-2">
              <div className="flex items-center">
                {renderStars(professional.averageRating)}
                <span className="text-sm text-muted-foreground ml-1" data-testid={`rating-${professional.id}`}>
                  ({professional.averageRating})
                </span>
              </div>
              <span className="text-sm text-muted-foreground">•</span>
              <span className="text-sm text-muted-foreground" data-testid={`consultations-${professional.id}`}>
                {professional.totalConsultations} consultations
              </span>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              {professional.communicationMethods.includes('chat') && (
                <span className="bg-muted px-2 py-1 rounded" data-testid={`chat-rate-${professional.id}`}>
                  💬 ₱${professional.chatRate}/hr
                </span>
              )}
              {professional.communicationMethods.includes('voice') && (
                <span className="bg-muted px-2 py-1 rounded" data-testid={`voice-rate-${professional.id}`}>
                  📞 ₱${professional.voiceRate}/min
                </span>
              )}
              {professional.communicationMethods.includes('video') && (
                <span className="bg-muted px-2 py-1 rounded" data-testid={`video-rate-${professional.id}`}>
                  📹 ₱${professional.videoRate}/min
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
