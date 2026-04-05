import { randomUUID } from 'node:crypto';
import Invitation from '../../models/Invitation.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, getActorFromRequest, parseRequestBody, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';
import { invitationSchema } from '../../lib/server/validation.js';
import { logAudit } from '../../lib/server/audit.js';

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;

  try {
    await connectToDatabase();

    if (req.method === 'GET') {
      const invitations = await Invitation.find({
        used: false,
        expires_at: { $gt: new Date().toISOString() }
      }).sort({ created_at: -1 }).lean();

      return sendJson(res, 200, { invitations: serializeDocument(invitations) });
    }

    const actor = getActorFromRequest(req);
    const payload = invitationSchema.parse(await parseRequestBody(req));
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invitation = await Invitation.create({
      email: payload.email,
      role: payload.role,
      token: randomUUID(),
      expires_at: expiresAt.toISOString(),
      used: false
    });

    await logAudit({
      user_id: actor.user_id,
      user_name: actor.user_name,
      action_type: 'invitation_created',
      table_name: 'invitations',
      record_id: invitation.id,
      new_values: serializeDocument(invitation)
    });

    return sendJson(res, 201, { invitation: serializeDocument(invitation) });
  } catch (error) {
    return sendError(res, error, error?.name === 'ZodError' ? 400 : 500);
  }
}
