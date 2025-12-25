import { useState } from "react";
import { FileText, Search, Upload, Filter, X, ChevronDown } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Calendar } from "./ui/calendar";
import { format } from "date-fns";

const categoryFilters = ["All", "Blood Test", "Imaging", "Cardiac", "General"];
const vitalTypes = ["All", "Blood Pressure", "Heart Rate", "Glucose", "Cholesterol", "Hemoglobin", "Oxygen"];

export function ReportsPanel() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeVitalType, setActiveVitalType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });
  const [showFilters, setShowFilters] = useState(false);

  const hasActiveFilters = activeCategory !== "All" || activeVitalType !== "All" || dateRange.from || dateRange.to;

  const clearAllFilters = () => {
    setActiveCategory("All");
    setActiveVitalType("All");
    setDateRange({ from: undefined, to: undefined });
    setSearchQuery("");
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex flex-col gap-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search reports by name, vital, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border-2 border-border bg-card text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <Button
            variant={showFilters ? "default" : "outline"}
            onClick={() => setShowFilters(!showFilters)}
            className="gap-2"
          >
            <Filter className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="w-5 h-5 rounded-full bg-wallet-rose text-primary-foreground text-xs flex items-center justify-center">
                {[activeCategory !== "All", activeVitalType !== "All", dateRange.from || dateRange.to].filter(Boolean).length}
              </span>
            )}
          </Button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="p-4 rounded-xl bg-secondary/50 border border-border/50 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-foreground">Filter Reports</h4>
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                >
                  <X className="w-3 h-3" />
                  Clear all
                </button>
              )}
            </div>

            {/* Date Range Filter */}
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Date Range</label>
              <div className="flex gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="flex-1 justify-start text-left font-normal">
                      <ChevronDown className="w-4 h-4 mr-2" />
                      {dateRange.from ? format(dateRange.from, "MMM d, yyyy") : "From date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange.from}
                      onSelect={(date) => setDateRange(prev => ({ ...prev, from: date }))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="flex-1 justify-start text-left font-normal">
                      <ChevronDown className="w-4 h-4 mr-2" />
                      {dateRange.to ? format(dateRange.to, "MMM d, yyyy") : "To date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange.to}
                      onSelect={(date) => setDateRange(prev => ({ ...prev, to: date }))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {(dateRange.from || dateRange.to) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDateRange({ from: undefined, to: undefined })}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Vital Type Filter */}
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Vital Type</label>
              <div className="flex flex-wrap gap-2">
                {vitalTypes.map((type) => (
                  <button
                    key={type}
                    onClick={() => setActiveVitalType(type)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs transition-all duration-200",
                      activeVitalType === type
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-card text-muted-foreground hover:bg-wallet-pink hover:text-foreground border border-border/50"
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter */}
            <div className="space-y-2">
              <label className="text-xs text-muted-foreground uppercase tracking-wider">Report Category</label>
              <div className="flex flex-wrap gap-2">
                {categoryFilters.map((category) => (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs transition-all duration-200",
                      activeCategory === category
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-card text-muted-foreground hover:bg-wallet-pink hover:text-foreground border border-border/50"
                    )}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Filters Summary */}
        {hasActiveFilters && !showFilters && (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-muted-foreground">Active filters:</span>
            {activeCategory !== "All" && (
              <span className="px-2 py-1 rounded-full bg-wallet-pink text-wallet-rose text-xs flex items-center gap-1">
                {activeCategory}
                <button onClick={() => setActiveCategory("All")} className="hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {activeVitalType !== "All" && (
              <span className="px-2 py-1 rounded-full bg-wallet-pink text-wallet-rose text-xs flex items-center gap-1">
                {activeVitalType}
                <button onClick={() => setActiveVitalType("All")} className="hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {(dateRange.from || dateRange.to) && (
              <span className="px-2 py-1 rounded-full bg-wallet-pink text-wallet-rose text-xs flex items-center gap-1">
                {dateRange.from && format(dateRange.from, "MMM d")}
                {dateRange.from && dateRange.to && " - "}
                {dateRange.to && format(dateRange.to, "MMM d")}
                <button onClick={() => setDateRange({ from: undefined, to: undefined })} className="hover:text-foreground">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      <div className="wallet-card rounded-xl p-12 text-center opacity-0 animate-slide-up stagger-1">
        <div className="w-20 h-20 rounded-full bg-wallet-pink mx-auto flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-wallet-rose" />
        </div>
        <h4 className="font-display text-lg text-foreground tracking-wide mb-2">
          No Reports Yet
        </h4>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
          Upload your first health report to start building your personal health archive
        </p>
        <Button variant="wallet" className="gap-2">
          <Upload className="w-4 h-4" />
          Upload Report
        </Button>
      </div>
    </div>
  );
}
