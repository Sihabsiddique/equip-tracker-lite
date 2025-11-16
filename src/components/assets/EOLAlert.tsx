import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { Asset } from '@/data/mockAssets';

interface EOLAlertProps {
  assets: Asset[];
}

export function EOLAlert({ assets }: EOLAlertProps) {
  const [alertAssets, setAlertAssets] = useState<Asset[]>([]);

  useEffect(() => {
    const now = new Date();
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);

    const eolAssets = assets.filter((asset) => {
      const eolDate = new Date(asset.endOfLife);
      return eolDate >= now && eolDate <= threeMonthsFromNow && asset.status === 'Active';
    });

    setAlertAssets(eolAssets);
  }, [assets]);

  if (alertAssets.length === 0) return null;

  return (
    <Alert variant="destructive" className="mb-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Equipment Nearing End of Life</AlertTitle>
      <AlertDescription>
        {alertAssets.length} equipment(s) will reach end of life in the next 3 months.
        <ul className="mt-2 list-disc list-inside">
          {alertAssets.slice(0, 3).map((asset) => (
            <li key={asset.id}>
              {asset.name} at {asset.popLocation} - {new Date(asset.endOfLife).toLocaleDateString()}
            </li>
          ))}
          {alertAssets.length > 3 && (
            <li>...and {alertAssets.length - 3} more</li>
          )}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
