import { useEffect, useState } from 'react';
import { FileDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getReportSummary, listItems } from '@/lib/inventoryApi';
import { exportToCSV, exportToExcel } from '@/utils/exportUtils';
import { Asset } from '@/types/asset';
import { toast } from 'sonner';

export default function Reports() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof getReportSummary>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [allItems, reportSummary] = await Promise.all([listItems(), getReportSummary()]);
        setAssets(allItems);
        setSummary(reportSummary);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load report data');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !summary) {
    return <div className="flex items-center justify-center h-full"><p className="text-muted-foreground">Loading reports...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Reports</h2>
          <p className="text-muted-foreground">Generate and export inventory reports</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => { exportToCSV(assets, 'inventory-report.csv'); toast.success('CSV report exported'); }}>
            <FileDown className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={() => { exportToExcel(assets, 'inventory-report.xlsx'); toast.success('Excel report exported'); }}>
            <FileDown className="h-4 w-4 mr-2" />
            Export Excel
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Equipment Count</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-foreground">{summary.totals.totalQuantity}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Average Equipment Age</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-foreground">{summary.totals.averageAge} years</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Unique Locations</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-foreground">{summary.totals.uniqueLocations}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Equipment Types</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-foreground">{summary.totals.equipmentTypes}</div></CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Division-wise Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(summary.distributionByDivision).sort((a, b) => b[1] - a[1]).map(([division, count]) => (
                <div key={division} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{division}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 rounded-full bg-secondary overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${assets.length ? (count / assets.length) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-medium text-foreground w-8 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Status Overview</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(summary.statusOverview).map(([status, count]) => (
                <div key={status} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground">{status}</span>
                    <span className="text-sm font-medium text-foreground">{count} ({assets.length ? Math.round((count / assets.length) * 100) : 0}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${assets.length ? (count / assets.length) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Upcoming End of Life Equipment</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {summary.upcomingEol.map((asset) => (
              <div key={asset.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium text-foreground">{asset.name}</p>
                  <p className="text-sm text-muted-foreground">{asset.pop_location} • {asset.district}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-destructive">{new Date(asset.end_of_life).toLocaleDateString()}</p>
                  <p className="text-xs text-muted-foreground">End of Life</p>
                </div>
              </div>
            ))}
            {summary.upcomingEol.length === 0 && <p className="text-center text-muted-foreground py-4">No equipment nearing end of life in the next 6 months</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
