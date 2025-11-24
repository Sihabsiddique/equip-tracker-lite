import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Asset } from "@/types/asset";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, XCircle, AlertTriangle, Edit2, Check, X, Download, Wand2 } from "lucide-react";
import { ImportRowResult, ColumnSuggestion, downloadCorrectedTemplate, exportValidationErrors, autoFixRows } from "@/utils/importUtils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { assetSchema } from "@/lib/validations";
import { toast } from "sonner";

interface ImportPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rowResults: ImportRowResult[];
  onConfirm: () => void;
  importMode: 'insert' | 'update' | 'upsert';
  onRowsUpdate: (updatedRows: ImportRowResult[]) => void;
  missingColumns?: string[];
  columnSuggestions?: ColumnSuggestion[];
}

export function ImportPreviewDialog({ 
  open, 
  onOpenChange, 
  rowResults, 
  onConfirm,
  importMode,
  onRowsUpdate,
  missingColumns = [],
  columnSuggestions = []
}: ImportPreviewDialogProps) {
  const [editingCell, setEditingCell] = useState<{ rowNumber: number; field: string } | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [localRows, setLocalRows] = useState<ImportRowResult[]>([]);
  const [hasAutoFixed, setHasAutoFixed] = useState(false);

  // Update local rows when rowResults prop changes and auto-fix on first load
  useEffect(() => {
    if (rowResults.length === 0) {
      setLocalRows([]);
      setHasAutoFixed(false);
      return;
    }

    if (!hasAutoFixed) {
      const invalidCount = rowResults.filter(r => !r.isValid).length;
      
      if (invalidCount > 0) {
        // Automatically apply auto-fix on first load
        const fixedRows = autoFixRows(rowResults);
        
        // Count how many rows were actually fixed
        const fixedCount = fixedRows.reduce((count, fixedRow, idx) => {
          const originalRow = rowResults[idx];
          return !originalRow.isValid && fixedRow.isValid ? count + 1 : count;
        }, 0);
        
        setLocalRows(fixedRows);
        onRowsUpdate(fixedRows);
        setHasAutoFixed(true);
        
        if (fixedCount > 0) {
          toast.success(`Auto-formatted ${fixedCount} row${fixedCount !== 1 ? 's' : ''}`, {
            description: "Whitespace, dates, and defaults were automatically corrected"
          });
        }
      } else {
        setLocalRows(rowResults);
        setHasAutoFixed(true);
      }
    } else {
      // Subsequent updates after auto-fix
      setLocalRows(rowResults);
    }
  }, [rowResults, hasAutoFixed, onRowsUpdate]);

  const validRows = localRows.filter(r => r.isValid);
  const invalidRows = localRows.filter(r => !r.isValid);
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

  const startEditing = (rowNumber: number, field: string, currentValue: any) => {
    setEditingCell({ rowNumber, field });
    setEditValue(currentValue?.toString() || "");
  };

  const cancelEditing = () => {
    setEditingCell(null);
    setEditValue("");
  };

  const saveEdit = () => {
    if (!editingCell) return;

    const updatedRows = localRows.map(row => {
      if (row.rowNumber === editingCell.rowNumber) {
        // Update the field value
        const updatedData = {
          ...row.data,
          [editingCell.field]: editValue.trim()
        };

        // Re-validate the row
        const validation = assetSchema.safeParse(updatedData);
        
        if (validation.success) {
          return {
            ...row,
            data: validation.data,
            isValid: true,
            errors: []
          };
        } else {
          return {
            ...row,
            data: updatedData,
            isValid: false,
            errors: validation.error.errors.map(e => ({
              field: e.path.join('.'),
              message: e.message
            }))
          };
        }
      }
      return row;
    });

    setLocalRows(updatedRows);
    onRowsUpdate(updatedRows);
    cancelEditing();
  };

  const handleAutoFix = () => {
    const fixedRows = autoFixRows(localRows);
    
    // Count rows that changed from invalid to valid
    const fixedCount = fixedRows.reduce((count, fixedRow, idx) => {
      const originalRow = localRows[idx];
      return !originalRow.isValid && fixedRow.isValid ? count + 1 : count;
    }, 0);
    
    setLocalRows(fixedRows);
    onRowsUpdate(fixedRows);
    
    if (fixedCount > 0) {
      toast.success(`Auto-fixed ${fixedCount} row${fixedCount !== 1 ? 's' : ''}`, {
        description: "Common issues like whitespace, dates, and defaults were corrected"
      });
    } else {
      toast.info("No rows could be auto-fixed", {
        description: "The remaining errors require manual correction"
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEditing();
    }
  };

  const renderCell = (row: ImportRowResult, field: string, value: any) => {
    const hasError = getFieldErrors(row, field).length > 0;
    const isEditing = editingCell?.rowNumber === row.rowNumber && editingCell?.field === field;

    if (isEditing) {
      return (
        <div className="flex items-center gap-1">
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="h-7 text-xs"
            autoFocus
          />
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={saveEdit}
          >
            <Check className="h-3 w-3 text-green-600" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0"
            onClick={cancelEditing}
          >
            <X className="h-3 w-3 text-destructive" />
          </Button>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 group">
        <span className={!value ? "text-muted-foreground italic" : ""}>
          {value || "missing"}
        </span>
        {!row.isValid && (
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => startEditing(row.rowNumber, field, value)}
          >
            <Edit2 className="h-3 w-3" />
          </Button>
        )}
      </div>
    );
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
          {(missingColumns.length > 0 || columnSuggestions.length > 0) && (
            <Alert variant="default" className="flex-shrink-0 border-amber-200 bg-amber-50">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                <strong className="text-amber-900">Column Header Issues Detected</strong>
                {missingColumns.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm text-amber-800 font-medium">Missing required columns:</p>
                    <ul className="list-disc list-inside mt-1 text-sm text-amber-700">
                      {missingColumns.map(col => (
                        <li key={col}><code className="bg-amber-100 px-1 py-0.5 rounded text-xs">{col}</code></li>
                      ))}
                    </ul>
                  </div>
                )}
                {columnSuggestions.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm text-amber-800 font-medium">Suggested corrections for misspelled columns:</p>
                    <ul className="list-none mt-1 text-sm text-amber-700 space-y-1">
                      {columnSuggestions.map((suggestion, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <code className="bg-red-100 px-1 py-0.5 rounded text-xs line-through">{suggestion.found}</code>
                          <span>→</span>
                          <code className="bg-green-100 px-1 py-0.5 rounded text-xs">{suggestion.suggested}</code>
                          <span className="text-xs text-amber-600">({suggestion.similarity}% match)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-3 flex items-start gap-2">
                  <p className="text-sm text-amber-800 flex-1">
                    Please update your Excel file with the correct column names and try importing again.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      downloadCorrectedTemplate(localRows);
                      toast.success("Downloaded file with your data", {
                        description: "Your data has been reformatted with correct column headers"
                      });
                    }}
                    className="flex-shrink-0 bg-white hover:bg-amber-50 border-amber-300 text-amber-900"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download with Your Data
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          )}
          
          {hasErrors && (
            <Alert variant="destructive" className="flex-shrink-0">
              <XCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <strong>{invalidRows.length} row{invalidRows.length !== 1 ? 's have' : ' has'} validation errors.</strong>
                    {' '}Try auto-fix to automatically correct common issues, or fix manually in your spreadsheet.
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleAutoFix}
                      className="bg-white hover:bg-purple-50 border-purple-300 text-purple-900"
                    >
                      <Wand2 className="h-4 w-4 mr-2" />
                      Auto-Fix
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        exportValidationErrors(localRows);
                        toast.success("Exported validation errors", {
                          description: `${invalidRows.length} row${invalidRows.length !== 1 ? 's' : ''} with errors exported to CSV`
                        });
                      }}
                      className="bg-white hover:bg-red-50 border-red-300 text-red-900"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Export Errors
                    </Button>
                  </div>
                </div>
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
                      {localRows.map((row) => (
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
                                    <p className="text-xs mt-2 pt-2 border-t">
                                      <strong>Tip:</strong> Hover over fields with errors and click the edit icon to fix them.
                                    </p>
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'division').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'division', row.data.division)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'district').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'district', row.data.district)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'upazila').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'upazila', row.data.upazila)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'union_name').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'union_name', row.data.union_name)}
                          </TableCell>
                          <TableCell className={`font-medium ${getFieldErrors(row, 'name').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {renderCell(row, 'name', row.data.name)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'brand').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'brand', row.data.brand)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'model').length > 0 ? 'bg-destructive/20' : ''}>
                            {renderCell(row, 'model', row.data.model)}
                          </TableCell>
                          <TableCell className={`text-xs ${getFieldErrors(row, 'date_of_installation').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {renderCell(row, 'date_of_installation', row.data.date_of_installation)}
                          </TableCell>
                          <TableCell className={`text-xs ${getFieldErrors(row, 'end_of_life').length > 0 ? 'bg-destructive/20' : ''}`}>
                            {renderCell(row, 'end_of_life', row.data.end_of_life)}
                          </TableCell>
                          <TableCell className={getFieldErrors(row, 'qty').length > 0 ? 'bg-destructive/20' : ''}>
                            {editingCell?.rowNumber === row.rowNumber && editingCell?.field === 'qty' ? (
                              <div className="flex items-center gap-1">
                                <Input
                                  type="number"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onKeyDown={handleKeyDown}
                                  className="h-7 w-20 text-xs"
                                  autoFocus
                                />
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 w-7 p-0"
                                  onClick={saveEdit}
                                >
                                  <Check className="h-3 w-3 text-green-600" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 w-7 p-0"
                                  onClick={cancelEditing}
                                >
                                  <X className="h-3 w-3 text-destructive" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 group">
                                <Badge variant={row.isValid ? "outline" : "destructive"} className="font-mono text-xs">
                                  {row.data.qty ?? 1}
                                </Badge>
                                {!row.isValid && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={() => startEditing(row.rowNumber, 'qty', row.data.qty)}
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                            )}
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
