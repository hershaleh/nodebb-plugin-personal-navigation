'use strict';
const db = require.main.require('./src/database');
const meta = require.main.require('./src/meta');
const routeHelpers = require.main.require('./src/routes/helpers');
const plugin = {};
const MAX_ITEMS = 150;
const KEY_PREFIX = 'plugin:personal-navigation:';
const SETTINGS_ID = 'nodebb-plugin-personal-navigation';

function validUrl(url, allowExternal, origin) {
 if (url.startsWith('//') || url.startsWith('\\\\')) return false;
 if (url.startsWith('/')) return true;
 try {
  const parsed = new URL(url, origin);
  if (!['http:', 'https:'].includes(parsed.protocol)) return false;
  if (origin && parsed.origin === origin) return true;
  return allowExternal;
 } catch (err) { return false; }
}
function cleanItems(input, allowExternal, origin) {
 if (!Array.isArray(input) || input.length > MAX_ITEMS) throw new Error('[[error:invalid-data]]');
 const ids = new Set();
 return input.map((item) => {
  if (!item || typeof item !== 'object') throw new Error('[[error:invalid-data]]');
  const id = String(item.id || '').trim().slice(0, 80);
  const kind = item.kind === 'native' ? 'native' : 'custom';
  const key = kind === 'native' ? String(item.key || '').trim().slice(0, 100) : '';
  const label = String(item.label || '').trim().slice(0, 60);
  const url = String(item.url || '').trim().slice(0, 2048);
  const enabled = item.enabled !== false;
  const icon = kind === 'custom' && /^fa-[a-z0-9-]{2,50}$/.test(String(item.icon || '')) ? String(item.icon) : '';
  if (!id || ids.has(id) || !label || !url || (kind === 'native' && !key)) throw new Error('[[error:invalid-data]]');
  if (kind === 'custom' && !validUrl(url, allowExternal)) throw new Error('[[error:invalid-data]]');
  if (kind === 'native' && !validUrl(url, true) && url !== '#') throw new Error('[[error:invalid-data]]');
  ids.add(id);
  return { id, kind, ...(kind === 'native' ? { key } : { icon }), label, url, enabled };
 });
}
plugin.init = async ({ router }) => {
 routeHelpers.setupAdminPageRoute(router, '/admin/plugins/personal-navigation', (req, res) => {
  res.render('admin/plugins/personal-navigation', { title: 'התאמה אישית של התפריט' });
 });
};
plugin.addAdminNavigation = (header) => {
 header.plugins.push({ route: '/plugins/personal-navigation', icon: 'fa-list-ul', name: 'התאמה אישית של התפריט' });
 return header;
};
plugin.addRoutes = async ({ router, middleware, helpers }) => {
 routeHelpers.setupApiRoute(router, 'get', '/personal-navigation', [middleware.ensureLoggedIn], async (req, res) => {
  try {
   const [stored, settings] = await Promise.all([
    db.getObject(KEY_PREFIX + req.uid),
    meta.settings.get(SETTINGS_ID),
   ]);
   const allowExternalLinks = settings.allowExternalLinks === 'on';
   const savedItems = stored && Array.isArray(stored.items) ? stored.items : [];
   helpers.formatApiResponse(200, res, {
    items: savedItems.filter(item => item.kind === 'native' || validUrl(String(item.url || ''), allowExternalLinks, `${req.protocol}://${req.get('host')}`)),
    allowExternalLinks,
   });
  } catch (err) { helpers.formatApiResponse(500, res, err); }
 });
 routeHelpers.setupApiRoute(router, 'post', '/personal-navigation', [middleware.ensureLoggedIn], async (req, res) => {
  try {
   const settings = await meta.settings.get(SETTINGS_ID);
   const items = cleanItems(req.body && req.body.items, settings.allowExternalLinks === 'on', `${req.protocol}://${req.get('host')}`);
   await db.setObject(KEY_PREFIX + req.uid, { items });
   helpers.formatApiResponse(200, res, { items });
  } catch (err) {
   helpers.formatApiResponse(err.message === '[[error:invalid-data]]' ? 400 : 500, res, err);
  }
 });
};
module.exports = plugin;
