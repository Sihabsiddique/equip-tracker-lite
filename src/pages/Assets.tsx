import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, FileDown, Upload, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AssetTable } from '@/components/assets/AssetTable';
import { AssetFilters } from '@/components/assets/AssetFilters';
import { AssetFormModal } from '@/components/assets/AssetFormModal';
import { EOLAlert } from '@/components/assets/EOLAlert';
import { ImportPreviewDialog } from '@/components/assets/ImportPreviewDialog';
import { ImportSummaryDialog, type AssetUpdate, type FieldChange, type ImportSummary } from '@/components/assets/ImportSummaryDialog';
import { exportToCSV, exportToExcel } from '@/utils/exportUtils';
import { downloadTemplate, importFromExcel, type ImportRowResult } from '@/utils/importUtils';
import { toast } from 'sonner';
import { useUserRole } from '@/hooks/useUserRole';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { assetSchema } from '@/lib/validations';
import { Asset } from '@/types/asset';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { createItem, deleteItem, deleteItems, listItems, updateItem } from '@/lib/inventoryApi';

const findMatchingAsset = (assets: Asset[], candidate: Partial<Asset>) =>
  assets.find(
    (asset) =>
      asset.division === candidate.division &&
      asset.district === candidate.district &&
      asset.upazila === candidate.upazila &&
      asset.union_name === candidate.union_name &&
      asset.name === candidate.name,
  );

export default function Assets() {
  const { canCreateAssets, canDeleteAssets } = useUserRole();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [selectedUnion, setSelectedUnion] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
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
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const [showImportSummary, setShowImportSummary] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary>({ inserted: 0, updated: 0, failed: 0, assetUpdates: [] });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchAssets = async () => {
    try {
      setAssets(await listItems());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load assets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const filteredAssets = useMemo(() => assets.filter((asset) => {
    const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase()) || asset.pop_location.toLowerCase().includes(searchQuery.toLowerCase()) || asset.district.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDivision = selectedDivision === 'All' || asset.division === selectedDivision;
    const matchesDistrict = selectedDistrict === 'All' || asset.district === selectedDistrict;
    const matchesUnion = selectedUnion === 'All' || asset.union_name === selectedUnion;
    const matchesType = selectedType === 'All' || asset.type === selectedType;
    return matchesSearch && matchesDivision && matchesDistrict && matchesUnion && matchesType;
  }), [assets, searchQuery, selectedDivision, selectedDistrict, selectedUnion, selectedType]);

  const handleSave = async (assetData: Partial<Asset>) => {
    const validation = assetSchema.safeParse(assetData);
    if (!validation.success) {
      const errors = validation.error.errors.map((error) => `${error.path.join('.')}: ${error.message}`).join('; ');
      toast.error('Validation failed', { description: errors });
      throw new Error('Validation failed');
    }

    const cleanedData = {
      ...validation.data,
      description: validation.data.description || null,
      core_input: validation.data.core_input || null,
      remarks: validation.data.remarks || null,
      union_nttn_person_name: validation.data.union_nttn_person_name || null,
      union_nttn_contact_number: validation.data.union_nttn_contact_number || null,
      replacement_brand: validation.data.replacement_brand || null,
      replacement_model: validation.data.replacement_model || null,
      replacement_description: validation.data.replacement_description || null,
      replacement_qty: validation.data.replacement_qty || null,
      replacement_date: validation.data.replacement_date || null,
      reasons_of_replacement: validation.data.reasons_of_replacement || null,
      verified_by: validation.data.verified_by || null,
      replacement_times: validation.data.replacement_times || 0,
    };

    try {
      if (modalMode === 'create') {
        await createItem(cleanedData);
        toast.success('Asset added successfully');
      } else if (modalMode === 'edit' && selectedAsset) {
        await updateItem(selectedAsset.id, cleanedData);
        toast.success('Asset updated successfully');
      }
      setModalOpen(false);
      await fetchAssets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save asset');
      throw error;
    }
  };

  const handleDelete = async (id: string) => {
    if (!canDeleteAssets) {
      toast.error('Only admins can delete assets');
      return;
    }
    try {
      await deleteItem(id);
      toast.success('Asset deleted successfully');
      await fetchAssets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete asset');
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (!selectedAssetIds.length) return;
    try {
      await deleteItems(selectedAssetIds);
      toast.success(`Successfully deleted ${selectedAssetIds.length} asset${selectedAssetIds.length !== 1 ? 's' : ''}`);
      setSelectedAssetIds([]);
      setShowBulkDeleteDialog(false);
      await fetchAssets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete assets');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const loadingToast = toast.loading('Processing file...');
    try {
      const result = await importFromExcel(file);
      toast.dismiss(loadingToast);
      if (!result.success || !result.rows) {
        toast.error('Import failed', { description: result.errors?.join('\n') || 'Unknown error' });
        return;
      }
      setRowResults(result.rows);
      setValidAssets(result.data || []);
      setMissingColumns(result.missingColumns || []);
      setColumnSuggestions(result.columnSuggestions || []);
      setShowImportPreview(true);
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error(error instanceof Error ? error.message : 'Failed to process file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!validAssets.length) {
      toast.error('No valid assets to import');
      return;
    }

    setShowImportPreview(false);
    setIsImporting(true);
    setImportProgress(0);
    setImportTotal(validAssets.length);

    try {
      let inserted = 0;
      let updated = 0;
      const assetUpdates: AssetUpdate[] = [];
      const existingAssets = importMode === 'insert' ? assets : await listItems();

      for (let index = 0; index < validAssets.length; index += 1) {
        const asset = validAssets[index];
        setImportProgress(index + 1);
        const existing = findMatchingAsset(existingAssets, asset);

        if (!existing) {
          if (importMode !== 'update') {
            await createItem({ ...asset, replacement_times: asset.replacement_times || 0 });
            inserted += 1;
          }
          continue;
        }

        if (importMode === 'insert') {
          continue;
        }

        const changes: FieldChange[] = Object.entries(asset).reduce<FieldChange[]>((acc, [field, newValue]) => {
          const oldValue = existing[field as keyof Asset];
          if (String(oldValue ?? '') !== String(newValue ?? '')) {
            acc.push({ field, oldValue: oldValue ?? null, newValue: newValue ?? null });
          }
          return acc;
        }, []);

        if (changes.length) {
          await updateItem(existing.id, { ...existing, ...asset });
          updated += 1;
          assetUpdates.push({
            assetName: asset.name || existing.name,
            location: `${asset.division || existing.division} > ${asset.district || existing.district} > ${asset.upazila || existing.upazila} > ${asset.union_name || existing.union_name}`,
            changes,
          });
        }
      }

      setImportSummary({ inserted, updated, failed: 0, assetUpdates });
      if (updated > 0 || importMode !== 'insert') {
        setShowImportSummary(true);
      }
      toast.success(importMode === 'insert' ? `Successfully imported ${inserted} assets` : `Import complete: ${inserted} inserted, ${updated} updated`);
      await fetchAssets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to import assets');
    } finally {
      setIsImporting(false);
      setImportProgress(0);
      setImportTotal(0);
      setRowResults([]);
      setValidAssets([]);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><p className="text-muted-foreground">Loading assets...</p></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assets</h1>
          <p className="text-muted-foreground">Manage and track all your assets</p>
        </div>
        <div className="flex gap-2">
          {canCreateAssets && (
            <>
              <Button variant="outline" size="sm" onClick={downloadTemplate}><FileSpreadsheet className="mr-2 h-4 w-4" />Template</Button>
              <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFileChange} className="hidden" />
              <Button variant="outline" size="sm" onClick={() => setShowImportModeDialog(true)}><Upload className="mr-2 h-4 w-4" />Import</Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={() => exportToCSV(filteredAssets, 'assets.csv')}><FileDown className="mr-2 h-4 w-4" />Export CSV</Button>
          <Button variant="outline" size="sm" onClick={() => exportToExcel(filteredAssets, 'assets.xlsx')}><FileDown className="mr-2 h-4 w-4" />Export Excel</Button>
          {canCreateAssets && <Button onClick={() => { setSelectedAsset(null); setModalMode('create'); setModalOpen(true); }}><Plus className="mr-2 h-4 w-4" />Add Asset</Button>}
        </div>
      </div>

      <EOLAlert assets={assets} />
      <AssetFilters searchQuery={searchQuery} onSearchChange={setSearchQuery} selectedDivision={selectedDivision} onDivisionChange={setSelectedDivision} selectedDistrict={selectedDistrict} onDistrictChange={setSelectedDistrict} selectedUnion={selectedUnion} onUnionChange={setSelectedUnion} selectedType={selectedType} onTypeChange={setSelectedType} />

      {selectedAssetIds.length > 0 && canDeleteAssets && (
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg"><Badge variant="secondary">{selectedAssetIds.length} selected</Badge><Button variant="destructive" size="sm" onClick={() => setShowBulkDeleteDialog(true)}>Delete Selected</Button></div>
      )}

      {isImporting && <div className="space-y-2"><div className="flex items-center justify-between text-sm"><span>Importing assets...</span><span>{importProgress} / {importTotal}</span></div><Progress value={importTotal ? (importProgress / importTotal) * 100 : 0} /></div>}

      <AssetTable assets={filteredAssets} onView={(asset) => { setSelectedAsset(asset); setModalMode('view'); setModalOpen(true); }} onEdit={(asset) => { setSelectedAsset(asset); setModalMode('edit'); setModalOpen(true); }} onDelete={handleDelete} onBulkDelete={() => setShowBulkDeleteDialog(true)} selectedIds={selectedAssetIds} onSelectionChange={setSelectedAssetIds} />

      <AssetFormModal open={modalOpen} onOpenChange={setModalOpen} mode={modalMode} asset={selectedAsset} onSave={handleSave} />
      <ImportPreviewDialog open={showImportPreview} onOpenChange={setShowImportPreview} rowResults={rowResults} onConfirm={handleConfirmImport} importMode={importMode} onRowsUpdate={(rows) => { setRowResults(rows); setValidAssets(rows.filter((row) => row.isValid).map((row) => row.data)); }} missingColumns={missingColumns} columnSuggestions={columnSuggestions} />
      <ImportSummaryDialog open={showImportSummary} onOpenChange={setShowImportSummary} summary={importSummary} />

      <Dialog open={showImportModeDialog} onOpenChange={setShowImportModeDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Select Import Mode</DialogTitle><DialogDescription>Choose how you want to import the assets</DialogDescription></DialogHeader>
          <div className="space-y-4">
            {(['insert', 'update', 'upsert'] as const).map((mode) => <label key={mode} className="flex items-center space-x-2 cursor-pointer"><input type="radio" name="importMode" value={mode} checked={importMode === mode} onChange={(e) => setImportMode(e.target.value as typeof importMode)} className="h-4 w-4" /><div><div className="font-medium">{mode === 'insert' ? 'Insert Only' : mode === 'update' ? 'Update Only' : 'Insert or Update'}</div><div className="text-sm text-muted-foreground">{mode === 'insert' ? 'Add new assets only. Skip if asset already exists.' : mode === 'update' ? 'Update existing assets only. Skip if asset does not exist.' : 'Add new assets or update existing ones.'}</div></div></label>)}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShowImportModeDialog(false)}>Cancel</Button><Button onClick={() => { setShowImportModeDialog(false); fileInputRef.current?.click(); }}>Continue</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBulkDeleteDialog} onOpenChange={setShowBulkDeleteDialog}>
        <DialogContent><DialogHeader><DialogTitle>Confirm Bulk Delete</DialogTitle><DialogDescription>Are you sure you want to delete {selectedAssetIds.length} asset{selectedAssetIds.length !== 1 ? 's' : ''}? This action cannot be undone.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setShowBulkDeleteDialog(false)}>Cancel</Button><Button variant="destructive" onClick={handleBulkDeleteConfirm}>Delete</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  );
}
