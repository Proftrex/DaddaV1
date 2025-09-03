import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface SimpleFileUploaderProps {
  onUploadComplete: (filePath: string) => void;
  acceptedTypes?: string;
  maxSize?: number; // in bytes
  children: React.ReactNode;
}

export function SimpleFileUploader({ 
  onUploadComplete, 
  acceptedTypes = "image/*,.pdf",
  maxSize = 10 * 1024 * 1024, // 10MB
  children 
}: SimpleFileUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: `File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`,
        variant: "destructive",
      });
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      // Get upload URL
      const response = await apiRequest("POST", "/api/objects/upload");
      const { uploadURL } = await response.json();

      // Upload file directly to object storage
      const uploadResponse = await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!uploadResponse.ok) {
        throw new Error('Upload failed');
      }

      setUploadProgress(100);

      // Set ACL policy for KYC document
      const aclResponse = await apiRequest("/api/documents/kyc", "PUT", { 
        documentURL: uploadURL 
      });
      const aclData = await aclResponse.json();

      onUploadComplete(aclData.objectPath);
      
      toast({
        title: "Upload successful",
        description: "Document uploaded successfully",
      });

    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed", 
        description: error instanceof Error ? error.message : "Failed to upload document",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <Input
        ref={fileInputRef}
        type="file"
        accept={acceptedTypes}
        onChange={handleFileSelect}
        disabled={isUploading}
        className="hidden"
        data-testid="file-input"
      />
      
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="w-full"
        data-testid="upload-button"
      >
        {isUploading ? (
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Uploading... {uploadProgress}%</span>
          </div>
        ) : (
          children
        )}
      </Button>
      
      {isUploading && (
        <div className="w-full bg-muted rounded-full h-2">
          <div 
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}
    </div>
  );
}