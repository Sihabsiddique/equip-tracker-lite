import Item from '../../models/Item.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, parseRequestBody, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { assetPayloadSchema } from '../../lib/server/validation.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  try {
    await connectToDatabase();

    if (req.method === 'GET') {
      const page = Math.max(Number(req.query.page || 1), 1);
      const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 5000);
      const skip = (page - 1) * limit;
      const filter = {};

      if (req.query.division) filter.division = req.query.division;
      if (req.query.district) filter.district = req.query.district;
      if (req.query.type) filter.type = req.query.type;
      if (req.query.status) filter.status = req.query.status;
      if (req.query.search) {
        const search = new RegExp(req.query.search, 'i');
        filter.$or = [{ name: search }, { pop_location: search }, { district: search }];
      }

      const [items, total] = await Promise.all([
        Item.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit).lean(),
        Item.countDocuments(filter)
      ]);

      return sendJson(res, 200, {
        items: serializeDocument(items),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1)
        }
      });
    }

    const actor = getActorFromRequest(req);
    const payload = assetPayloadSchema.parse(await parseRequestBody(req));
    const item = await Item.create({
      ...payload,
      created_by: actor.user_id,
      replacement_times: payload.replacement_times ?? 0
    });

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: 'item_created',
      table_name: 'items',
      record_id: item.id,
      new_values: serializeDocument(item)
    });

    return sendJson(res, 201, { item: serializeDocument(item) });
  } catch (error) {
    return sendError(res, error, error?.name === 'ZodError' ? 400 : 500);
  }
}
