import { useState, useEffect, useRef } from "react";
import { Plus, FileDown, Upload, FileSpreadsheet, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetTable } from "@/components/assets/AssetTable";
import { AssetFilters } from "@/components/assets/AssetFilters";
import { AssetFormModal } from "@/components/assets/AssetFormModal";
import { EOLAlert } from "@/components/assets/EOLAlert";
import { ImportPreviewDialog } from "@/components/assets/ImportPreviewDialog";
import { ImportSummaryDialog, ImportSummary, AssetUpdate, FieldChange } from "@/components/assets/ImportSummaryDialog";
import { exportToCSV, exportToExcel } from "@/utils/exportUtils";
import { importFromExcel, downloadTemplate, ImportRowResult } from "@/utils/importUtils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserRole } from "@/hooks/useUserRole";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { assetSchema } from "@/lib/validations";
import { Asset } from "@/types/asset";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  const [rowResults, setRowResults] = useState<ImportRowResult[]>([]);
  const [validAssets, setValidAssets] = useState<Partial<Asset>[]>([]);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [columnSuggestions, setColumnSuggestions] = useState<any[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [importTotal, setImportTotal] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [showImportSummary, setShowImportSummary] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary>({
    inserted: 0,
    updated: 0,
    failed: 0,
    assetUpdates: []
  });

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

  const handleBulkDeleteClick = () => {
    if (selectedAssetIds.length === 0) {
      toast.error("No assets selected");
      return;
    }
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
      
      // Clean up data - convert empty strings to null for optional fields only
      // Keep required fields (dates, location, equipment info) as-is from validation
      const cleanedData = {
        ...validatedData,
        // Optional fields only - set to null if empty
        description: validatedData.description || null,
        core_input: validatedData.core_input || null,
        remarks: validatedData.remarks || null,
        union_nttn_person_name: validatedData.union_nttn_person_name || null,
        union_nttn_contact_number: validatedData.union_nttn_contact_number || null,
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
          description: "Auto-fix will attempt to correct them automatically."
        });
      }
      
      setRowResults(result.rows);
      // Note: validAssets will be updated by onRowsUpdate after auto-fix runs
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

  // This function is called when rows are updated in the preview dialog (after auto-fix)
  const handleRowsUpdate = (updatedRows: ImportRowResult[]) => {
    console.log('[Import Debug] Rows updated, recalculating valid assets');
    setRowResults(updatedRows);
    
    // Extract valid assets from updated rows
    const newValidAssets = updatedRows
      .filter(row => row.isValid)
      .map(row => row.data);
    
    console.log('[Import Debug] Valid assets count:', newValidAssets.length);
    setValidAssets(newValidAssets);
  };

  const handleConfirmImport = async () => {
    console.log('[Import Debug] Starting import with:', {
      mode: importMode,
      totalValidAssets: validAssets.length,
      totalRowResults: rowResults.length,
      validCount: rowResults.filter(r => r.isValid).length,
      invalidCount: rowResults.filter(r => !r.isValid).length
    });

    if (validAssets.length === 0) {
      toast.error("No valid assets to import", {
        description: "All rows have validation errors. Please fix the errors or use auto-fix."
      });
      return;
    }
    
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
          console.error('[Import Debug] Insert error:', {
            error: insertError,
            message: insertError.message,
            hint: insertError.hint,
            details: insertError.details
          });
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
        // Track detailed changes
        const assetUpdates: AssetUpdate[] = [];
        
        // Process each valid asset individually for update/upsert
        for (let i = 0; i < validAssets.length; i++) {
          const asset = validAssets[i];
          
          // Update progress
          setImportProgress(i + 1);
          toast.loading(`Importing assets... (${i + 1}/${validAssets.length})`, { id: loadingToast });
          
          // Find existing asset based on unique fields - fetch full data for comparison
          const { data: existingAssets } = await supabase
            .from('assets')
            .select('*')
            .eq('division', asset.division!)
            .eq('district', asset.district!)
            .eq('upazila', asset.upazila!)
            .eq('union_name', asset.union_name!)
            .eq('name', asset.name!);

          if (existingAssets && existingAssets.length > 0) {
            // Asset exists - compare and track changes
            const existingAsset = existingAssets[0];
            const { id, created_by, created_at, ...updateData } = asset as any;
            
            // Track field changes
            const changes: FieldChange[] = [];
            const fieldsToCompare = Object.keys(updateData);
            
            fieldsToCompare.forEach(field => {
              const oldValue = existingAsset[field as keyof typeof existingAsset];
              const newValue = updateData[field];
              
              // Compare values (handle null/undefined equivalence)
              const oldNormalized = oldValue === null || oldValue === undefined ? null : oldValue;
              const newNormalized = newValue === null || newValue === undefined ? null : newValue;
              
              if (oldNormalized !== newNormalized && String(oldNormalized) !== String(newNormalized)) {
                changes.push({
                  field,
                  oldValue: oldNormalized,
                  newValue: newNormalized
                });
              }
            });
            
            // Only update if there are actual changes
            if (changes.length > 0) {
              const { error: updateError } = await supabase
                .from('assets')
                .update({
                  ...updateData,
                  replacement_date: asset.replacement_date || null,
                })
                .eq('id', existingAsset.id);

              if (updateError) {
                console.error('[Import Debug] Update error:', {
                  error: updateError,
                  message: updateError.message,
                  hint: (updateError as any).hint,
                  details: (updateError as any).details,
                });
                throw updateError;
              }

              assetUpdates.push({
                assetName: asset.name!,
                location: `${asset.division} > ${asset.district} > ${asset.upazila} > ${asset.union_name}`,
                changes
              });

              updateCount++;
              successCount++;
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

            if (insertError) {
              console.error('[Import Debug] Upsert-insert error:', {
                error: insertError,
                message: insertError.message,
                hint: (insertError as any).hint,
                details: (insertError as any).details,
              });
              throw insertError;
            }

            insertCount++;
            successCount++;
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
        
        // Set import summary data
        setImportSummary({
          inserted: insertCount,
          updated: updateCount,
          failed: 0,
          assetUpdates
        });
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
        // Show detailed summary for updates
        if (importMode === 'update' || importMode === 'upsert') {
          setShowImportSummary(true);
        }
      }
      fetchAssets();
    } catch (error: any) {
      toast.dismiss(loadingToast);
      console.error('[Import Debug] Import failed:', {
        error,
        message: error?.message,
        code: error?.code,
        details: error?.details
      });
      
      // Provide more specific error messages
      const errorMessage = error?.message || "Failed to import assets";
      const errorHint = error?.hint || error?.details || "Check console for details";
      
      toast.error("Import failed: " + errorMessage, {
        description: errorHint
      });
    } finally {
      setRowResults([]);
      setValidAssets([]);
      setIsImporting(false);
      setImportProgress(0);
      setImportTotal(0);
    }
  };

  const handleExportCSV = () => {
    exportToCSV(filteredAssets, 'assets');
    toast.success('Assets exported to CSV');
  };

  const handleExportExcel = () => {
    exportToExcel(filteredAssets, 'assets');
    toast.success('Assets exported to Excel');
  };

  const handleDownloadTemplate = () => {
    downloadTemplate();
    toast.success('Template downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assets</h1>
          <p className="text-muted-foreground">
            Manage and track all your assets
          </p>
        </div>
        <div className="flex gap-2">
          {(isAdmin || isOperator) && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Template
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={handleImportClick}
              >
                <Upload className="mr-2 h-4 w-4" />
                Import
              </Button>
            </>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
          >
            <FileDown className="mr-2 h-4 w-4" />
            Export Excel
          </Button>
          {(isAdmin || isOperator) && (
            <Button onClick={handleAddNew}>
              <Plus className="mr-2 h-4 w-4" />
              Add Asset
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

      {selectedAssetIds.length > 0 && isAdmin && (
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {selectedAssetIds.length} selected
            </Badge>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleBulkDeleteClick}
          >
            Delete Selected
          </Button>
        </div>
      )}

      {isImporting && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Importing assets...</span>
            <span>{importProgress} / {importTotal}</span>
          </div>
          <Progress value={(importProgress / importTotal) * 100} />
        </div>
      )}

      <AssetTable
        assets={filteredAssets}
        onView={handleView}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onBulkDelete={handleBulkDeleteClick}
        selectedIds={selectedAssetIds}
        onSelectionChange={setSelectedAssetIds}
      />

      <AssetFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        mode={modalMode}
        asset={selectedAsset}
        onSave={handleSave}
      />

      <ImportPreviewDialog
        open={showImportPreview}
        onOpenChange={setShowImportPreview}
        rowResults={rowResults}
        onConfirm={handleConfirmImport}
        importMode={importMode}
        onRowsUpdate={handleRowsUpdate}
        missingColumns={missingColumns}
        columnSuggestions={columnSuggestions}
      />

      <Dialog open={showImportModeDialog} onOpenChange={setShowImportModeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Import Mode</DialogTitle>
            <DialogDescription>
              Choose how you want to import the assets
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="insert"
                  checked={importMode === 'insert'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="h-4 w-4"
                />
                <div>
                  <div className="font-medium">Insert Only</div>
                  <div className="text-sm text-muted-foreground">
                    Add new assets only. Skip if asset already exists.
                  </div>
                </div>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="update"
                  checked={importMode === 'update'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="h-4 w-4"
                />
                <div>
                  <div className="font-medium">Update Only</div>
                  <div className="text-sm text-muted-foreground">
                    Update existing assets only. Skip if asset doesn't exist.
                  </div>
                </div>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  value="upsert"
                  checked={importMode === 'upsert'}
                  onChange={(e) => setImportMode(e.target.value as any)}
                  className="h-4 w-4"
                />
                <div>
                  <div className="font-medium">Insert or Update</div>
                  <div className="text-sm text-muted-foreground">
                    Add new assets or update existing ones.
                  </div>
                </div>
              </label>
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

      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Bulk Delete</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedAssetIds.length} asset{selectedAssetIds.length !== 1 ? 's' : ''}?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBulkDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Summary Dialog */}
      <ImportSummaryDialog
        open={showImportSummary}
        onOpenChange={setShowImportSummary}
        summary={importSummary}
      />
    </div>
  );
}
