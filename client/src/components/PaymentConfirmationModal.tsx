import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Wallet, Clock } from "lucide-react";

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
  const startTime = new Date(consultation.startTime);
  const endTime = new Date(consultation.endTime);
  const actualDurationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
  const billingSeconds = Math.max(actualDurationSeconds, 10);
  const totalCost = parseFloat(consultation.totalCost);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="modal-payment-confirmation">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
            <CheckCircle className="w-5 h-5" />
            Payment {isUserView ? "Processed" : "Received"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Payment Status */}
          <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="font-medium text-green-800 dark:text-green-200">
                    {isUserView ? "Payment Sent" : "Payment Received"}
                  </p>
                  <p className="text-sm text-green-600 dark:text-green-300">
                    {paymentMessage}
                  </p>
                </div>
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

          {/* Close Button */}
          <Button 
            onClick={onClose} 
            className="w-full"
            data-testid="button-close-payment"
          >
            Continue
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}