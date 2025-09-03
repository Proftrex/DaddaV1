import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

interface BottomNavProps {
  activeTab: string;
  userType: "personal" | "professional";
}

export default function BottomNav({ activeTab, userType }: BottomNavProps) {
  const [, setLocation] = useLocation();

  const personalTabs = [
    { id: "home", label: "Home", icon: "🏠", path: "/dashboard/user" },
    { id: "chats", label: "Chats", icon: "💬", path: "/chats" },
    { id: "history", label: "History", icon: "📋", path: "/history" },
    { id: "wallet", label: "Wallet", icon: "💳", path: "/wallet" },
  ];

  const professionalTabs = [
    { id: "dashboard", label: "Dashboard", icon: "🏠", path: "/dashboard/professional" },
    { id: "chats", label: "Chats", icon: "💬", path: "/chats" },
    { id: "schedule", label: "Schedule", icon: "📅", path: "/schedule" },
    { id: "earnings", label: "Earnings", icon: "💰", path: "/earnings" },
  ];

  const tabs = userType === "professional" ? professionalTabs : personalTabs;

  return (
    <div className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-card border-t border-border">
      <div className="flex justify-around py-3">
        {tabs.map((tab) => (
          <Button
            key={tab.id}
            variant="ghost"
            onClick={() => setLocation(tab.path)}
            className={`flex flex-col items-center py-2 px-4 ${
              activeTab === tab.id ? "text-primary" : "text-muted-foreground"
            }`}
            data-testid={`nav-${tab.id}`}
          >
            <span className="text-xl mb-1">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
