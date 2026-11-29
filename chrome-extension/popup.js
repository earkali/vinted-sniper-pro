let API_BASE = "";
let API_TOKEN = "";
let currentTab = null;
let scrapedItem = null;

function authHeaders(extra = {}) {
    const h = Object.assign({}, extra);
    if (API_TOKEN) h["X-Sniper-Token"] = API_TOKEN;
    return h;
}

function showConnFeedback(msg, kind) {
    const el = document.getElementById("connFeedback");
    if (!el) return;
    el.className = "conn-feedback " + (kind || "info");
    el.innerText = msg;
    el.style.display = "block";
}

function loadSavedConnectionConfig() {
    return new Promise((resolve) => {
        chrome.storage.local.get(["serverUrl", "apiToken"], (res) => {
            if (res && res.serverUrl) API_BASE = String(res.serverUrl).trim().replace(/\/+$/, "");
            if (res && res.apiToken) API_TOKEN = String(res.apiToken).trim();
            document.getElementById("inpServerUrl").value = API_BASE;
            document.getElementById("inpApiToken").value = API_TOKEN;
            if (!API_BASE || !API_TOKEN) {
                const det = document.getElementById("cfgDetails");
                if (det) det.open = true;
            }
            resolve();
        });
    });
}

async function verifyConnectionAndRefresh(showExplicitToast) {
    const dot = document.getElementById("connDot");
    const txt = document.getElementById("connText");

    if (!API_BASE) {
        dot.className = "status-dot offline";
        txt.innerText = "Not Connected";
        if (showExplicitToast) showConnFeedback("Enter your Cloud Server URL (e.g. https://vinted-sniper-pro.onrender.com).", "err");
        return false;
    }

    if (showExplicitToast) {
        dot.className = "status-dot warn";
        txt.innerText = "Testing...";
        showConnFeedback("Testing connection to " + API_BASE + "...", "info");
    }

    try {
        // 1. Verify exact user identity & plan via /api/saas/me
        const meRes = await fetch(`${API_BASE}/api/saas/me`, { headers: authHeaders() });
        const meData = await meRes.json().catch(() => ({}));

        if (meRes.status === 401 || (meData && meData.auth_required)) {
            dot.className = "status-dot offline";
            txt.innerText = "Invalid API Key";
            const det = document.getElementById("cfgDetails");
            if (det) det.open = true;
            showConnFeedback("Authentication failed. Copy your personal vsp_live_... key from /billing.", "err");
            return false;
        }

        if (!meRes.ok || !meData.ok || !meData.user) {
            dot.className = "status-dot offline";
            txt.innerText = "Error " + meRes.status;
            showConnFeedback("Server responded with HTTP " + meRes.status + ". Check your Server URL.", "err");
            return false;
        }

        const u = meData.user;
        const planUpper = String(u.plan_id || "free").toUpperCase();
        const byokTag = u.has_byok_gemini ? " · BYOK" : "";
        dot.className = "status-dot";
        txt.innerText = `@${u.username} · ${planUpper}`;
        showConnFeedback(`Connected as @${u.username} (${planUpper}${byokTag}). Ready to use.`, "ok");

        // 2. Pull live dashboard counters
        const res = await fetch(`${API_BASE}/api/state?filter=approved`, { headers: authHeaders() });
        if (res.ok) {
            const data = await res.json();
            document.getElementById("stApproved").innerText = data.counts?.approved || 0;
            document.getElementById("stInv").innerText = data.counts?.inventory || 0;

            const modeMap = { 1: "Live", 2: "Balanced", 3: "Eco" };
            document.getElementById("modeLabel").innerText = modeMap[data.mode] || "Live";

            const lockBtn = document.getElementById("btnToggleLock");
            lockBtn.innerText = data.auto_lock_enabled ? "Auto-Lock: ON" : "Auto-Lock: OFF";
            lockBtn.style.borderColor = data.auto_lock_enabled ? "rgba(48,209,88,0.5)" : "rgba(255,69,58,0.4)";
        }

        try {
            const erpRes = await fetch(`${API_BASE}/api/erp/overview`, { headers: authHeaders() });
            const erpData = await erpRes.json();
            if (erpData && erpData.ok) {
                document.getElementById("stSelling").innerText = (erpData.product_folders || []).length;
            }
        } catch (e) {}

        return true;
    } catch (e) {
        dot.className = "status-dot offline";
        txt.innerText = "Unreachable";
        showConnFeedback("Cannot reach server. Check the URL (include https://). If hosted on Render Free, wait ~30s for wake-up and try again.", "err");
        return false;
    }
}

async function detectActiveVintedTab() {
    try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tabs || !tabs[0] || !tabs[0].url) return;
        currentTab = tabs[0];
        if (!currentTab.url.includes("vinted.") || !currentTab.url.includes("/items/")) return;

        document.getElementById("activeItemCard").style.display = "block";
        chrome.tabs.sendMessage(currentTab.id, { action: "GET_ITEM_PAGE_INTEL" }, (resp) => {
            if (chrome.runtime.lastError || !resp) {
                const idMatch = currentTab.url.match(/\/items\/(\d+)/);
                scrapedItem = {
                    url: currentTab.url.split("?")[0],
                    item_id: idMatch ? idMatch[1] : "",
                    title: currentTab.title.split("|")[0].trim(),
                    price: 0,
                    photos: [],
                    description: ""
                };
            } else {
                scrapedItem = resp;
            }
            document.getElementById("itemTitle").innerText = scrapedItem.title || "Vinted Listing";
            document.getElementById("itemPrice").innerText = scrapedItem.price ? `€${scrapedItem.price}` : "Auto-detecting price";
            const photos = scrapedItem.photos || [];
            document.getElementById("itemPhotoCount").innerText = `${photos.length} photos`;
            document.getElementById("itemPhotoStrip").innerHTML = photos.map(u => `<img src="${u}" />`).join("");
        });
    } catch (e) {}
}

document.getElementById("btnInstantLock").addEventListener("click", async () => {
    if (!currentTab) return;
    chrome.tabs.sendMessage(currentTab.id, { action: "TRIGGER_TURBO_LOCK" }, () => {
        if (chrome.runtime.lastError) {
            const sep = currentTab.url.includes("?") ? "&" : "?";
            chrome.tabs.update(currentTab.id, { url: currentTab.url + sep + "autolock=1" });
        }
        window.close();
    });
});

async function sendItemToBackend(markBought) {
    if (!scrapedItem) return;
    const resBox = document.getElementById("itemResultBox");
    if (!API_BASE || !API_TOKEN) {
        resBox.style.display = "block";
        resBox.innerText = "Connect your Cloud Server URL and API key below first.";
        const det = document.getElementById("cfgDetails");
        if (det) det.open = true;
        return;
    }

    const btnA = document.getElementById("btnAiAnalyze");
    const btnB = document.getElementById("btnAddInventory");
    btnA.disabled = true;
    btnB.disabled = true;
    resBox.style.display = "block";
    resBox.innerText = markBought
        ? "Saving to inventory and running AI appraisal..."
        : "Running AI visual appraisal and market check...";

    try {
        const res = await fetch(`${API_BASE}/api/manual_analyze`, {
            method: "POST",
            headers: authHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
                url: scrapedItem.url,
                price: scrapedItem.price || "",
                title: scrapedItem.title || "",
                description: scrapedItem.description || "",
                photos: scrapedItem.photos || [],
                mark_bought: markBought
            })
        });
        const data = await res.json();
        if (data && (data.upgrade_required || data.quota_exceeded)) {
            resBox.innerText = `${data.message || "Plan upgrade required."}\n\nManage plan at: ${API_BASE}/billing`;
            btnA.disabled = false;
            btnB.disabled = false;
            return;
        }
        const analysisText = data.item?.analysis ? `\n\n${data.item.analysis}` : "";
        resBox.innerText = (data.message || "Done") + analysisText;
        verifyConnectionAndRefresh(false);
    } catch (e) {
        resBox.innerText = "Connection failed. Check your Server URL and API key.";
    }
    btnA.disabled = false;
    btnB.disabled = false;
}

document.getElementById("btnAiAnalyze").addEventListener("click", () => sendItemToBackend(false));
document.getElementById("btnAddInventory").addEventListener("click", () => sendItemToBackend(true));

document.getElementById("btnSyncOrders").addEventListener("click", async () => {
    try {
        if (API_BASE) await fetch(`${API_BASE}/api/sync_inventory_now`, { method: "POST", headers: authHeaders() });
    } catch (e) {}
    const targetUrl = "https://www.vinted.it/my_orders?type=purchased&order_type=purchased&autosync=1";
    if (currentTab && currentTab.url && currentTab.url.includes("/my_orders") && !currentTab.url.includes("sold")) {
        chrome.tabs.sendMessage(currentTab.id, { action: "TRIGGER_ORDERS_SYNC" }, () => {
            if (chrome.runtime.lastError) chrome.tabs.update(currentTab.id, { url: targetUrl });
            window.close();
        });
    } else {
        chrome.tabs.create({ url: targetUrl, active: true });
        window.close();
    }
});

document.getElementById("btnSyncSold").addEventListener("click", () => {
    const soldUrl = "https://www.vinted.it/my_orders?type=sold&order_type=sold&autosync=1";
    if (currentTab && currentTab.url && currentTab.url.includes("order_type=sold")) {
        chrome.tabs.sendMessage(currentTab.id, { action: "TRIGGER_ORDERS_SYNC" }, () => {
            if (chrome.runtime.lastError) chrome.tabs.update(currentTab.id, { url: soldUrl });
            window.close();
        });
    } else {
        chrome.tabs.create({ url: soldUrl, active: true });
        window.close();
    }
});

document.getElementById("btnScanInbox").addEventListener("click", () => {
    if (currentTab && currentTab.url && currentTab.url.includes("vinted.")) {
        chrome.tabs.sendMessage(currentTab.id, { action: "TRIGGER_INBOX_AUTOREPLY" }, () => {
            window.close();
        });
    } else {
        chrome.tabs.create({ url: "https://www.vinted.it/inbox?autoreply=1", active: true });
        window.close();
    }
});

document.getElementById("btnToggleLock").addEventListener("click", async () => {
    if (!API_BASE) return;
    await fetch(`${API_BASE}/api/toggle_autolock`, { method: "POST", headers: authHeaders() });
    verifyConnectionAndRefresh(false);
});

document.getElementById("btnOpenDashboard").addEventListener("click", () => {
    chrome.tabs.create({ url: API_BASE || "https://vinted-sniper-pro.onrender.com", active: true });
    window.close();
});

document.getElementById("btnSaveServerCfg").addEventListener("click", async () => {
    const btn = document.getElementById("btnSaveServerCfg");
    let newUrl = (document.getElementById("inpServerUrl").value || "").trim().replace(/\/+$/, "");
    if (newUrl && !newUrl.startsWith("http://") && !newUrl.startsWith("https://")) {
        newUrl = "https://" + newUrl;
        document.getElementById("inpServerUrl").value = newUrl;
    }
    const newTok = (document.getElementById("inpApiToken").value || "").trim();
    btn.disabled = true;
    btn.innerText = "Connecting...";
    chrome.storage.local.set({ serverUrl: newUrl, apiToken: newTok }, async () => {
        API_BASE = newUrl;
        API_TOKEN = newTok;
        await verifyConnectionAndRefresh(true);
        btn.disabled = false;
        btn.innerText = "Save & Test Connection";
    });
});

// ============================================================================
// HOME-IP EDGE-RELAY HUNTER UI (€0 Proxy — Scans via User Browser IP)
// ============================================================================
function escapeHtmlPopup(s) {
    return String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function renderRelayState(st) {
    const progBox = document.getElementById("relayProgBox");
    const progMsg = document.getElementById("relayProgMsg");
    const progPct = document.getElementById("relayProgPct");
    const progFill = document.getElementById("relayProgFill");
    const fb = document.getElementById("relayFeedback");
    const listEl = document.getElementById("relayResultsList");
    const btn = document.getElementById("btnRunRelayHunt");
    if (!st) return;

    if (st.query && !document.getElementById("inpRelayQuery").value) {
        document.getElementById("inpRelayQuery").value = st.query;
    }

    if (st.running) {
        progBox.style.display = "block";
        progMsg.innerText = st.msg || "Scanning from Home IP...";
        progPct.innerText = (st.pct || 10) + "%";
        progFill.style.width = (st.pct || 10) + "%";
        fb.style.display = "none";
        btn.disabled = true;
        btn.innerText = "Scanning...";
    } else {
        progBox.style.display = "none";
        btn.disabled = false;
        btn.innerText = "Hunt";
        if (st.error) {
            fb.className = "conn-feedback err";
            fb.innerText = st.error;
            fb.style.display = "block";
        } else if (st.msg) {
            fb.className = "conn-feedback ok";
            fb.innerText = st.msg;
            fb.style.display = "block";
        }
    }

    const items = (st.hunt && Array.isArray(st.hunt.results)) ? st.hunt.results : [];
    if (items.length) {
        listEl.style.display = "flex";
        listEl.innerHTML = items.slice(0, 6).map((it) => {
            const imgTag = it.photo ? `<img src="${escapeHtmlPopup(it.photo)}" />` : `<img src="icon.png" />`;
            const sav = Number(it.savings_eur || 0);
            const savTxt = sav >= 0 ? `−€${sav}` : `+€${Math.abs(sav)}`;
            return `<div class="relay-item" data-url="${escapeHtmlPopup(it.url)}">` +
                imgTag +
                `<div class="relay-item-info">` +
                    `<div class="relay-item-title">${escapeHtmlPopup(it.title)}</div>` +
                    `<div class="relay-item-meta"><span>€${it.price}</span><span>·</span><span>mkt ~€${it.est_market_eur} (${savTxt})</span></div>` +
                `</div>` +
                `<span class="relay-score">${it.score}</span>` +
            `</div>`;
        }).join("");
        listEl.querySelectorAll(".relay-item").forEach((row) => {
            row.addEventListener("click", () => {
                const u = row.getAttribute("data-url");
                if (u) chrome.tabs.create({ url: u, active: true });
            });
        });
    } else {
        listEl.style.display = "none";
        listEl.innerHTML = "";
    }
}

function triggerRelayHunt() {
    const query = (document.getElementById("inpRelayQuery").value || "").trim();
    const fb = document.getElementById("relayFeedback");
    if (query.length < 2) {
        fb.className = "conn-feedback err";
        fb.innerText = "Enter a product name (e.g. Logitech G29 or Nintendo 3DS).";
        fb.style.display = "block";
        return;
    }
    if (!API_BASE || !API_TOKEN) {
        fb.className = "conn-feedback err";
        fb.innerText = "Connect your Cloud Server URL and API key below first.";
        fb.style.display = "block";
        const det = document.getElementById("cfgDetails");
        if (det) det.open = true;
        return;
    }
    renderRelayState({ running: true, pct: 8, msg: `Starting Home-IP hunt for "${query}"...`, query });
    chrome.runtime.sendMessage({ type: "RUN_RELAY_HUNT", query, limit: 8 }, (resp) => {
        if (chrome.runtime.lastError) {
            renderRelayState({ running: false, error: chrome.runtime.lastError.message || "Extension error." });
            return;
        }
        if (resp && !resp.ok && resp.error) {
            renderRelayState({ running: false, error: resp.error });
        }
    });
}

document.getElementById("btnRunRelayHunt").addEventListener("click", triggerRelayHunt);
document.getElementById("inpRelayQuery").addEventListener("keydown", (e) => {
    if (e.key === "Enter") triggerRelayHunt();
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.relayHuntState && changes.relayHuntState.newValue) {
        renderRelayState(changes.relayHuntState.newValue);
    }
});

chrome.storage.local.get(["relayHuntState"], (res) => {
    if (res && res.relayHuntState) {
        // Auto-clear stale running flag older than 3 minutes
        const st = res.relayHuntState;
        if (st.running && Date.now() - (st.updatedAt || 0) > 180000) {
            st.running = false;
        }
        renderRelayState(st);
    }
});

loadSavedConnectionConfig().then(() => {
    verifyConnectionAndRefresh(false);
    detectActiveVintedTab();
});
