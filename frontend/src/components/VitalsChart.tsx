import { useState, useEffect } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { api } from "@/lib/api";
import { format, subDays } from "date-fns";

export function VitalsChart() {
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVital, setSelectedVital] = useState<string>("heart_rate");

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        const response = await api.getVitalsTrends(selectedVital, 30);
        if (response.data?.data) {
          // Format data for chart
          const formatted = response.data.data.map((item: any) => ({
            date: format(new Date(item.date), "MMM d"),
            value: item.value,
            systolic: item.systolic,
            diastolic: item.diastolic,
          }));
          setChartData(formatted);
        }
      } catch (error) {
        console.error('Failed to fetch chart data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();

    // Listen for vitals updates (e.g., after PDF upload)
    const handleUpdate = () => {
      fetchChartData();
    };
    window.addEventListener('vitals-updated', handleUpdate);

    return () => {
      window.removeEventListener('vitals-updated', handleUpdate);
    };
  }, [selectedVital]);

  const hasData = chartData.length > 0;

  return (
    <div className="wallet-card rounded-xl p-6 mt-6 opacity-0 animate-slide-up stagger-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-lg text-foreground tracking-wide">
          Vitals Timeline
        </h3>
        <select
          value={selectedVital}
          onChange={(e) => setSelectedVital(e.target.value)}
          className="text-sm bg-background border border-border rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary"
        >
          <option value="heart_rate">Heart Rate</option>
          <option value="blood_pressure">Blood Pressure</option>
          <option value="temperature">Temperature</option>
          <option value="glucose">Glucose</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      ) : hasData ? (
        <>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="date" 
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  style={{ fontSize: '12px' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                {selectedVital === 'blood_pressure' ? (
                  <>
                    <Area 
                      type="monotone" 
                      dataKey="systolic" 
                      stroke="hsl(var(--wallet-rose))" 
                      fill="hsl(var(--wallet-rose))" 
                      fillOpacity={0.2}
                      name="Systolic"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="diastolic" 
                      stroke="hsl(var(--wallet-red))" 
                      fill="hsl(var(--wallet-red))" 
                      fillOpacity={0.2}
                      name="Diastolic"
                    />
                  </>
                ) : (
                  <Area 
                    type="monotone" 
                    dataKey="value" 
                    stroke="hsl(var(--wallet-rose))" 
                    fill="hsl(var(--wallet-rose))" 
                    fillOpacity={0.2}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {selectedVital === 'blood_pressure' ? (
              <>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-wallet-rose" />
                  <span className="text-xs text-muted-foreground">Systolic</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-wallet-red" />
                  <span className="text-xs text-muted-foreground">Diastolic</span>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-wallet-rose" />
                <span className="text-xs text-muted-foreground">
                  {selectedVital === 'heart_rate' ? 'Heart Rate' :
                   selectedVital === 'temperature' ? 'Temperature' :
                   selectedVital === 'glucose' ? 'Glucose' : 'Vital'}
                </span>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="h-64 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">No vitals data yet</p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              Upload your first health report to start tracking
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
