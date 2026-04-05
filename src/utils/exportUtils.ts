import { Asset } from '@/types/asset';

async function loadXLSX() {
  return import('xlsx');
}

export function exportToCSV(assets: Asset[], filename: string = 'assets.csv') {
  const headers = [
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

  const csvContent = [
    headers.join(','),
    ...assets.map((asset) =>
      [
        asset.division,
        asset.district,
        asset.upazila,
        asset.union_name,
        asset.pop_location,
        asset.union_nttn_person_name || '',
        asset.union_nttn_contact_number || '',
        asset.name,
        asset.brand,
        asset.model,
        asset.description || '',
        asset.core_input || '',
        asset.qty,
        asset.date_of_installation,
        asset.end_of_life,
        asset.type,
        asset.status,
        asset.replacement_brand || '',
        asset.replacement_model || '',
        asset.replacement_qty || '',
        asset.replacement_date || '',
        asset.replacement_times || 0,
        asset.reasons_of_replacement || '',
        asset.verified_by || '',
        asset.remarks || '',
      ]
        .map((field) => `"${String(field).replace(/"/g, '""')}"`)
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function exportToExcel(assets: Asset[], filename: string = 'assets.xlsx') {
  const XLSX = await loadXLSX();
  // Convert assets to worksheet format
  const worksheetData = assets.map((asset) => ({
    'Division': asset.division,
    'District': asset.district,
    'Upazila': asset.upazila,
    'Union': asset.union_name,
    'PoP Location': asset.pop_location,
    'Union NTTN Person Name': asset.union_nttn_person_name || '',
    'Union NTTN Contact Number': asset.union_nttn_contact_number || '',
    'Name': asset.name,
    'Brand': asset.brand,
    'Model': asset.model,
    'Description': asset.description || '',
    'Core Input': asset.core_input || '',
    'Qty': asset.qty,
    'Date of Installation': asset.date_of_installation,
    'End of Life': asset.end_of_life,
    'Type': asset.type,
    'Status': asset.status,
    'Replacement Brand': asset.replacement_brand || '',
    'Replacement Model': asset.replacement_model || '',
    'Replacement Qty': asset.replacement_qty || '',
    'Replacement Date': asset.replacement_date || '',
    'Replacement Times': asset.replacement_times || 0,
    'Reasons': asset.reasons_of_replacement || '',
    'Verified By': asset.verified_by || '',
    'Remarks': asset.remarks || '',
  }));

  // Create a new workbook and worksheet
  const worksheet = XLSX.utils.json_to_sheet(worksheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Equipment Inventory');

  // Generate and download the Excel file
  XLSX.writeFile(workbook, filename);
}
