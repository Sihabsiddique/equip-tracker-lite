import { useState, useEffect, useRef } from "react";
import { Plus, FileDown, Upload, FileSpreadsheet, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetTable } from "@/components/assets/AssetTable";
import { AssetFilters } from "@/components/assets/AssetFilters";
import { AssetFormModal } from "@/components/assets/AssetFormModal";
import { EOLAlert } from "@/components/assets/EOLAlert";
import { ImportPreviewDialog } from "@/components/assets/ImportPreviewDialog";
import { exportToCSV, exportToExcel } from "@/utils/exportUtils";
import { importFromExcel, downloadTemplate } from "@/utils/importUtils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { assetSchema } from "@/lib/validations";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Asset {
  id: string;
  division: string;
  district: string;
  upazila: string;
  union_name: string;
  pop_location: string;
  name: string;
  brand: string;
  model: string;
  description?: string | null;
  core_input?: string | null;
  qty: number;
  date_of_installation: string;
  end_of_life: string;
  type: string;
  status: string;
  remarks?: string | null;
  replacement_brand?: string | null;
  replacement_model?: string | null;
  replacement_description?: string | null;
  replacement_qty?: number | null;
  replacement_date?: string | null;
  reasons_of_replacement?: string | null;
  verified_by?: string | null;
  replacement_times?: number | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export default function Assets() {
  const { user } = useAuth();
  const { role, isAdmin, isVerifier, isOperator } = useUserRole();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("All");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedUnion, setSelectedUnion] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create");
  const [importMode, setImportMode] = useState<'insert' | 'update' | 'upsert'>('insert');
  const [showImportModeDialog, setShowImportModeDialog] = useState(false);
  const [showImportPreview, setShowImportPreview] = useState(false);
  const [rowResults, setRowResults] = useState<any[]>([]);
  const [validAssets, setValidAssets] = useState<Partial<Asset>[]>([]);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [columnSuggestions, setColumnSuggestions] = useState<any[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [importTotal, setImportTotal] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  useEffect(() => {
    fetchAssets();

    // Set up real-time subscription
    const channel = supabase
      .channel('assets-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'assets'
        },
        () => {
          fetchAssets();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAssets(data || []);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching assets:', error);
      }
      toast.error('Failed to load assets');
    } finally {
      setLoading(false);
    }
  };

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.pop_location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.district.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDivision = selectedDivision === "All" || asset.division === selectedDivision;
    const matchesDistrict = selectedDistrict === "All" || asset.district === selectedDistrict;
    const matchesUnion = selectedUnion === "All" || asset.union_name === selectedUnion;
    const matchesType = selectedType === "All" || asset.type === selectedType;

    return matchesSearch && matchesDivision && matchesDistrict && matchesUnion && matchesType;
  });

  const handleAddNew = () => {
    setSelectedAsset(null);
    setModalMode("create");
    setModalOpen(true);
  };

  const handleView = (asset: Asset) => {
    setSelectedAsset(asset);
    setModalMode("view");
    setModalOpen(true);
  };

  const handleEdit = (asset: Asset) => {
    setSelectedAsset(asset);
    setModalMode("edit");
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!isAdmin) {
      toast.error("Only admins can delete assets");
      return;
    }
    
    try {
      const { error } = await supabase
        .from('assets')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success("Asset deleted successfully");
      fetchAssets();
    } catch (error) {
      console.error('Error deleting asset:', error);
      toast.error("Failed to delete asset");
    }
  };

  const handleBulkDeleteClick = (ids: string[]) => {
    setShowBulkDeleteDialog(true);
  };

  const handleBulkDeleteConfirm = async () => {
    if (!isAdmin) {
      toast.error("Only admins can delete assets");
      return;
    }
    
    const loadingToast = toast.loading(`Deleting ${selectedAssetIds.length} assets...`);
    
    try {
      const { error } = await supabase
        .from('assets')
        .delete()
        .in('id', selectedAssetIds);

      if (error) throw error;

      // Log bulk deletion operation
      await supabase.rpc('log_bulk_operation', {
        p_action_type: 'bulk_delete',
        p_table_name: 'assets',
        p_count: selectedAssetIds.length,
        p_metadata: { deleted_ids: selectedAssetIds }
      });

      toast.dismiss(loadingToast);
      toast.success(`Successfully deleted ${selectedAssetIds.length} asset${selectedAssetIds.length !== 1 ? 's' : ''}`);
      setSelectedAssetIds([]);
      setShowBulkDeleteDialog(false);
      fetchAssets();
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('Error deleting assets:', error);
      toast.error("Failed to delete assets");
    }
  };

  const handleSave = async (assetData: Partial<Asset>) => {
    try {
      // Validate data using zod schema
      const validation = assetSchema.safeParse(assetData);
      
      if (!validation.success) {
        const errors = validation.error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('; ');
        toast.error('Validation failed', {
          description: errors,
        });
        throw new Error('Validation failed');
      }

      // Use validated data
      const validatedData = validation.data;
      
      // Clean up data - convert empty strings to null for optional fields
      const cleanedData = {
        ...validatedData,
        date_of_installation: validatedData.date_of_installation || null,
        end_of_life: validatedData.end_of_life || null,
        description: validatedData.description || null,
        core_input: validatedData.core_input || null,
        remarks: validatedData.remarks || null,
        replacement_brand: validatedData.replacement_brand || null,
        replacement_model: validatedData.replacement_model || null,
        replacement_description: validatedData.replacement_description || null,
        replacement_qty: validatedData.replacement_qty || null,
        replacement_date: validatedData.replacement_date || null,
        reasons_of_replacement: validatedData.reasons_of_replacement || null,
        verified_by: validatedData.verified_by || null,
      };

      if (modalMode === "create") {
        const { data, error } = await supabase
          .from('assets')
          .insert([{
            ...cleanedData as any,
            created_by: user?.id,
            replacement_times: 0,
          }])
          .select();

        if (error) throw error;
        toast.success("Asset added successfully");
      } else if (modalMode === "edit" && selectedAsset) {
        const { data, error } = await supabase
          .from('assets')
          .update(cleanedData)
          .eq('id', selectedAsset.id)
          .select();

        if (error) throw error;
        toast.success("Asset updated successfully");
      }

      setModalOpen(false);
      fetchAssets();
    } catch (error: any) {
      if (error?.message !== 'Validation failed') {
        if (import.meta.env.DEV) {
          console.error('Error saving asset:', error);
        }
        const errorMessage = error?.message || "Failed to save asset";
        toast.error(errorMessage);
      }
      throw error;
    }
  };

  const handleImportClick = () => {
    setShowImportModeDialog(true);
  };

  const handleImportModeConfirm = () => {
    setShowImportModeDialog(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const loadingToast = toast.loading("Processing file...");

    try {
      const result = await importFromExcel(file);

      if (!result.success || !result.rows) {
        toast.dismiss(loadingToast);
        toast.error("Import failed", {
          description: result.errors?.join('\n') || "Unknown error",
        });
        return;
      }

      // Show preview dialog with validation results
      toast.dismiss(loadingToast);
      
      if (result.invalidCount && result.invalidCount > 0) {
        toast.warning(`Found ${result.invalidCount} row${result.invalidCount !== 1 ? 's' : ''} with validation errors`, {
          description: "Please review the errors in the preview dialog."
        });
      }
      
      setRowResults(result.rows);
      setValidAssets(result.data || []);
      setMissingColumns(result.missingColumns || []);
      setColumnSuggestions(result.columnSuggestions || []);
      setShowImportPreview(true);
    } catch (error) {
      toast.dismiss(loadingToast);
      if (import.meta.env.DEV) {
        console.error('Error processing file:', error);
      }
      toast.error("Failed to process file");
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    setShowImportPreview(false);
    setIsImporting(true);
    setImportProgress(0);
    setImportTotal(validAssets.length);
    const loadingToast = toast.loading("Importing assets... (0/" + validAssets.length + ")");

    try {
      let successCount = 0;
      let updateCount = 0;
      let insertCount = 0;

      if (importMode === 'insert') {
        // Insert all valid assets into the database
        const { data: insertedAssets, error: insertError } = await supabase
          .from('assets')
          .insert(
            validAssets.map((asset) => ({
              ...asset as any,
              created_by: user?.id,
              replacement_times: asset.replacement_times || 0,
              replacement_date: asset.replacement_date || null,
            }))
          )
          .select();

        if (insertError) {
          if (import.meta.env.DEV) {
            console.error('Import insert error:', insertError);
          }
          throw insertError;
        }

        successCount = insertedAssets?.length || 0;
        insertCount = successCount;
        
        // Log bulk insert operation
        if (successCount > 0) {
          await supabase.rpc('log_bulk_operation', {
            p_action_type: 'bulk_import_insert',
            p_table_name: 'assets',
            p_count: successCount,
            p_metadata: { mode: 'insert' }
          });
        }
      } else if (importMode === 'update' || importMode === 'upsert') {
        // Process each valid asset individually for update/upsert
        for (let i = 0; i < validAssets.length; i++) {
          const asset = validAssets[i];
          
          // Update progress
          setImportProgress(i + 1);
          toast.loading(`Importing assets... (${i + 1}/${validAssets.length})`, { id: loadingToast });
          
          // Find existing asset based on unique fields
          const { data: existingAssets } = await supabase
            .from('assets')
            .select('id')
            .eq('division', asset.division!)
            .eq('district', asset.district!)
            .eq('upazila', asset.upazila!)
            .eq('union_name', asset.union_name!)
            .eq('name', asset.name!);

          if (existingAssets && existingAssets.length > 0) {
            // Asset exists - update it
            const { error: updateError } = await supabase
              .from('assets')
              .update({
                ...asset as any,
                id: undefined, // Remove id from update
                created_by: undefined, // Don't update created_by
                created_at: undefined, // Don't update created_at
                replacement_date: asset.replacement_date || null,
              })
              .eq('id', existingAssets[0].id);

            if (!updateError) {
              updateCount++;
              successCount++;
            } else {
              if (import.meta.env.DEV) {
                console.error('Import update error:', updateError);
              }
            }
          } else if (importMode === 'upsert') {
            // Asset doesn't exist and mode is upsert - insert it
            const { error: insertError } = await supabase
              .from('assets')
              .insert({
                ...asset as any,
                created_by: user?.id,
                replacement_times: asset.replacement_times || 0,
                replacement_date: asset.replacement_date || null,
              });

            if (!insertError) {
              insertCount++;
              successCount++;
            } else {
              if (import.meta.env.DEV) {
                console.error('Import upsert error:', insertError);
              }
            }
          }
        }
        
        // Log bulk update/upsert operation
        if (successCount > 0) {
          await supabase.rpc('log_bulk_operation', {
            p_action_type: importMode === 'update' ? 'bulk_import_update' : 'bulk_import_upsert',
            p_table_name: 'assets',
            p_count: successCount,
            p_metadata: { 
              mode: importMode,
              inserted: insertCount,
              updated: updateCount
            }
          });
        }
      }

      toast.dismiss(loadingToast);
      
      const message = importMode === 'insert' 
        ? `Successfully imported ${insertCount} assets`
        : importMode === 'update'
        ? `Successfully updated ${updateCount} assets`
        : `Successfully imported ${insertCount} new and updated ${updateCount} existing assets`;

      if (successCount === 0) {
        toast.warning("No assets were imported. Please check your file format and ensure all required fields are filled.");
      } else {
        toast.success(message);
      }
      fetchAssets();
    } catch (error) {
      toast.dismiss(loadingToast);
      if (import.meta.env.DEV) {
        console.error('Error importing assets:', error);
      }
      toast.error("Failed to import assets");
    } finally {
      setRowResults([]);
      setValidAssets([]);
      setIsImporting(false);
      setImportProgress(0);
      setImportTotal(0);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading assets...</p>
      </div>
    );
  }

  if (!isOperator) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">You don't have permission to access this page.</p>
          <p className="text-sm text-muted-foreground">Please contact an administrator to assign you a role.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold text-foreground">Asset Management</h2>
            {role && (
              <Badge variant={role === 'admin' ? 'destructive' : role === 'verifier' ? 'default' : 'secondary'}>
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">Manage your equipment inventory</p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => {
              downloadTemplate();
              toast.success("Template downloaded");
            }}
          >
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Download Template
          </Button>
          {isOperator && (
            <Button 
              variant="outline" 
              onClick={handleImportClick}
            >
              <Upload className="h-4 w-4 mr-2" />
              Import Excel
            </Button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button 
            variant="outline" 
            onClick={() => {
              exportToCSV(filteredAssets);
              toast.success("CSV exported successfully");
            }}
          >
            <FileDown className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              exportToExcel(filteredAssets);
              toast.success("Excel exported successfully");
            }}
          >
            <FileDown className="h-4 w-4 mr-2" />
            Export Excel
          </Button>
          {isOperator && (
            <Button onClick={handleAddNew}>
              <Plus className="h-4 w-4 mr-2" />
              Add New Asset
            </Button>
          )}
        </div>
      </div>

      <EOLAlert assets={assets} />

      <AssetFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedDivision={selectedDivision}
        onDivisionChange={setSelectedDivision}
        selectedDistrict={selectedDistrict}
        onDistrictChange={setSelectedDistrict}
        selectedUnion={selectedUnion}
        onUnionChange={setSelectedUnion}
        selectedType={selectedType}
        onTypeChange={setSelectedType}
      />

      <AssetTable
        assets={filteredAssets}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onBulkDelete={isAdmin ? handleBulkDeleteClick : undefined}
        selectedIds={selectedAssetIds}
        onSelectionChange={setSelectedAssetIds}
      />

      <AssetFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        asset={selectedAsset}
        onSave={handleSave}
        mode={modalMode}
      />

      {/* Import Mode Dialog */}
      <Dialog open={showImportModeDialog} onOpenChange={setShowImportModeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Import Mode</DialogTitle>
            <DialogDescription>
              Choose how you want to handle the imported data
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-3">
              <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-accent transition-colors">
                <input
                  type="radio"
                  name="importMode"
                  value="insert"
                  checked={importMode === 'insert'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="w-4 h-4 mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium">Insert Only</div>
                  <div className="text-sm text-muted-foreground">
                    Add all records as new assets (may fail on duplicates)
                  </div>
                </div>
              </label>
              
              <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-accent transition-colors">
                <input
                  type="radio"
                  name="importMode"
                  value="update"
                  checked={importMode === 'update'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="w-4 h-4 mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium">Update Only</div>
                  <div className="text-sm text-muted-foreground">
                    Update existing assets only (skip new records)
                  </div>
                </div>
              </label>
              
              <label className="flex items-start space-x-3 cursor-pointer p-3 rounded-lg border hover:bg-accent transition-colors">
                <input
                  type="radio"
                  name="importMode"
                  value="upsert"
                  checked={importMode === 'upsert'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="w-4 h-4 mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium">Insert & Update (Recommended)</div>
                  <div className="text-sm text-muted-foreground">
                    Update existing assets and insert new ones
                  </div>
                </div>
              </label>
            </div>
            
            <div className="text-xs text-muted-foreground p-3 bg-muted rounded-md">
              <strong>Note:</strong> Assets are matched by Division, District, Upazila, Union, and Equipment Name
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportModeDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleImportModeConfirm}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Preview Dialog */}
      <ImportPreviewDialog
        open={showImportPreview}
        onOpenChange={(open) => {
          setShowImportPreview(open);
          if (!open) {
            setRowResults([]);
            setValidAssets([]);
            setMissingColumns([]);
            setColumnSuggestions([]);
          }
        }}
        rowResults={rowResults}
        onConfirm={handleConfirmImport}
        importMode={importMode}
        missingColumns={missingColumns}
        columnSuggestions={columnSuggestions}
        onRowsUpdate={(updatedRows) => {
          setRowResults(updatedRows);
          // Update valid assets list
          const validUpdatedAssets = updatedRows
            .filter(r => r.isValid)
            .map(r => r.data);
          setValidAssets(validUpdatedAssets);
        }}
      />

      {/* Import Progress Dialog */}
      <Dialog open={isImporting} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Importing Assets</DialogTitle>
            <DialogDescription>
              Please wait while we import your assets. Do not close this window.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{importProgress} / {importTotal}</span>
              </div>
              <Progress value={(importProgress / importTotal) * 100} />
            </div>
            <p className="text-sm text-center text-muted-foreground">
              {importProgress === importTotal && importTotal > 0
                ? "Finalizing import..."
                : `Processing asset ${importProgress} of ${importTotal}...`}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirmation Dialog */}
      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <DialogTitle>Confirm Bulk Deletion</DialogTitle>
            </div>
            <DialogDescription>
              You are about to permanently delete {selectedAssetIds.length} asset{selectedAssetIds.length !== 1 ? 's' : ''}. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="font-semibold text-sm mb-2">Assets to be deleted:</p>
              <ScrollArea className="h-[200px] pr-4">
                <div className="space-y-2">
                  {assets
                    .filter(asset => selectedAssetIds.includes(asset.id))
                    .map((asset, index) => (
                      <div key={asset.id} className="flex items-start gap-3 p-2 bg-background rounded border text-sm">
                        <span className="font-mono text-muted-foreground w-8">{index + 1}.</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{asset.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {asset.division} → {asset.district} → {asset.upazila} → {asset.union_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {asset.brand} {asset.model} • Qty: {asset.qty}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              </ScrollArea>
            </div>

            <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm text-amber-900 dark:text-amber-100">
                <strong>Warning:</strong> This will permanently remove these assets from the database. All associated data will be lost.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBulkDeleteConfirm}>
              Delete {selectedAssetIds.length} Asset{selectedAssetIds.length !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
