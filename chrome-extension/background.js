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
            body: JSON.stringify({ orders: msg.orders })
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
});
