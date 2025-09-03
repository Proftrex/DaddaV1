import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ObjectUploader } from "./ObjectUploader";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { UploadResult } from "@uppy/core";

export default function ProfilePictureUpload() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);

  const updateProfilePictureMutation = useMutation({
    mutationFn: async (profileImageUrl: string) => {
      const response = await apiRequest("PATCH", "/api/users/profile-picture", {
        profileImageUrl,
      });
      return response.json();
    },
    onSuccess: (data) => {
      console.log("Profile picture update successful:", data);
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile picture updated",
        description: "Your profile picture has been updated successfully.",
      });
      setIsUploading(false);
      // Force a page refresh to ensure the new image displays
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
      setIsUploading(false);
    },
  });

  const handleGetUploadParameters = async () => {
    console.log("Getting upload parameters...");
    try {
      const response = await apiRequest("POST", "/api/objects/upload");
      const data = await response.json();
      console.log("Upload parameters received:", data);
      return {
        method: "PUT" as const,
        url: data.uploadURL,
      };
    } catch (error) {
      console.error("Error getting upload parameters:", error);
      throw error;
    }
  };

  const handleUploadComplete = (result: any) => {
    console.log("Upload complete result:", result);
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const profileImageUrl = uploadedFile.uploadURL;
      console.log("Profile image URL to save:", profileImageUrl);
      
      if (profileImageUrl) {
        updateProfilePictureMutation.mutate(profileImageUrl);
      }
    }
  };

  const handleUploadStart = () => {
    console.log("Upload started");
    setIsUploading(true);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative">
            <Avatar className="w-32 h-32" data-testid="avatar-preview">
              <AvatarImage 
                src={user?.profileImageUrl || undefined} 
                alt={`${user?.firstName || 'User'}'s profile`}
              />
              <AvatarFallback className="text-2xl font-semibold bg-primary/10 text-primary">
                {user?.firstName?.[0] || 'U'}{user?.lastName?.[0] || ''}
              </AvatarFallback>
            </Avatar>
            
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full"></div>
              </div>
            )}
          </div>

          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">Profile Picture</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Upload a photo to personalize your profile
            </p>
          </div>

          <ObjectUploader
            maxNumberOfFiles={1}
            maxFileSize={5242880} // 5MB
            onGetUploadParameters={handleGetUploadParameters}
            onComplete={handleUploadComplete}
            buttonClassName="w-full"
          >
            <div className="flex items-center gap-2">
              <span>📷</span>
              <span>{isUploading ? "Uploading..." : "Upload Photo"}</span>
            </div>
          </ObjectUploader>

          {user?.profileImageUrl && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => updateProfilePictureMutation.mutate("")}
              disabled={updateProfilePictureMutation.isPending}
              data-testid="button-remove-photo"
            >
              Remove Photo
            </Button>
          )}

          <div className="text-xs text-muted-foreground text-center">
            <p>Supported formats: JPG, PNG, GIF</p>
            <p>Maximum file size: 5MB</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}