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

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Date of Birth</Label>
                    <p className="font-medium" data-testid="text-birth-date">
                      {user?.dateOfBirth || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Mother's Maiden Name</Label>
                    <p className="font-medium" data-testid="text-mothers-name">
                      {user?.mothersMaidenName || "Not provided"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card>
              <CardHeader>
                <CardTitle>Address Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Region</Label>
                    <p className="font-medium" data-testid="text-region">
                      {user?.region || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Province</Label>
                    <p className="font-medium" data-testid="text-province">
                      {user?.province || "Not provided"}
                    </p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Municipality/City</Label>
                    <p className="font-medium" data-testid="text-municipality">
                      {user?.municipality || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Barangay</Label>
                    <p className="font-medium" data-testid="text-barangay">
                      {user?.barangay || "Not provided"}
                    </p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">House Number/Street</Label>
                  <p className="font-medium" data-testid="text-address">
                    {user?.houseNumberStreet || "Not provided"}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Account Type</Label>
                    <p className="font-medium capitalize" data-testid="text-account-type">
                      {user?.userType}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Account Status</Label>
                    <p className="font-medium capitalize" data-testid="text-account-status">
                      {user?.accountStatus}
                    </p>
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
                  <Label htmlFor="mobileNumber">Mobile Number</Label>
                  <Input
                    id="mobileNumber"
                    name="mobileNumber"
                    type="tel"
                    placeholder="+639XX XXX XXXX"
                    pattern="^\+639\d{2} \d{3} \d{4}$"
                    defaultValue={user?.mobileNumber || ''}
                    required
                    data-testid="input-mobile"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Format: +639XX XXX XXXX
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="dateOfBirth">Date of Birth</Label>
                    <Input
                      id="dateOfBirth"
                      name="dateOfBirth"
                      type="date"
                      defaultValue={user?.dateOfBirth || ''}
                      required
                      data-testid="input-birth-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="mothersMaidenName">Mother's Maiden Name</Label>
                    <Input
                      id="mothersMaidenName"
                      name="mothersMaidenName"
                      type="text"
                      placeholder="Enter mother's maiden name"
                      defaultValue={user?.mothersMaidenName || ''}
                      required
                      data-testid="input-mothers-name"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card>
              <CardHeader>
                <CardTitle>Address Information</CardTitle>
              </CardHeader>
              <CardContent>
                <PhilippineAddressForm 
                  defaultValues={{
                    region: user?.region || '',
                    province: user?.province || '',
                    municipality: user?.municipality || '',
                    barangay: user?.barangay || '',
                    houseNumberStreet: user?.houseNumberStreet || ''
                  }}
                />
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