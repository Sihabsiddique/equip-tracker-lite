import { useState, useEffect, useRef } from "react";
import { Plus, FileDown, Upload, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetTable } from "@/components/assets/AssetTable";
import { AssetFilters } from "@/components/assets/AssetFilters";
import { AssetFormModal } from "@/components/assets/AssetFormModal";
import { EOLAlert } from "@/components/assets/EOLAlert";
import { exportToCSV, exportToExcel } from "@/utils/exportUtils";
import { importFromExcel, downloadTemplate } from "@/utils/importUtils";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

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
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      console.error('Error fetching assets:', error);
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

  const handleSave = async (assetData: Partial<Asset>) => {
    try {
      if (modalMode === "create") {
        const { error } = await supabase
          .from('assets')
          .insert([{
            ...assetData as any,
            created_by: user?.id,
            replacement_times: 0,
          }]);

        if (error) throw error;
        toast.success("Asset added successfully");
      } else if (modalMode === "edit" && selectedAsset) {
        const { error } = await supabase
          .from('assets')
          .update(assetData)
          .eq('id', selectedAsset.id);

        if (error) throw error;
        toast.success("Asset updated successfully");
      }

      fetchAssets();
    } catch (error) {
      console.error('Error saving asset:', error);
      toast.error("Failed to save asset");
      throw error;
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const loadingToast = toast.loading("Importing assets...");

    try {
      const result = await importFromExcel(file);

      if (!result.success || !result.data) {
        toast.dismiss(loadingToast);
        toast.error("Import failed", {
          description: result.errors?.join('\n') || "Unknown error",
        });
        return;
      }

      // Bulk insert assets
      const { error } = await supabase
        .from('assets')
        .insert(
          result.data.map((asset) => ({
            ...asset as any,
            created_by: user?.id,
            replacement_times: asset.replacement_times || 0,
          }))
        );

      if (error) throw error;

      toast.dismiss(loadingToast);
      toast.success(`Successfully imported ${result.data.length} assets`);
      fetchAssets();
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('Error importing assets:', error);
      toast.error("Failed to import assets");
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Loading assets...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Asset Management</h2>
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
          <Button 
            variant="outline" 
            onClick={handleImportClick}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import Excel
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
          <Button onClick={handleAddNew}>
            <Plus className="h-4 w-4 mr-2" />
            Add New Asset
          </Button>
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
      />

      <AssetFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        asset={selectedAsset}
        onSave={handleSave}
        mode={modalMode}
      />
    </div>
  );
}
