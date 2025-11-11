import { Package, CheckCircle2, RefreshCw } from "lucide-react";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { mockAssets } from "@/data/mockAssets";

export default function Dashboard() {
  const totalAssets = mockAssets.length;
  const activeAssets = mockAssets.filter(a => a.status === "Active").length;
  const replacedAssets = mockAssets.filter(a => a.status === "Replaced").length;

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
            {mockAssets.slice(0, 5).map((asset) => (
              <div key={asset.id} className="flex items-center gap-3 pb-3 border-b border-border last:border-0">
                <div className="h-2 w-2 rounded-full bg-primary" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">{asset.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {asset.popLocation} • {asset.district}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(asset.dateOfInstallation).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Equipment Distribution</h3>
          <div className="space-y-3">
            {Object.entries(
              mockAssets.reduce((acc, asset) => {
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
                    style={{ width: `${(count / mockAssets.length) * 100}%` }}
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
