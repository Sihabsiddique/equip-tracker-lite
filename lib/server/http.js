export function sendJson(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

export function sendError(res, error, status = 500) {
  const message = error instanceof Error ? error.message : 'Unexpected server error';
  return sendJson(res, status, { error: message });
}

export function allowMethods(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    sendJson(res, 405, { error: `Method ${req.method} not allowed` });
    return false;
  }

  return true;
}

export async function parseRequestBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function serializeDocument(input) {
  if (!input) return input;

  if (Array.isArray(input)) {
    return input.map((entry) => serializeDocument(entry));
  }

  const doc = typeof input.toObject === 'function' ? input.toObject() : { ...input };

  if (doc._id) {
    doc.id = String(doc._id);
    delete doc._id;
  }

  if (doc.item_id && typeof doc.item_id !== 'string') {
    doc.item_id = String(doc.item_id);
  }

  delete doc.__v;
  return doc;
}

export function getActorFromRequest(req) {
  return {
    user_id: req.headers['x-user-id'] || null,
    user_email: req.headers['x-user-email'] || null,
    user_name: req.headers['x-user-name'] || 'System',
    user_role: req.headers['x-user-role'] || 'admin',
  };
}
