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
      <DialogContent className="max-w-[95vw] sm:max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
            <span>Import Preview</span>
            <Badge variant={getModeColor() as any}>{getModeLabel()}</Badge>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            Review the data below before importing. Auto-conversions applied:
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Ordinal numbers (1st, 2nd, 3rd) → converted to numbers for Replacement Times</li>
              <li>Date formats (M/D/YY, M/D/YYYY) → standardized to YYYY-MM-DD</li>
              <li>Invalid dates in Replacement Date → set to null (empty)</li>
            </ul>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 p-2 sm:p-3 bg-muted rounded-lg flex-shrink-0">
            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs sm:text-sm truncate">Ready to import {previewData.length} asset{previewData.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          <div className="flex-1 overflow-hidden border rounded-lg">
            <ScrollArea className="h-full">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 min-w-12">#</TableHead>
                      <TableHead className="min-w-24">Division</TableHead>
                      <TableHead className="min-w-24">District</TableHead>
                      <TableHead className="min-w-24">Upazila</TableHead>
                      <TableHead className="min-w-24">Union</TableHead>
                      <TableHead className="min-w-32">Name</TableHead>
                      <TableHead className="min-w-24">Brand</TableHead>
                      <TableHead className="min-w-24">Model</TableHead>
                      <TableHead className="min-w-28">Install Date</TableHead>
                      <TableHead className="min-w-28">End of Life</TableHead>
                      <TableHead className="min-w-24">Repl. Times</TableHead>
                      <TableHead className="min-w-28">Repl. Date</TableHead>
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
                          <Badge variant="outline" className="font-mono text-xs">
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
              </div>
            </ScrollArea>
          </div>

          <div className="flex items-start gap-2 p-2 sm:p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg flex-shrink-0">
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1 text-xs sm:text-sm min-w-0">
              <p className="font-medium text-blue-900 dark:text-blue-100">
                {importMode === 'insert' && 'All assets will be inserted as new records'}
                {importMode === 'update' && 'Matching assets will be updated (based on Division, District, Upazila, Union, Name)'}
                {importMode === 'upsert' && 'Matching assets will be updated, new ones will be inserted'}
              </p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row gap-2 flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="w-full sm:w-auto">
            Confirm & Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
