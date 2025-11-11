export interface Asset {
  id: number;
  division: string;
  district: string;
  upazila: string;
  union: string;
  popLocation: string;
  name: string;
  brand: string;
  model: string;
  description: string;
  coreInput: number;
  qty: number;
  dateOfInstallation: string;
  endOfLife: string;
  type: "New Installation" | "Replacement";
  replacementBrand?: string;
  replacementModel?: string;
  replacementDescription?: string;
  replacementQty?: number;
  replacementDate?: string;
  replacementTimes: number;
  reasonsOfReplacement?: string;
  verifiedBy?: string;
  remarks?: string;
  status: "Active" | "Replaced" | "Pending Replacement";
}

export const mockAssets: Asset[] = [
  {
    id: 1,
    division: "Dhaka",
    district: "Gazipur",
    upazila: "Kaliakoir",
    union: "Mouchak",
    popLocation: "POP-01",
    name: "Router",
    brand: "Cisco",
    model: "XR500",
    description: "Main network router",
    coreInput: 10,
    qty: 2,
    dateOfInstallation: "2023-08-01",
    endOfLife: "2026-08-01",
    type: "New Installation",
    replacementTimes: 0,
    status: "Active"
  },
  {
    id: 2,
    division: "Dhaka",
    district: "Dhaka",
    upazila: "Savar",
    union: "Ashulia",
    popLocation: "POP-02",
    name: "Switch",
    brand: "Juniper",
    model: "EX4300",
    description: "Core distribution switch",
    coreInput: 24,
    qty: 4,
    dateOfInstallation: "2022-05-15",
    endOfLife: "2025-05-15",
    type: "New Installation",
    replacementTimes: 1,
    replacementBrand: "Cisco",
    replacementModel: "Catalyst 9300",
    replacementDate: "2024-11-01",
    replacementQty: 2,
    reasonsOfReplacement: "Performance upgrade",
    verifiedBy: "Admin Team",
    status: "Active"
  },
  {
    id: 3,
    division: "Chittagong",
    district: "Chittagong",
    upazila: "Patenga",
    union: "Patenga",
    popLocation: "POP-03",
    name: "Firewall",
    brand: "Palo Alto",
    model: "PA-3220",
    description: "Network security firewall",
    coreInput: 8,
    qty: 1,
    dateOfInstallation: "2021-03-20",
    endOfLife: "2024-03-20",
    type: "New Installation",
    replacementTimes: 0,
    status: "Pending Replacement"
  },
  {
    id: 4,
    division: "Rajshahi",
    district: "Rajshahi",
    upazila: "Paba",
    union: "Harian",
    popLocation: "POP-04",
    name: "Access Point",
    brand: "Ubiquiti",
    model: "UAP-AC-PRO",
    description: "Wireless access point",
    coreInput: 48,
    qty: 10,
    dateOfInstallation: "2023-01-10",
    endOfLife: "2026-01-10",
    type: "New Installation",
    replacementTimes: 0,
    status: "Active"
  },
  {
    id: 5,
    division: "Khulna",
    district: "Jessore",
    upazila: "Jessore Sadar",
    union: "Chanchra",
    popLocation: "POP-05",
    name: "Server",
    brand: "Dell",
    model: "PowerEdge R740",
    description: "Application server",
    coreInput: 16,
    qty: 2,
    dateOfInstallation: "2020-11-05",
    endOfLife: "2023-11-05",
    type: "New Installation",
    replacementTimes: 1,
    replacementBrand: "HPE",
    replacementModel: "ProLiant DL380",
    replacementDate: "2023-12-01",
    replacementQty: 2,
    reasonsOfReplacement: "End of life, hardware failure",
    verifiedBy: "IT Manager",
    status: "Replaced"
  },
  {
    id: 6,
    division: "Sylhet",
    district: "Sylhet",
    upazila: "Sylhet Sadar",
    union: "Mogolgaon",
    popLocation: "POP-06",
    name: "UPS",
    brand: "APC",
    model: "Smart-UPS 3000",
    description: "Uninterruptible power supply",
    coreInput: 1,
    qty: 3,
    dateOfInstallation: "2022-09-12",
    endOfLife: "2027-09-12",
    type: "New Installation",
    replacementTimes: 0,
    status: "Active"
  },
  {
    id: 7,
    division: "Barisal",
    district: "Barisal",
    upazila: "Barisal Sadar",
    union: "Kawnia",
    popLocation: "POP-07",
    name: "Router",
    brand: "MikroTik",
    model: "CCR1036",
    description: "Edge router",
    coreInput: 12,
    qty: 1,
    dateOfInstallation: "2023-04-18",
    endOfLife: "2026-04-18",
    type: "New Installation",
    replacementTimes: 0,
    status: "Active"
  },
  {
    id: 8,
    division: "Rangpur",
    district: "Rangpur",
    upazila: "Rangpur Sadar",
    union: "Satgara",
    popLocation: "POP-08",
    name: "Storage",
    brand: "Synology",
    model: "DS1621+",
    description: "Network attached storage",
    coreInput: 6,
    qty: 1,
    dateOfInstallation: "2021-07-22",
    endOfLife: "2024-07-22",
    type: "New Installation",
    replacementTimes: 0,
    status: "Pending Replacement"
  },
  {
    id: 9,
    division: "Mymensingh",
    district: "Mymensingh",
    upazila: "Mymensingh Sadar",
    union: "Char Ishwardia",
    popLocation: "POP-09",
    name: "Camera System",
    brand: "Hikvision",
    model: "DS-2CD2385G1",
    description: "IP surveillance camera",
    coreInput: 32,
    qty: 8,
    dateOfInstallation: "2023-06-30",
    endOfLife: "2028-06-30",
    type: "New Installation",
    replacementTimes: 0,
    status: "Active"
  },
  {
    id: 10,
    division: "Dhaka",
    district: "Narayanganj",
    upazila: "Narayanganj Sadar",
    union: "Siddhirganj",
    popLocation: "POP-10",
    name: "Switch",
    brand: "HP",
    model: "Aruba 2930F",
    description: "Access layer switch",
    coreInput: 48,
    qty: 5,
    dateOfInstallation: "2020-02-14",
    endOfLife: "2023-02-14",
    type: "New Installation",
    replacementTimes: 1,
    replacementBrand: "Cisco",
    replacementModel: "Catalyst 2960X",
    replacementDate: "2023-03-01",
    replacementQty: 5,
    reasonsOfReplacement: "End of warranty",
    verifiedBy: "Network Admin",
    status: "Replaced"
  }
];
