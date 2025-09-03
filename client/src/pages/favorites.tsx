import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Heart, MessageCircle, Phone, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Professional {
  id: string;
  profession: string;
  expertise: string;
  yearsOfExperience: number;
  bio: string;
  chatRate: string;
  voiceRate: string;
  videoRate: string;
  communicationMethods: string[];
  availabilityStatus: "available" | "busy" | "offline";
  totalConsultations: number;
  averageRating: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl: string | null;
  };
}

export function FavoritesPage() {
  const [, setLocation] = useLocation();

  const { data: favorites = [], isLoading } = useQuery<Professional[]>({
    queryKey: ['/api/favorites'],
  });

  const handleProfessionalClick = (professionalId: string) => {
    setLocation(`/professional/${professionalId}`);
  };

  const getCommunicationIcon = (method: string) => {
    switch (method) {
      case "chat":
        return <MessageCircle className="w-4 h-4" />;
      case "voice":
        return <Phone className="w-4 h-4" />;
      case "video":
        return <Video className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  const getRate = (professional: Professional, method: string) => {
    switch (method) {
      case "chat":
        return `₱${professional.chatRate}/min`;
      case "voice":
        return `₱${professional.voiceRate}/min`;
      case "video":
        return `₱${professional.videoRate}/min`;
      default:
        return `₱${professional.chatRate}/min`;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background border-b border-border">
        {/* Header */}
        <div className="flex items-center gap-3 p-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/dashboard/user")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500 fill-current" />
            <h1 className="text-xl font-semibold">My Favorites</h1>
          </div>
        </div>
      </div>

      <div className="p-4">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-16 h-16 bg-muted rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-3/4" />
                      <div className="h-3 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No favorites yet</h3>
              <p className="text-muted-foreground mb-4">
                Add professionals to your favorites to see them here
              </p>
              <Button
                onClick={() => setLocation("/dashboard/user")}
                data-testid="button-browse-professionals"
              >
                Browse Professionals
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4" data-testid="favorites-list">
            {favorites.map((professional) => (
              <Card
                key={professional.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleProfessionalClick(professional.id)}
                data-testid={`card-favorite-${professional.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Profile Image */}
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center">
                        {professional.user.profileImageUrl ? (
                          <img
                            src={professional.user.profileImageUrl}
                            alt={`${professional.user.firstName} ${professional.user.lastName}`}
                            className="w-16 h-16 rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-primary font-semibold text-lg">
                            {professional.user.firstName?.[0]}{professional.user.lastName?.[0]}
                          </span>
                        )}
                      </div>
                      {/* Favorite Heart */}
                      <div className="absolute -top-1 -right-1">
                        <Heart className="w-6 h-6 text-red-500 fill-current" />
                      </div>
                    </div>

                    {/* Professional Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-lg leading-tight">
                            {professional.user.firstName} {professional.user.lastName}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {professional.profession}
                          </p>
                        </div>
                        <Badge
                          variant={professional.availabilityStatus === "available" ? "success" : "secondary"}
                          className="ml-2 shrink-0"
                        >
                          {professional.availabilityStatus}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                        {professional.expertise}
                      </p>

                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1">
                          <span>⭐</span>
                          <span>{parseFloat(professional.averageRating).toFixed(1)}</span>
                        </div>
                        <div className="text-muted-foreground">
                          {professional.totalConsultations} consultations
                        </div>
                      </div>

                      {/* Communication Methods and Rates */}
                      <div className="flex items-center gap-3 mt-3">
                        {professional.communicationMethods.map((method) => (
                          <div
                            key={method}
                            className="flex items-center gap-1 text-xs bg-muted px-2 py-1 rounded-full"
                          >
                            {getCommunicationIcon(method)}
                            <span>{getRate(professional, method)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}