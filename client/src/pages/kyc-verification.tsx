import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SimpleFileUploader } from "@/components/SimpleFileUploader";

export default function KycVerification() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [uploadedDocuments, setUploadedDocuments] = useState({
    idDocument: "",
    selfie: "",
    professionalCredential: "",
  });

  // Check KYC status
  const { data: kycStatus, isLoading } = useQuery<{
    status: "pending" | "approved" | "rejected";
    reviewNotes?: string;
  }>({
    queryKey: ["/api/kyc/status"],
    retry: false,
  });

  const submitKycMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/kyc/submit", data);
    },
    onSuccess: () => {
      toast({
        title: "KYC submitted successfully",
        description: "Your documents are under review. You'll be notified once approved.",
      });
      setLocation("/dashboard/user");
    },
    onError: (error) => {
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUploadComplete = (documentType: string) => (filePath: string) => {
    setUploadedDocuments(prev => ({
      ...prev,
      [documentType]: filePath,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!uploadedDocuments.idDocument || !uploadedDocuments.selfie) {
      toast({
        title: "Missing documents",
        description: "Please upload both ID document and selfie",
        variant: "destructive",
      });
      return;
    }

    submitKycMutation.mutate({
      idDocumentUrl: uploadedDocuments.idDocument,
      selfieUrl: uploadedDocuments.selfie,
      professionalCredentialUrl: uploadedDocuments.professionalCredential || null,
    });
  };

  if (isLoading) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      </div>
    );
  }

  // Show verification status if user already has KYC documents
  if (kycStatus) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <Button
              variant="ghost"
              onClick={() => setLocation("/")}
              className="text-muted-foreground"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <h1 className="text-xl font-semibold">Verification Status</h1>
            <div></div>
          </div>

          <div className="p-6">
            <Card>
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  {kycStatus.status === "approved" && (
                    <>
                      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                        <span className="text-2xl">✅</span>
                      </div>
                      <h3 className="text-xl font-semibold text-green-600" data-testid="status-approved">
                        Verification Approved
                      </h3>
                      <p className="text-muted-foreground">
                        Your KYC documents have been successfully verified. You can now access all platform features.
                      </p>
                    </>
                  )}

                  {kycStatus.status === "pending" && (
                    <>
                      <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto">
                        <span className="text-2xl">⏳</span>
                      </div>
                      <h3 className="text-xl font-semibold text-yellow-600" data-testid="status-pending">
                        Under Review
                      </h3>
                      <p className="text-muted-foreground">
                        Your KYC documents are currently being reviewed. We'll notify you once the verification is complete.
                      </p>
                    </>
                  )}

                  {kycStatus.status === "rejected" && (
                    <>
                      <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                        <span className="text-2xl">❌</span>
                      </div>
                      <h3 className="text-xl font-semibold text-red-600" data-testid="status-rejected">
                        Verification Rejected
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        Your KYC documents could not be verified. Please review the feedback and resubmit.
                      </p>
                      {kycStatus.reviewNotes && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-left">
                          <p className="text-sm text-red-800">
                            <strong>Review Notes:</strong> {kycStatus.reviewNotes}
                          </p>
                        </div>
                      )}
                      <Button 
                        onClick={() => window.location.reload()} 
                        className="mt-4"
                        data-testid="button-resubmit"
                      >
                        Submit New Documents
                      </Button>
                    </>
                  )}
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
        <div className="flex items-center justify-between p-6 border-b border-border">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="text-muted-foreground"
            data-testid="button-back"
          >
            ← Back
          </Button>
          <h1 className="text-xl font-semibold">Identity Verification</h1>
          <div></div>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl">🛡️</span>
            </div>
            <h2 className="text-xl font-bold mb-2">Verify Your Identity</h2>
            <p className="text-muted-foreground text-sm">Help us keep Dadda safe and trusted</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6" data-testid="form-kyc">
            {/* Document Upload */}
            <div className="space-y-4">
              <h3 className="font-semibold">Identity Document</h3>
              <Card className="border-2 border-dashed border-border">
                <CardContent className="p-6 text-center">
                  <div className="text-4xl mb-2">📄</div>
                  <p className="font-medium mb-1">Upload ID Document</p>
                  <p className="text-sm text-muted-foreground mb-3">Driver's license, passport, or national ID</p>
                  
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("idDocument")}
                    acceptedTypes="image/*,.pdf"
                  >
                    <span data-testid="button-upload-id">Choose File</span>
                  </SimpleFileUploader>
                  
                  {uploadedDocuments.idDocument && (
                    <p className="text-sm text-secondary mt-2" data-testid="text-id-uploaded">✓ Document uploaded</p>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Selfie Verification */}
            <div className="space-y-4">
              <h3 className="font-semibold">Selfie Verification</h3>
              <Card className="border-2 border-dashed border-border">
                <CardContent className="p-6 text-center">
                  <div className="text-4xl mb-2">🤳</div>
                  <p className="font-medium mb-1">Take a Selfie</p>
                  <p className="text-sm text-muted-foreground mb-3">Hold your ID next to your face</p>
                  
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("selfie")}
                    acceptedTypes="image/*"
                  >
                    <span data-testid="button-upload-selfie">Upload Selfie</span>
                  </SimpleFileUploader>
                  
                  {uploadedDocuments.selfie && (
                    <p className="text-sm text-secondary mt-2" data-testid="text-selfie-uploaded">✓ Selfie uploaded</p>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Professional Documents (optional) */}
            <div className="space-y-4">
              <h3 className="font-semibold">Professional Credentials (Optional)</h3>
              <Card className="border-2 border-dashed border-border">
                <CardContent className="p-6 text-center">
                  <div className="text-4xl mb-2">📜</div>
                  <p className="font-medium mb-1">License/Certificate</p>
                  <p className="text-sm text-muted-foreground mb-3">Upload professional credentials</p>
                  
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("professionalCredential")}
                    acceptedTypes="image/*,.pdf"
                  >
                    <span data-testid="button-upload-credential">Choose File</span>
                  </SimpleFileUploader>
                  
                  {uploadedDocuments.professionalCredential && (
                    <p className="text-sm text-secondary mt-2" data-testid="text-credential-uploaded">✓ Credential uploaded</p>
                  )}
                </CardContent>
              </Card>
            </div>
            
            <Card className="bg-muted">
              <CardContent className="p-4">
                <h4 className="font-medium mb-2">📊 Why do we need this?</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Verify your identity to keep our community safe</li>
                  <li>• Comply with regulatory requirements</li>
                  <li>• Build trust between users and professionals</li>
                  <li>• Enable secure payments</li>
                </ul>
              </CardContent>
            </Card>
            
            <Button 
              type="submit" 
              className="w-full py-4 font-semibold"
              disabled={submitKycMutation.isPending}
              data-testid="button-submit-kyc"
            >
              {submitKycMutation.isPending ? "Submitting..." : "Submit for Verification"}
            </Button>
            
            <p className="text-sm text-muted-foreground text-center">
              Verification usually takes 1-2 business days. You'll receive an email once approved.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
