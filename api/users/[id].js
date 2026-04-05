import mongoose from 'mongoose';
import User from '../../models/User.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, parseRequestBody, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { userUpdateSchema } from '../../lib/server/validation.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['PUT', 'DELETE'])) return;

  try {
    await connectToDatabase();
    const { id } = req.query;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendJson(res, 400, { error: 'Invalid user id' });
    }

    const user = await User.findById(id);
    if (!user) {
      return sendJson(res, 404, { error: 'User not found' });
    }

    const actor = getActorFromRequest(req);
    const oldValues = serializeDocument(user);

    if (req.method === 'DELETE') {
      await user.deleteOne();
      await logAudit({
        user_id: actor.user_id,
        user_name: actor.user_name,
        action_type: 'user_deleted',
        table_name: 'users',
        record_id: id,
        old_values: oldValues
      });
      return sendJson(res, 200, { success: true });
    }

    const payload = userUpdateSchema.parse(await parseRequestBody(req));
    Object.assign(user, payload);
    await user.save();

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: payload.role ? 'user_role_updated' : 'user_updated',
      table_name: 'users',
      record_id: id,
      old_values: oldValues,
      new_values: serializeDocument(user)
    });

    return sendJson(res, 200, { user: serializeDocument(user) });
  } catch (error) {
    return sendError(res, error, error?.name === 'ZodError' ? 400 : 500);
  }
}
