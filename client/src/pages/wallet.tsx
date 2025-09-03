import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { useState } from "react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function Wallet() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [depositAmount, setDepositAmount] = useState("");
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const { data: wallet } = useQuery<{
    balance: string;
    escrowBalance?: string;
  }>({
    queryKey: ["/api/wallet"],
  });

  const { data: transactions = [] } = useQuery<Array<{
    id: string;
    type: string;
    amount: string;
    status: string;
    description?: string;
    createdAt: string;
  }>>({
    queryKey: ["/api/transactions"],
  });

  const createPaymentIntentMutation = useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiRequest("POST", "/api/wallet/create-payment-intent", { amount });
      return response.json();
    },
    onSuccess: (data) => {
      setPaymentIntentId(data.paymentIntentId);
      setClientSecret(data.clientSecret);
      setIsPaymentDialogOpen(true);
    },
    onError: (error: any) => {
      toast({
        title: "Payment setup failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const confirmDepositMutation = useMutation({
    mutationFn: async (data: { paymentIntentId: string; amount: number }) => {
      const response = await apiRequest("POST", "/api/wallet/deposit", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      setDepositAmount("");
      setIsPaymentDialogOpen(false);
      setPaymentIntentId(null);
      setClientSecret(null);
      toast({
        title: "Deposit successful",
        description: "Funds have been added to your wallet",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Deposit failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(depositAmount);
    if (amount > 0) {
      createPaymentIntentMutation.mutate(amount);
    }
  };

  const handlePaymentSuccess = () => {
    if (paymentIntentId) {
      confirmDepositMutation.mutate({
        paymentIntentId,
        amount: parseFloat(depositAmount)
      });
    }
  };

  const quickAmounts = [100, 250, 500, 1000]; // PHP amounts

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit": return "⬇️";
      case "withdrawal": return "⬆️";
      case "payment": return "💸";
      case "refund": return "↩️";
      default: return "💰";
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case "deposit": return "text-secondary";
      case "withdrawal": return "text-destructive";
      case "payment": return "text-primary";
      case "refund": return "text-accent";
      default: return "text-muted-foreground";
    }
  };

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
          <h1 className="text-xl font-semibold">Wallet</h1>
          <div></div>
        </div>

        {/* Wallet Balance */}
        <div className="p-6">
          <Card className="bg-gradient-to-br from-primary to-secondary text-white mb-6">
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-white/80 mb-2">Available Balance</p>
                <h2 className="text-4xl font-bold mb-4" data-testid="text-balance">
                  ₱{parseFloat(wallet?.balance || "0").toFixed(2)}
                </h2>
                {wallet?.escrowBalance && parseFloat(wallet.escrowBalance) > 0 && (
                  <p className="text-white/80 text-sm" data-testid="text-escrow-balance">
                    Escrow: ₱{parseFloat(wallet.escrowBalance).toFixed(2)}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl mb-2">⬇️</div>
                <p className="font-medium">Deposit</p>
                <p className="text-sm text-muted-foreground">Add funds</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl mb-2">⬆️</div>
                <p className="font-medium">Withdraw</p>
                <p className="text-sm text-muted-foreground">Cash out</p>
              </CardContent>
            </Card>
          </div>

          {/* Deposit Form */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Add Funds</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleDeposit} className="space-y-4">
                <div>
                  <Label htmlFor="amount">Amount</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="0.00"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    data-testid="input-deposit-amount"
                  />
                </div>
                
                <div>
                  <Label>Quick amounts</Label>
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {quickAmounts.map((amount) => (
                      <Button
                        key={amount}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDepositAmount(amount.toString())}
                        data-testid={`button-quick-${amount}`}
                      >
                        ₱{amount}
                      </Button>
                    ))}
                  </div>
                </div>
                
                <Button
                  type="submit"
                  className="w-full"
                  disabled={!depositAmount || parseFloat(depositAmount) <= 0 || createPaymentIntentMutation.isPending}
                  data-testid="button-deposit"
                >
                  {createPaymentIntentMutation.isPending ? "Setting up payment..." : "Add Funds"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Transaction History */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length > 0 ? (
                <div className="space-y-3" data-testid="transaction-list">
                  {transactions.slice(0, 10).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 border-b border-border last:border-b-0">
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">
                          {getTransactionIcon(transaction.type)}
                        </div>
                        <div>
                          <p className="font-medium capitalize" data-testid={`transaction-type-${transaction.id}`}>
                            {transaction.type}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`transaction-date-${transaction.id}`}>
                            {new Date(transaction.createdAt).toLocaleDateString()}
                          </p>
                          {transaction.description && (
                            <p className="text-xs text-muted-foreground">
                              {transaction.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${getTransactionColor(transaction.type)}`} data-testid={`transaction-amount-${transaction.id}`}>
                          {transaction.type === "withdrawal" || transaction.type === "payment" ? "-" : "+"}
                          ₱${parseFloat(transaction.amount).toFixed(2)}
                        </p>
                        <Badge 
                          variant={transaction.status === "completed" ? "default" : transaction.status === "failed" ? "destructive" : "secondary"}
                          data-testid={`transaction-status-${transaction.id}`}
                        >
                          {transaction.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">💸</div>
                  <p className="text-muted-foreground" data-testid="text-no-transactions">
                    No transactions yet
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Your transaction history will appear here
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Methods */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-4">
                <div className="text-2xl mb-2">🇵🇭</div>
                <p className="text-muted-foreground mb-4">Powered by PayMongo</p>
                <div className="flex flex-wrap justify-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="outline">Credit/Debit Cards</Badge>
                  <Badge variant="outline">GCash</Badge>
                  <Badge variant="outline">GrabPay</Badge>
                  <Badge variant="outline">Bank Transfer</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* PayMongo Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-2xl mb-2">💳</div>
              <p className="font-semibold">Amount to deposit</p>
              <p className="text-2xl font-bold text-primary">
                ₱{parseFloat(depositAmount || "0").toFixed(2)}
              </p>
            </div>
            
            {clientSecret && (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">
                    Click the button below to complete your payment securely through PayMongo.
                  </p>
                  <div className="flex gap-2 text-xs text-muted-foreground">
                    <span>✓ Secure</span>
                    <span>✓ Multiple payment methods</span>
                    <span>✓ 3D Secure</span>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setIsPaymentDialogOpen(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handlePaymentSuccess}
                    disabled={confirmDepositMutation.isPending}
                    className="flex-1"
                  >
                    {confirmDepositMutation.isPending ? "Processing..." : "Pay Now"}
                  </Button>
                </div>
                
                <p className="text-xs text-center text-muted-foreground">
                  Payment Intent ID: {paymentIntentId?.slice(-8)}
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
