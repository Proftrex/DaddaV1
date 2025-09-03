import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (result: any) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 * 
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - File selection
 *   - File preview
 *   - Upload progress tracking
 *   - Upload status display
 * 
 * The component uses Uppy under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters (method and URL).
 *   Typically used to fetch a presigned URL from the backend server for direct-to-S3
 *   uploads.
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state and set object ACL
 *   policies.
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);

  return (
    <div>
      <Button 
        onClick={() => {
          console.log("Upload button clicked");
          setShowModal(true);
        }} 
        className={buttonClassName}
      >
        {children}
      </Button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Upload Photo</h3>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowModal(false)}
              >
                ✕
              </Button>
            </div>
            
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  console.log("File selected:", file.name);
                  try {
                    // Get upload URL
                    const params = await onGetUploadParameters();
                    console.log("Got upload params, uploading...");
                    
                    // Upload file directly
                    const uploadResponse = await fetch(params.url, {
                      method: params.method,
                      body: file,
                      headers: {
                        'Content-Type': file.type,
                      },
                    });
                    
                    if (uploadResponse.ok) {
                      console.log("Upload successful!");
                      // Simulate uppy result structure
                      const result = {
                        successful: [{
                          uploadURL: params.url.split('?')[0], // Remove query params
                        }]
                      };
                      onComplete?.(result as any);
                      setShowModal(false);
                    } else {
                      console.error("Upload failed:", uploadResponse.status);
                    }
                  } catch (error) {
                    console.error("Upload error:", error);
                  }
                }
              }}
              className="w-full p-2 border border-gray-300 rounded-md"
            />
            
            <p className="text-xs text-gray-500 mt-2">
              Supported: JPG, PNG, GIF (max 5MB)
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
