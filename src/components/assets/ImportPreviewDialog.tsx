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
      
      console.log('[Import Debug] Initial validation:', {
        totalRows: rowResults.length,
        invalidRows: invalidCount,
        validRows: rowResults.length - invalidCount
      });
      
      if (invalidCount > 0) {
        // Automatically apply auto-fix on first load
        const fixedRows = autoFixRows(rowResults);
        
        // Count how many rows were actually fixed
        const fixedCount = fixedRows.reduce((count, fixedRow, idx) => {
          const originalRow = rowResults[idx];
          return !originalRow.isValid && fixedRow.isValid ? count + 1 : count;
        }, 0);
        
        const stillInvalid = fixedRows.filter(r => !r.isValid).length;
        
        console.log('[Import Debug] After auto-fix:', {
          fixedCount,
          stillInvalid,
          validCount: fixedRows.length - stillInvalid
        });
        
        setLocalRows(fixedRows);
        onRowsUpdate(fixedRows); // This updates parent's rowResults AND validAssets
        setHasAutoFixed(true);
        
        if (fixedCount > 0) {
          toast.success(`Auto-formatted ${fixedCount} row${fixedCount !== 1 ? 's' : ''}`, {
            description: "Whitespace, dates, and defaults were automatically corrected"
          });
        }
        
        if (stillInvalid > 0) {
          toast.warning(`${stillInvalid} row${stillInvalid !== 1 ? 's still have' : ' still has'} errors`, {
            description: "Review the errors below or use the auto-fix button"
          });
        }
      } else {
        setLocalRows(rowResults);
        onRowsUpdate(rowResults); // Ensure parent is in sync
        setHasAutoFixed(true);
      }
    } else {
      // Subsequent updates after auto-fix
      setLocalRows(rowResults);
    }
  }, [rowResults, hasAutoFixed]); // Removed onRowsUpdate from deps to prevent loops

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

  const handleConfirm = () => {
    if (validRows.length === 0) {
      toast.error("Cannot import: No valid rows", {
        description: "All rows have errors. Please fix them before importing."
      });
      return;
    }
    onConfirm();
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
            Review the data below before importing. {validRows.length > 0 && `${validRows.length} row${validRows.length !== 1 ? 's are' : ' is'} ready to import.`}
            {invalidRows.length > 0 && ` ${invalidRows.length} row${invalidRows.length !== 1 ? 's have' : ' has'} errors.`}
            <br />
            <strong className="text-foreground">Auto-corrections applied:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Trimmed whitespace from all fields</li>
              <li>Capitalized location names (Division, District, Upazila, Union)</li>
              <li>Standardized date formats to YYYY-MM-DD</li>
              <li>Set default values for missing required fields</li>
              <li>Converted ordinal numbers (1st, 2nd) to numeric values</li>
            </ul>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-grow">
          {missingColumns.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Missing columns: {missingColumns.join(', ')}
                 {columnSuggestions.length > 0 && (
                  <>
                    <br />
                    Possible matches:
                    <ul>
                      {columnSuggestions.map((suggestion) => (
                        <li key={suggestion.found}>
                          {suggestion.found} → {suggestion.suggested}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center justify-between py-2">
            <Button size="sm" variant="outline" onClick={handleAutoFix}>
              <Wand2 className="h-3 w-3 mr-2" />
              Auto-Fix All Errors
            </Button>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="sm" variant="secondary" onClick={() => downloadCorrectedTemplate(localRows)}>
                      <Download className="h-3 w-3 mr-2" />
                      Download Corrected
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Download a corrected Excel template with the data shown below.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button size="sm" variant="secondary" onClick={() => exportValidationErrors(localRows)}>
                      <XCircle className="h-3 w-3 mr-2" />
                      Export Errors
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Download a CSV file containing only the rows with errors and their error messages.
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          <ScrollArea className="rounded-md border h-[300px] sm:h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">Row</TableHead>
                  <TableHead className="text-left">Status</TableHead>
                  {rowResults[0]?.data && Object.keys(rowResults[0].data).map((key) => (
                    <TableHead key={key} className="text-left">{key}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {localRows.map((row) => (
                  <TableRow key={row.rowNumber} className={!row.isValid ? "bg-red-50 hover:bg-red-100" : ""}>
                    <TableCell className="font-medium">{row.rowNumber}</TableCell>
                    <TableCell>
                      {row.isValid ? (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            </TooltipTrigger>
                            <TooltipContent>Valid</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ) : (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <AlertCircle className="h-4 w-4 text-red-500" />
                            </TooltipTrigger>
                            <TooltipContent>
                              {row.errors.map((e) => (
                                <div key={e.field}>
                                  {e.field}: {e.message}
                                </div>
                              ))}
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </TableCell>
                    {row.data && Object.entries(row.data).map(([key, value]) => (
                      <TableCell key={key}>
                        {renderCell(row, key, value)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </div>

        <DialogFooter className="flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={validRows.length === 0}
          >
            Confirm & Import {validRows.length} Row{validRows.length !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
