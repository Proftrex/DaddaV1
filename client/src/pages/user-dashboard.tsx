import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useLocation } from "wouter";
import BottomNav from "@/components/bottom-nav";
import ProfessionalCard from "@/components/professional-card";

export default function UserDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: wallet } = useQuery<{
    balance: string;
  }>({
    queryKey: ["/api/wallet"],
  });

  const { data: professionals = [] } = useQuery<Array<any>>({
    queryKey: ["/api/professionals/available"],
  });

  const categories = [
    { emoji: "⚕️", name: "Health", key: "health" },
    { emoji: "⚖️", name: "Legal", key: "legal" },
    { emoji: "🏛️", name: "Public Servants", key: "public-servants" },
    { emoji: "🎓", name: "Education & Training", key: "education-training" },
  ];

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="bg-card border-b border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Avatar className="w-12 h-12" data-testid="avatar-user">
                  <AvatarImage 
                    src={user?.profileImageUrl || undefined} 
                    alt={`${user?.firstName || 'User'}'s profile`}
                  />
                  <AvatarFallback className="text-sm font-semibold bg-primary/10 text-primary">
                    {user?.firstName?.[0] || 'U'}{user?.lastName?.[0] || ''}
                  </AvatarFallback>
                </Avatar>
                <Button
                  variant="ghost"
                  size="sm"
                  className="absolute -bottom-1 -right-1 w-6 h-6 p-0 bg-background border border-border rounded-full shadow-sm hover:bg-muted"
                  onClick={() => setLocation("/profile-picture-edit")}
                  data-testid="button-edit-avatar"
                >
                  ✏️
                </Button>
              </div>
              <div>
                <h1 className="text-2xl font-bold" data-testid="text-greeting">
                  Hi, {user?.firstName || 'User'}! 👋
                </h1>
                <p className="text-muted-foreground">Find the perfect professional</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="bg-muted px-3 py-1 rounded-full" data-testid="wallet-balance">
                <span className="text-sm font-medium">
                  ₱{parseFloat(wallet?.balance || "0").toFixed(2)}
                </span>
              </div>
              
              {user?.userType === "professional" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLocation("/professional-dashboard")}
                  className="bg-primary text-primary-foreground rounded-full px-3 py-1"
                  data-testid="button-professional-mode"
                >
                  💼 Pro
                </Button>
              )}
              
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
          
          {/* Search Bar */}
          <div className="relative">
            <Input
              placeholder="Search professionals, expertise..."
              className="pl-12"
              data-testid="input-search"
            />
            <span className="absolute left-4 top-3.5 text-muted-foreground">🔍</span>
          </div>
        </div>
        
        {/* Categories */}
        <div className="p-6 border-b border-border">
          <h3 className="font-semibold mb-4">Browse by Category</h3>
          <div className="grid grid-cols-4 gap-4">
            {categories.map((category) => (
              <Card
                key={category.key}
                className="text-center p-3 cursor-pointer hover:border-primary transition-colors"
                data-testid={`category-${category.key}`}
              >
                <CardContent className="p-0">
                  <div className="text-2xl mb-2">{category.emoji}</div>
                  <span className="text-xs font-medium">{category.name}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        
        {/* Available Professionals */}
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Available Now</h3>
            <div className="flex items-center gap-2">
              <Button 
                variant="link" 
                className="text-primary text-sm font-medium"
                onClick={() => setLocation("/favorites")}
                data-testid="button-my-favorites"
              >
                MY FAVORITES
              </Button>
              <Button variant="link" className="text-primary text-sm font-medium">
                See all
              </Button>
            </div>
          </div>
          
          <div className="space-y-4" data-testid="professionals-list">
            {professionals.map((professional) => (
              <ProfessionalCard
                key={professional.id}
                professional={professional}
                onClick={() => setLocation(`/professional/${professional.id}`)}
              />
            ))}
            
            {professionals.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center">
                  <p className="text-muted-foreground" data-testid="text-no-professionals">
                    No professionals available at the moment
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        
        <BottomNav activeTab="home" userType="personal" />
        
        <div className="h-20"></div> {/* Spacer for fixed bottom nav */}
      </div>
    </div>
  );
}
