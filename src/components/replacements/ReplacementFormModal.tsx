import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { Asset } from "@/types/asset";
import { toast } from "sonner";

interface ReplacementFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReplacementFormModal({
  isOpen,
  onClose,
  onSuccess,
}: ReplacementFormModalProps) {
  const [activeAssets, setActiveAssets] = useState<Asset[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingAssets, setFetchingAssets] = useState(false);
  const [formData, setFormData] = useState({
    replacement_brand: "",
    replacement_model: "",
    replacement_description: "",
    replacement_qty: 1,
    replacement_date: new Date().toISOString().split("T")[0],
    reasons_of_replacement: "",
    verified_by: "",
  });

  useEffect(() => {
    if (isOpen) {
      fetchActiveAssets();
    }
  }, [isOpen]);

  const fetchActiveAssets = async () => {
    setFetchingAssets(true);
    try {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .eq("status", "Active")
        .order("name");

      if (error) throw error;
      setActiveAssets(data || []);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error fetching active assets:", error);
      }
      toast.error("Failed to load active assets");
    } finally {
      setFetchingAssets(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId) {
      toast.error("Please select an asset");
      return;
    }

    setLoading(true);
    try {
      const selectedAsset = activeAssets.find((a) => a.id === selectedAssetId);
      
      const { error } = await supabase
        .from("assets")
        .update({
          ...formData,
          status: "Replaced",
          replacement_times: (selectedAsset?.replacement_times || 0) + 1,
        })
        .eq("id", selectedAssetId);

      if (error) throw error;

      toast.success("Replacement recorded successfully");
      onSuccess();
      handleClose();
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error recording replacement:", error);
      }
      toast.error("Failed to record replacement");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedAssetId("");
    setFormData({
      replacement_brand: "",
      replacement_model: "",
      replacement_description: "",
      replacement_qty: 1,
      replacement_date: new Date().toISOString().split("T")[0],
      reasons_of_replacement: "",
      verified_by: "",
    });
    onClose();
  };

  const selectedAsset = activeAssets.find((a) => a.id === selectedAssetId);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Record Replacement</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="asset">Select Asset to Replace *</Label>
              {fetchingAssets ? (
                <span className="text-sm text-muted-foreground">Loading assets...</span>
              ) : (
                <span className="text-sm text-muted-foreground">
                  {activeAssets.length} active {activeAssets.length === 1 ? 'asset' : 'assets'}
                </span>
              )}
            </div>
            <Select value={selectedAssetId} onValueChange={setSelectedAssetId} disabled={fetchingAssets}>
              <SelectTrigger>
                <SelectValue placeholder={fetchingAssets ? "Loading..." : "Choose an active asset"} />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {activeAssets.map((asset) => (
                  <SelectItem key={asset.id} value={asset.id}>
                    {asset.name} - {asset.brand} {asset.model} ({asset.division})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedAsset && (
            <div className="p-4 rounded-lg bg-muted space-y-1">
              <p className="text-sm">
                <span className="font-medium">Original Brand:</span> {selectedAsset.brand}
              </p>
              <p className="text-sm">
                <span className="font-medium">Original Model:</span> {selectedAsset.model}
              </p>
              <p className="text-sm">
                <span className="font-medium">Location:</span> {selectedAsset.division}, {selectedAsset.district}
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="replacement_brand">Replacement Brand *</Label>
              <Input
                id="replacement_brand"
                value={formData.replacement_brand}
                onChange={(e) =>
                  setFormData({ ...formData, replacement_brand: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="replacement_model">Replacement Model *</Label>
              <Input
                id="replacement_model"
                value={formData.replacement_model}
                onChange={(e) =>
                  setFormData({ ...formData, replacement_model: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="replacement_description">Replacement Description</Label>
            <Input
              id="replacement_description"
              value={formData.replacement_description}
              onChange={(e) =>
                setFormData({ ...formData, replacement_description: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="replacement_qty">Replacement Quantity *</Label>
              <Input
                id="replacement_qty"
                type="number"
                min="1"
                value={formData.replacement_qty}
                onChange={(e) =>
                  setFormData({ ...formData, replacement_qty: parseInt(e.target.value) })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="replacement_date">Replacement Date *</Label>
              <Input
                id="replacement_date"
                type="date"
                value={formData.replacement_date}
                onChange={(e) =>
                  setFormData({ ...formData, replacement_date: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reasons_of_replacement">Reason for Replacement *</Label>
            <Textarea
              id="reasons_of_replacement"
              value={formData.reasons_of_replacement}
              onChange={(e) =>
                setFormData({ ...formData, reasons_of_replacement: e.target.value })
              }
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="verified_by">Verified By</Label>
            <Input
              id="verified_by"
              value={formData.verified_by}
              onChange={(e) =>
                setFormData({ ...formData, verified_by: e.target.value })
              }
              placeholder="Name of person verifying the replacement"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Recording..." : "Record Replacement"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
