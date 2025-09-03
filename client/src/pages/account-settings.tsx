import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";

export default function AccountSettings() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const settingsGroups = [
    {
      title: "Account",
      items: [
        { label: "Profile Information", action: () => {} },
        { label: "Change Password", action: () => {} },
        { label: "Two-Factor Authentication", action: () => {} },
      ],
    },
    {
      title: "Notifications",
      items: [
        { label: "Push Notifications", toggle: true, checked: true },
        { label: "Email Notifications", toggle: true, checked: true },
        { label: "SMS Notifications", toggle: true, checked: false },
      ],
    },
    {
      title: "Privacy",
      items: [
        { label: "Profile Visibility", action: () => {} },
        { label: "Location Sharing", toggle: true, checked: true },
        { label: "Online Status", toggle: true, checked: true },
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
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-bold text-xl">
                  {user?.firstName?.[0] || "U"}
                </div>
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
                <Button variant="outline" size="sm" data-testid="button-edit-profile">
                  Edit
                </Button>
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
                    </div>
                    <Switch
                      checked={user?.userType === "professional"}
                      disabled
                      data-testid="switch-professional-mode"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Contact support to switch account types
                  </p>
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
                        <div>
                          <Label className="font-medium">{item.label}</Label>
                        </div>
                        {item.toggle ? (
                          <Switch
                            defaultChecked={item.checked}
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
              <div className="space-y-4">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setLocation("/kyc")}
                  data-testid="button-kyc-verification"
                >
                  KYC Verification Status
                </Button>
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={handleLogout}
                  data-testid="button-logout"
                >
                  Sign Out
                </Button>
              </div>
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
