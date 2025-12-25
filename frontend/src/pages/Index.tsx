import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { WalletHeader } from "@/components/WalletHeader";
import { WalletTabs } from "@/components/WalletTabs";
import { VitalsCard } from "@/components/VitalsCard";
import { VitalsChart } from "@/components/VitalsChart";
import { ReportsPanel } from "@/components/ReportsPanel";
import { UploadPanel } from "@/components/UploadPanel";
import { SharePanel } from "@/components/SharePanel";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const Index = () => {
  const [activeTab, setActiveTab] = useState("vitals");
  const [isAnimating, setIsAnimating] = useState(false);
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  const handleTabChange = (tab: string) => {
    if (tab === activeTab) return;
    setIsAnimating(true);
    setTimeout(() => {
      setActiveTab(tab);
      setIsAnimating(false);
    }, 300);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Decorative Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-wallet-pink opacity-50 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-wallet-pink opacity-50 blur-3xl" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        <WalletHeader />

        {/* Wallet Container */}
        <div className="wallet-container rounded-2xl overflow-hidden">
          <WalletTabs activeTab={activeTab} onTabChange={handleTabChange} />
          
          {/* Content Area - Folder Style */}
          <div className="bg-card rounded-xl rounded-tl-none shadow-wallet p-6 min-h-[500px]">
            <div className={cn(
              "transition-all duration-300",
              isAnimating && "animate-folder-flip opacity-0"
            )}>
              {activeTab === "vitals" && (
                <div key="vitals">
                  <VitalsCard />
                  <VitalsChart />
                </div>
              )}
              {activeTab === "reports" && (
                <div key="reports">
                  <ReportsPanel />
                </div>
              )}
              {activeTab === "upload" && (
                <div key="upload">
                  <UploadPanel 
                    onSwitchToVitals={() => handleTabChange("vitals")}
                    onParseComplete={() => {
                      // Vitals will refresh automatically via event listener
                    }}
                  />
                </div>
              )}
              {activeTab === "share" && (
                <div key="share">
                  <SharePanel />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-8 text-center">
          <p className="text-xs text-muted-foreground">
            © 2024 Health Wallet • Secure • Private • Always Accessible
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
