import { useState } from "react";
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
import { mockAssets } from "@/data/mockAssets";

export default function Replacements() {
  const replacementAssets = mockAssets.filter(
    (asset) => asset.replacementTimes > 0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Replacement Management</h2>
          <p className="text-muted-foreground">Track and manage equipment replacements</p>
        </div>
        <Button>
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
                <TableCell>{asset.replacementBrand || "N/A"}</TableCell>
                <TableCell>{asset.replacementModel || "N/A"}</TableCell>
                <TableCell className="text-right">{asset.replacementQty || 0}</TableCell>
                <TableCell>
                  {asset.replacementDate
                    ? new Date(asset.replacementDate).toLocaleDateString()
                    : "N/A"}
                </TableCell>
                <TableCell>
                  <div className="max-w-xs truncate">
                    {asset.reasonsOfReplacement || "N/A"}
                  </div>
                </TableCell>
                <TableCell>{asset.verifiedBy || "N/A"}</TableCell>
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
            {replacementAssets.reduce((sum, asset) => sum + asset.replacementTimes, 0)}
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
    </div>
  );
}
