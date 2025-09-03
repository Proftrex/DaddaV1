import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { PhilippineAddressForm } from "@/components/PhilippineAddressForm";

type AccountType = "personal" | "professional" | null;

export default function Register() {
  const [accountType, setAccountType] = useState<AccountType>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();

  const userRegisterMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("/api/users/register", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Registration successful",
        description: "Redirecting to KYC verification...",
      });
      setLocation("/kyc");
    },
    onError: (error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const professionalRegisterMutation = useMutation({
    mutationFn: async (data: any) => {
      // First register as user
      await apiRequest("/api/users/register", "POST", {
        userType: "professional",
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        mobileNumber: data.mobileNumber,
        region: data.region,
        province: data.province,
        municipality: data.municipality,
        barangay: data.barangay,
        houseNumberStreet: data.houseNumberStreet,
      });
      
      // Then create professional profile
      await apiRequest("/api/professionals/register", "POST", {
        profession: data.profession,
        expertise: data.expertise,
        yearsOfExperience: parseInt(data.yearsOfExperience),
        bio: data.bio,
        chatRate: parseFloat(data.chatRate),
        voiceRate: parseFloat(data.voiceRate),
        videoRate: parseFloat(data.videoRate),
        communicationMethods: data.communicationMethods,
      });
    },
    onSuccess: () => {
      toast({
        title: "Professional registration successful",
        description: "Redirecting to KYC verification...",
      });
      setLocation("/kyc");
    },
    onError: (error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleUserSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    userRegisterMutation.mutate({
      userType: "personal",
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      mobileNumber: formData.get("mobileNumber"),
      dateOfBirth: formData.get("dateOfBirth"),
      mothersMaidenName: formData.get("mothersMaidenName"),
      region: formData.get("region"),
      province: formData.get("province"),
      municipality: formData.get("municipality"),
      barangay: formData.get("barangay"),
      houseNumberStreet: formData.get("houseNumberStreet"),
    });
  };

  const handleProfessionalSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const communicationMethods = [];
    if (formData.get("chat")) communicationMethods.push("chat");
    if (formData.get("voice")) communicationMethods.push("voice");
    if (formData.get("video")) communicationMethods.push("video");
    
    professionalRegisterMutation.mutate({
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      mobileNumber: formData.get("mobileNumber"),
      dateOfBirth: formData.get("dateOfBirth"),
      mothersMaidenName: formData.get("mothersMaidenName"),
      region: formData.get("region"),
      province: formData.get("province"),
      municipality: formData.get("municipality"),
      barangay: formData.get("barangay"),
      houseNumberStreet: formData.get("houseNumberStreet"),
      profession: formData.get("profession"),
      expertise: formData.get("expertise"),
      yearsOfExperience: formData.get("yearsOfExperience"),
      bio: formData.get("bio"),
      chatRate: formData.get("chatRate"),
      voiceRate: formData.get("voiceRate"),
      videoRate: formData.get("videoRate"),
      communicationMethods,
    });
  };

  if (accountType === null) {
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
            <h1 className="text-xl font-semibold">Create Account</h1>
            <div></div>
          </div>
          
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-2">Join Dadda</h2>
            <p className="text-muted-foreground mb-8">Choose your account type</p>
            
            <div className="space-y-4 mb-8">
              <Card 
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => setAccountType("personal")}
                data-testid="card-personal-account"
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Personal Account</h3>
                      <p className="text-sm text-muted-foreground">Get help from professionals</p>
                    </div>
                    <div className="text-2xl">👤</div>
                  </div>
                </CardContent>
              </Card>
              
              <Card 
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => setAccountType("professional")}
                data-testid="card-professional-account"
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Professional Account</h3>
                      <p className="text-sm text-muted-foreground">Offer your expertise</p>
                    </div>
                    <div className="text-2xl">👨‍💼</div>
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="text-center">
              <span className="text-muted-foreground">Already have an account? </span>
              <Button
                variant="link"
                onClick={() => window.location.href = "/api/login"}
                className="text-primary font-medium p-0"
                data-testid="link-sign-in"
              >
                Sign in
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check if user already has complete profile data
  const hasCompleteProfile = user && user.firstName && user.lastName && user.mobileNumber && user.dateOfBirth && user.mothersMaidenName;
  
  // Check if user already has professional profile (assuming user.userType indicates this)
  const hasCompleteProfessionalProfile = user && user.userType === "professional" && user.firstName && user.lastName;

  if (accountType === "personal") {
    // If user has complete profile, show their information instead of the form
    if (hasCompleteProfile) {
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
              <h1 className="text-xl font-semibold">Personal Account</h1>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/profile-information")}
                data-testid="button-edit-profile"
              >
                Edit
              </Button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-2xl font-bold text-green-600 mb-2">Profile Complete!</h2>
                <p className="text-muted-foreground">Your personal account has been set up successfully.</p>
              </div>

              {/* Personal Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Personal Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">First Name</Label>
                      <p className="font-medium" data-testid="text-first-name">{user.firstName}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Last Name</Label>
                      <p className="font-medium" data-testid="text-last-name">{user.lastName}</p>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">Email</Label>
                    <p className="font-medium" data-testid="text-email">{user.email}</p>
                  </div>

                  <div>
                    <Label className="text-sm text-muted-foreground">Mobile Number</Label>
                    <p className="font-medium" data-testid="text-mobile">{user.mobileNumber}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Date of Birth</Label>
                      <p className="font-medium" data-testid="text-birth-date">{user.dateOfBirth}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Mother's Maiden Name</Label>
                      <p className="font-medium" data-testid="text-mothers-name">{user.mothersMaidenName}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {user.region && (
                <Card>
                  <CardHeader>
                    <CardTitle>Address Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-muted-foreground">Region</Label>
                        <p className="font-medium" data-testid="text-region">{user.region}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Province</Label>
                        <p className="font-medium" data-testid="text-province">{user.province}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm text-muted-foreground">Municipality/City</Label>
                        <p className="font-medium" data-testid="text-municipality">{user.municipality}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Barangay</Label>
                        <p className="font-medium" data-testid="text-barangay">{user.barangay}</p>
                      </div>
                    </div>
                    {user.houseNumberStreet && (
                      <div>
                        <Label className="text-sm text-muted-foreground">House Number/Street</Label>
                        <p className="font-medium" data-testid="text-address">{user.houseNumberStreet}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <div className="flex gap-3">
                <Button 
                  onClick={() => setLocation("/")} 
                  className="flex-1"
                  data-testid="button-continue"
                >
                  Continue to Dashboard
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setLocation("/profile-information")}
                  data-testid="button-edit-profile-details"
                >
                  Edit Details
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Show the registration form if profile is incomplete
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <Button
              variant="ghost"
              onClick={() => setAccountType(null)}
              className="text-muted-foreground"
              data-testid="button-back"
            >
              ← Back
            </Button>
            <h1 className="text-xl font-semibold">Personal Account</h1>
            <div></div>
          </div>
          
          <div className="p-6">
            <form onSubmit={handleUserSubmit} className="space-y-4" data-testid="form-personal-register">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    placeholder="John"
                    required
                    data-testid="input-first-name"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    placeholder="Doe"
                    required
                    data-testid="input-last-name"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="john@example.com"
                  required
                  data-testid="input-email"
                />
              </div>
              
              <div>
                <Label htmlFor="mobileNumber">Mobile Number</Label>
                <Input
                  id="mobileNumber"
                  name="mobileNumber"
                  type="tel"
                  placeholder="+639XX XXX XXXX"
                  pattern="^\+639[0-9]{9}$"
                  title="Please enter a valid Philippine mobile number starting with +639"
                  required
                  data-testid="input-mobile"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    name="dateOfBirth"
                    type="date"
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
                    placeholder="Mother's maiden name"
                    required
                    data-testid="input-mothers-name"
                  />
                </div>
              </div>
              
              <div>
                <Label className="text-base font-semibold">Address</Label>
                <PhilippineAddressForm required />
              </div>
              
              <div className="flex items-start space-x-3 pt-4">
                <Checkbox id="terms" required data-testid="checkbox-terms" />
                <Label htmlFor="terms" className="text-sm text-muted-foreground">
                  I agree to the Terms of Service and Privacy Policy
                </Label>
              </div>
              
              <Button 
                type="submit" 
                className="w-full py-4 font-semibold mt-6"
                disabled={userRegisterMutation.isPending}
                data-testid="button-create-account"
              >
                {userRegisterMutation.isPending ? "Creating Account..." : "Create Account"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Check if this is professional account section
  if (accountType === "professional") {
    // If user has complete professional profile, show their information instead of the form
    if (hasCompleteProfessionalProfile && (user as any)?.professional) {
      const professional = (user as any).professional;
      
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
              <h1 className="text-xl font-semibold">Professional Account</h1>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/professional-setup")}
                data-testid="button-edit-professional"
              >
                Edit
              </Button>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="text-center mb-6">
                <div className="text-6xl mb-4">✅</div>
                <h2 className="text-2xl font-bold text-green-600 mb-2">Professional Profile Complete!</h2>
                <p className="text-muted-foreground">Your professional account has been set up successfully.</p>
              </div>

              {/* Personal Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Personal Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">First Name</Label>
                      <p className="font-medium" data-testid="text-first-name">{user.firstName}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Last Name</Label>
                      <p className="font-medium" data-testid="text-last-name">{user.lastName}</p>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">Email</Label>
                    <p className="font-medium" data-testid="text-email">{user.email}</p>
                  </div>

                  {user.mobileNumber && (
                    <div>
                      <Label className="text-sm text-muted-foreground">Mobile Number</Label>
                      <p className="font-medium" data-testid="text-mobile">{user.mobileNumber}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Professional Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Professional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Profession</Label>
                      <p className="font-medium capitalize" data-testid="text-profession">{professional.profession.replace('-', ' & ')}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Years of Experience</Label>
                      <p className="font-medium" data-testid="text-experience">{professional.yearsOfExperience} years</p>
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-muted-foreground">Expertise</Label>
                    <p className="font-medium" data-testid="text-expertise">{professional.expertise}</p>
                  </div>

                  {professional.bio && (
                    <div>
                      <Label className="text-sm text-muted-foreground">Bio</Label>
                      <p className="font-medium" data-testid="text-bio">{professional.bio}</p>
                    </div>
                  )}

                  <div>
                    <Label className="text-sm text-muted-foreground">Service Rates</Label>
                    <div className="grid grid-cols-3 gap-4 mt-2">
                      <div className="text-center p-3 border rounded-lg">
                        <div className="text-2xl mb-1">💬</div>
                        <div className="text-sm text-muted-foreground">Chat</div>
                        <div className="font-semibold">₱{professional.chatRate}/hr</div>
                      </div>
                      <div className="text-center p-3 border rounded-lg">
                        <div className="text-2xl mb-1">📞</div>
                        <div className="text-sm text-muted-foreground">Voice</div>
                        <div className="font-semibold">₱{professional.voiceRate}/min</div>
                      </div>
                      <div className="text-center p-3 border rounded-lg">
                        <div className="text-2xl mb-1">📹</div>
                        <div className="text-sm text-muted-foreground">Video</div>
                        <div className="font-semibold">₱{professional.videoRate}/min</div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label className="text-sm text-muted-foreground">Communication Methods</Label>
                    <div className="flex gap-2 mt-2">
                      {professional.communicationMethods.map((method: string) => (
                        <span key={method} className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm capitalize">
                          {method}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-3">
                <Button 
                  onClick={() => setLocation("/")} 
                  className="flex-1"
                  data-testid="button-continue"
                >
                  Continue to Dashboard
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setLocation("/professional-setup")}
                  data-testid="button-edit-professional-details"
                >
                  Edit Details
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // Show the professional registration form if profile is incomplete
  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <Button
            variant="ghost"
            onClick={() => setAccountType(null)}
            className="text-muted-foreground"
            data-testid="button-back"
          >
            ← Back
          </Button>
          <h1 className="text-xl font-semibold">Professional Account</h1>
          <div></div>
        </div>
        
        <div className="p-6 space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold mb-2">Professional Information</h2>
            <p className="text-muted-foreground text-sm">Complete your professional profile</p>
          </div>
          
          <form onSubmit={handleProfessionalSubmit} className="space-y-4" data-testid="form-professional-register">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Personal Details</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    placeholder="Dr. Sarah"
                    required
                    data-testid="input-first-name"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    placeholder="Johnson"
                    required
                    data-testid="input-last-name"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="sarah@example.com"
                  required
                  data-testid="input-email"
                />
              </div>
              
              <div>
                <Label htmlFor="mobileNumber">Mobile Number</Label>
                <Input
                  id="mobileNumber"
                  name="mobileNumber"
                  type="tel"
                  placeholder="+639XX XXX XXXX"
                  pattern="^\+639[0-9]{9}$"
                  title="Please enter a valid Philippine mobile number starting with +639"
                  required
                  data-testid="input-mobile"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dateOfBirth-pro">Date of Birth</Label>
                  <Input
                    id="dateOfBirth-pro"
                    name="dateOfBirth"
                    type="date"
                    required
                    data-testid="input-birth-date-pro"
                  />
                </div>
                <div>
                  <Label htmlFor="mothersMaidenName-pro">Mother's Maiden Name</Label>
                  <Input
                    id="mothersMaidenName-pro"
                    name="mothersMaidenName"
                    type="text"
                    placeholder="Mother's maiden name"
                    required
                    data-testid="input-mothers-name-pro"
                  />
                </div>
              </div>
              
              <div>
                <Label className="text-base font-semibold">Address</Label>
                <PhilippineAddressForm required />
              </div>
            </div>
            
            {/* Professional Information */}
            <div className="space-y-4 border-t border-border pt-6">
              <h3 className="font-semibold text-lg">Professional Details</h3>
              
              <div>
                <Label htmlFor="profession">Profession</Label>
                <Select name="profession" required>
                  <SelectTrigger data-testid="select-profession">
                    <SelectValue placeholder="Select your profession" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Highlighted Categories */}
                    <SelectItem value="health">🩺 Health Professional</SelectItem>
                    <SelectItem value="legal">⚖️ Legal Professional</SelectItem>
                    <SelectItem value="public-servant">🏛️ Public Servant (Government Agencies)</SelectItem>
                    <SelectItem value="education-training">🎓 Education & Training</SelectItem>
                    
                    {/* Additional Professional Categories */}
                    <SelectItem value="accounting-finance">💰 Accounting & Finance</SelectItem>
                    <SelectItem value="architecture-engineering">🏗️ Architecture & Engineering</SelectItem>
                    <SelectItem value="business-consultant">📊 Business Consultant</SelectItem>
                    <SelectItem value="creative-arts">🎨 Creative Arts & Design</SelectItem>
                    <SelectItem value="culinary">👨‍🍳 Culinary Arts</SelectItem>
                    <SelectItem value="fitness-wellness">💪 Fitness & Wellness</SelectItem>
                    <SelectItem value="information-technology">💻 Information Technology</SelectItem>
                    <SelectItem value="insurance-real-estate">🏠 Insurance & Real Estate</SelectItem>
                    <SelectItem value="journalism-media">📺 Journalism & Media</SelectItem>
                    <SelectItem value="language-translation">🌐 Language & Translation</SelectItem>
                    <SelectItem value="marketing-advertising">📢 Marketing & Advertising</SelectItem>
                    <SelectItem value="music-performing-arts">🎭 Music & Performing Arts</SelectItem>
                    <SelectItem value="photography-videography">📸 Photography & Videography</SelectItem>
                    <SelectItem value="psychology-counseling">🧠 Psychology & Counseling</SelectItem>
                    <SelectItem value="religious-spiritual">⛪ Religious & Spiritual</SelectItem>
                    <SelectItem value="research-science">🔬 Research & Science</SelectItem>
                    <SelectItem value="social-work">🤝 Social Work</SelectItem>
                    <SelectItem value="sports-recreation">⚽ Sports & Recreation</SelectItem>
                    <SelectItem value="tourism-hospitality">✈️ Tourism & Hospitality</SelectItem>
                    <SelectItem value="transportation-logistics">🚚 Transportation & Logistics</SelectItem>
                    <SelectItem value="veterinary">🐕 Veterinary</SelectItem>
                    <SelectItem value="other">🔧 Other Professional Services</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="expertise">Expertise Areas</Label>
                <Textarea
                  id="expertise"
                  name="expertise"
                  placeholder="Describe your areas of expertise..."
                  rows={3}
                  required
                  data-testid="textarea-expertise"
                />
              </div>
              
              <div>
                <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                <Input
                  id="yearsOfExperience"
                  name="yearsOfExperience"
                  type="number"
                  placeholder="10"
                  min="0"
                  required
                  data-testid="input-experience"
                />
              </div>
              
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  name="location"
                  placeholder="San Francisco, CA"
                  required
                  data-testid="input-location"
                />
              </div>

              <div>
                <Label htmlFor="bio">Professional Bio</Label>
                <Textarea
                  id="bio"
                  name="bio"
                  placeholder="Tell clients about your background and experience..."
                  rows={3}
                  data-testid="textarea-bio"
                />
              </div>
            </div>
            
            {/* Rates and Communication */}
            <div className="space-y-4 border-t border-border pt-6">
              <h3 className="font-semibold text-lg">Rates & Communication</h3>
              
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="chatRate">Chat Rate (₱/hr)</Label>
                  <Input
                    id="chatRate"
                    name="chatRate"
                    type="number"
                    step="0.01"
                    placeholder="50"
                    required
                    data-testid="input-chat-rate"
                  />
                </div>
                <div>
                  <Label htmlFor="voiceRate">Voice (₱/min)</Label>
                  <Input
                    id="voiceRate"
                    name="voiceRate"
                    type="number"
                    step="0.01"
                    placeholder="2"
                    required
                    data-testid="input-voice-rate"
                  />
                </div>
                <div>
                  <Label htmlFor="videoRate">Video (₱/min)</Label>
                  <Input
                    id="videoRate"
                    name="videoRate"
                    type="number"
                    step="0.01"
                    placeholder="3"
                    required
                    data-testid="input-video-rate"
                  />
                </div>
              </div>
              
              <div>
                <Label>Communication Methods</Label>
                <div className="space-y-2 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="chat" name="chat" defaultChecked data-testid="checkbox-chat" />
                    <Label htmlFor="chat" className="text-sm">Text Chat</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="voice" name="voice" defaultChecked data-testid="checkbox-voice" />
                    <Label htmlFor="voice" className="text-sm">Voice Call</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="video" name="video" data-testid="checkbox-video" />
                    <Label htmlFor="video" className="text-sm">Video Call</Label>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex items-start space-x-3 pt-4">
              <Checkbox id="terms" required data-testid="checkbox-terms" />
              <Label htmlFor="terms" className="text-sm text-muted-foreground">
                I agree to the Terms of Service, Privacy Policy, and Professional Code of Conduct
              </Label>
            </div>
            
            <Button 
              type="submit" 
              className="w-full py-4 font-semibold mt-6"
              disabled={professionalRegisterMutation.isPending}
              data-testid="button-create-professional-account"
            >
              {professionalRegisterMutation.isPending ? "Creating Account..." : "Create Professional Account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
