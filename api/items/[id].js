import mongoose from 'mongoose';
import Item from '../../models/Item.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, parseRequestBody, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { assetPayloadSchema } from '../../lib/server/validation.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'PUT', 'DELETE'])) return;

  try {
    await connectToDatabase();
    const { id } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendJson(res, 400, { error: 'Invalid item id' });
    }

    const item = await Item.findById(id);
    if (!item) {
      return sendJson(res, 404, { error: 'Item not found' });
    }

    if (req.method === 'GET') {
      return sendJson(res, 200, { item: serializeDocument(item) });
    }

    const actor = getActorFromRequest(req);

    if (req.method === 'DELETE') {
      const oldValues = serializeDocument(item);
      await item.deleteOne();

      await logAudit({
        user_id: actor.user_id,
        user_name: actor.user_name,
        action_type: 'item_deleted',
        table_name: 'items',
        record_id: id,
        old_values: oldValues
      });

      return sendJson(res, 200, { success: true });
    }

    const payload = assetPayloadSchema.parse(await parseRequestBody(req));
    const oldValues = serializeDocument(item);
    Object.assign(item, payload);
    await item.save();

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: 'item_updated',
      table_name: 'items',
      record_id: id,
      old_values: oldValues,
      new_values: serializeDocument(item)
    });

    return sendJson(res, 200, { item: serializeDocument(item) });
  } catch (error) {
    return sendError(res, error, error?.name === 'ZodError' ? 400 : 500);
  }
}
