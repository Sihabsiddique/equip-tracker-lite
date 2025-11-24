import { useState, useEffect } from "react";
import { Package, CheckCircle2, RefreshCw } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { supabase } from "@/integrations/supabase/client";
import { Asset } from "@/types/asset";
import { toast } from "sonner";

export default function Dashboard() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAssets(data || []);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching assets:', error);
      }
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  const totalAssets = assets.length;
  const activeAssets = assets.filter(a => a.status === "Active").length;
  const replacedAssets = assets.filter(a => a.status === "Replaced").length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Dashboard</h2>
        <p className="text-muted-foreground">Overview of your equipment inventory</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Total Assets"
          value={totalAssets}
          icon={Package}
          trend="All equipment in system"
          variant="default"
        />
        <MetricCard
          title="Active Assets"
          value={activeAssets}
          icon={CheckCircle2}
          trend="Currently operational"
          variant="success"
        />
        <MetricCard
          title="Replaced Assets"
          value={replacedAssets}
          icon={RefreshCw}
          trend="Replaced equipment"
          variant="warning"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {assets.slice(0, 5).map((asset) => (
              <div key={asset.id} className="flex items-center gap-3 pb-3 border-b border-border last:border-0">
                <div className="h-2 w-2 rounded-full bg-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{asset.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {asset.pop_location} • {asset.district}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {(() => {
                    try {
                      return new Date(asset.date_of_installation).toLocaleDateString();
                    } catch {
                      return asset.date_of_installation;
                    }
                  })()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Equipment Distribution</h3>
          <div className="space-y-3">
            {Object.entries(
              assets.reduce((acc, asset) => {
                acc[asset.name] = (acc[asset.name] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).map(([name, count]) => (
              <div key={name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground">{name}</span>
                  <span className="font-medium text-foreground">{count}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${assets.length > 0 ? (count / assets.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
