import { Asset } from '@/types/asset';
import { assetSchema } from '@/lib/validations';

export interface RowValidationError {
  field: string;
  message: string;
}

export interface ImportRowResult {
  rowNumber: number;
  data: Partial<Asset>;
  isValid: boolean;
  errors: RowValidationError[];
}

export interface ColumnSuggestion {
  found: string;
  suggested: string;
  similarity: number;
}

export interface ImportResult {
  success: boolean;
  rows?: ImportRowResult[];
  data?: Partial<Asset>[];
  errors?: string[];
  validCount?: number;
  invalidCount?: number;
  missingColumns?: string[];
  columnSuggestions?: ColumnSuggestion[];
}

export type ImportMode = 'insert' | 'update' | 'upsert';

async function loadXLSX() {
  return import('xlsx');
}

// Required column names for import
const REQUIRED_COLUMNS = [
  'Division',
  'District',
  'Upazila',
  'Union',
  'PoP Location',
  'Name',
  'Brand',
  'Model',
  'Qty',
  'Date of Installation',
  'End of life'
];

// Optional columns
const OPTIONAL_COLUMNS = [
  'Union NTTN Person Name',
  'Union NTTN Contact Number',
  'Description',
  'Core Input',
  'Remarks',
  'Replacement Date',
  'Replacement Times',
  'Reasons of Replacement',
  'Verifyed by CA/IE'
];

// Calculate Levenshtein distance for fuzzy matching
function levenshteinDistance(str1: string, str2: string): number {
  const len1 = str1.length;
  const len2 = str2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1].toLowerCase() === str2[j - 1].toLowerCase() ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return matrix[len1][len2];
}

// Find column suggestions for misspelled or missing columns
function findColumnSuggestions(actualColumns: string[], expectedColumns: string[]): ColumnSuggestion[] {
  const suggestions: ColumnSuggestion[] = [];
  const allExpectedColumns = [...REQUIRED_COLUMNS, ...OPTIONAL_COLUMNS];

  actualColumns.forEach(actualCol => {
    const normalizedActual = actualCol.trim();
    
    // Skip if it's already a valid column
    if (allExpectedColumns.includes(normalizedActual)) {
      return;
    }

    // Skip common system columns
    if (normalizedActual === 'SL' || normalizedActual.includes('.')) {
      return;
    }

    // Find the closest match
    let bestMatch = '';
    let bestSimilarity = 0;

    expectedColumns.forEach(expectedCol => {
      const distance = levenshteinDistance(normalizedActual, expectedCol);
      const maxLen = Math.max(normalizedActual.length, expectedCol.length);
      const similarity = 1 - distance / maxLen;

      if (similarity > bestSimilarity && similarity > 0.6) { // 60% similarity threshold
        bestMatch = expectedCol;
        bestSimilarity = similarity;
      }
    });

    if (bestMatch) {
      suggestions.push({
        found: normalizedActual,
        suggested: bestMatch,
        similarity: Math.round(bestSimilarity * 100)
      });
    }
  });

  return suggestions;
}

// Helper function to parse ordinal numbers (1st, 2nd, 3rd, etc.) to integers
function parseOrdinalToNumber(value: any): number | null {
  if (value === null || value === undefined || value === '') return null;
  
  const str = value.toString().trim();
  
  // If it's already a number, return it
  if (!isNaN(Number(str))) {
    return parseInt(str);
  }
  
  // Match ordinal patterns like 1st, 2nd, 3rd, 4th, etc.
  const ordinalMatch = str.match(/^(\d+)(st|nd|rd|th)$/i);
  if (ordinalMatch) {
    return parseInt(ordinalMatch[1]);
  }
  
  return null;
}

// Helper function to validate and parse dates
function parseDateValue(value: any, required: boolean = false): string | null {
  if (!value || value === '') {
    // For required dates, provide a fallback
    if (required) {
      return new Date().toISOString().split('T')[0]; // Today's date as fallback
    }
    return null;
  }
  
  const str = value.toString().trim();
  
  // Check if it's a valid date format (YYYY-MM-DD or similar)
  // Accept formats like 2024-01-01, 1/4/29, etc.
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const slashDatePattern = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/;
  
  if (datePattern.test(str)) {
    return str; // Already in YYYY-MM-DD format
  }
  
  if (slashDatePattern.test(str)) {
    // Convert M/D/YY or M/D/YYYY to YYYY-MM-DD
    const parts = str.split('/');
    let month = parts[0].padStart(2, '0');
    let day = parts[1].padStart(2, '0');
    let year = parts[2];
    
    // Handle 2-digit years
    if (year.length === 2) {
      year = '20' + year;
    }
    
    return `${year}-${month}-${day}`;
  }
  
  // Try parsing as Excel serial date
  const excelDate = parseFloat(str);
  if (!isNaN(excelDate) && excelDate > 0) {
    // Excel dates start from 1900-01-01
    const date = new Date((excelDate - 25569) * 86400 * 1000);
    return date.toISOString().split('T')[0];
  }
  
  // If it looks like an ordinal or other invalid format, use fallback for required dates
  if (required) {
    return new Date().toISOString().split('T')[0];
  }
  return null;
}

export function importFromExcel(file: File): Promise<ImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const XLSX = await loadXLSX();
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        // Extract actual column names from the first row
        const actualColumns = jsonData.length > 0 ? Object.keys(jsonData[0]) : [];
        
        // Check for missing required columns
        const missingColumns = REQUIRED_COLUMNS.filter(
          reqCol => !actualColumns.some(col => col.trim() === reqCol)
        );

        // Find suggestions for misspelled columns
        const columnSuggestions = findColumnSuggestions(actualColumns, REQUIRED_COLUMNS);

        const errors: string[] = [];
        const rowResults: ImportRowResult[] = [];
        const validAssets: Partial<Asset>[] = [];

        jsonData.forEach((row: any, index: number) => {
          const rowNum = index + 2; // +2 because Excel is 1-indexed and has header row

          // Map Excel columns to asset fields (matching the actual Excel format)
          const equipmentName = row['Name']?.toString().trim() || '';
          
          // Skip ONLY completely empty rows (all fields are missing)
          const hasAnyData = Object.values(row).some(val => val !== null && val !== undefined && val !== '');
          if (!hasAnyData) {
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

          const installDate = parseDateValue(row['Date of Installation'], true);
          const eolDate = parseDateValue(row['End of life'], false);
          
          // Calculate end of life if not provided (assume 5 years lifespan)
          let calculatedEOL = eolDate;
          if (!calculatedEOL && installDate) {
            const installDateObj = new Date(installDate);
            installDateObj.setFullYear(installDateObj.getFullYear() + 5);
            calculatedEOL = installDateObj.toISOString().split('T')[0];
          }
          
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
            date_of_installation: installDate!,
            end_of_life: calculatedEOL!,
            type: deriveType(equipmentName),
            status: 'Active',
            remarks: row['Remarks']?.toString().trim() || null,
            replacement_brand: row['Brand.1']?.toString().trim() || null,
            replacement_model: row['Model.1']?.toString().trim() || null,
            replacement_description: row['Description.1']?.toString().trim() || null,
            replacement_qty: row['Qty.1'] ? parseInt(row['Qty.1']) : null,
            replacement_date: parseDateValue(row['Replacement Date'], false),
            replacement_times: parseOrdinalToNumber(row['Replacement Times']) || 0,
            reasons_of_replacement: row['Reasons of Replacement']?.toString().trim() || null,
            verified_by: row['Verifyed by CA/IE']?.toString().trim() || null,
          };

          // Validate using zod schema
          const validation = assetSchema.safeParse(asset);
          
          const rowErrors: RowValidationError[] = [];
          
          if (!validation.success) {
            rowErrors.push(...validation.error.errors.map(e => ({
              field: e.path.join('.'),
              message: e.message
            })));
            
            rowResults.push({
              rowNumber: rowNum,
              data: asset,
              isValid: false,
              errors: rowErrors
            });
          } else {
            rowResults.push({
              rowNumber: rowNum,
              data: validation.data,
              isValid: true,
              errors: []
            });
            validAssets.push(validation.data);
          }
        });

        const validCount = rowResults.filter(r => r.isValid).length;
        const invalidCount = rowResults.filter(r => !r.isValid).length;
        
        if (errors.length > 0) {
          resolve({ success: false, errors });
        } else {
          resolve({ 
            success: true, 
            rows: rowResults,
            data: validAssets,
            validCount,
            invalidCount,
            missingColumns: missingColumns.length > 0 ? missingColumns : undefined,
            columnSuggestions: columnSuggestions.length > 0 ? columnSuggestions : undefined
          });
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

export async function downloadCorrectedTemplate(rowData?: ImportRowResult[]) {
  const XLSX = await loadXLSX();
  // Generate template with correct column headers
  const headers = [
    'SL',
    'Division',
    'District',
    'Upazila',
    'Union',
    'PoP Location',
    'Union NTTN Person Name',
    'Union NTTN Contact Number',
    'Name',
    'Brand',
    'Model',
    'Description',
    'Core Input',
    'Qty',
    'Date of Installation',
    'End of life',
    'Brand', // Replacement Brand (xlsx will auto-rename to Brand.1)
    'Model', // Replacement Model (xlsx will auto-rename to Model.1)
    'Description', // Replacement Description (xlsx will auto-rename to Description.1)
    'Qty', // Replacement Qty (xlsx will auto-rename to Qty.1)
    'Replacement Date',
    'Replacement Times',
    'Reasons of Replacement',
    'Verifyed by CA/IE',
    'Remarks',
  ];

  // If row data is provided, populate it
  const rows: any[][] = [headers];
  
  if (rowData && rowData.length > 0) {
    rowData.forEach((row, index) => {
      const asset = row.data;
      rows.push([
        (index + 1).toString(), // SL
        asset.division || '',
        asset.district || '',
        asset.upazila || '',
        asset.union_name || '',
        asset.pop_location || '',
        asset.union_nttn_person_name || '',
        asset.union_nttn_contact_number || '',
        asset.name || '',
        asset.brand || '',
        asset.model || '',
        asset.description || '',
        asset.core_input || '',
        asset.qty?.toString() || '1',
        asset.date_of_installation || '',
        asset.end_of_life || '',
        asset.replacement_brand || '',
        asset.replacement_model || '',
        asset.replacement_description || '',
        asset.replacement_qty?.toString() || '',
        asset.replacement_date || '',
        asset.replacement_times?.toString() || '0',
        asset.reasons_of_replacement || '',
        asset.verified_by || '',
        asset.remarks || '',
      ]);
    });
  }

  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  
  // Set column widths for better readability
  worksheet['!cols'] = headers.map(() => ({ wch: 20 }));
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipment Inventory');
  XLSX.writeFile(workbook, 'Equipment_Inventory_Corrected.xlsx');
}

export function exportValidationErrors(rowResults: ImportRowResult[]) {
  const invalidRows = rowResults.filter(r => !r.isValid);
  
  if (invalidRows.length === 0) {
    return;
  }

  // Create CSV header
  const csvRows = [
    ['Row Number', 'Field', 'Error Message'].join(',')
  ];

  // Add each error as a separate row
  invalidRows.forEach(row => {
    row.errors.forEach(error => {
      const csvRow = [
        row.rowNumber.toString(),
        error.field,
        `"${error.message.replace(/"/g, '""')}"` // Escape quotes in error messages
      ].join(',');
      csvRows.push(csvRow);
    });
  });

  // Create blob and download
  const csvContent = csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', 'Import_Validation_Errors.csv');
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper function to capitalize each word in a string
function capitalizeWords(str: string | undefined): string | undefined {
  if (!str) return str;
  return str
    .trim()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Helper function to standardize date format
function standardizeDate(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  
  const str = dateStr.toString().trim();
  
  // Already in YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  
  // Handle M/D/YY or M/D/YYYY format
  if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(str)) {
    const parts = str.split('/');
    const month = parts[0].padStart(2, '0');
    const day = parts[1].padStart(2, '0');
    let year = parts[2];
    
    if (year.length === 2) {
      year = '20' + year;
    }
    
    return `${year}-${month}-${day}`;
  }
  
  // Try parsing as date object
  const date = new Date(str);
  if (!isNaN(date.getTime())) {
    return date.toISOString().split('T')[0];
  }
  
  return null;
}

export function autoFixRows(rowResults: ImportRowResult[]): ImportRowResult[] {
  return rowResults.map(row => {
    // Process all rows, not just invalid ones, to ensure data quality
    const asset = row.data;
    
    // Helper to ensure non-empty string or fallback
    const ensureString = (val: any, fallback: string = ''): string => {
      if (!val) return fallback;
      const str = val.toString().trim();
      return str || fallback;
    };
    
    // Helper to parse numbers safely
    const parseNumber = (val: any, fallback: number = 0): number => {
      if (typeof val === 'number') return val;
      if (!val) return fallback;
      const num = parseInt(val.toString());
      return isNaN(num) ? fallback : num;
    };
    
    // Apply comprehensive auto-fixes
    const fixedAsset: Partial<Asset> = {
      // Required location fields - capitalize and ensure non-empty
      division: capitalizeWords(ensureString(asset.division, 'Unknown Division')),
      district: capitalizeWords(ensureString(asset.district, 'Unknown District')),
      upazila: capitalizeWords(ensureString(asset.upazila, 'Unknown Upazila')),
      union_name: capitalizeWords(ensureString(asset.union_name, 'Unknown Union')),
      pop_location: ensureString(asset.pop_location, 'N/A'),
      
      // Required equipment fields - ensure non-empty
      name: ensureString(asset.name, 'Equipment'),
      brand: ensureString(asset.brand, 'Unknown Brand'),
      model: ensureString(asset.model, 'Unknown Model'),
      type: (() => {
        const typeValue = ensureString(asset.type, 'New Installation').toLowerCase();
        // Normalize common variations to match exact constraint values
        if (typeValue.includes('replac')) return 'Replacement';
        if (typeValue.includes('new') || typeValue.includes('install')) return 'New Installation';
        return 'New Installation'; // Default to New Installation
      })(),
      
      // Optional fields - trim or null
      union_nttn_person_name: asset.union_nttn_person_name?.toString().trim() || null,
      union_nttn_contact_number: asset.union_nttn_contact_number?.toString().trim() || null,
      description: asset.description?.toString().trim() || null,
      core_input: asset.core_input?.toString().trim() || null,
      remarks: asset.remarks?.toString().trim() || null,
      verified_by: asset.verified_by?.toString().trim() || null,
      reasons_of_replacement: asset.reasons_of_replacement?.toString().trim() || null,
      replacement_brand: asset.replacement_brand?.toString().trim() || null,
      replacement_model: asset.replacement_model?.toString().trim() || null,
      replacement_description: asset.replacement_description?.toString().trim() || null,
      
      // Required dates - standardize or set defaults
      date_of_installation: standardizeDate(asset.date_of_installation) || new Date().toISOString().split('T')[0],
      end_of_life: (() => {
        const eol = standardizeDate(asset.end_of_life);
        if (eol) return eol;
        
        // Calculate EOL from installation date (5 years)
        const installDate = standardizeDate(asset.date_of_installation);
        if (installDate) {
          const eolDate = new Date(installDate);
          eolDate.setFullYear(eolDate.getFullYear() + 5);
          return eolDate.toISOString().split('T')[0];
        }
        
        // Default: 5 years from today
        const defaultEol = new Date();
        defaultEol.setFullYear(defaultEol.getFullYear() + 5);
        return defaultEol.toISOString().split('T')[0];
      })(),
      
      // Optional date
      replacement_date: standardizeDate(asset.replacement_date) || null,
      
      // Required numbers with defaults
      qty: parseNumber(asset.qty, 1),
      replacement_times: parseNumber(asset.replacement_times, 0),
      
      // Optional numbers
      replacement_qty: asset.replacement_qty ? parseNumber(asset.replacement_qty) : null,
      
      // Required status - normalize to allowed values
      status: (() => {
        const statusValue = ensureString(asset.status, 'Active').toLowerCase();
        if (statusValue.includes('replac')) return 'Replaced';
        if (statusValue.includes('decom')) return 'Decommissioned';
        return 'Active'; // Default to Active
      })(),
    };
    
    // Re-validate the fixed asset
    const validation = assetSchema.safeParse(fixedAsset);
    
    if (validation.success) {
      return {
        ...row,
        data: validation.data,
        isValid: true,
        errors: []
      };
    } else {
      return {
        ...row,
        data: fixedAsset,
        isValid: false,
        errors: validation.error.errors.map(e => ({
          field: e.path.join('.'),
          message: e.message
        }))
      };
    }
  });
}

export async function downloadTemplate() {
  const XLSX = await loadXLSX();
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

  // Multiple comprehensive sample rows showing different scenarios
  const sampleRows = [
    [
      '1', 'Dhaka', 'Dhaka', 'Savar', 'Ashulia', 'Main Office PoP',
      'Abdul Rahman', '+8801712345678',
      'Cisco Core Switch', 'Cisco', 'C9300-48P', '48-port Gigabit Switch', '48 Fiber Ports',
      '5', '2023-01-15', '2028-01-15',
      '', '', '', '', '', '0', '', '', 'Active network equipment'
    ],
    [
      '2', 'Chittagong', 'Chittagong', 'Rangunia', 'Rangunia Union', 'Rangunia Central PoP',
      'Fatima Begum', '01823456789',
      'Mikrotik Router', 'Mikrotik', 'CCR1036-12G', 'Core Distribution Router', '12 Gigabit Ports',
      '2', '2022-06-20', '2027-06-20',
      '', '', '', '', '', '0', '', '', 'Main distribution point'
    ],
    [
      '3', 'Rajshahi', 'Rajshahi', 'Paba', 'Paba Union', 'Paba PoP Station',
      'Mohammad Ali', '+8801934567890',
      'Huawei OLT', 'Huawei', 'MA5800-X7', 'Optical Line Terminal', '16 PON Ports',
      '1', '2021-03-10', '2026-03-10',
      'ZTE', 'C320', 'Next-gen OLT', '1', '2024-03-15', '1', 'Capacity upgrade', 'Admin User', 'Replaced due to end of life'
    ],
    [
      '4', 'Khulna', 'Khulna', 'Dumuria', 'Dumuria Union', 'Dumuria Central',
      'Ayesha Khan', '01645678901',
      'Fiber Patch Panel', 'Corning', 'PPL-01U', '1U 24-port panel', '24 Fiber Ports',
      '10', '2023-08-01', '2033-08-01',
      '', '', '', '', '', '0', '', '', 'Installed in main rack'
    ],
    [
      '5', 'Sylhet', 'Sylhet', 'Gowainghat', 'Gowainghat Union', 'Gowainghat PoP',
      '', '',
      'TP-Link Media Converter', 'TP-Link', 'MC220L', 'Gigabit Converter', 'SFP Slot',
      '20', '2024-01-10', '2029-01-10',
      '', '', '', '', '', '0', '', '', 'Backup units available'
    ]
  ];

  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  
  // Set column widths for better readability
  worksheet['!cols'] = headers.map(() => ({ wch: 20 }));
  
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipment Inventory');
  XLSX.writeFile(workbook, 'Equipment_Inventory_Sample.xlsx');
}
