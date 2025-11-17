import { Asset } from '@/types/asset';

export function exportToCSV(assets: Asset[], filename: string = 'assets.csv') {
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

  const csvContent = [
    headers.join(','),
    ...assets.map((asset) =>
      [
        asset.division,
        asset.district,
        asset.upazila,
        asset.union_name,
        asset.pop_location,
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

export function exportToExcel(assets: Asset[], filename: string = 'assets.xlsx') {
  // For Excel export, we'll use CSV format with .xlsx extension
  // In a real app, you'd want to use a library like xlsx or exceljs
  exportToCSV(assets, filename);
}
