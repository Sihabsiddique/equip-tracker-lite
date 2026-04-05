import { useState } from "react";
import { Asset } from "@/types/asset";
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
import { Eye, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { useUserRole } from "@/hooks/useUserRole";
import { Checkbox } from "@/components/ui/checkbox";

interface AssetTableProps {
  assets: Asset[];
  onView: (asset: Asset) => void;
  onEdit: (asset: Asset) => void;
  onDelete: (id: string) => void;
  onBulkDelete?: (ids: string[]) => void;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
}

const ITEMS_PER_PAGE = 10;

export function AssetTable({ 
  assets, 
  onView, 
  onEdit, 
  onDelete, 
  onBulkDelete,
  selectedIds = [],
  onSelectionChange 
}: AssetTableProps) {
  const { canDeleteAssets, canEditAssets } = useUserRole();
  const [currentPage, setCurrentPage] = useState(1);
  
  const totalPages = Math.ceil(assets.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentAssets = assets.slice(startIndex, endIndex);
  
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = currentAssets.map(asset => asset.id);
      onSelectionChange?.(allIds);
    } else {
      onSelectionChange?.([]);
    }
  };
  
  const handleSelectAsset = (assetId: string, checked: boolean) => {
    if (checked) {
      onSelectionChange?.([...selectedIds, assetId]);
    } else {
      onSelectionChange?.(selectedIds.filter(id => id !== assetId));
    }
  };
  
  const allCurrentSelected = currentAssets.length > 0 && currentAssets.every(asset => selectedIds.includes(asset.id));
  const someCurrentSelected = currentAssets.some(asset => selectedIds.includes(asset.id));

  const getStatusBadge = (status: Asset["status"]) => {
    const variants = {
      "Active": "default",
      "Replaced": "secondary",
      "Pending Replacement": "destructive"
    } as const;
    
    return (
      <Badge variant={variants[status]}>
        {status}
      </Badge>
    );
  };

  return (
    <div className="space-y-4">
      {canDeleteAssets && onBulkDelete && selectedIds.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
          <span className="text-sm font-medium">
            {selectedIds.length} asset{selectedIds.length !== 1 ? 's' : ''} selected
          </span>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => onBulkDelete(selectedIds)}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Selected
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onSelectionChange?.([])}
          >
            Clear Selection
          </Button>
        </div>
      )}
      
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              {canDeleteAssets && onBulkDelete && (
                <TableHead className="w-12">
                  <Checkbox
                    checked={allCurrentSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all assets on this page"
                    className={someCurrentSelected && !allCurrentSelected ? "data-[state=checked]:bg-primary/50" : ""}
                  />
                </TableHead>
              )}
              <TableHead className="w-12">SL</TableHead>
              <TableHead>Division</TableHead>
              <TableHead>District</TableHead>
              <TableHead>Upazila</TableHead>
              <TableHead>Union</TableHead>
              <TableHead>POP Location</TableHead>
              <TableHead>NTTN Person</TableHead>
              <TableHead>Contact Number</TableHead>
              <TableHead>Equipment</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead>Installation</TableHead>
              <TableHead>End of Life</TableHead>
              <TableHead className="text-center">Replacements</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentAssets.map((asset, index) => (
              <TableRow key={asset.id}>
                {canDeleteAssets && onBulkDelete && (
                  <TableCell>
                    <Checkbox
                      checked={selectedIds.includes(asset.id)}
                      onCheckedChange={(checked) => handleSelectAsset(asset.id, checked as boolean)}
                      aria-label={`Select ${asset.name}`}
                    />
                  </TableCell>
                )}
                <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                <TableCell>{asset.division}</TableCell>
                <TableCell>{asset.district}</TableCell>
                <TableCell>{asset.upazila}</TableCell>
                <TableCell>{asset.union_name}</TableCell>
                <TableCell>{asset.pop_location}</TableCell>
                <TableCell>{asset.union_nttn_person_name || '-'}</TableCell>
                <TableCell>{asset.union_nttn_contact_number || '-'}</TableCell>
                <TableCell className="font-medium">{asset.name}</TableCell>
                <TableCell>{asset.qty}</TableCell>
                <TableCell>
                  {asset.date_of_installation ? (() => {
                    try {
                      return new Date(asset.date_of_installation).toLocaleDateString();
                    } catch {
                      return asset.date_of_installation;
                    }
                  })() : 'N/A'}
                </TableCell>
                <TableCell>
                  {asset.end_of_life ? (() => {
                    try {
                      return new Date(asset.end_of_life).toLocaleDateString();
                    } catch {
                      return asset.end_of_life;
                    }
                  })() : 'N/A'}
                </TableCell>
                <TableCell className="text-center">{asset.replacement_times || 0}</TableCell>
                <TableCell>{getStatusBadge(asset.status)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onView(asset)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {canEditAssets && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onEdit(asset)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {canDeleteAssets && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(asset.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(endIndex, assets.length)} of {assets.length} entries
          </p>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className="w-8"
                >
                  {page}
                </Button>
              ))}
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
