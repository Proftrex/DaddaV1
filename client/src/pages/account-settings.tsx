import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function AccountSettings() {
  const { user } = useAuth();
  
  // Check if user has completed professional profile
  const { data: professionalProfile } = useQuery<{
    id: string;
    profession: string;
    bio: string;
  } | null>({
    queryKey: ["/api/professionals/profile"],
    enabled: user?.userType === "professional",
    retry: false,
    meta: { errorPolicy: 'ignore' }
  });

  // Check KYC verification status
  const { data: kycStatus } = useQuery<{
    status: "pending" | "approved" | "rejected" | null;
    reviewNotes?: string;
  }>({
    queryKey: ["/api/kyc/status"],
    retry: false,
  });
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };
  
  const becomeProfessionalMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/professionals/become-professional");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Professional mode activated",
        description: "You can now offer professional services",
      });
      setLocation("/professional-dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to activate professional mode",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const switchAccountTypeMutation = useMutation({
    mutationFn: async (newType: "personal" | "professional") => {
      const response = await apiRequest("PATCH", "/api/users/account-type", { userType: newType });
      return response.json();
    },
    onSuccess: (_, newType) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Account type changed",
        description: `You are now using ${newType} mode`,
      });
      
      // Redirect to appropriate dashboard
      if (newType === "personal") {
        setLocation("/");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Failed to switch account type",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Get verification button text and action based on KYC status
  const getVerificationButton = () => {
    if (kycStatus?.status === "approved") {
      return {
        label: "ACCOUNT VERIFIED",
        action: () => setLocation("/kyc"),
        description: "✓ Your account is fully verified",
      };
    } else if (kycStatus?.status === "pending") {
      return {
        label: "VERIFICATION PENDING",
        action: () => setLocation("/kyc"),
        description: "📋 Documents under review",
      };
    } else if (kycStatus?.status === "rejected") {
      return {
        label: "COMPLETE ACCOUNT VERIFICATION",
        action: () => setLocation("/kyc"),
        description: "❌ Resubmit verification documents",
      };
    } else {
      return {
        label: "COMPLETE ACCOUNT VERIFICATION",
        action: () => setLocation("/kyc"),
        description: "📝 Complete verification to access all features",
      };
    }
  };

  const settingsGroups = [
    {
      title: "Account Information",
      items: [
        { label: "Personal Details", action: () => setLocation("/profile-information"), description: "Full name, nickname, profile picture" },
        ...(user?.userType === "professional" ? [{ label: "Professional Profile", action: () => setLocation("/professional-setup"), description: "Industry, specialization, rates" }] : []),
      ],
    },
    {
      title: "Verification",
      items: [
        getVerificationButton(),
      ],
    },
    {
      title: "Settings",
      items: [
        { label: "Notifications", action: () => {}, toggle: true, checked: true },
        { label: "Privacy Settings", action: () => {} },
        { label: "Change Password", action: () => {} },
      ],
    },
    {
      title: "Support",
      items: [
        { label: "Help Center", action: () => {} },
        { label: "Contact Support", action: () => {} },
        { label: "Report a Problem", action: () => {} },
      ],
    },
  ];

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="text-muted-foreground"
            data-testid="button-back"
          >
            ← Back
          </Button>
          <h1 className="text-xl font-semibold">Account Settings</h1>
          <div></div>
        </div>

        {/* Profile Section */}
        <div className="p-6">
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <Avatar className="w-16 h-16" data-testid="avatar-user">
                  <AvatarImage 
                    src={user?.profileImageUrl || undefined} 
                    alt={`${user?.firstName || 'User'}'s profile`}
                  />
                  <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                    {user?.firstName?.[0] || 'U'}{user?.lastName?.[0] || ''}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h2 className="text-xl font-bold" data-testid="text-user-name">
                    {user?.firstName} {user?.lastName}
                  </h2>
                  <p className="text-muted-foreground" data-testid="text-user-email">
                    {user?.email}
                  </p>
                  <p className="text-sm text-muted-foreground capitalize" data-testid="text-user-type">
                    {user?.userType} Account
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>


          {/* Account Type Switching */}
          {user?.userType !== "admin" && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Account Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="font-medium">Professional Mode</Label>
                      <p className="text-sm text-muted-foreground">
                        Switch to offer professional services
                      </p>
                      {user?.userType === "personal" && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                          💡 Note: You'll need to complete your professional profile setup to fully activate professional mode
                        </p>
                      )}
                      {user?.userType === "professional" && !professionalProfile?.profession && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                          ⚠️ Complete your professional profile to start receiving consultations
                        </p>
                      )}
                    </div>
                    <Switch
                      checked={user?.userType === "professional"}
                      onCheckedChange={(checked) => {
                        if (checked && user?.userType === "personal") {
                          becomeProfessionalMutation.mutate();
                        } else if (!checked && user?.userType === "professional") {
                          switchAccountTypeMutation.mutate("personal");
                        }
                      }}
                      disabled={becomeProfessionalMutation.isPending || switchAccountTypeMutation.isPending}
                      data-testid="switch-professional-mode"
                    />
                  </div>
                  
                  {user?.userType === "professional" && (
                    <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">✓ Professional mode active</p>
                      <p className="text-xs text-green-600/80 dark:text-green-400/80 mt-1">
                        You can now receive consultation requests
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2 border-green-200 text-green-700 hover:bg-green-50"
                        onClick={() => setLocation("/professional-dashboard")}
                      >
                        Go to Professional Dashboard
                      </Button>
                    </div>
                  )}
                  
                  {(becomeProfessionalMutation.isPending || switchAccountTypeMutation.isPending) && (
                    <p className="text-xs text-blue-600">
                      {becomeProfessionalMutation.isPending ? "Activating professional mode..." : "Switching account type..."}
                    </p>
                  )}
                  
                  {user?.userType === "personal" && (
                    <p className="text-xs text-muted-foreground">
                      Switch to professional mode to start offering your services
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Settings Groups */}
          <div className="space-y-6">
            {settingsGroups.map((group, groupIndex) => (
              <Card key={groupIndex}>
                <CardHeader>
                  <CardTitle className="text-lg">{group.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {group.items.map((item, itemIndex) => (
                      <div key={itemIndex} className="flex items-center justify-between">
                        <div className="flex-1">
                          <Label className="font-medium">{item.label}</Label>
                          {(item as any).description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {(item as any).description}
                            </p>
                          )}
                        </div>
                        {(item as any).toggle ? (
                          <Switch
                            defaultChecked={(item as any).checked}
                            data-testid={`switch-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                          />
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={item.action}
                            data-testid={`button-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            →
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Logout Section */}
          <Card className="mt-6">
            <CardContent className="p-6">
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </CardContent>
          </Card>

          {/* App Info */}
          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground">
              Dadda v1.0.0
            </p>
            <p className="text-xs text-muted-foreground">
              Professional Consultation Platform
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
