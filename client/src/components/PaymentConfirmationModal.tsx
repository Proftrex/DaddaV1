import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Wallet, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface PaymentConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultation: {
    totalCost: string;
    durationMinutes: number;
    rate: string;
    communicationMethod: string;
    startTime: string;
    endTime: string;
  };
  isUserView: boolean; // true for user, false for professional
  paymentMessage: string;
}

export function PaymentConfirmationModal({
  isOpen,
  onClose,
  consultation,
  isUserView,
  paymentMessage,
}: PaymentConfirmationModalProps) {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  
  // Safety check - don't render if consultation data is missing
  if (!consultation) {
    return null;
  }
  
  const startTime = new Date(consultation.startTime);
  const endTime = new Date(consultation.endTime);
  const actualDurationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
  const billingSeconds = Math.max(actualDurationSeconds, 10);
  const totalCost = parseFloat(consultation.totalCost);

  const handleContinue = () => {
    onClose();
    // Redirect to appropriate dashboard History tab based on user type
    const isProfessional = (user as any)?.professional;
    if (isProfessional && !isUserView) {
      // Professional viewing their payment - redirect to professional dashboard
      setLocation("/dashboard/professional?tab=history");
    } else {
      // User viewing their payment - redirect to user dashboard
      setLocation("/dashboard/user?tab=history");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="modal-payment-confirmation">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <CheckCircle className="w-5 h-5" />
            Payment Complete
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Thank you message */}
          <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
            <CardContent className="p-4">
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Wallet className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <p className="font-medium text-green-800 dark:text-green-200 mb-2">
                  Thanks for your rating!
                </p>
                <p className="text-sm text-green-600 dark:text-green-300">
                  The payment amounting to <strong>₱{totalCost.toFixed(2)}</strong> will now be {isUserView ? "transferred to the professional" : "added to your wallet"}.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Payment Breakdown */}
          <Card>
            <CardContent className="p-4">
              <div className="space-y-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Payment Breakdown
                </h3>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Session Type:</span>
                    <span className="font-medium">{consultation.communicationMethod}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rate:</span>
                    <span className="font-medium">
                      ₱{consultation.rate}/{consultation.communicationMethod === 'chat' ? 'hour' : 'minute'}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Actual Duration:</span>
                    <span>{actualDurationSeconds} seconds</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Minimum Billing:</span>
                    <span>10 seconds</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Billable Time:</span>
                    <span className="font-medium">{billingSeconds} seconds</span>
                  </div>
                  
                  <hr className="my-2" />
                  
                  <div className="flex justify-between text-lg font-semibold">
                    <span>Total Amount:</span>
                    <span className="text-green-600 dark:text-green-400">₱{totalCost.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Session Details */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>Session started: {startTime.toLocaleString()}</p>
            <p>Session ended: {endTime.toLocaleString()}</p>
          </div>

          {/* Continue Button */}
          <Button 
            onClick={handleContinue} 
            className="w-full"
            data-testid="button-continue-to-history"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}