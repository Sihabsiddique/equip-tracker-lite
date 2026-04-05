import mongoose from 'mongoose';
import Invitation from '../../models/Invitation.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['DELETE'])) return;

  try {
    await connectToDatabase();
    const { id } = req.query;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendJson(res, 400, { error: 'Invalid invitation id' });
    }

    const invitation = await Invitation.findById(id);
    if (!invitation) {
      return sendJson(res, 404, { error: 'Invitation not found' });
    }

    const actor = getActorFromRequest(req);
    const oldValues = serializeDocument(invitation);
    await invitation.deleteOne();

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: 'invitation_deleted',
      table_name: 'invitations',
      record_id: id,
      old_values: oldValues
    });

    return sendJson(res, 200, { success: true });
  } catch (error) {
    return sendError(res, error);
  }
}
