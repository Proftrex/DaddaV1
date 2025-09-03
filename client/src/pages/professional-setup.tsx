import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Plus, X } from "lucide-react";

export default function ProfessionalSetup() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedIndustry, setSelectedIndustry] = useState<string>("");
  const [selectedProfession, setSelectedProfession] = useState<string>("");
  const [workHistories, setWorkHistories] = useState<{
    companyName: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    description: string;
    isCurrentJob: boolean;
  }[]>([]);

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

  // Fetch existing work history
  const { data: existingWorkHistory = [] } = useQuery<Array<{
    id: string;
    companyName: string;
    jobTitle: string;
    startDate: string;
    endDate: string;
    description: string;
    isCurrentJob: boolean;
  }>>({
    queryKey: ["/api/professionals/work-history"],
    enabled: !!user?.userType && user.userType === "professional",
  });

  // Set industry and profession when professional data loads
  useEffect(() => {
    if (professional?.profession) {
      console.log("Loading profession data:", professional.profession);
      const industry = findIndustryByProfession(professional.profession);
      console.log("Found industry for profession:", industry);
      if (industry) {
        setSelectedIndustry(industry);
        setSelectedProfession(professional.profession);
        console.log("Set industry and profession:", industry, professional.profession);
      }
    }
  }, [professional]);

  // Load existing work history into state
  useEffect(() => {
    if (existingWorkHistory.length > 0 && workHistories.length === 0) {
      const formattedWorkHistories = existingWorkHistory.map(work => ({
        companyName: work.companyName,
        jobTitle: work.jobTitle,
        startDate: work.startDate,
        endDate: work.endDate || '',
        description: work.description || '',
        isCurrentJob: work.isCurrentJob
      }));
      setWorkHistories(formattedWorkHistories);
    }
  }, [existingWorkHistory, workHistories.length]);

  const updateProfessionalMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PATCH", "/api/professionals/profile", data);
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/professionals/profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/professionals/work-history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Profile updated successfully",
        description: "Your professional profile and work history have been updated.",
      });
      // Don't redirect immediately, let user see the updated form
      setTimeout(() => {
        setLocation("/professional-dashboard");
      }, 1000);
    },
    onError: (error: any) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const profileData = {
      profession: selectedProfession,
      bio: formData.get("bio"),
      yearsOfExperience: parseInt(formData.get("yearsOfExperience") as string) || 1,
      chatRate: formData.get("chatRate"),
      voiceRate: formData.get("voiceRate"),
      videoRate: formData.get("videoRate"),
      preferredCommunicationMethods: Array.from(formData.getAll("communicationMethods")),
    };

    try {
      // Update professional profile
      await updateProfessionalMutation.mutateAsync(profileData);
      
      // Save work history entries if any exist
      if (workHistories.length > 0) {
        for (const workHistory of workHistories) {
          if (workHistory.companyName && workHistory.jobTitle) {
            await apiRequest("POST", "/api/professionals/work-history", workHistory);
          }
        }
      }
      
      // Success handling is done in the mutation's onSuccess callback
    } catch (error) {
      console.error("Error saving professional data:", error);
    }
  };

  const addWorkHistory = () => {
    setWorkHistories([...workHistories, {
      companyName: "",
      jobTitle: "",
      startDate: "",
      endDate: "",
      description: "",
      isCurrentJob: false,
    }]);
  };

  const removeWorkHistory = (index: number) => {
    setWorkHistories(workHistories.filter((_, i) => i !== index));
  };

  const updateWorkHistory = (index: number, field: string, value: any) => {
    const updated = workHistories.map((work, i) => {
      if (i === index) {
        return { ...work, [field]: value };
      }
      return work;
    });
    setWorkHistories(updated);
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
            {(!professional?.profession || !professional?.bio) && (
              <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  💡 Note: You'll need to complete your professional profile setup to fully activate professional mode
                </p>
              </div>
            )}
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
                  }} value={selectedIndustry}>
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
                    value={selectedProfession || ""}
                    disabled={!selectedIndustry}
                    key={`profession-${selectedIndustry}-${selectedProfession}`}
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


            {/* Work History */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Work History</CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addWorkHistory}
                  data-testid="button-add-work-history"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Work Experience
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {workHistories.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No work experience added yet. Click "Add Work Experience" to get started.
                  </p>
                ) : (
                  workHistories.map((work, index) => (
                    <div key={index} className="border rounded-lg p-4 space-y-4">
                      <div className="flex justify-between items-start">
                        <h4 className="font-medium">Work Experience #{index + 1}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeWorkHistory(index)}
                          data-testid={`button-remove-work-history-${index}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`company-${index}`}>Company Name</Label>
                          <Input
                            id={`company-${index}`}
                            value={work.companyName}
                            onChange={(e) => updateWorkHistory(index, 'companyName', e.target.value)}
                            placeholder="e.g., ABC Company"
                            data-testid={`input-company-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`jobTitle-${index}`}>Job Title</Label>
                          <Input
                            id={`jobTitle-${index}`}
                            value={work.jobTitle}
                            onChange={(e) => updateWorkHistory(index, 'jobTitle', e.target.value)}
                            placeholder="e.g., Senior Consultant"
                            data-testid={`input-job-title-${index}`}
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor={`startDate-${index}`}>Start Date</Label>
                          <Input
                            id={`startDate-${index}`}
                            type="date"
                            value={work.startDate}
                            onChange={(e) => updateWorkHistory(index, 'startDate', e.target.value)}
                            data-testid={`input-start-date-${index}`}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`endDate-${index}`}>End Date</Label>
                          <Input
                            id={`endDate-${index}`}
                            type="date"
                            value={work.endDate}
                            onChange={(e) => updateWorkHistory(index, 'endDate', e.target.value)}
                            disabled={work.isCurrentJob}
                            data-testid={`input-end-date-${index}`}
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={`current-job-${index}`}
                            checked={work.isCurrentJob}
                            onChange={(e) => {
                              const isChecked = e.target.checked;
                              // Update both fields in one go to avoid stale state
                              const updatedWork = {
                                ...work,
                                isCurrentJob: isChecked,
                                endDate: isChecked ? '' : work.endDate
                              };
                              const newWorkHistories = workHistories.map((w, i) => 
                                i === index ? updatedWork : w
                              );
                              setWorkHistories(newWorkHistories);
                            }}
                            className="w-4 h-4 rounded"
                            data-testid={`checkbox-current-job-${index}`}
                          />
                          <Label htmlFor={`current-job-${index}`} className="cursor-pointer">
                            This is my current position
                          </Label>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor={`description-${index}`}>Job Description (Optional)</Label>
                        <Textarea
                          id={`description-${index}`}
                          value={work.description}
                          onChange={(e) => updateWorkHistory(index, 'description', e.target.value)}
                          placeholder="Describe your responsibilities and achievements..."
                          rows={3}
                          data-testid={`textarea-description-${index}`}
                        />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Service Rates */}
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