import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Asset } from "@/types/asset";
import { toast } from "sonner";
import ReplacementFormModal from "@/components/replacements/ReplacementFormModal";

export default function Replacements() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('status', 'Replaced')
        .order('replacement_date', { ascending: false });

      if (error) throw error;
      setAssets(data || []);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching replacement assets:', error);
      }
      toast.error('Failed to load replacement data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading replacements...</p>
      </div>
    );
  }

  const replacementAssets = assets;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Replacement Management</h2>
          <p className="text-muted-foreground">Track and manage equipment replacements</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Record Replacement
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SL</TableHead>
              <TableHead>Equipment Name</TableHead>
              <TableHead>Original Brand</TableHead>
              <TableHead>Original Model</TableHead>
              <TableHead>Replacement Brand</TableHead>
              <TableHead>Replacement Model</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Replacement Date</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Verified By</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {replacementAssets.map((asset, index) => (
              <TableRow key={asset.id}>
                <TableCell className="font-medium">{index + 1}</TableCell>
                <TableCell className="font-medium">{asset.name}</TableCell>
                <TableCell>{asset.brand}</TableCell>
                <TableCell>{asset.model}</TableCell>
                <TableCell>{asset.replacement_brand || "N/A"}</TableCell>
                <TableCell>{asset.replacement_model || "N/A"}</TableCell>
                <TableCell className="text-right">{asset.replacement_qty || 0}</TableCell>
                <TableCell>
                  {asset.replacement_date
                    ? new Date(asset.replacement_date).toLocaleDateString()
                    : "N/A"}
                </TableCell>
                <TableCell>
                  <div className="max-w-xs truncate">
                    {asset.reasons_of_replacement || "N/A"}
                  </div>
                </TableCell>
                <TableCell>{asset.verified_by || "N/A"}</TableCell>
                <TableCell>
                  <div className="max-w-xs truncate">{asset.remarks || "N/A"}</div>
                </TableCell>
              </TableRow>
            ))}
            {replacementAssets.length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-muted-foreground py-8">
                  No replacement records found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">
            Total Replacements
          </h3>
          <p className="text-3xl font-bold text-foreground">
            {replacementAssets.reduce((sum, asset) => sum + (asset.replacement_times || 0), 0)}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">
            Equipment Replaced
          </h3>
          <p className="text-3xl font-bold text-foreground">{replacementAssets.length}</p>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-2">
            Most Replaced Type
          </h3>
          <p className="text-xl font-bold text-foreground">
            {replacementAssets.length > 0 ? replacementAssets[0].name : "N/A"}
          </p>
        </div>
      </div>

      <ReplacementFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchAssets}
      />
    </div>
  );
}
