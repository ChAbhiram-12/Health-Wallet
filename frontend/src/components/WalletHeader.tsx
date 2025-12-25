import { Wallet, Bell, Settings, User, LogOut } from "lucide-react";
import { Button } from "./ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export function WalletHeader() {
  const { user, userRole, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
    navigate("/auth");
  };

  return (
    <header className="flex items-center justify-between mb-8">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-wallet-rose to-wallet-red flex items-center justify-center shadow-button animate-pulse-glow">
          <Wallet className="w-7 h-7 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-2xl text-foreground tracking-wide">
            Health Wallet
          </h1>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">
              Your health, always with you
            </p>
            {userRole && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-wallet-pink text-wallet-rose capitalize">
                {userRole}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="circular-ghost" size="circular-sm">
          <Bell className="w-5 h-5" />
        </Button>
        <Button variant="circular-ghost" size="circular-sm">
          <Settings className="w-5 h-5" />
        </Button>
        <Button 
          variant="circular-ghost" 
          size="circular-sm"
          onClick={handleSignOut}
          title="Sign out"
        >
          <LogOut className="w-5 h-5" />
        </Button>
        <button 
          onClick={() => navigate("/profile")}
          className="w-10 h-10 rounded-full bg-wallet-pink border-2 border-wallet-rose flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
          title="View profile"
        >
          <User className="w-5 h-5 text-wallet-rose" />
        </button>
      </div>
    </header>
  );
}
