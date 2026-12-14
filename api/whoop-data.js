// WHOOP proxy + refresh (merged with the former api/whoop-refresh.js to
// stay within Vercel's 12-function cap; /api/whoop-refresh is rewritten
// here with ?action=refresh in vercel.json).
// Note: WHOOP moved most endpoints to v2; only /cycle still works on v1.
import { refreshGrant, refreshStoredTokens, saveWhoopTokens, loadWhoopTokens } from '../lib/whoop-server.js';
import { dashboardSecretOk, hasServerKey } from '../lib/server-store.js';

async function handleRefresh(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-dashboard-secret');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const clientRefresh = body && body.refresh_token;
  const trusted = dashboardSecretOk(req) && hasServerKey();
  try {
    // Trusted caller (sent the dashboard secret): use and keep the ONE
    // server-side token chain (see lib/whoop-server.js). If the server
    // has no chain yet, seed it from the browser's refresh token.
    if (trusted) {
      const stored = await loadWhoopTokens().catch(() => null);
      if (stored && stored.refresh) {
        try { return res.status(200).json(await refreshStoredTokens()); }
        catch (e) { if (!clientRefresh) throw e; /* stored chain dead -> fall through to the browser's token */ }
      }
      if (!clientRefresh) return res.status(400).json({ error: 'refresh_token required' });
      const j = await refreshGrant(clientRefresh);
      await saveWhoopTokens({ access: j.access_token, refresh: j.refresh_token || clientRefresh, expires: Date.now() + (Number(j.expires_in) || 3500) * 1000 }).catch(() => {});
      return res.status(200).json(j);
    }
    if (!clientRefresh) return res.status(400).json({ error: 'refresh_token required' });
    return res.status(200).json(await refreshGrant(clientRefresh));
  } catch (e) {
    return res.status(500).json({ error: 'refresh failed: ' + (e.code || e.message || String(e)) });
  }
}

export default async function handler(req, res) {
  if (req.query && req.query.action === 'refresh') return handleRefresh(req, res);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'missing bearer token' });
  const path = (req.query && req.query.path) || '';
  if (!path || !path.startsWith('/')) return res.status(400).json({ error: 'path required' });
  const fwd = new URLSearchParams();
  for (const [k, v] of Object.entries(req.query || {})) {
    if (k !== 'path' && k !== 'action') fwd.set(k, String(v));
  }
  const qs = fwd.toString();
  const base = path.startsWith('/cycle')
    ? 'https://api.prod.whoop.com/developer/v1'
    : 'https://api.prod.whoop.com/developer/v2';
  const url = base + path + (qs ? '?' + qs : '');
  try {
    const r = await fetch(url, {
      headers: { 'Authorization': auth, 'Accept': 'application/json' },
    });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json');
    return res.send(text);
  } catch (e) {
    return res.status(500).json({ error: 'proxy fetch failed: ' + (e.message || String(e)) });
  }
}
