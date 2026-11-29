async function getBackendConfig() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['serverUrl', 'apiToken'], (res) => {
            const rawUrl = (res && res.serverUrl ? String(res.serverUrl).trim() : 'http://127.0.0.1:5000');
            const serverUrl = rawUrl.replace(/\/+$/, '') || 'http://127.0.0.1:5000';
            const apiToken = (res && res.apiToken ? String(res.apiToken).trim() : '');
            resolve({ serverUrl, apiToken });
        });
    });
}

async function backendFetch(path, options = {}) {
    const { serverUrl, apiToken } = await getBackendConfig();
    const headers = Object.assign({}, options.headers || {});
    if (apiToken) {
        headers['X-Sniper-Token'] = apiToken;
    }
    const resp = await fetch(`${serverUrl}${path}`, Object.assign({}, options, { headers }));
    return await resp.json();
}

let _lastSessionSyncTs = 0;

async function maybeSyncVintedSession(originUrl, csrfToken, userAgent) {
    if (!originUrl || !chrome.cookies) return;
    if (Date.now() - _lastSessionSyncTs < 600000) return; // Sync at most every 10 minutes
    try {
        const u = new URL(originUrl);
        const list = await chrome.cookies.getAll({ url: u.origin });
        if (!list || !list.length) return;
        const cookiesDict = {};
        for (const c of list) {
            if (c && c.name && c.value) cookiesDict[c.name] = c.value;
        }
        if (cookiesDict.access_token_web || cookiesDict._vinted_fr_session) {
            _lastSessionSyncTs = Date.now();
            await backendFetch('/api/erp/sync_vinted_session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    domain: u.hostname,
                    csrf_token: csrfToken || '',
                    user_agent: userAgent || '',
                    cookies: cookiesDict
                })
            });
        }
    } catch (e) {}
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (sender && sender.tab && sender.tab.url && sender.tab.url.includes('vinted.')) {
        maybeSyncVintedSession(sender.tab.url, msg.csrfToken || '', msg.userAgent || '');
    }

    if (msg.type === 'SYNC_VINTED_ORDERS') {
        backendFetch('/api/sync_my_orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                orders: msg.orders,
                reconcile_sold: msg.reconcile_sold !== false
            })
        }).then(data => sendResponse({ ok: true, data }))
          .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.type === 'SYNC_SOLD_ORDERS') {
        backendFetch('/api/erp/sync_sold_orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orders: msg.orders })
        }).then(data => sendResponse({ ok: true, data }))
          .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.type === 'PROCESS_INBOX_MESSAGES') {
        backendFetch('/api/erp/process_inbox_messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conversations: msg.conversations || [] })
        }).then(data => sendResponse({ ok: true, data }))
          .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.type === 'ANALYZE_VINTED_ITEM') {
        backendFetch('/api/manual_analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                url: msg.url,
                price: msg.price || '',
                title: msg.title || '',
                description: msg.description || '',
                photos: msg.photos || [],
                mark_bought: !!msg.markBought
            })
        }).then(async (data) => {
            if (msg.markBought && data.item && data.item.id) {
                try {
                    const uData = await backendFetch('/api/update_item', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: data.item.id, bought: true })
                    });
                    if (uData && uData.item) data.item = uData.item;
                } catch (e) {}
            }
            sendResponse({ ok: true, data });
        }).catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.type === 'GET_PENDING_RELIST') {
        backendFetch('/api/get_pending_relist')
            .then(data => sendResponse({ ok: true, data }))
            .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }

    if (msg.type === 'RUN_RELAY_HUNT') {
        runHomeIpRelayHunt(msg)
            .then(result => sendResponse(result))
            .catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
    }
});

// ============================================================================
// HOME-IP EDGE-RELAY HUNTER (€0 Proxy Architecture)
// Browser fetches Vinted catalog from user's residential IP -> Cloud runs Gemini AI
// ============================================================================
function setRelayHuntState(patch) {
    return new Promise((resolve) => {
        chrome.storage.local.get(['relayHuntState'], (res) => {
            const next = Object.assign({}, (res && res.relayHuntState) || {}, patch, { updatedAt: Date.now() });
            chrome.storage.local.set({ relayHuntState: next }, () => resolve(next));
        });
    });
}

async function findActiveVintedTab() {
    try {
        const tabs = await chrome.tabs.query({ url: '*://*.vinted.*/*' });
        if (!tabs || !tabs.length) return null;
        const active = tabs.find(t => t.active) || tabs[0];
        return active || null;
    } catch (e) {
        return null;
    }
}

function sendTabMessageSafe(tabId, payload) {
    return new Promise((resolve) => {
        try {
            chrome.tabs.sendMessage(tabId, payload, (resp) => {
                if (chrome.runtime.lastError || !resp) resolve(null);
                else resolve(resp);
            });
        } catch (e) {
            resolve(null);
        }
    });
}

async function fetchCatalogHomeIp(vintedTab, origin, query, minPrice, maxPrice, order, page) {
    // 1. Prefer relaying through an open Vinted tab (real browser session & home IP)
    if (vintedTab && vintedTab.id) {
        const viaTab = await sendTabMessageSafe(vintedTab.id, {
            action: 'FETCH_VINTED_CATALOG_RELAY',
            query,
            min_price: minPrice,
            max_price: maxPrice,
            order,
            page,
            per_page: 36
        });
        if (viaTab && viaTab.ok) {
            return { ok: true, origin: viaTab.origin || origin, items: viaTab.items || [] };
        }
    }

    // 2. Direct extension background fetch from user's home IP with stored Vinted cookies
    const params = new URLSearchParams({
        search_text: String(query || ''),
        order: String(order || 'price_low_to_high'),
        page: String(page || 1),
        per_page: '36',
    });
    if (minPrice) params.set('price_from', String(minPrice));
    if (maxPrice) params.set('price_to', String(maxPrice));
    const apiUrl = `${origin}/api/v2/catalog/items?${params.toString()}`;

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const resp = await fetch(apiUrl, {
                credentials: 'include',
                headers: { 'Accept': 'application/json' }
            });
            if (resp.ok) {
                const data = await resp.json();
                return { ok: true, origin, items: Array.isArray(data.items) ? data.items : [] };
            }
            if ((resp.status === 401 || resp.status === 403) && attempt === 0) {
                // Warm up Vinted session cookie once from home IP
                await fetch(`${origin}/`, { credentials: 'include' }).catch(() => {});
                await new Promise(r => setTimeout(r, 600));
                continue;
            }
            return { ok: false, status: resp.status, origin, items: [] };
        } catch (e) {
            return { ok: false, error: String(e), origin, items: [] };
        }
    }
    return { ok: false, origin, items: [] };
}

async function fetchItemDetailHomeIp(vintedTab, origin, itemId) {
    if (vintedTab && vintedTab.id) {
        const viaTab = await sendTabMessageSafe(vintedTab.id, {
            action: 'FETCH_VINTED_ITEM_DETAIL_RELAY',
            item_id: itemId
        });
        if (viaTab && viaTab.ok) return viaTab;
    }
    try {
        const resp = await fetch(`${origin}/api/v2/items/${itemId}`, {
            credentials: 'include',
            headers: { 'Accept': 'application/json' }
        });
        if (!resp.ok) return null;
        const d = await resp.json();
        const it = d.item || d || {};
        const photos = (it.photos || []).map(p => (p && (p.full_size_url || p.url)) || '').filter(Boolean);
        return {
            ok: true,
            description: it.description || '',
            photos: photos.slice(0, 6),
            seller: (it.user && it.user.login) || '',
            upload_age: ''
        };
    } catch (e) {
        return null;
    }
}

function normalizeCatalogItem(it, origin, fromNewest) {
    const iid = String(it.id || '');
    if (!iid) return null;
    let priceVal = 0;
    if (it.price && typeof it.price === 'object') {
        priceVal = parseFloat(String(it.price.amount || '0').replace(',', '.')) || 0;
    } else if (it.price !== undefined && it.price !== null) {
        priceVal = parseFloat(String(it.price).replace(',', '.')) || 0;
    }
    if (!priceVal || priceVal <= 0) return null;
    let url = String(it.url || '');
    if (url.startsWith('/')) url = `${origin}${url}`;
    if (!url) url = `${origin}/items/${iid}`;
    const photoObj = it.photo || (Array.isArray(it.photos) && it.photos[0]) || {};
    const thumb = (typeof photoObj === 'string') ? photoObj : (photoObj.full_size_url || photoObj.url || '');
    const brand = it.brand_title || (it.brand && it.brand.title) || '';
    return {
        id: iid,
        title: String(it.title || 'Untitled'),
        brand: String(brand || ''),
        price: Math.round(priceVal * 100) / 100,
        url,
        photo: thumb,
        vinted_photos: thumb ? [thumb] : [],
        description: '',
        seller: (it.user && it.user.login) || '',
        upload_age: '',
        from_newest: !!fromNewest
    };
}

async function runHomeIpRelayHunt(msg) {
    const query = String(msg.query || '').trim();
    const limit = Math.max(3, Math.min(10, parseInt(msg.limit || '8', 10) || 8));
    if (query.length < 2) {
        return { ok: false, error: 'Enter a product name (e.g. Logitech G29).' };
    }

    const { serverUrl, apiToken } = await getBackendConfig();
    if (!serverUrl || !apiToken) {
        return { ok: false, error: 'Configure your Cloud Server URL and API key first.' };
    }

    await setRelayHuntState({ running: true, pct: 8, msg: `Building AI search plan for "${query}"...`, query, error: '' });

    // 1. Ask Cloud SaaS for AI search plan (0 Vinted requests on cloud!)
    let planResp;
    try {
        planResp = await backendFetch('/api/hunter/plan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query,
                min_price: msg.min_price || '',
                max_price: msg.max_price || '',
                custom_excludes: msg.custom_excludes || '',
                limit
            })
        });
    } catch (e) {
        const err = 'Could not reach Cloud SaaS server. Check URL and wait ~30s if waking up.';
        await setRelayHuntState({ running: false, pct: 0, msg: '', error: err });
        return { ok: false, error: err };
    }

    if (!planResp || !planResp.ok || !planResp.plan) {
        const err = (planResp && planResp.message) || 'Failed to build hunt plan.';
        await setRelayHuntState({ running: false, pct: 0, msg: '', error: err });
        return { ok: false, error: err, data: planResp };
    }

    const plan = planResp.plan;
    const queries = (plan.search_queries && plan.search_queries.length) ? plan.search_queries : [query];
    const vintedTab = await findActiveVintedTab();
    let origin = 'https://www.vinted.it';
    if (vintedTab && vintedTab.url) {
        try { origin = new URL(vintedTab.url).origin; } catch (e) {}
    }

    // 2. Sweep Vinted catalog from user's home IP (max 4 requests)
    const sweepPlan = [
        [queries[0], 1, 'price_low_to_high'],
        [queries[0], 1, 'newest_first'],
        [queries[0], 2, 'price_low_to_high'],
    ];
    if (queries.length > 1) {
        sweepPlan.push([queries[1], 1, 'price_low_to_high']);
    }

    const poolMap = new Map();
    let totalScanned = 0;
    let sawRateLimit = false;

    for (let idx = 0; idx < sweepPlan.length; idx++) {
        const [sq, pg, orderMode] = sweepPlan[idx];
        const pct = 18 + Math.round(((idx + 1) / sweepPlan.length) * 34);
        await setRelayHuntState({ running: true, pct, msg: `Home-IP scan (${idx + 1}/${sweepPlan.length}): "${sq}"...` });

        const catRes = await fetchCatalogHomeIp(vintedTab, origin, sq, plan.min_price_eur, plan.max_price_eur, orderMode, pg);
        if (catRes.status === 429 || catRes.status === 403) {
            sawRateLimit = true;
            break;
        }
        if (catRes.ok && Array.isArray(catRes.items)) {
            totalScanned += catRes.items.length;
            for (const raw of catRes.items) {
                const norm = normalizeCatalogItem(raw, catRes.origin || origin, orderMode === 'newest_first');
                if (norm && !poolMap.has(norm.id)) {
                    poolMap.set(norm.id, norm);
                }
            }
        }
        if (idx < sweepPlan.length - 1) {
            await new Promise(r => setTimeout(r, 420));
        }
    }

    let itemsList = Array.from(poolMap.values());
    if (!itemsList.length) {
        const err = sawRateLimit
            ? 'Open any Vinted tab (logged in) and retry so your browser session cookies are fresh.'
            : `No active listings found on ${origin.replace('https://', '')} for "${plan.canonical_name}" (€${plan.min_price_eur}–€${plan.max_price_eur}).`;
        await setRelayHuntState({ running: false, pct: 0, msg: '', error: err });
        return { ok: false, error: err };
    }

    // 3. Enrich top 12 cheapest candidates with full descriptions + multi-angle photos from home IP
    itemsList.sort((a, b) => a.price - b.price);
    const toEnrich = itemsList.slice(0, 12);
    await setRelayHuntState({ running: true, pct: 62, msg: `Fetching details for ${toEnrich.length} top candidates (Home IP)...` });

    for (let i = 0; i < toEnrich.length; i++) {
        const cand = toEnrich[i];
        const det = await fetchItemDetailHomeIp(vintedTab, origin, cand.id);
        if (det && det.ok) {
            if (det.description) cand.description = det.description;
            if (det.photos && det.photos.length) {
                cand.vinted_photos = det.photos;
                cand.photo = det.photos[0];
            }
            if (det.seller) cand.seller = det.seller;
        }
        if (i < toEnrich.length - 1) {
            await new Promise(r => setTimeout(r, 180));
        }
    }

    // 4. Send candidates to Cloud SaaS for Gemini AI visual judging & saving to Dashboard Hunter tab
    await setRelayHuntState({ running: true, pct: 82, msg: `AI judging ${itemsList.length} listings on Cloud...` });
    let evalResp;
    try {
        evalResp = await backendFetch('/api/hunter/evaluate_relay', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query,
                plan,
                items: itemsList.slice(0, 60),
                limit,
                catalog_scanned: totalScanned,
                send_telegram: false
            })
        });
    } catch (e) {
        const err = 'Cloud AI evaluation request failed. Please retry.';
        await setRelayHuntState({ running: false, pct: 0, msg: '', error: err });
        return { ok: false, error: err };
    }

    if (!evalResp || !evalResp.ok || !evalResp.hunt) {
        const err = (evalResp && evalResp.message) || 'AI evaluation failed.';
        await setRelayHuntState({ running: false, pct: 0, msg: '', error: err });
        return { ok: false, error: err, data: evalResp };
    }

    const winners = (evalResp.hunt.results || []).length;
    await setRelayHuntState({
        running: false,
        pct: 100,
        msg: `Found ${winners} verified deals (saved to Dashboard Hunter tab)`,
        hunt: evalResp.hunt,
        error: ''
    });
    return { ok: true, hunt: evalResp.hunt };
}
