import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { SimpleFileUploader } from "@/components/SimpleFileUploader";
import { PhilippineAddressForm } from "@/components/PhilippineAddressForm";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";

export default function KycVerification() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    birthday: "",
    mothersMaidenName: "",
    contactNumber: "",
    region: "",
    province: "",
    municipality: "",
    barangay: "",
    houseNumberStreet: "",
  });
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
      await apiRequest("/api/kyc/submit", "POST", data);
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleAddressChange = (addressData: any) => {
    setFormData(prev => ({
      ...prev,
      ...addressData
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

    if (!formData.birthday || !formData.mothersMaidenName || !formData.contactNumber) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    submitKycMutation.mutate({
      ...formData,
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

  // Show verification information only if user has submitted KYC documents (not null status)
  if (kycStatus && kycStatus.status !== null) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <Button
              variant="ghost"
              onClick={() => setLocation("/settings")}
              className="text-muted-foreground"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <h1 className="text-xl font-semibold">KYC Information</h1>
            <div></div>
          </div>

          <div className="p-6 space-y-6">
            {/* Verification Status */}
            <Card>
              <CardHeader>
                <CardTitle>Verification Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  {kycStatus.status === "approved" && (
                    <>
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-green-600">✓</span>
                      </div>
                      <div>
                        <p className="font-medium text-green-600" data-testid="status-approved">Verified</p>
                        <p className="text-sm text-muted-foreground">Account fully verified</p>
                      </div>
                    </>
                  )}
                  {kycStatus.status === "pending" && (
                    <>
                      <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                        <span className="text-yellow-600">⏳</span>
                      </div>
                      <div>
                        <p className="font-medium text-yellow-600" data-testid="status-pending">Under Review</p>
                        <p className="text-sm text-muted-foreground">Documents being reviewed</p>
                      </div>
                    </>
                  )}
                  {kycStatus.status === "rejected" && (
                    <>
                      <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                        <span className="text-red-600">❌</span>
                      </div>
                      <div>
                        <p className="font-medium text-red-600" data-testid="status-rejected">Rejected</p>
                        <p className="text-sm text-muted-foreground">Please resubmit documents</p>
                      </div>
                    </>
                  )}
                </div>
                {kycStatus.reviewNotes && (
                  <div className="mt-4 p-3 bg-muted rounded-lg">
                    <p className="text-sm">
                      <strong>Review Notes:</strong> {kycStatus.reviewNotes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Account Information */}
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm text-muted-foreground">Complete Name</Label>
                  <p className="font-medium" data-testid="text-full-name">
                    {user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : "Not provided"}
                  </p>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Email Address</Label>
                  <p className="font-medium" data-testid="text-email">
                    {user?.email}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Birthday</Label>
                    <p className="font-medium" data-testid="text-birthday">
                      {user?.dateOfBirth || "Not provided"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Contact Number</Label>
                    <p className="font-medium" data-testid="text-contact">
                      {user?.mobileNumber || "Not provided"}
                    </p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground">Mother's Maiden Name</Label>
                  <p className="font-medium" data-testid="text-maiden-name">
                    {user?.mothersMaidenName || "Not provided"}
                  </p>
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

            {/* Document Status */}
            <Card>
              <CardHeader>
                <CardTitle>Submitted Documents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span>Government ID</span>
                  <Badge variant="secondary">Uploaded</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Live Selfie</span>
                  <Badge variant="secondary">Uploaded</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Professional Certification</span>
                  <Badge variant="outline">Optional</Badge>
                </div>
              </CardContent>
            </Card>

            {kycStatus.status === "rejected" && (
              <Button 
                onClick={() => {
                  // Clear the kyc status query cache to allow resubmission
                  queryClient.setQueryData(["/api/kyc/status"], null);
                }} 
                className="w-full"
                data-testid="button-resubmit"
              >
                Submit New Documents
              </Button>
            )}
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
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="birthday">Birthday *</Label>
                    <Input
                      id="birthday"
                      name="birthday"
                      type="date"
                      value={formData.birthday}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactNumber">Contact Number *</Label>
                    <Input
                      id="contactNumber"
                      name="contactNumber"
                      type="tel"
                      placeholder="09XXXXXXXXX"
                      value={formData.contactNumber}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="mothersMaidenName">Mother's Maiden Name *</Label>
                  <Input
                    id="mothersMaidenName"
                    name="mothersMaidenName"
                    type="text"
                    placeholder="Enter mother's maiden name"
                    value={formData.mothersMaidenName}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </CardContent>
            </Card>

            {/* Address */}
            <Card>
              <CardHeader>
                <CardTitle>Full Address</CardTitle>
              </CardHeader>
              <CardContent>
                <PhilippineAddressForm
                  onAddressChange={handleAddressChange}
                  initialData={{
                    region: formData.region,
                    province: formData.province,
                    municipality: formData.municipality,
                    barangay: formData.barangay,
                    houseNumberStreet: formData.houseNumberStreet,
                  }}
                />
              </CardContent>
            </Card>

            {/* Document Uploads */}
            <Card>
              <CardHeader>
                <CardTitle>Document Verification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Upload ID *</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload a clear photo of your valid government-issued ID
                  </p>
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("idDocument")}
                    acceptedTypes="image/*"
                    maxSizeMB={10}
                    uploadPath="kyc-documents"
                    placeholder="Upload Government ID"
                  />
                  {uploadedDocuments.idDocument && (
                    <p className="text-sm text-green-600 mt-2" data-testid="text-id-uploaded">✓ ID uploaded</p>
                  )}
                </div>

                <div>
                  <Label className="text-base font-medium">Upload Live Selfie *</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Take a clear selfie holding your ID next to your face
                  </p>
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("selfie")}
                    acceptedTypes="image/*"
                    maxSizeMB={10}
                    uploadPath="kyc-documents"
                    placeholder="Upload Live Selfie"
                  />
                  {uploadedDocuments.selfie && (
                    <p className="text-sm text-green-600 mt-2" data-testid="text-selfie-uploaded">✓ Selfie uploaded</p>
                  )}
                </div>

                <div>
                  <Label className="text-base font-medium">Upload Professional Certification (Optional)</Label>
                  <p className="text-sm text-muted-foreground mb-3">
                    Upload professional licenses or certifications if applicable
                  </p>
                  <SimpleFileUploader
                    onUploadComplete={handleUploadComplete("professionalCredential")}
                    acceptedTypes="image/*,application/pdf"
                    maxSizeMB={10}
                    uploadPath="kyc-documents"
                    placeholder="Upload Professional Credential"
                  />
                  {uploadedDocuments.professionalCredential && (
                    <p className="text-sm text-green-600 mt-2" data-testid="text-credential-uploaded">✓ Credential uploaded</p>
                  )}
                </div>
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
