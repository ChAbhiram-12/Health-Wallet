import { useState } from "react";
import { Users, UserPlus, Mail, Shield } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export function SharePanel() {
  const [showInvite, setShowInvite] = useState(false);
  const [email, setEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<"family" | "doctor" | "friend">("family");
  const { userRole } = useAuth();

  const handleInvite = () => {
    if (!email) return;
    
    if (userRole !== "owner") {
      toast.error("Only owners can invite others");
      return;
    }
    
    toast.success(`Invitation sent to ${email}`);
    setEmail("");
    setShowInvite(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg text-foreground tracking-wide">
            Shared Access
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage who can view your health records
          </p>
        </div>
        {userRole === "owner" && (
          <Button
            variant="wallet"
            onClick={() => setShowInvite(!showInvite)}
            className="gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Invite
          </Button>
        )}
      </div>

      {/* Viewer Notice */}
      {userRole === "viewer" && (
        <div className="wallet-card rounded-xl p-4 border-2 border-dashed border-amber-500/30 bg-amber-50/30">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-amber-600 mt-0.5" />
            <div>
              <h4 className="text-sm font-medium text-foreground">
                Viewer Access
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                You have view-only access to these health records. Contact the owner to request additional permissions.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Invite Form */}
      {showInvite && userRole === "owner" && (
        <div className="wallet-card rounded-xl p-6 opacity-0 animate-slide-up">
          <h4 className="font-display text-foreground tracking-wide mb-4">
            Invite Someone
          </h4>
          <div className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                  className="w-full pl-10 pr-4 py-2 rounded-lg border-2 border-border bg-background text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>
            
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wider">
                Relationship
              </label>
              <div className="flex gap-2 mt-2">
                {(["family", "doctor", "friend"] as const).map((role) => (
                  <button
                    key={role}
                    onClick={() => setSelectedRole(role)}
                    className={cn(
                      "px-4 py-2 rounded-full text-xs uppercase tracking-wider transition-all duration-300 capitalize",
                      selectedRole === role
                        ? "bg-primary text-primary-foreground shadow-button"
                        : "bg-secondary text-secondary-foreground hover:bg-wallet-pink"
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="wallet" onClick={handleInvite} className="flex-1">
                Send Invitation
              </Button>
              <Button variant="outline" onClick={() => setShowInvite(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      <div className="wallet-card rounded-xl p-12 text-center opacity-0 animate-slide-up stagger-1">
        <div className="w-20 h-20 rounded-full bg-wallet-pink mx-auto flex items-center justify-center mb-4">
          <Users className="w-8 h-8 text-wallet-rose" />
        </div>
        <h4 className="font-display text-lg text-foreground tracking-wide mb-2">
          No Shared Access Yet
        </h4>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
          {userRole === "owner" 
            ? "Invite family members, doctors, or friends to securely view your health records"
            : "The owner hasn't shared access with anyone else yet"
          }
        </p>
      </div>

      {/* Security Note */}
      <div className="wallet-card rounded-xl p-4 border-2 border-dashed border-wallet-rose/30 bg-wallet-pink/30">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-wallet-rose mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-foreground">
              Your Data is Protected
            </h4>
            <p className="text-xs text-muted-foreground mt-1">
              All shared access is encrypted and can be revoked at any time. 
              Recipients must verify their identity before viewing your records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
