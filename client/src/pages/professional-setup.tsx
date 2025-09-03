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
  
  const [selectedIndustry, setSelectedIndustry] = useState<string>("");
  const [selectedProfession, setSelectedProfession] = useState<string>("");
  
  // Edit states for individual sections
  const [editingSection, setEditingSection] = useState<string | null>(null);

  const { data: professional } = useQuery<{
    id: string;
    profession: string;
    expertise: string[];
    bio: string;
    yearsOfExperience: number;
    workingHistory: string;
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
      bio: formData.get("bio"),
      yearsOfExperience: parseInt(formData.get("yearsOfExperience") as string) || 1,
      workingHistory: formData.get("workingHistory"),
      chatRate: formData.get("chatRate"),
      voiceRate: formData.get("voiceRate"),
      videoRate: formData.get("videoRate"),
      preferredCommunicationMethods: Array.from(formData.getAll("communicationMethods")),
    };

    updateProfessionalMutation.mutate(data);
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

        <div className="p-6 space-y-6">
          {/* Industry & Profession */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Industry & Specialization</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm text-muted-foreground">Industry</Label>
                <p className="font-medium" data-testid="text-industry">
                  {selectedIndustry ? industryOptions.find(i => i.id === selectedIndustry)?.label : "Not set"}
                </p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Specialization</Label>
                <p className="font-medium" data-testid="text-profession">
                  {selectedProfession || "Not set"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Bio */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Bio</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setEditingSection("bio")}>
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              {editingSection === "bio" ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  updateProfessionalMutation.mutate({ bio: formData.get("bio") });
                  setEditingSection(null);
                }} className="space-y-3">
                  <Textarea
                    name="bio"
                    placeholder="Tell clients about yourself, your experience, and how you can help them..."
                    rows={4}
                    defaultValue={professional?.bio}
                    required
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={updateProfessionalMutation.isPending}>
                      {updateProfessionalMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-muted-foreground" data-testid="text-bio">
                  {professional?.bio || "No bio provided"}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Years of Experience */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Years of Experience</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setEditingSection("experience")}>
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              {editingSection === "experience" ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  updateProfessionalMutation.mutate({ 
                    yearsOfExperience: parseInt(formData.get("yearsOfExperience") as string) || 1 
                  });
                  setEditingSection(null);
                }} className="space-y-3">
                  <Input
                    name="yearsOfExperience"
                    type="number"
                    min="1"
                    max="50"
                    defaultValue={professional?.yearsOfExperience}
                    required
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={updateProfessionalMutation.isPending}>
                      {updateProfessionalMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="font-medium" data-testid="text-experience">
                  {professional?.yearsOfExperience} years
                </p>
              )}
            </CardContent>
          </Card>

          {/* Working History */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Working History</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setEditingSection("history")}>
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              {editingSection === "history" ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  updateProfessionalMutation.mutate({ workingHistory: formData.get("workingHistory") });
                  setEditingSection(null);
                }} className="space-y-3">
                  <Textarea
                    name="workingHistory"
                    placeholder="Describe your work experience and career history..."
                    rows={4}
                    defaultValue={professional?.workingHistory}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={updateProfessionalMutation.isPending}>
                      {updateProfessionalMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-muted-foreground" data-testid="text-history">
                  {professional?.workingHistory || "No working history provided"}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Service Rates */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Service Rates</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setEditingSection("rates")}>
                Edit
              </Button>
            </CardHeader>
            <CardContent>
              {editingSection === "rates" ? (
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  updateProfessionalMutation.mutate({
                    chatRate: formData.get("chatRate"),
                    voiceRate: formData.get("voiceRate"),
                    videoRate: formData.get("videoRate"),
                  });
                  setEditingSection(null);
                }} className="space-y-3">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Chat (₱/hr)</Label>
                      <Input
                        name="chatRate"
                        type="number"
                        step="0.01"
                        min="1"
                        defaultValue={professional?.chatRate}
                        required
                      />
                    </div>
                    <div>
                      <Label>Voice (₱/min)</Label>
                      <Input
                        name="voiceRate"
                        type="number"
                        step="0.01"
                        min="1"
                        defaultValue={professional?.voiceRate}
                        required
                      />
                    </div>
                    <div>
                      <Label>Video (₱/min)</Label>
                      <Input
                        name="videoRate"
                        type="number"
                        step="0.01"
                        min="1"
                        defaultValue={professional?.videoRate}
                        required
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" size="sm" disabled={updateProfessionalMutation.isPending}>
                      {updateProfessionalMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setEditingSection(null)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label className="text-sm text-muted-foreground">Chat Rate</Label>
                      <p className="font-medium">₱{professional?.chatRate}/hr</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Voice Rate</Label>
                      <p className="font-medium">₱{professional?.voiceRate}/min</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Video Rate</Label>
                      <p className="font-medium">₱{professional?.videoRate}/min</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}