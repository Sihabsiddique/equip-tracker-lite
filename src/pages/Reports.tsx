import { useState, useEffect } from "react";
import { FileDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Asset } from "@/types/asset";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Reports() {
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
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading reports...</p>
      </div>
    );
  }

  const totalValue = assets.reduce((sum, asset) => sum + asset.qty, 0);
  const averageAge = assets.length > 0 ? Math.floor(
    assets.reduce((sum, asset) => {
      const installDate = new Date(asset.date_of_installation);
      const now = new Date();
      const ageInYears = (now.getTime() - installDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
      return sum + ageInYears;
    }, 0) / assets.length
  ) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Reports</h2>
          <p className="text-muted-foreground">Generate and export inventory reports</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
          <Button>
            <FileDown className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Equipment Count
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{totalValue}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Average Equipment Age
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{averageAge} years</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Unique Locations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {new Set(assets.map((a) => a.pop_location)).size}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Equipment Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {new Set(assets.map((a) => a.name)).size}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Division-wise Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(
                assets.reduce((acc, asset) => {
                  acc[asset.division] = (acc[asset.division] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>)
              )
                .sort((a, b) => b[1] - a[1])
                .map(([division, count]) => (
                  <div key={division} className="flex items-center justify-between">
                    <span className="text-sm text-foreground">{division}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-32 h-2 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${assets.length > 0 ? (count / assets.length) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-foreground w-8 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(
                assets.reduce((acc, asset) => {
                  acc[asset.status] = (acc[asset.status] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>)
              ).map(([status, count]) => (
                <div key={status} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">{status}</span>
                    <span className="text-sm font-medium text-foreground">
                      {count} ({assets.length > 0 ? Math.round((count / assets.length) * 100) : 0}%)
                    </span>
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
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming End of Life Equipment</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {assets
              .filter((asset) => {
                const eolDate = new Date(asset.end_of_life);
                const now = new Date();
                const sixMonthsFromNow = new Date();
                sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);
                return eolDate >= now && eolDate <= sixMonthsFromNow;
              })
              .sort(
                (a, b) =>
                  new Date(a.end_of_life).getTime() - new Date(b.end_of_life).getTime()
              )
              .slice(0, 5)
              .map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div>
                    <p className="font-medium text-foreground">{asset.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {asset.pop_location} • {asset.district}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-destructive">
                      {new Date(asset.end_of_life).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-muted-foreground">End of Life</p>
                  </div>
                </div>
              ))}
            {assets.filter((asset) => {
              const eolDate = new Date(asset.end_of_life);
              const now = new Date();
              const sixMonthsFromNow = new Date();
              sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);
              return eolDate >= now && eolDate <= sixMonthsFromNow;
            }).length === 0 && (
              <p className="text-center text-muted-foreground py-4">
                No equipment nearing end of life in the next 6 months
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
