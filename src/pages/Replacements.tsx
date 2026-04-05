import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import ReplacementFormModal from '@/components/replacements/ReplacementFormModal';
import { useUserRole } from '@/hooks/useUserRole';
import { listReplacements } from '@/lib/inventoryApi';
import type { ReplacementRecord } from '@/types/appData';

export default function Replacements() {
  const { canEditAssets } = useUserRole();
  const [replacements, setReplacements] = useState<ReplacementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchReplacements = async () => {
    try {
      setReplacements(await listReplacements());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load replacement data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReplacements();
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-full"><p className="text-muted-foreground">Loading replacements...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Replacement Management</h2>
          <p className="text-muted-foreground">Track and manage equipment replacements</p>
        </div>
        {canEditAssets && (
          <Button onClick={() => setIsModalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Record Replacement
          </Button>
        )}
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
            {replacements.map((replacement, index) => (
              <TableRow key={replacement.id}>
                <TableCell className="font-medium">{index + 1}</TableCell>
                <TableCell className="font-medium">{replacement.name}</TableCell>
                <TableCell>{replacement.original_brand}</TableCell>
                <TableCell>{replacement.original_model}</TableCell>
                <TableCell>{replacement.replacement_brand}</TableCell>
                <TableCell>{replacement.replacement_model}</TableCell>
                <TableCell className="text-right">{replacement.replacement_qty}</TableCell>
                <TableCell>{new Date(replacement.replacement_date).toLocaleDateString()}</TableCell>
                <TableCell><div className="max-w-xs truncate">{replacement.reasons_of_replacement}</div></TableCell>
                <TableCell>{replacement.verified_by || 'N/A'}</TableCell>
                <TableCell><div className="max-w-xs truncate">{replacement.remarks || 'N/A'}</div></TableCell>
              </TableRow>
            ))}
            {replacements.length === 0 && (
              <TableRow>
                <TableCell colSpan={11} className="text-center text-muted-foreground py-8">No replacement records found</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-6"><h3 className="text-sm font-medium text-muted-foreground mb-2">Total Replacements</h3><p className="text-3xl font-bold text-foreground">{replacements.length}</p></div>
        <div className="rounded-lg border border-border bg-card p-6"><h3 className="text-sm font-medium text-muted-foreground mb-2">Equipment Replaced</h3><p className="text-3xl font-bold text-foreground">{new Set(replacements.map((replacement) => replacement.item_id)).size}</p></div>
        <div className="rounded-lg border border-border bg-card p-6"><h3 className="text-sm font-medium text-muted-foreground mb-2">Most Replaced Type</h3><p className="text-xl font-bold text-foreground">{replacements[0]?.name || 'N/A'}</p></div>
      </div>

      <ReplacementFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSuccess={fetchReplacements} />
    </div>
  );
}
