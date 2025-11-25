import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle } from "lucide-react";

export interface FieldChange {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface AssetUpdate {
  assetName: string;
  location: string;
  changes: FieldChange[];
}

export interface ImportSummary {
  inserted: number;
  updated: number;
  failed: number;
  assetUpdates: AssetUpdate[];
}

interface ImportSummaryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: ImportSummary;
}

const fieldLabels: Record<string, string> = {
  brand: "Brand",
  model: "Model",
  type: "Type",
  status: "Status",
  qty: "Quantity",
  date_of_installation: "Installation Date",
  end_of_life: "End of Life",
  pop_location: "POP Location",
  upazila: "Upazila",
  core_input: "Core Input",
  description: "Description",
  remarks: "Remarks",
  union_nttn_person_name: "NTTN Person Name",
  union_nttn_contact_number: "NTTN Contact Number",
  replacement_brand: "Replacement Brand",
  replacement_model: "Replacement Model",
  replacement_qty: "Replacement Qty",
  replacement_date: "Replacement Date",
  replacement_description: "Replacement Description",
  replacement_times: "Replacement Times",
  reasons_of_replacement: "Reasons of Replacement",
  verified_by: "Verified By",
};

const formatValue = (value: any): string => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toString();
  return value;
};

export function ImportSummaryDialog({ open, onOpenChange, summary }: ImportSummaryDialogProps) {
  const totalProcessed = summary.inserted + summary.updated + summary.failed;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Import Summary</DialogTitle>
          <DialogDescription>
            Detailed results of your import operation
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-4 py-4">
          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
            <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
            <div>
              <div className="text-sm font-medium text-green-900 dark:text-green-100">
                {summary.inserted + summary.updated} Successful
              </div>
              <div className="text-xs text-green-600 dark:text-green-400">
                {summary.inserted} new, {summary.updated} updated
              </div>
            </div>
          </div>

          {summary.failed > 0 && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30">
              <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
              <div>
                <div className="text-sm font-medium text-red-900 dark:text-red-100">
                  {summary.failed} Failed
                </div>
                <div className="text-xs text-red-600 dark:text-red-400">
                  See error details
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
            <div className="text-2xl font-bold">{totalProcessed}</div>
            <div className="text-xs text-muted-foreground">Total Processed</div>
          </div>
        </div>

        {summary.assetUpdates.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-2">Updated Assets Details</h3>
            <ScrollArea className="h-[400px] border rounded-lg p-4">
              <div className="space-y-4">
                {summary.assetUpdates.map((update, idx) => (
                  <div key={idx} className="border-b pb-4 last:border-b-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-medium">{update.assetName}</div>
                        <div className="text-sm text-muted-foreground">{update.location}</div>
                      </div>
                      <Badge variant="secondary">{update.changes.length} changes</Badge>
                    </div>
                    
                    <div className="space-y-2 mt-3">
                      {update.changes.map((change, changeIdx) => (
                        <div key={changeIdx} className="grid grid-cols-[150px_1fr_1fr] gap-2 text-sm bg-muted/50 p-2 rounded">
                          <div className="font-medium text-muted-foreground">
                            {fieldLabels[change.field] || change.field}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-red-600 dark:text-red-400 line-through">
                              {formatValue(change.oldValue)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-green-600 dark:text-green-400 font-medium">
                              {formatValue(change.newValue)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
