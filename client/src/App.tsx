import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Register from "@/pages/register";
import UserDashboard from "@/pages/user-dashboard";
import ProfessionalDashboard from "@/pages/professional-dashboard";
import ProfessionalSetup from "@/pages/professional-setup";
import Chat from "@/pages/chat";
import ProfessionalProfile from "@/pages/professional-profile";
import UserProfile from "@/pages/user-profile";
import AdminPanel from "@/pages/admin-panel";
import KycVerification from "@/pages/kyc-verification";
import AccountSettings from "@/pages/account-settings";
import ProfileInformation from "@/pages/profile-information";
import ProfilePictureEdit from "@/pages/profile-picture-edit";
import Wallet from "@/pages/wallet";
import History from "@/pages/history";
import { FavoritesPage } from "@/pages/favorites";
import CallPending from "@/pages/call-pending";
import CallActive from "@/pages/call-active";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/register" component={Register} />
        </>
      ) : (
        <>
          <Route path="/" component={Home} />
          <Route path="/register" component={Register} />
          <Route path="/dashboard/user" component={UserDashboard} />
          <Route path="/dashboard/professional" component={ProfessionalDashboard} />
          <Route path="/professional-dashboard" component={ProfessionalDashboard} />
          <Route path="/professional-setup" component={ProfessionalSetup} />
          <Route path="/chat/:consultationId" component={Chat} />
          <Route path="/call/pending" component={CallPending} />
          <Route path="/call/active" component={CallActive} />
          <Route path="/professional/:id" component={ProfessionalProfile} />
          <Route path="/user-profile/:userId" component={UserProfile} />
          <Route path="/admin" component={AdminPanel} />
          <Route path="/kyc" component={KycVerification} />
          <Route path="/settings" component={AccountSettings} />
          <Route path="/account-settings" component={AccountSettings} />
          <Route path="/profile-information" component={ProfileInformation} />
          <Route path="/profile-picture-edit" component={ProfilePictureEdit} />
          <Route path="/wallet" component={Wallet} />
          <Route path="/history" component={History} />
          <Route path="/favorites" component={FavoritesPage} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
