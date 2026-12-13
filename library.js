'use strict';

const db = require.main.require('./src/database');
const routeHelpers = require.main.require('./src/routes/helpers');

const plugin = {};
const MAX_ITEMS = 50;
const KEY_PREFIX = 'plugin:personal-navigation:';

function cleanItems(input) {
    if (!Array.isArray(input) || input.length > MAX_ITEMS) {
        throw new Error('[[error:invalid-data]]');
    }
    const ids = new Set();
    return input.map((item) => {
        if (!item || typeof item !== 'object') {
            throw new Error('[[error:invalid-data]]');
        }
        const id = String(item.id || '').trim().slice(0, 80);
        const label = String(item.label || '').trim().slice(0, 60);
        const url = String(item.url || '').trim().slice(0, 2048);
        const enabled = item.enabled !== false;
        if (!id || ids.has(id) || !label || !url) {
            throw new Error('[[error:invalid-data]]');
        }
        ids.add(id);
        if (url.startsWith('//') || url.startsWith('\\\\')) {
            throw new Error('[[error:invalid-data]]');
        }
        if (!url.startsWith('/')) {
            let parsed;
            try {
                parsed = new URL(url);
            } catch (error) {
                throw new Error('[[error:invalid-data]]');
            }
            if (!['http:', 'https:'].includes(parsed.protocol)) {
                throw new Error('[[error:invalid-data]]');
            }
        }
        return { id, label, url, enabled };
    });
}

plugin.addRoutes = async ({ router, middleware, helpers }) => {
    routeHelpers.setupApiRoute(router, 'get', '/personal-navigation',
        [middleware.ensureLoggedIn], async (req, res) => {
            try {
                const stored = await db.getObject(KEY_PREFIX + req.uid);
                helpers.formatApiResponse(200, res, {
                    items: stored && Array.isArray(stored.items) ? stored.items : [],
                });
            } catch (err) {
                helpers.formatApiResponse(500, res, err);
            }
        });

    routeHelpers.setupApiRoute(router, 'post', '/personal-navigation',
        [middleware.ensureLoggedIn], async (req, res) => {
            try {
                const items = cleanItems(req.body && req.body.items);
                await db.setObject(KEY_PREFIX + req.uid, { items });
                helpers.formatApiResponse(200, res, { items });
            } catch (err) {
                helpers.formatApiResponse(
                    err.message === '[[error:invalid-data]]' ? 400 : 500,
                    res,
                    err
                );
            }
        });
};

module.exports = plugin;
