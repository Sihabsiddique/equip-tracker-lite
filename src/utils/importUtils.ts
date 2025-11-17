import * as XLSX from 'xlsx';
import { Asset } from '@/types/asset';

export interface ImportResult {
  success: boolean;
  data?: Partial<Asset>[];
  errors?: string[];
}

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

          // Map Excel columns to asset fields
          const asset: Partial<Asset> = {
            division: row['Division']?.toString().trim(),
            district: row['District']?.toString().trim(),
            upazila: row['Upazila']?.toString().trim(),
            union_name: row['Union']?.toString().trim(),
            pop_location: row['PoP Location']?.toString().trim(),
            name: row['Name']?.toString().trim(),
            brand: row['Brand']?.toString().trim(),
            model: row['Model']?.toString().trim(),
            description: row['Description']?.toString().trim() || null,
            core_input: row['Core Input']?.toString().trim() || null,
            qty: row['Qty'] ? parseInt(row['Qty']) : 1,
            date_of_installation: row['Date of Installation']?.toString().trim(),
            end_of_life: row['End of Life']?.toString().trim(),
            type: row['Type']?.toString().trim(),
            status: row['Status']?.toString().trim() || 'Active',
            remarks: row['Remarks']?.toString().trim() || null,
            replacement_brand: row['Replacement Brand']?.toString().trim() || null,
            replacement_model: row['Replacement Model']?.toString().trim() || null,
            replacement_qty: row['Replacement Qty'] ? parseInt(row['Replacement Qty']) : null,
            replacement_date: row['Replacement Date']?.toString().trim() || null,
            replacement_times: row['Replacement Times'] ? parseInt(row['Replacement Times']) : 0,
            reasons_of_replacement: row['Reasons']?.toString().trim() || null,
            verified_by: row['Verified By']?.toString().trim() || null,
          };

          // Validate required fields
          if (!asset.division) errors.push(`Row ${rowNum}: Division is required`);
          if (!asset.district) errors.push(`Row ${rowNum}: District is required`);
          if (!asset.upazila) errors.push(`Row ${rowNum}: Upazila is required`);
          if (!asset.union_name) errors.push(`Row ${rowNum}: Union is required`);
          if (!asset.pop_location) errors.push(`Row ${rowNum}: PoP Location is required`);
          if (!asset.name) errors.push(`Row ${rowNum}: Name is required`);
          if (!asset.brand) errors.push(`Row ${rowNum}: Brand is required`);
          if (!asset.model) errors.push(`Row ${rowNum}: Model is required`);
          if (!asset.date_of_installation) errors.push(`Row ${rowNum}: Date of Installation is required`);
          if (!asset.end_of_life) errors.push(`Row ${rowNum}: End of Life is required`);
          if (!asset.type) errors.push(`Row ${rowNum}: Type is required`);

          if (errors.length === 0 || errors.filter(e => e.startsWith(`Row ${rowNum}:`)).length === 0) {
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
  const headers = [
    'Division',
    'District',
    'Upazila',
    'Union',
    'PoP Location',
    'Name',
    'Brand',
    'Model',
    'Description',
    'Core Input',
    'Qty',
    'Date of Installation',
    'End of Life',
    'Type',
    'Status',
    'Replacement Brand',
    'Replacement Model',
    'Replacement Qty',
    'Replacement Date',
    'Replacement Times',
    'Reasons',
    'Verified By',
    'Remarks',
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Assets');
  XLSX.writeFile(workbook, 'asset_import_template.xlsx');
}
