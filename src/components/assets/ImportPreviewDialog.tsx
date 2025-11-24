import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Asset } from "@/types/asset";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, XCircle, AlertTriangle } from "lucide-react";
import { ImportRowResult } from "@/utils/importUtils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ImportPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rowResults: ImportRowResult[];
  onConfirm: () => void;
  importMode: 'insert' | 'update' | 'upsert';
}

export function ImportPreviewDialog({ 
  open, 
  onOpenChange, 
  rowResults, 
  onConfirm,
  importMode 
}: ImportPreviewDialogProps) {
  const validRows = rowResults.filter(r => r.isValid);
  const invalidRows = rowResults.filter(r => !r.isValid);
  const hasErrors = invalidRows.length > 0;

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

  const getFieldErrors = (row: ImportRowResult, field: string): string[] => {
    return row.errors
      .filter(e => e.field === field)
      .map(e => e.message);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
            <span>Import Preview</span>
            <Badge variant={getModeColor() as any}>{getModeLabel()}</Badge>
            {hasErrors && (
              <Badge variant="destructive" className="flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {invalidRows.length} Error{invalidRows.length !== 1 ? 's' : ''}
              </Badge>
            )}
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
          {hasErrors && (
            <Alert variant="destructive" className="flex-shrink-0">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>{invalidRows.length} row{invalidRows.length !== 1 ? 's have' : ' has'} validation errors.</strong>
                {' '}Please fix the errors in your spreadsheet before importing. Only valid rows will be imported if you proceed.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-2 p-2 sm:p-3 bg-muted rounded-lg flex-shrink-0">
            {hasErrors ? (
              <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-green-600 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs sm:text-sm truncate">
                {validRows.length} valid, {invalidRows.length} invalid out of {rowResults.length} total row{rowResults.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="flex-1 overflow-hidden border rounded-lg">
            <ScrollArea className="h-full">
              <div className="overflow-x-auto">
                <TooltipProvider>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-16 min-w-16">Row</TableHead>
                        <TableHead className="w-16 min-w-16">Status</TableHead>
                        <TableHead className="min-w-24">Division</TableHead>
                        <TableHead className="min-w-24">District</TableHead>
                        <TableHead className="min-w-24">Upazila</TableHead>
                        <TableHead className="min-w-24">Union</TableHead>
                        <TableHead className="min-w-32">Name</TableHead>
                        <TableHead className="min-w-24">Brand</TableHead>
                        <TableHead className="min-w-24">Model</TableHead>
                        <TableHead className="min-w-28">Install Date</TableHead>
                        <TableHead className="min-w-28">End of Life</TableHead>
                        <TableHead className="min-w-24">Qty</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rowResults.map((row) => (
                        <TableRow 
                          key={row.rowNumber}
                          className={!row.isValid ? 'bg-destructive/10 hover:bg-destructive/15' : ''}
                        >
                          <TableCell className="font-medium font-mono text-xs">{row.rowNumber}</TableCell>
                          <TableCell>
                            {row.isValid ? (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <XCircle className="h-4 w-4 text-destructive cursor-help" />
                                </TooltipTrigger>
                                <TooltipContent side="right" className="max-w-sm">
                                  <div className="space-y-1">
                                    <p className="font-semibold text-xs">Validation Errors:</p>
                                    <ul className="list-disc list-inside text-xs space-y-0.5">
                                      {row.errors.map((error, idx) => (
                                        <li key={idx}>
                                          <strong>{error.field}</strong>: {error.message}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'division').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.division || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'district').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.district || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'upazila').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.upazila || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'union_name').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.union_name || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={`font-medium ${getFieldErrors(row, 'name').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {row.data.name || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'brand').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.brand || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'model').length > 0 ? 'bg-destructive/20' : ''}>
                            {row.data.model || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={`text-xs ${getFieldErrors(row, 'date_of_installation').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {row.data.date_of_installation || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={`text-xs ${getFieldErrors(row, 'end_of_life').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {row.data.end_of_life || <span className="text-muted-foreground italic">missing</span>}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'qty').length > 0 ? 'bg-destructive/20' : ''}>
                            <Badge variant={row.isValid ? "outline" : "destructive"} className="font-mono text-xs">
                              {row.data.qty ?? 1}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TooltipProvider>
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
          <Button 
            onClick={onConfirm} 
            className="w-full sm:w-auto"
            disabled={validRows.length === 0}
          >
            {hasErrors 
              ? `Import ${validRows.length} Valid Row${validRows.length !== 1 ? 's' : ''}`
              : `Confirm & Import ${validRows.length} Row${validRows.length !== 1 ? 's' : ''}`
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
