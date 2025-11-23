import { useState, useEffect } from "react";
import { Asset } from "@/types/asset";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface AssetFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset | null;
  onSave: (asset: Partial<Asset>) => void;
  mode: "create" | "edit" | "view";
}

export function AssetFormModal({ open, onOpenChange, asset, onSave, mode }: AssetFormModalProps) {
  const [formData, setFormData] = useState<Partial<Asset>>({
    division: "",
    district: "",
    upazila: "",
    union_name: "",
    pop_location: "",
    union_nttn_person_name: "",
    union_nttn_contact_number: "",
    name: "",
    brand: "",
    model: "",
    description: "",
    core_input: "",
    qty: 1,
    date_of_installation: "",
    end_of_life: "",
    type: "New Installation",
    status: "Active",
  });

  useEffect(() => {
    if (asset && (mode === "edit" || mode === "view")) {
      setFormData(asset);
    } else {
      setFormData({
        division: "",
        district: "",
        upazila: "",
        union_name: "",
        pop_location: "",
        union_nttn_person_name: "",
        union_nttn_contact_number: "",
        name: "",
        brand: "",
        model: "",
        description: "",
        core_input: "",
        qty: 1,
        date_of_installation: "",
        end_of_life: "",
        type: "New Installation",
        status: "Active",
      });
    }
  }, [asset, mode, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.division || !formData.district || !formData.upazila || 
        !formData.union_name || !formData.pop_location || !formData.name || 
        !formData.brand || !formData.model || !formData.date_of_installation || 
        !formData.end_of_life || !formData.type) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    onSave(formData);
  };

  const isReadOnly = mode === "view";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" && "Add New Asset"}
            {mode === "edit" && "Edit Asset"}
            {mode === "view" && "View Asset Details"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create" && "Fill in the details to add a new equipment asset."}
            {mode === "edit" && "Update the equipment asset information."}
            {mode === "view" && "Equipment asset information (read-only)."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="division">Division *</Label>
              <Input
                id="division"
                value={formData.division}
                onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="district">District *</Label>
              <Input
                id="district"
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="upazila">Upazila *</Label>
              <Input
                id="upazila"
                value={formData.upazila}
                onChange={(e) => setFormData({ ...formData, upazila: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="union_name">Union *</Label>
              <Input
                id="union_name"
                value={formData.union_name || ""}
                onChange={(e) => setFormData({ ...formData, union_name: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="pop_location">POP Location *</Label>
              <Input
                id="pop_location"
                value={formData.pop_location || ""}
                onChange={(e) => setFormData({ ...formData, pop_location: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="union_nttn_person_name">Union NTTN Person Name</Label>
              <Input
                id="union_nttn_person_name"
                value={formData.union_nttn_person_name || ""}
                onChange={(e) => setFormData({ ...formData, union_nttn_person_name: e.target.value })}
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="union_nttn_contact_number">Union NTTN Contact Number</Label>
              <Input
                id="union_nttn_contact_number"
                value={formData.union_nttn_contact_number || ""}
                onChange={(e) => setFormData({ ...formData, union_nttn_contact_number: e.target.value })}
                placeholder="+880XXXXXXXXXX"
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Equipment Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand">Brand *</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="model">Model *</Label>
              <Input
                id="model"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="core_input">Core Input</Label>
              <Input
                id="core_input"
                value={formData.core_input || ""}
                onChange={(e) => setFormData({ ...formData, core_input: e.target.value })}
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="qty">Quantity *</Label>
              <Input
                id="qty"
                type="number"
                value={formData.qty}
                onChange={(e) => setFormData({ ...formData, qty: parseInt(e.target.value) })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date_of_installation">Date of Installation *</Label>
              <Input
                id="date_of_installation"
                type="date"
                value={formData.date_of_installation || ""}
                onChange={(e) => setFormData({ ...formData, date_of_installation: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_of_life">End of Life *</Label>
              <Input
                id="end_of_life"
                type="date"
                value={formData.end_of_life || ""}
                onChange={(e) => setFormData({ ...formData, end_of_life: e.target.value })}
                required
                disabled={isReadOnly}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value: "New Installation" | "Replacement") =>
                  setFormData({ ...formData, type: value })
                }
                disabled={isReadOnly}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="New Installation">New Installation</SelectItem>
                  <SelectItem value="Replacement">Replacement</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Select
                value={formData.status}
                onValueChange={(value: Asset["status"]) =>
                  setFormData({ ...formData, status: value })
                }
                disabled={isReadOnly}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Replaced">Replaced</SelectItem>
              <SelectItem value="Decommissioned">Decommissioned</SelectItem>
            </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              disabled={isReadOnly}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {isReadOnly ? "Close" : "Cancel"}
            </Button>
            {!isReadOnly && (
              <Button type="submit">
                {mode === "create" ? "Add Asset" : "Save Changes"}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
