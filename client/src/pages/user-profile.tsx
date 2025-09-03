import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation, useParams } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Calendar, MessageSquare } from "lucide-react";
import BottomNav from "@/components/bottom-nav";
import { useAuth } from "@/hooks/useAuth";

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl?: string;
  userType: string;
  createdAt: string;
  location?: string;
  barangay?: string;
  municipality?: string;
  province?: string;
}

interface ConsultationHistory {
  id: string;
  communicationMethod: string;
  endTime: string;
  totalCost: string;
  userRating: number | null;
  professionalRating: number | null;
  professional: {
    profession: string;
    expertise: string;
  };
}

export default function UserProfile() {
  const { userId } = useParams();
  const [, setLocation] = useLocation();
  const { user: currentUser } = useAuth();

  // Fetch user profile data
  const { data: userProfile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId,
  });

  // Fetch user's consultation history (for professionals to see client's past consultations)
  const { data: consultationHistory = [] } = useQuery<ConsultationHistory[]>({
    queryKey: [`/api/users/${userId}/consultation-history`],
    enabled: !!userId && currentUser?.userType === 'professional',
  });

  if (profileLoading) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-40 bg-gray-200 rounded-lg"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">User not found</h2>
            <p className="text-muted-foreground mb-4">The user profile you're looking for doesn't exist.</p>
            <Button onClick={() => setLocation("/history")}>
              Back to History
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const initials = `${userProfile.firstName?.[0] || ''}${userProfile.lastName?.[0] || ''}`;
  const joinDate = new Date(userProfile.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
  
  const location = userProfile.barangay && userProfile.municipality && userProfile.province
    ? `${userProfile.barangay}, ${userProfile.municipality}, ${userProfile.province}`
    : userProfile.location || "Location not specified";

  const totalConsultations = consultationHistory.length;
  const avgRating = consultationHistory.length > 0 
    ? consultationHistory
        .filter(c => c.userRating !== null)
        .reduce((sum, c) => sum + (c.userRating || 0), 0) / consultationHistory.filter(c => c.userRating !== null).length
    : 0;

  const renderStars = (rating: number) => {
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
        <span className="text-sm text-muted-foreground ml-1">({rating.toFixed(1)})</span>
      </div>
    );
  };

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-blue-500 to-purple-600 p-6 text-white">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost"
              onClick={() => setLocation("/history")}
              className="text-white/80 hover:bg-white/10"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              Client Profile
            </Badge>
          </div>
          
          <div className="flex items-start space-x-4">
            <Avatar className="w-20 h-20" data-testid="avatar-user">
              <AvatarImage 
                src={userProfile.profileImageUrl} 
                alt={`${userProfile.firstName} ${userProfile.lastName}`}
              />
              <AvatarFallback className="text-2xl font-bold bg-white/20">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h1 className="text-2xl font-bold" data-testid="text-user-name">
                  {userProfile.firstName} {userProfile.lastName}
                </h1>
              </div>
              <p className="text-white/90 mb-1 capitalize" data-testid="text-account-type">
                {userProfile.userType} Account
              </p>
              <div className="flex items-center text-white/80 text-sm mb-2">
                <MapPin className="w-4 h-4 mr-1" />
                <span data-testid="text-location">{location}</span>
              </div>
              <div className="flex items-center text-white/80 text-sm">
                <Calendar className="w-4 h-4 mr-1" />
                <span data-testid="text-join-date">Member since {joinDate}</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* Profile Content */}
        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div>
            <h3 className="font-semibold mb-3">Basic Information</h3>
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email</span>
                  <span data-testid="text-email">{userProfile.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Account Type</span>
                  <span className="capitalize" data-testid="text-user-type">{userProfile.userType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Location</span>
                  <span data-testid="text-full-location">{location}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Consultation Statistics (Only for Professionals viewing) */}
          {currentUser?.userType === 'professional' && (
            <div>
              <h3 className="font-semibold mb-3">Consultation History</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-primary" data-testid="stat-total-consultations">
                      {totalConsultations}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Consultations</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold text-primary">
                      {avgRating > 0 ? avgRating.toFixed(1) : 'N/A'}
                    </div>
                    <div className="text-sm text-muted-foreground">Average Rating Given</div>
                  </CardContent>
                </Card>
              </div>

              {avgRating > 0 && (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Rating as Client</span>
                      {renderStars(avgRating)}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Recent Activity */}
          {currentUser?.userType === 'professional' && consultationHistory.length > 0 && (
            <div>
              <h3 className="font-semibold mb-3">Recent Consultations</h3>
              <div className="space-y-3">
                {consultationHistory.slice(0, 3).map((consultation) => (
                  <Card key={consultation.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <MessageSquare className="w-4 h-4 text-muted-foreground" />
                            <span className="text-sm capitalize">{consultation.communicationMethod}</span>
                            <Badge variant="outline" className="text-xs">
                              {consultation.professional.profession}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {new Date(consultation.endTime).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">₱{parseFloat(consultation.totalCost).toFixed(2)}</p>
                          {consultation.userRating && (
                            <div className="flex items-center justify-end">
                              {renderStars(consultation.userRating)}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Contact Actions (Only for Professionals) */}
          {currentUser?.userType === 'professional' && (
            <div>
              <h3 className="font-semibold mb-3">Actions</h3>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    You can only contact this user through the consultation booking system.
                  </p>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setLocation("/history")}
                    data-testid="button-back-to-history"
                  >
                    Back to History
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
        
        <BottomNav 
          activeTab="history" 
          userType={currentUser?.userType === 'professional' ? "professional" : "personal"} 
        />
        
        <div className="h-20"></div> {/* Spacer for fixed bottom nav */}
      </div>
    </div>
  );
}