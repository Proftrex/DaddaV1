import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();
  
  // Check if this professional is favorited
  const { data: favoriteStatus, isLoading: isFavoriteLoading } = useQuery<{ isFavorite: boolean }>({
    queryKey: [`/api/favorites/${professional.id}/check`],
  });
  
  // Add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: () => apiRequest(`/api/favorites`, {
      method: "POST",
      body: { professionalId: professional.id },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/favorites/${professional.id}/check`] });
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
  
  // Remove from favorites mutation
  const removeFromFavoritesMutation = useMutation({
    mutationFn: () => apiRequest(`/api/favorites/${professional.id}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/favorites/${professional.id}/check`] });
      queryClient.invalidateQueries({ queryKey: ['/api/favorites'] });
      toast({
        title: "Removed from favorites",
        description: "Professional removed from your favorites list.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove from favorites. Please try again.",
        variant: "destructive",
      });
    },
  });
  
  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (favoriteStatus?.isFavorite) {
      removeFromFavoritesMutation.mutate();
    } else {
      addToFavoritesMutation.mutate();
    }
  };
  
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
          <div className="relative">
            <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold">
              {initials}
            </div>
            {/* Favorite Button */}
            <Button
              size="icon"
              variant="ghost"
              className="absolute -top-2 -right-2 w-6 h-6 p-0 hover:bg-background"
              onClick={handleFavoriteClick}
              disabled={isFavoriteLoading || addToFavoritesMutation.isPending || removeFromFavoritesMutation.isPending}
              data-testid={`button-favorite-${professional.id}`}
            >
              <Heart 
                className={`w-4 h-4 ${favoriteStatus?.isFavorite ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} 
              />
            </Button>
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
