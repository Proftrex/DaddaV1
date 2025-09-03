import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation, useParams } from "wouter";
import { useState, useEffect, useRef } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ChatBubble from "@/components/chat-bubble";

export default function Chat() {
  const { consultationId } = useParams();
  console.log("Chat page - consultationId:", consultationId);
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: messages = [] } = useQuery({
    queryKey: [`/api/chat/${consultationId}/messages`],
    refetchInterval: 2000, // Poll for new messages every 2 seconds
  });

  const { data: consultations = [] } = useQuery({
    queryKey: ["/api/consultations/active"],
  });

  const consultation = consultations.find((c: any) => c.id === consultationId);

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      await apiRequest("POST", `/api/chat/${consultationId}/messages`, {
        message: messageText,
      });
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: [`/api/chat/${consultationId}/messages`] });
    },
    onError: (error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const endConsultationMutation = useMutation({
    mutationFn: async () => {
      const startTime = new Date(consultation.startTime);
      const endTime = new Date();
      const durationMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / 60000);
      
      let totalCost = 0;
      if (consultation.communicationMethod === 'chat') {
        totalCost = (durationMinutes / 60) * parseFloat(consultation.rate);
      } else {
        totalCost = durationMinutes * parseFloat(consultation.rate);
      }
      
      await apiRequest("POST", `/api/consultations/${consultationId}/end`, {
        durationMinutes,
        totalCost,
      });
    },
    onSuccess: () => {
      toast({
        title: "Consultation ended",
        description: "Please rate your experience",
      });
      setLocation("/dashboard/user");
    },
    onError: (error) => {
      toast({
        title: "Failed to end consultation",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleEndSession = () => {
    endConsultationMutation.mutate();
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!consultation) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center">
          <p className="text-muted-foreground">Consultation not found</p>
        </div>
      </div>
    );
  }

  const professional = consultation.professional;
  const startTime = new Date(consultation.startTime);
  const currentTime = new Date();
  const durationMinutes = Math.floor((currentTime.getTime() - startTime.getTime()) / 60000);
  
  let currentCost = 0;
  if (consultation.communicationMethod === 'chat') {
    currentCost = (durationMinutes / 60) * parseFloat(consultation.rate);
  } else {
    currentCost = durationMinutes * parseFloat(consultation.rate);
  }

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen flex flex-col">
        {/* Chat Header */}
        <div className="bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation("/dashboard/user")}
                className="text-muted-foreground"
                data-testid="button-back"
              >
                ← Back
              </Button>
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-sm">
                {professional.user.firstName?.[0] || "P"}
              </div>
              <div>
                <h3 className="font-semibold" data-testid="text-professional-name">
                  {professional.user.firstName} {professional.user.lastName}
                </h3>
                <div className="flex items-center space-x-1">
                  <span className="w-2 h-2 bg-secondary rounded-full"></span>
                  <span className="text-sm text-muted-foreground">Online</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" className="text-muted-foreground">📞</Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground">📹</Button>
              <Button variant="ghost" size="sm" className="text-muted-foreground">⋮</Button>
            </div>
          </div>
          
          {/* Session Info */}
          <Card className="mt-3 bg-accent/10">
            <CardContent className="p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-accent-foreground">
                  {consultation.communicationMethod} Session Started
                </span>
                <span className="font-semibold" data-testid="text-session-rate">
                  ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hour' : 'minute'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm mt-1">
                <span className="text-muted-foreground" data-testid="text-session-duration">
                  Duration: {durationMinutes} minutes
                </span>
                <span className="text-muted-foreground" data-testid="text-session-cost">
                  Cost: ₱{currentCost.toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Chat Messages */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto" data-testid="chat-messages">
          {/* System Message */}
          <div className="text-center">
            <div className="inline-block bg-muted px-3 py-1 rounded-full text-sm text-muted-foreground">
              Chat session started at {startTime.toLocaleTimeString()}
            </div>
          </div>
          
          {messages.map((msg: any) => (
            <ChatBubble
              key={msg.id}
              message={msg}
              isCurrentUser={msg.senderId === user?.id}
              data-testid={`message-${msg.id}`}
            />
          ))}
          
          {messages.length === 0 && (
            <div className="text-center">
              <p className="text-muted-foreground" data-testid="text-no-messages">
                Start the conversation by sending a message
              </p>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
        
        {/* Chat Input */}
        <div className="border-t border-border p-4">
          <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
            <Button type="button" variant="ghost" size="sm" className="text-muted-foreground">📎</Button>
            <div className="flex-1 relative">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="pr-12"
                disabled={sendMessageMutation.isPending}
                data-testid="input-message"
              />
              <Button type="button" variant="ghost" size="sm" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                😊
              </Button>
            </div>
            <Button 
              type="submit"
              className="w-10 h-10 rounded-full flex items-center justify-center"
              disabled={!message.trim() || sendMessageMutation.isPending}
              data-testid="button-send-message"
            >
              →
            </Button>
          </form>
          
          {/* Session Actions */}
          <div className="flex justify-center mt-3">
            <Button
              variant="destructive"
              onClick={handleEndSession}
              disabled={endConsultationMutation.isPending}
              className="px-6 py-2 text-sm font-medium"
              data-testid="button-end-session"
            >
              {endConsultationMutation.isPending ? "Ending..." : "End Session"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
