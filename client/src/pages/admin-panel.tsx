import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/ui/data-table";

type AdminTab = "kyc" | "reports" | "transactions";

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<AdminTab>("kyc");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: kycDocuments = [] } = useQuery({
    queryKey: ["/api/admin/kyc/pending"],
  });

  const { data: reports = [] } = useQuery({
    queryKey: ["/api/admin/reports"],
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["/api/admin/transactions"],
  });

  const updateKycMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: "approved" | "rejected"; notes?: string }) => {
      await apiRequest("PATCH", `/api/admin/kyc/${id}/status`, { status, notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/kyc/pending"] });
      toast({
        title: "KYC status updated",
        description: "The verification status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateReportMutation = useMutation({
    mutationFn: async ({ id, status, resolution }: { id: string; status: "investigating" | "resolved" | "dismissed"; resolution?: string }) => {
      await apiRequest("PATCH", `/api/admin/reports/${id}/status`, { status, resolution });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reports"] });
      toast({
        title: "Report status updated",
        description: "The report status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const stats = [
    { label: "Total Users", value: "1,247", color: "text-primary" },
    { label: "Professionals", value: "89", color: "text-secondary" },
    { label: "Total Revenue", value: "₱47,892", color: "text-accent" },
    { label: "Pending Reports", value: "12", color: "text-destructive" },
  ];

  const kycColumns = [
    {
      header: "User",
      accessorKey: "user",
      cell: ({ row }: any) => {
        const user = row.original.user;
        const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`;
        return (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-xs font-semibold">
              {initials}
            </div>
            <div>
              <p className="font-medium">{user.firstName} {user.lastName}</p>
              <p className="text-muted-foreground text-sm">{user.email}</p>
            </div>
          </div>
        );
      },
    },
    {
      header: "Type",
      accessorKey: "userType",
      cell: ({ row }: any) => {
        const type = row.original.user.userType;
        return (
          <Badge variant={type === "professional" ? "secondary" : "default"}>
            {type}
          </Badge>
        );
      },
    },
    {
      header: "Status",
      accessorKey: "kycStatus",
      cell: ({ row }: any) => {
        const status = row.original.kycStatus;
        const variant = status === "approved" ? "default" : status === "rejected" ? "destructive" : "secondary";
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    {
      header: "Submitted",
      accessorKey: "submittedAt",
      cell: ({ row }: any) => {
        const date = new Date(row.original.submittedAt);
        return date.toLocaleDateString();
      },
    },
    {
      header: "Actions",
      cell: ({ row }: any) => {
        const doc = row.original;
        if (doc.kycStatus === "pending") {
          return (
            <div className="flex space-x-2">
              <Button
                size="sm"
                onClick={() => updateKycMutation.mutate({ id: doc.id, status: "approved" })}
                disabled={updateKycMutation.isPending}
                data-testid={`button-approve-${doc.id}`}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => updateKycMutation.mutate({ id: doc.id, status: "rejected" })}
                disabled={updateKycMutation.isPending}
                data-testid={`button-reject-${doc.id}`}
              >
                Reject
              </Button>
            </div>
          );
        }
        return <span className="text-muted-foreground">-</span>;
      },
    },
  ];

  const reportColumns = [
    {
      header: "Reporter",
      accessorKey: "reporter",
      cell: ({ row }: any) => {
        const reporter = row.original.reporter;
        const initials = `${reporter.firstName?.[0] || ''}${reporter.lastName?.[0] || ''}`;
        return (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-xs font-semibold">
              {initials}
            </div>
            <span className="font-medium">{reporter.firstName} {reporter.lastName}</span>
          </div>
        );
      },
    },
    {
      header: "Reported User",
      accessorKey: "reportedUser",
      cell: ({ row }: any) => {
        const reported = row.original.reportedUser;
        const initials = `${reported.firstName?.[0] || ''}${reported.lastName?.[0] || ''}`;
        return (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-xs font-semibold">
              {initials}
            </div>
            <span className="font-medium">{reported.firstName} {reported.lastName}</span>
          </div>
        );
      },
    },
    {
      header: "Reason",
      accessorKey: "reason",
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }: any) => {
        const status = row.original.status;
        const variant = status === "resolved" ? "default" : status === "dismissed" ? "secondary" : "destructive";
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    {
      header: "Date",
      accessorKey: "createdAt",
      cell: ({ row }: any) => {
        const date = new Date(row.original.createdAt);
        return date.toLocaleDateString();
      },
    },
    {
      header: "Actions",
      cell: ({ row }: any) => {
        const report = row.original;
        if (report.status === "pending") {
          return (
            <div className="flex space-x-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => updateReportMutation.mutate({ id: report.id, status: "investigating" })}
                disabled={updateReportMutation.isPending}
                data-testid={`button-investigate-${report.id}`}
              >
                Investigate
              </Button>
              <Button
                size="sm"
                onClick={() => updateReportMutation.mutate({ id: report.id, status: "resolved" })}
                disabled={updateReportMutation.isPending}
                data-testid={`button-resolve-${report.id}`}
              >
                Resolve
              </Button>
            </div>
          );
        }
        return <span className="text-muted-foreground">-</span>;
      },
    },
  ];

  const transactionColumns = [
    {
      header: "Transaction ID",
      accessorKey: "id",
      cell: ({ row }: any) => (
        <span className="font-mono text-xs">#{row.original.id.slice(-6)}</span>
      ),
    },
    {
      header: "User",
      accessorKey: "user",
      cell: ({ row }: any) => {
        const user = row.original.user;
        const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`;
        return (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center text-xs font-semibold">
              {initials}
            </div>
            <span className="font-medium">{user.firstName} {user.lastName}</span>
          </div>
        );
      },
    },
    {
      header: "Type",
      accessorKey: "type",
      cell: ({ row }: any) => {
        const type = row.original.type;
        const variant = type === "payment" ? "default" : type === "deposit" ? "secondary" : "outline";
        return <Badge variant={variant}>{type}</Badge>;
      },
    },
    {
      header: "Amount",
      accessorKey: "amount",
      cell: ({ row }: any) => (
        <span className="font-medium">₱{parseFloat(row.original.amount).toFixed(2)}</span>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: ({ row }: any) => {
        const status = row.original.status;
        const variant = status === "completed" ? "default" : status === "failed" ? "destructive" : "secondary";
        return <Badge variant={variant}>{status}</Badge>;
      },
    },
    {
      header: "Date",
      accessorKey: "createdAt",
      cell: ({ row }: any) => {
        const date = new Date(row.original.createdAt);
        return date.toLocaleDateString();
      },
    },
  ];

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen">
        {/* Admin Header */}
        <div className="bg-card border-b border-border p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold" data-testid="title-admin-dashboard">Admin Dashboard</h1>
              <p className="text-muted-foreground">Manage Dadda Platform</p>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation("/")}
                className="text-muted-foreground"
                data-testid="button-home"
              >
                🏠
              </Button>
              <Button
                variant="ghost"
                onClick={() => window.location.href = "/api/logout"}
                className="w-10 h-10 bg-muted rounded-full flex items-center justify-center"
                data-testid="button-logout"
              >
                👤
              </Button>
            </div>
          </div>
        </div>
        
        {/* Admin Stats */}
        <div className="p-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className={`text-2xl font-bold mb-1 ${stat.color}`} data-testid={`stat-value-${index}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground" data-testid={`stat-label-${index}`}>
                  {stat.label}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        {/* Admin Navigation Tabs */}
        <div className="px-6 mb-6">
          <div className="flex space-x-1 bg-muted rounded-lg p-1">
            <Button
              variant={activeTab === "kyc" ? "default" : "ghost"}
              onClick={() => setActiveTab("kyc")}
              className="flex-1"
              data-testid="tab-kyc"
            >
              KYC Management
            </Button>
            <Button
              variant={activeTab === "reports" ? "default" : "ghost"}
              onClick={() => setActiveTab("reports")}
              className="flex-1"
              data-testid="tab-reports"
            >
              Reports
            </Button>
            <Button
              variant={activeTab === "transactions" ? "default" : "ghost"}
              onClick={() => setActiveTab("transactions")}
              className="flex-1"
              data-testid="tab-transactions"
            >
              Transactions
            </Button>
          </div>
        </div>
        
        {/* Tab Content */}
        <div className="px-6">
          {activeTab === "kyc" && (
            <Card>
              <CardHeader>
                <CardTitle>KYC Verification Queue</CardTitle>
                <p className="text-sm text-muted-foreground">Review pending identity verifications</p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={kycColumns}
                  data={kycDocuments}
                  data-testid="table-kyc"
                />
              </CardContent>
            </Card>
          )}
          
          {activeTab === "reports" && (
            <Card>
              <CardHeader>
                <CardTitle>User Reports</CardTitle>
                <p className="text-sm text-muted-foreground">Review reported incidents and violations</p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={reportColumns}
                  data={reports}
                  data-testid="table-reports"
                />
              </CardContent>
            </Card>
          )}
          
          {activeTab === "transactions" && (
            <Card>
              <CardHeader>
                <CardTitle>Transaction Management</CardTitle>
                <p className="text-sm text-muted-foreground">Monitor payments, deposits, and withdrawals</p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={transactionColumns}
                  data={transactions}
                  data-testid="table-transactions"
                />
              </CardContent>
            </Card>
          )}
        </div>
        
        <div className="h-20"></div> {/* Spacer */}
      </div>
    </div>
  );
}
