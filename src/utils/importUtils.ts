import * as XLSX from 'xlsx';
import { Asset } from '@/types/asset';

export interface ImportResult {
  success: boolean;
  data?: Partial<Asset>[];
  errors?: string[];
}

export type ImportMode = 'insert' | 'update' | 'upsert';

export function importFromExcel(file: File): Promise<ImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const errors: string[] = [];
        const assets: Partial<Asset>[] = [];

        jsonData.forEach((row: any, index: number) => {
          const rowNum = index + 2; // +2 because Excel is 1-indexed and has header row

          // Map Excel columns to asset fields (matching the actual Excel format)
          const equipmentName = row['Name']?.toString().trim();
          
          // Skip completely empty rows (no division, district, or equipment name)
          if (!row['Division'] && !row['District'] && !equipmentName) {
            return;
          }

          // Skip rows that don't have equipment data (placeholder rows)
          if (!equipmentName) {
            return;
          }
          
          // Derive type from equipment name for better categorization
          const deriveType = (name: string | undefined): string => {
            if (!name) return 'Equipment';
            const nameLower = name.toLowerCase();
            if (nameLower.includes('router')) return 'Router';
            if (nameLower.includes('odf')) return 'ODF';
            if (nameLower.includes('power') || nameLower.includes('battery')) return 'Power System';
            if (nameLower.includes('rack')) return 'Network Rack';
            if (nameLower.includes('switch')) return 'Switch';
            return 'Equipment';
          };

          const asset: Partial<Asset> = {
            division: row['Division']?.toString().trim(),
            district: row['District']?.toString().trim(),
            upazila: row['Upazila']?.toString().trim(),
            union_name: row['Union']?.toString().trim(),
            pop_location: row['PoP Location']?.toString().trim() || 'N/A',
            union_nttn_person_name: row['Union NTTN Person Name']?.toString().trim() || null,
            union_nttn_contact_number: row['Union NTTN Contact Number']?.toString().trim() || null,
            name: equipmentName,
            brand: row['Brand']?.toString().trim(),
            model: row['Model']?.toString().trim(),
            description: row['Description']?.toString().trim() || null,
            core_input: row['Core Input']?.toString().trim() || null,
            qty: row['Qty'] ? parseInt(row['Qty']) : 1,
            date_of_installation: row['Date of Installation']?.toString().trim() || null,
            end_of_life: row['End of life']?.toString().trim() || null,
            type: deriveType(equipmentName),
            status: 'Active',
            remarks: row['Remarks']?.toString().trim() || null,
            replacement_brand: row['Brand.1']?.toString().trim() || null,
            replacement_model: row['Model.1']?.toString().trim() || null,
            replacement_description: row['Description.1']?.toString().trim() || null,
            replacement_qty: row['Qty.1'] ? parseInt(row['Qty.1']) : null,
            replacement_date: row['Replacement Date']?.toString().trim() || null,
            replacement_times: row['Replacement Times']?.toString().trim() ? parseInt(row['Replacement Times']) : 0,
            reasons_of_replacement: row['Reasons of Replacement']?.toString().trim() || null,
            verified_by: row['Verifyed by CA/IE']?.toString().trim() || null,
          };

          // Validate only the critical required fields
          if (!asset.division) errors.push(`Row ${rowNum}: Division is required`);
          if (!asset.district) errors.push(`Row ${rowNum}: District is required`);
          if (!asset.upazila) errors.push(`Row ${rowNum}: Upazila is required`);
          if (!asset.union_name) errors.push(`Row ${rowNum}: Union is required`);
          if (!asset.name) errors.push(`Row ${rowNum}: Equipment Name is required`);
          if (!asset.brand) errors.push(`Row ${rowNum}: Brand is required`);
          if (!asset.model) errors.push(`Row ${rowNum}: Model is required`);

          // Only add asset if there are no errors for this specific row
          if (errors.filter(e => e.startsWith(`Row ${rowNum}:`)).length === 0) {
            assets.push(asset);
          }
        });

        if (errors.length > 0) {
          resolve({ success: false, errors });
        } else {
          resolve({ success: true, data: assets });
        }
      } catch (error) {
        resolve({
          success: false,
          errors: ['Failed to parse Excel file. Please ensure it matches the required format.'],
        });
      }
    };

    reader.onerror = () => {
      resolve({
        success: false,
        errors: ['Failed to read file. Please try again.'],
      });
    };

    reader.readAsBinaryString(file);
  });
}

export function downloadTemplate() {
  // Match the exact format from the provided Excel file
  const headers = [
    'SL',
    'Division',
    'District',
    'Upazila',
    'Union',
    'PoP Location',
    'Union NTTN Person Name',
    'Union NTTN Contact Number',
    'Name', // Equipment Name
    'Brand', // Equipment Brand
    'Model', // Equipment Model
    'Description', // Equipment Description
    'Core Input',
    'Qty',
    'Date of Installation',
    'End of life', // Note: lowercase 'life' to match Excel
    'Brand', // Replacement Brand (xlsx will auto-rename to Brand.1)
    'Model', // Replacement Model (xlsx will auto-rename to Model.1)
    'Description', // Replacement Description (xlsx will auto-rename to Description.1)
    'Qty', // Replacement Qty (xlsx will auto-rename to Qty.1)
    'Replacement Date',
    'Replacement Times',
    'Reasons of Replacement',
    'Verifyed by CA/IE', // Note: keeping the typo to match Excel
    'Remarks',
  ];

  // Add sample row to help users understand the format
  const sampleRow = [
    '1',
    'Dhaka',
    'Dhaka',
    'Savar',
    'Ashulia',
    'Main Office',
    'John Doe',
    '+8801712345678',
    'Cisco Router 2960',
    'Cisco',
    'C2960-24TT-L',
    '24-port switch',
    'Fiber Core 1',
    '1',
    '2024-01-01',
    '2029-01-01',
    '',
    '',
    '',
    '',
    '',
    '0',
    '',
    '',
    '',
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers, sampleRow]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipment Inventory');
  XLSX.writeFile(workbook, 'Equipment_Inventory_Template.xlsx');
}
