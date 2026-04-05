import mongoose from 'mongoose';
import Item from '../../models/Item.js';
import Replacement from '../../models/Replacement.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, parseRequestBody, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { replacementPayloadSchema } from '../../lib/server/validation.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  try {
    await connectToDatabase();

    if (req.method === 'GET') {
      const replacements = await Replacement.find({}).sort({ replacement_date: -1, created_at: -1 }).lean();
      return sendJson(res, 200, { replacements: serializeDocument(replacements) });
    }

    const actor = getActorFromRequest(req);
    const payload = replacementPayloadSchema.parse(await parseRequestBody(req));

    if (!mongoose.Types.ObjectId.isValid(payload.itemId)) {
      return sendJson(res, 400, { error: 'Invalid item id' });
    }

    const item = await Item.findById(payload.itemId);
    if (!item) {
      return sendJson(res, 404, { error: 'Item not found' });
    }

    const replacement = await Replacement.create({
      item_id: item._id,
      name: item.name,
      division: item.division,
      district: item.district,
      pop_location: item.pop_location,
      original_brand: item.brand,
      original_model: item.model,
      replacement_brand: payload.replacement_brand,
      replacement_model: payload.replacement_model,
      replacement_description: payload.replacement_description || null,
      replacement_qty: payload.replacement_qty,
      replacement_date: payload.replacement_date,
      reasons_of_replacement: payload.reasons_of_replacement,
      verified_by: payload.verified_by || null,
      remarks: payload.remarks || item.remarks || null
    });

    item.replacement_brand = payload.replacement_brand;
    item.replacement_model = payload.replacement_model;
    item.replacement_description = payload.replacement_description || null;
    item.replacement_qty = payload.replacement_qty;
    item.replacement_date = payload.replacement_date;
    item.reasons_of_replacement = payload.reasons_of_replacement;
    item.verified_by = payload.verified_by || null;
    item.remarks = payload.remarks || item.remarks || null;
    item.status = 'Replaced';
    item.replacement_times = (item.replacement_times || 0) + 1;
    await item.save();

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: 'replacement_recorded',
      table_name: 'replacements',
      record_id: replacement.id,
      new_values: serializeDocument(replacement),
      metadata: { item_id: String(item._id) }
    });

    return sendJson(res, 201, {
      replacement: serializeDocument(replacement),
      item: serializeDocument(item)
    });
  } catch (error) {
    return sendError(res, error, error?.name === 'ZodError' ? 400 : 500);
  }
}
