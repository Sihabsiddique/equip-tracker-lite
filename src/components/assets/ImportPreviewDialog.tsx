import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Asset } from "@/types/asset";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle } from "lucide-react";

interface ImportPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  previewData: Partial<Asset>[];
  onConfirm: () => void;
  importMode: 'insert' | 'update' | 'upsert';
}

export function ImportPreviewDialog({ 
  open, 
  onOpenChange, 
  previewData, 
  onConfirm,
  importMode 
}: ImportPreviewDialogProps) {
  const getModeLabel = () => {
    switch (importMode) {
      case 'insert': return 'Insert New';
      case 'update': return 'Update Existing';
      case 'upsert': return 'Insert/Update';
    }
  };

  const getModeColor = () => {
    switch (importMode) {
      case 'insert': return 'default';
      case 'update': return 'secondary';
      case 'upsert': return 'destructive';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Import Preview 
            <Badge variant={getModeColor() as any}>{getModeLabel()}</Badge>
          </DialogTitle>
          <DialogDescription>
            Review the data below before importing. Auto-conversions applied:
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Ordinal numbers (1st, 2nd, 3rd) → converted to numbers for Replacement Times</li>
              <li>Date formats (M/D/YY, M/D/YYYY) → standardized to YYYY-MM-DD</li>
              <li>Invalid dates in Replacement Date → set to null (empty)</li>
            </ul>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <div className="flex-1">
              <p className="font-medium text-sm">Ready to import {previewData.length} asset{previewData.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          <ScrollArea className="h-[400px] border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Division</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Upazila</TableHead>
                  <TableHead>Union</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead className="w-24">Install Date</TableHead>
                  <TableHead className="w-24">End of Life</TableHead>
                  <TableHead className="w-20">Repl. Times</TableHead>
                  <TableHead className="w-24">Repl. Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewData.map((asset, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>{asset.division}</TableCell>
                    <TableCell>{asset.district}</TableCell>
                    <TableCell>{asset.upazila}</TableCell>
                    <TableCell>{asset.union_name}</TableCell>
                    <TableCell className="font-medium">{asset.name}</TableCell>
                    <TableCell>{asset.brand}</TableCell>
                    <TableCell>{asset.model}</TableCell>
                    <TableCell className="text-xs">
                      {asset.date_of_installation || <span className="text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell className="text-xs">
                      {asset.end_of_life || <span className="text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {asset.replacement_times ?? 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      {asset.replacement_date || <span className="text-muted-foreground">-</span>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>

          <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div className="flex-1 text-sm">
              <p className="font-medium text-blue-900 dark:text-blue-100">
                {importMode === 'insert' && 'All assets will be inserted as new records'}
                {importMode === 'update' && 'Matching assets will be updated (based on Division, District, Upazila, Union, Name)'}
                {importMode === 'upsert' && 'Matching assets will be updated, new ones will be inserted'}
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>
            Confirm & Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
