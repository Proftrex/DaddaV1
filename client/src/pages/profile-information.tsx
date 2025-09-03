import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import type { User } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PhilippineAddressForm } from "@/components/PhilippineAddressForm";

export default function ProfileInformation() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PATCH", "/api/users/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile updated",
        description: "Your profile information has been successfully updated.",
      });
      setIsEditing(false);
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const profileData = {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      mobileNumber: formData.get("mobileNumber"),
      dateOfBirth: formData.get("dateOfBirth"),
      mothersMaidenName: formData.get("mothersMaidenName"),
      region: formData.get("region"),
      province: formData.get("province"),
      municipality: formData.get("municipality"),
      barangay: formData.get("barangay"),
      houseNumberStreet: formData.get("houseNumberStreet"),
    };

    updateProfileMutation.mutate(profileData);
  };

  if (!isEditing) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <Button
              variant="ghost"
              onClick={() => setLocation("/settings")}
              className="text-muted-foreground"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <h1 className="text-xl font-semibold">Profile Information</h1>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              data-testid="button-edit"
            >
              Edit
            </Button>
          </div>

          <div className="p-6 space-y-6">
            {/* Personal Details */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
                <p className="text-sm text-muted-foreground">Basic information about yourself</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Full Name</Label>
                    <p className="font-medium" data-testid="text-full-name">
                      {user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : "Not provided"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Nickname</Label>
                    <p className="font-medium" data-testid="text-nickname">
                      {user?.firstName || "Not set"}
                    </p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm text-muted-foreground">Email Address</Label>
                  <p className="font-medium" data-testid="text-email">
                    {user?.email}
                  </p>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">Profile Picture</Label>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                      {user?.profileImageUrl ? (
                        <img src={user.profileImageUrl} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-sm font-medium">{user?.firstName?.[0] || 'U'}</span>
                      )}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setLocation("/profile-picture-edit")}>
                      {user?.profileImageUrl ? 'Change Picture' : 'Add Picture'}
                    </Button>
                  </div>
                </div>

              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <Button
            variant="ghost"
            onClick={() => setIsEditing(false)}
            className="text-muted-foreground"
            data-testid="button-cancel"
          >
            ← Cancel
          </Button>
          <h1 className="text-xl font-semibold">Edit Profile</h1>
          <div></div>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="form-profile">
            {/* Personal Details */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      name="firstName"
                      defaultValue={user?.firstName}
                      required
                      data-testid="input-first-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      name="lastName"
                      defaultValue={user?.lastName}
                      required
                      data-testid="input-last-name"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="nickname">Nickname</Label>
                  <Input
                    id="nickname"
                    name="nickname"
                    type="text"
                    placeholder="Enter your preferred nickname"
                    defaultValue={user?.firstName || ''}
                    data-testid="input-nickname"
                  />
                </div>
              </CardContent>
            </Card>

            <Button 
              type="submit" 
              className="w-full" 
              disabled={updateProfileMutation.isPending}
              data-testid="button-save"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}