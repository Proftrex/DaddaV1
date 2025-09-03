import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface EndSessionConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isEnding: boolean;
}

export function EndSessionConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  isEnding,
}: EndSessionConfirmationModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" data-testid="modal-end-session-confirmation">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
            End Session
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-gray-600 dark:text-gray-300">
            Are you sure you want to end this session? This action cannot be undone.
          </p>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isEnding}
              data-testid="button-cancel-end"
            >
              No
            </Button>
            <Button
              onClick={onConfirm}
              className="flex-1"
              disabled={isEnding}
              data-testid="button-confirm-end"
            >
              {isEnding ? "Ending..." : "Yes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}