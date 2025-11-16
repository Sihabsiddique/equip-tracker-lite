import { useState } from "react";
import { Plus, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssetTable } from "@/components/assets/AssetTable";
import { AssetFilters } from "@/components/assets/AssetFilters";
import { AssetFormModal } from "@/components/assets/AssetFormModal";
import { EOLAlert } from "@/components/assets/EOLAlert";
import { mockAssets, Asset } from "@/data/mockAssets";
import { exportToCSV, exportToExcel } from "@/utils/exportUtils";
import { toast } from "sonner";

export default function Assets() {
  const [assets, setAssets] = useState(mockAssets);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("All");
  const [selectedDistrict, setSelectedDistrict] = useState("All");
  const [selectedUnion, setSelectedUnion] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit" | "view">("create");

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.popLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.district.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDivision = selectedDivision === "All" || asset.division === selectedDivision;
    const matchesDistrict = selectedDistrict === "All" || asset.district === selectedDistrict;
    const matchesUnion = selectedUnion === "All" || asset.union === selectedUnion;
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

  const handleDelete = (id: number) => {
    setAssets(assets.filter((a) => a.id !== id));
    toast.success("Asset deleted successfully");
  };

  const handleSave = (assetData: Partial<Asset>) => {
    if (modalMode === "create") {
      const newAsset: Asset = {
        ...assetData,
        id: Math.max(...assets.map((a) => a.id)) + 1,
        replacementTimes: 0,
      } as Asset;
      setAssets([...assets, newAsset]);
      toast.success("Asset added successfully");
    } else if (modalMode === "edit" && selectedAsset) {
      setAssets(assets.map((a) => (a.id === selectedAsset.id ? { ...a, ...assetData } : a)));
      toast.success("Asset updated successfully");
    }
  };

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
