import AuditLog from '../../models/AuditLog.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;

  try {
    await connectToDatabase();
    const filter = {};

    if (req.query.action) filter.action_type = req.query.action;
    if (req.query.table) filter.table_name = req.query.table;
    if (req.query.search) {
      const search = new RegExp(req.query.search, 'i');
      filter.$or = [{ action_type: search }, { table_name: search }, { user_name: search }];
    }

    const logs = await AuditLog.find(filter).sort({ created_at: -1 }).limit(500).lean();
    return sendJson(res, 200, { logs: serializeDocument(logs) });
  } catch (error) {
    return sendError(res, error);
  }
}
