import { useState, useEffect } from "react";
import { Heart, Activity, Thermometer, Droplets, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

interface VitalData {
  id: string;
  name: string;
  value: number | null;
  unit: string;
  trend: "up" | "down" | "stable" | null;
  status: "normal" | "warning" | "critical" | "empty";
  icon: React.ReactNode;
  systolic?: number | null;
  diastolic?: number | null;
}

const vitalConfigs = [
  { 
    id: "heart_rate", 
    name: "Heart Rate", 
    unit: "bpm", 
    icon: <Heart className="w-5 h-5" />,
    getValue: (v: any) => v?.value,
  },
  { 
    id: "blood_pressure", 
    name: "Blood Pressure", 
    unit: "mmHg", 
    icon: <Activity className="w-5 h-5" />,
    getValue: (v: any) => v ? `${v.systolic || '--'}/${v.diastolic || '--'}` : null,
    getDisplayUnit: (v: any) => v ? "" : "/-- mmHg",
  },
  { 
    id: "temperature", 
    name: "Temperature", 
    unit: "°F", 
    icon: <Thermometer className="w-5 h-5" />,
    getValue: (v: any) => v?.value,
  },
  { 
    id: "glucose", 
    name: "Blood Glucose", 
    unit: "mg/dL", 
    icon: <Droplets className="w-5 h-5" />,
    getValue: (v: any) => v?.value,
  },
];

export function VitalsCard() {
  const [vitals, setVitals] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVitals = async () => {
      try {
        const response = await api.getLatestVitals();
        if (response.data?.vitals) {
          setVitals(response.data.vitals);
        }
      } catch (error) {
        console.error('Failed to fetch vitals:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVitals();

    // Listen for vitals updates (e.g., after PDF upload)
    const handleUpdate = () => {
      fetchVitals();
    };
    window.addEventListener('vitals-updated', handleUpdate);

    return () => {
      window.removeEventListener('vitals-updated', handleUpdate);
    };
  }, []);

  const getStatus = (vital: any): "normal" | "warning" | "critical" | "empty" => {
    if (!vital) return "empty";
    return vital.status || "normal";
  };

  const getTrend = (vital: any): "up" | "down" | "stable" | null => {
    // Simple trend detection - could be enhanced with historical data
    return null;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {vitalConfigs.map((config, index) => (
          <div
            key={config.id}
            className={cn(
              "wallet-card rounded-xl p-4 opacity-0 animate-slide-up",
              `stagger-${index + 1}`
            )}
          >
            <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {vitalConfigs.map((config, index) => {
        const vital = vitals[config.id];
        const value = config.getValue ? config.getValue(vital) : null;
        const status = getStatus(vital);
        const trend = getTrend(vital);
        const displayUnit = config.getDisplayUnit ? config.getDisplayUnit(vital) : config.unit;

        return (
          <div
            key={config.id}
            className={cn(
              "wallet-card rounded-xl p-4 opacity-0 animate-slide-up",
              `stagger-${index + 1}`
            )}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center",
                status === "empty" 
                  ? "bg-wallet-pink text-wallet-rose" 
                  : status === "warning"
                  ? "bg-yellow-100 text-yellow-600"
                  : status === "critical"
                  ? "bg-red-100 text-red-600"
                  : "bg-emerald-100 text-emerald-600"
              )}>
                {config.icon}
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                {trend === "up" && <TrendingUp className="w-3 h-3 text-emerald-500" />}
                {trend === "down" && <TrendingDown className="w-3 h-3 text-red-500" />}
                {!trend && <span>—</span>}
              </div>
            </div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              {config.name}
            </p>
            <div className="flex items-baseline gap-1">
              <span className={cn(
                "text-2xl font-semibold",
                status === "empty" 
                  ? "text-muted-foreground/50" 
                  : "text-foreground"
              )}>
                {value ?? "--"}
              </span>
              <span className="text-sm text-muted-foreground">
                {displayUnit}
              </span>
            </div>
            {vital?.notes && (
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {vital.notes}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
