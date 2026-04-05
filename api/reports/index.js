import Item from '../../models/Item.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;

  try {
    await connectToDatabase();
    const items = await Item.find({}).sort({ created_at: -1 }).lean();
    const now = new Date();
    const sixMonthsFromNow = new Date();
    sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);

    const totalQuantity = items.reduce((sum, item) => sum + (item.qty || 0), 0);
    const averageAge = items.length
      ? Math.floor(
          items.reduce((sum, item) => {
            return sum + (now.getTime() - new Date(item.date_of_installation).getTime()) / (1000 * 60 * 60 * 24 * 365);
          }, 0) / items.length
        )
      : 0;

    const distributionByDivision = items.reduce((acc, item) => {
      acc[item.division] = (acc[item.division] || 0) + 1;
      return acc;
    }, {});

    const statusOverview = items.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {});

    const upcomingEol = items
      .filter((item) => {
        const eolDate = new Date(item.end_of_life);
        return eolDate >= now && eolDate <= sixMonthsFromNow;
      })
      .sort((left, right) => new Date(left.end_of_life).getTime() - new Date(right.end_of_life).getTime())
      .slice(0, 5);

    return sendJson(res, 200, {
      totals: {
        totalAssets: items.length,
        activeAssets: items.filter((item) => item.status === 'Active').length,
        replacedAssets: items.filter((item) => item.status === 'Replaced').length,
        totalQuantity,
        averageAge,
        uniqueLocations: new Set(items.map((item) => item.pop_location)).size,
        equipmentTypes: new Set(items.map((item) => item.name)).size
      },
      distributionByDivision,
      statusOverview,
      upcomingEol: serializeDocument(upcomingEol)
    });
  } catch (error) {
    return sendError(res, error);
  }
}
