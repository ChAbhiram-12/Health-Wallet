import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface WalletTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "vitals", label: "Vitals" },
  { id: "reports", label: "Reports" },
  { id: "upload", label: "Upload" },
  { id: "share", label: "Share" },
];

export function WalletTabs({ activeTab, onTabChange }: WalletTabsProps) {
  const { userRole } = useAuth();
  
  // Viewers can't upload
  const visibleTabs = userRole === "viewer" 
    ? tabs.filter(tab => tab.id !== "upload")
    : tabs;

  return (
    <div className="flex gap-1 -mb-px relative z-10">
      {visibleTabs.map((tab, index) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={cn(
            "folder-tab font-display text-sm tracking-wide uppercase transition-all duration-300",
            activeTab === tab.id
              ? "bg-card text-foreground shadow-card z-20 -translate-y-1"
              : "bg-secondary text-muted-foreground hover:bg-wallet-pink hover:text-foreground",
            index === 0 && "ml-4"
          )}
          style={{
            clipPath: "polygon(8% 0%, 92% 0%, 100% 100%, 0% 100%)",
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
