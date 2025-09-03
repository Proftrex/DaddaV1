import { useState } from "react";
import { Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  consultationId: string;
  targetName: string; // Professional name or User name
  isUserRating: boolean; // true if user is rating professional, false if professional is rating user
  onPaymentProcessed?: (paymentData: { paymentProcessed: boolean; paymentMessage: string; consultation: any }) => void;
}

export function RatingModal({
  isOpen,
  onClose,
  consultationId,
  targetName,
  isUserRating,
  onPaymentProcessed,
}: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [hoveredRating, setHoveredRating] = useState(0);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const submitRatingMutation = useMutation({
    mutationFn: (data: { rating: number; review: string }) =>
      apiRequest(`/api/consultations/${consultationId}/rate`, "POST", {
        rating: data.rating,
        review: data.review,
        isUserRating,
      }),
    onSuccess: async (response: any) => {
      // Invalidate queries to update UI
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/history"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] }); // Update wallet balance
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] }); // Update transaction history
      
      // Close rating modal first
      onClose();

      // If payment was processed and callback provided, trigger payment modal
      if (response.paymentProcessed && onPaymentProcessed) {
        // Get updated consultation details
        try {
          const consultationData = await apiRequest(`/api/consultations/${consultationId}`, "GET");
          onPaymentProcessed({
            paymentProcessed: response.paymentProcessed,
            paymentMessage: response.paymentMessage,
            consultation: consultationData
          });
        } catch (error) {
          console.error("Failed to fetch consultation details:", error);
        }
      } else if (response.paymentMessage) {
        toast({
          title: "Rating Submitted",
          description: response.paymentMessage,
          duration: 5000,
        });
      } else {
        toast({
          title: "Rating Submitted",
          description: `Thank you for rating ${isUserRating ? "the professional" : "the client"}!`,
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to submit rating. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (rating === 0) {
      toast({
        title: "Rating Required",
        description: "Please select a rating before submitting.",
        variant: "destructive",
      });
      return;
    }

    submitRatingMutation.mutate({ rating, review });
  };

  const resetForm = () => {
    setRating(0);
    setReview("");
    setHoveredRating(0);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" data-testid="modal-rating">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Rate {isUserRating ? "Professional" : "Client"}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-300 mb-2">
              How was your experience with <strong>{targetName}</strong>?
            </p>
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mt-3">
              <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">
                💰 Payment Processing
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                {isUserRating 
                  ? "Your rating is required to complete payment to the professional"
                  : "Your rating is required to finalize payment processing"
                }
              </p>
            </div>
          </div>

          {/* Star Rating */}
          <div className="flex justify-center space-x-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="p-1 transition-colors duration-150"
                data-testid={`star-${star}`}
              >
                <Star
                  className={`w-8 h-8 ${
                    star <= (hoveredRating || rating)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300 dark:text-gray-600"
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Rating Text */}
          <div className="text-center">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {rating === 0 && "Select a rating"}
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </p>
          </div>

          {/* Review Textarea */}
          <div className="space-y-2">
            <Label htmlFor="review">Review (Optional)</Label>
            <Textarea
              id="review"
              placeholder={`Share your experience with ${targetName}...`}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              rows={3}
              data-testid="textarea-review"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handleClose}
              className="flex-1"
              disabled={submitRatingMutation.isPending}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={rating === 0 || submitRatingMutation.isPending}
              data-testid="button-submit-rating"
            >
              {submitRatingMutation.isPending ? "Submitting..." : "Submit Rating"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}