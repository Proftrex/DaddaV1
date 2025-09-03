import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { useState, useEffect } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { industryOptions, professionsByIndustry, getAvailableProfessions, findIndustryByProfession } from "@/utils/professions";

export default function ProfessionalSetup() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedExpertise, setSelectedExpertise] = useState<string[]>([]);
  const [selectedIndustry, setSelectedIndustry] = useState<string>("");
  const [selectedProfession, setSelectedProfession] = useState<string>("");

  const { data: professional } = useQuery<{
    id: string;
    profession: string;
    expertise: string[];
    bio: string;
    yearsOfExperience: number;
    chatRate: string;
    voiceRate: string;
    videoRate: string;
    preferredCommunicationMethods: string[];
  }>({
    queryKey: ["/api/professionals/profile"],
    enabled: !!user?.userType && user.userType === "professional",
  });

  // Set industry and profession when professional data loads
  useEffect(() => {
    if (professional?.profession && !selectedIndustry) {
      const industry = findIndustryByProfession(professional.profession);
      if (industry) {
        setSelectedIndustry(industry);
        setSelectedProfession(professional.profession);
      }
    }
  }, [professional, selectedIndustry]);

  const updateProfessionalMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PATCH", "/api/professionals/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/professionals/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile updated successfully",
        description: "Your professional profile has been updated.",
      });
      setLocation("/professional-dashboard");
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
    
    const data = {
      profession: selectedProfession,
      expertise: selectedExpertise,
      bio: formData.get("bio"),
      yearsOfExperience: parseInt(formData.get("yearsOfExperience") as string) || 1,
      chatRate: formData.get("chatRate"),
      voiceRate: formData.get("voiceRate"),
      videoRate: formData.get("videoRate"),
      preferredCommunicationMethods: Array.from(formData.getAll("communicationMethods")),
    };

    updateProfessionalMutation.mutate(data);
  };


  const expertiseOptions = [
    // Health
    "Medical Consultation", "Mental Health", "Psychology", "Nutrition", "Fitness Training", "Therapy", "Healthcare Guidance",
    
    // Legal
    "Legal Advice", "Contract Law", "Family Law", "Criminal Law", "Business Law", "Labor Law", "Immigration Law",
    
    // Public Servants (Government Agencies)
    "BIR (Bureau of Internal Revenue)", "SEC (Securities and Exchange Commission)", "LTO (Land Transportation Office)", 
    "DTI (Department of Trade and Industry)", "PRC (Professional Regulation Commission)", "PSA (Philippine Statistics Authority)", 
    "SSS (Social Security System)", "PhilHealth", "Pag-IBIG Fund", "DOLE (Department of Labor)", "DOF (Department of Finance)",
    "BSP (Bangko Sentral ng Pilipinas)", "LTFRB (Land Transportation Franchising)", "Government Services", "Public Administration",
    
    // Academicians
    "Education & Tutoring", "Academic Consultation", "Research Guidance", "Thesis Supervision", "Career Guidance", 
    "Science & Mathematics", "Engineering", "Business Administration", "Computer Science", "Liberal Arts", "Medicine", 
    "Law Education", "Language Teaching", "Academic Writing", "Scholarly Research", "Academic Publishing"
  ];

  const addExpertise = (expertise: string) => {
    if (!selectedExpertise.includes(expertise)) {
      setSelectedExpertise([...selectedExpertise, expertise]);
    }
  };

  const removeExpertise = (expertise: string) => {
    setSelectedExpertise(selectedExpertise.filter(e => e !== expertise));
  };

  if (user?.userType !== "professional") {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <Card>
            <CardContent className="p-6 text-center">
              <h2 className="text-xl font-bold mb-4">Access Denied</h2>
              <p className="text-muted-foreground mb-4">
                You need to be in professional mode to access this page.
              </p>
              <Button onClick={() => setLocation("/settings")}>
                Go to Settings
              </Button>
            </CardContent>
          </Card>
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
            onClick={() => setLocation("/professional-dashboard")}
            className="text-muted-foreground"
            data-testid="button-back"
          >
            ← Back
          </Button>
          <h1 className="text-xl font-semibold">Professional Setup</h1>
          <div></div>
        </div>

        <div className="p-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold mb-2">Complete Your Profile</h2>
            <p className="text-muted-foreground">
              Set up your professional profile to start receiving consultation requests
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="industry">Industry</Label>
                  <Select onValueChange={(value) => {
                    setSelectedIndustry(value);
                    setSelectedProfession(""); // Reset profession when industry changes
                  }} defaultValue={selectedIndustry}>
                    <SelectTrigger data-testid="select-industry">
                      <SelectValue placeholder="Select your industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {industryOptions.map((industry) => (
                        <SelectItem key={industry.id} value={industry.id}>
                          {industry.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="profession">Specific Profession</Label>
                  <Select 
                    onValueChange={setSelectedProfession} 
                    value={selectedProfession}
                    disabled={!selectedIndustry}
                  >
                    <SelectTrigger data-testid="select-profession">
                      <SelectValue placeholder={selectedIndustry ? "Select your specific profession" : "Select industry first"} />
                    </SelectTrigger>
                    <SelectContent>
                      {getAvailableProfessions(selectedIndustry).map((profession) => (
                        <SelectItem key={profession} value={profession}>
                          {profession}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                  <Input
                    id="yearsOfExperience"
                    name="yearsOfExperience"
                    type="number"
                    min="1"
                    max="50"
                    defaultValue={professional?.yearsOfExperience}
                    required
                    data-testid="input-experience"
                  />
                </div>

                <div>
                  <Label htmlFor="bio">Bio</Label>
                  <Textarea
                    id="bio"
                    name="bio"
                    placeholder="Tell clients about yourself, your experience, and how you can help them..."
                    rows={4}
                    defaultValue={professional?.bio}
                    required
                    data-testid="textarea-bio"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Expertise */}
            <Card>
              <CardHeader>
                <CardTitle>Areas of Expertise</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select onValueChange={addExpertise}>
                  <SelectTrigger data-testid="select-expertise">
                    <SelectValue placeholder="Add an area of expertise" />
                  </SelectTrigger>
                  <SelectContent>
                    {expertiseOptions
                      .filter(option => !selectedExpertise.includes(option))
                      .map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>

                {selectedExpertise.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedExpertise.map((expertise) => (
                      <Badge
                        key={expertise}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => removeExpertise(expertise)}
                        data-testid={`badge-expertise-${expertise.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        {expertise} ×
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Rates */}
            <Card>
              <CardHeader>
                <CardTitle>Service Rates (₱ per minute)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="chatRate">Chat Rate (₱/hr)</Label>
                    <Input
                      id="chatRate"
                      name="chatRate"
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="10.00"
                      defaultValue={professional?.chatRate}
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
                      min="1"
                      placeholder="15.00"
                      defaultValue={professional?.voiceRate}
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
                      min="1"
                      placeholder="20.00"
                      defaultValue={professional?.videoRate}
                      required
                      data-testid="input-video-rate"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Communication Methods */}
            <Card>
              <CardHeader>
                <CardTitle>Preferred Communication Methods</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {["chat", "voice", "video"].map((method) => (
                    <label key={method} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        name="communicationMethods"
                        value={method}
                        defaultChecked={professional?.preferredCommunicationMethods?.includes(method) ?? true}
                        data-testid={`checkbox-${method}`}
                      />
                      <span className="capitalize">{method} Consultation</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Button
              type="submit"
              className="w-full"
              disabled={updateProfessionalMutation.isPending}
              data-testid="button-save-profile"
            >
              {updateProfessionalMutation.isPending ? "Saving..." : "Save Professional Profile"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}