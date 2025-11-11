import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AssetFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedDivision: string;
  onDivisionChange: (value: string) => void;
  selectedDistrict: string;
  onDistrictChange: (value: string) => void;
  selectedUnion: string;
  onUnionChange: (value: string) => void;
  selectedType: string;
  onTypeChange: (value: string) => void;
}

const divisions = ["All", "Dhaka", "Chittagong", "Rajshahi", "Khulna", "Sylhet", "Barisal", "Rangpur", "Mymensingh"];
const districts = ["All", "Dhaka", "Gazipur", "Narayanganj", "Chittagong", "Rajshahi", "Jessore", "Sylhet", "Barisal", "Rangpur", "Mymensingh"];
const unions = ["All", "Mouchak", "Ashulia", "Patenga", "Harian", "Chanchra", "Mogolgaon", "Kawnia", "Satgara", "Char Ishwardia", "Siddhirganj"];
const types = ["All", "New Installation", "Replacement"];

export function AssetFilters({
  searchQuery,
  onSearchChange,
  selectedDivision,
  onDivisionChange,
  selectedDistrict,
  onDistrictChange,
  selectedUnion,
  onUnionChange,
  selectedType,
  onTypeChange,
}: AssetFiltersProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <div className="relative lg:col-span-2">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search equipment, location..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      <Select value={selectedDivision} onValueChange={onDivisionChange}>
        <SelectTrigger>
          <SelectValue placeholder="Division" />
        </SelectTrigger>
        <SelectContent>
          {divisions.map((division) => (
            <SelectItem key={division} value={division}>
              {division}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedDistrict} onValueChange={onDistrictChange}>
        <SelectTrigger>
          <SelectValue placeholder="District" />
        </SelectTrigger>
        <SelectContent>
          {districts.map((district) => (
            <SelectItem key={district} value={district}>
              {district}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedUnion} onValueChange={onUnionChange}>
        <SelectTrigger>
          <SelectValue placeholder="Union" />
        </SelectTrigger>
        <SelectContent>
          {unions.map((union) => (
            <SelectItem key={union} value={union}>
              {union}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedType} onValueChange={onTypeChange}>
        <SelectTrigger className="lg:col-span-5">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          {types.map((type) => (
            <SelectItem key={type} value={type}>
              {type}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
