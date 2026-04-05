import User from '../../models/User.js';
import { connectToDatabase } from '../../lib/server/mongodb.js';
import { allowMethods, sendError, sendJson, serializeDocument } from '../../lib/server/http.js';

async function ensureDemoAdminUser() {
  const email = process.env.VITE_DEMO_USER_EMAIL || 'admin@example.com';
  const fullName = process.env.VITE_DEMO_USER_NAME || 'Demo Admin';

  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      full_name: fullName,
      email,
      role: 'admin',
      division: 'Head Office'
    });
  }
}

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET'])) return;

  try {
    await connectToDatabase();
    await ensureDemoAdminUser();
    const users = await User.find({}).sort({ created_at: -1 }).lean();
    return sendJson(res, 200, { users: serializeDocument(users) });
  } catch (error) {
    return sendError(res, error);
  }
}
