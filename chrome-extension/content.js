// Vinted Sniper Pro — Cloud Extension Content Script (Fast Checkout, Order Sync & Home-IP Edge Relay)

function fireReactClick(el) {
    if (!el) return;
    try { el.focus(); } catch (e) {}
    const opts = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    el.click();
}

let _vsBannerHideTimer = null;

function ensureBannerStyles() {
    if (document.getElementById('vs-banner-styles')) return;
    const style = document.createElement('style');
    style.id = 'vs-banner-styles';
    style.textContent = `
        @keyframes vsToastEnter {
            0% { opacity: 0; transform: translate(-50%, -14px) scale(0.96); }
            100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
        }
        @keyframes vsSpin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        @keyframes vsShimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(220%); }
        }
        @keyframes vsPulse {
            0%, 100% { opacity: 0.45; transform: scale(0.92); }
            50% { opacity: 1; transform: scale(1.08); }
        }
        #vs-turbo-lock-banner {
            position: fixed;
            top: 16px;
            left: 50%;
            transform: translateX(-50%);
            z-index: 2147483647;
            display: flex;
            align-items: center;
            gap: 10px;
            max-width: min(520px, calc(100vw - 28px));
            padding: 10px 14px 10px 13px;
            border-radius: 10px;
            background: rgba(10, 10, 10, 0.94);
            color: #ededed;
            border: 1px solid #2e2e2e;
            box-shadow: 0 18px 44px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
            backdrop-filter: blur(18px);
            -webkit-backdrop-filter: blur(18px);
            font-family: 'Geist', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            font-size: 12.5px;
            font-weight: 500;
            letter-spacing: -0.02em;
            line-height: 1.35;
            overflow: hidden;
            pointer-events: auto;
            animation: vsToastEnter 0.24s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            transition: opacity 0.22s ease, transform 0.22s ease, border-color 0.2s ease;
        }
        #vs-turbo-lock-banner.vs-hiding {
            opacity: 0 !important;
            transform: translate(-50%, -10px) scale(0.97) !important;
            pointer-events: none;
        }
        #vs-turbo-lock-banner .vs-shimmer {
            position: absolute;
            top: 0;
            left: 0;
            width: 45%;
            height: 1.5px;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.72), transparent);
            animation: vsShimmer 1.6s ease-in-out infinite;
            pointer-events: none;
            display: none;
        }
        #vs-turbo-lock-banner[data-variant="loading"] .vs-shimmer {
            display: block;
        }
        #vs-turbo-lock-banner[data-variant="success"] {
            border-color: rgba(48, 209, 88, 0.42);
        }
        #vs-turbo-lock-banner[data-variant="error"] {
            border-color: rgba(255, 69, 58, 0.48);
        }
        #vs-turbo-lock-banner[data-variant="warn"] {
            border-color: rgba(245, 166, 35, 0.45);
        }
        #vs-turbo-lock-banner .vs-icon-slot {
            width: 16px;
            height: 16px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        #vs-turbo-lock-banner .vs-spinner {
            width: 13px;
            height: 13px;
            border-radius: 50%;
            border: 1.7px solid rgba(255, 255, 255, 0.2);
            border-top-color: #ededed;
            animation: vsSpin 0.72s linear infinite;
        }
        #vs-turbo-lock-banner .vs-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #ededed;
            animation: vsPulse 1.8s ease-in-out infinite;
        }
        #vs-turbo-lock-banner .vs-tag {
            font-family: ui-monospace, 'SF Mono', Menlo, monospace;
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.04em;
            color: #888888;
            padding: 1px 5px;
            border-radius: 4px;
            background: #141414;
            border: 1px solid #262626;
            flex-shrink: 0;
        }
        #vs-turbo-lock-banner .vs-msg {
            color: #f5f5f7;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 360px;
        }
        #vs-turbo-lock-banner .vs-close {
            margin-left: 2px;
            width: 20px;
            height: 20px;
            border-radius: 5px;
            border: 1px solid transparent;
            background: transparent;
            color: #777777;
            font-size: 14px;
            line-height: 1;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            transition: color 0.14s ease, background 0.14s ease, border-color 0.14s ease;
        }
        #vs-turbo-lock-banner .vs-close:hover {
            color: #ffffff;
            background: #1a1a1a;
            border-color: #333333;
        }
    `;
    (document.head || document.documentElement).appendChild(style);
}

function hideLockBanner() {
    if (_vsBannerHideTimer) {
        clearTimeout(_vsBannerHideTimer);
        _vsBannerHideTimer = null;
    }
    const b = document.getElementById('vs-turbo-lock-banner');
    if (!b) return;
    b.classList.add('vs-hiding');
    setTimeout(() => {
        if (b && b.parentNode) b.parentNode.removeChild(b);
    }, 240);
}

function resolveBannerVariant(variantOrGradient) {
    const v = String(variantOrGradient || 'info').toLowerCase();
    if (['loading', 'success', 'error', 'warn', 'info'].includes(v)) return v;
    if (v.includes('34c759') || v.includes('10b981') || v.includes('059669')) return 'success';
    if (v.includes('ef4444') || v.includes('dc2626')) return 'error';
    if (v.includes('f59e0b') || v.includes('d97706')) return 'warn';
    if (v.includes('2aabee') || v.includes('af52de') || v.includes('8b5cf6')) return 'loading';
    return 'info';
}

function showLockBanner(text, variantOrGradient = 'info', autoHideMs = null) {
    ensureBannerStyles();
    if (_vsBannerHideTimer) {
        clearTimeout(_vsBannerHideTimer);
        _vsBannerHideTimer = null;
    }

    const variant = resolveBannerVariant(variantOrGradient);
    let b = document.getElementById('vs-turbo-lock-banner');
    if (!b) {
        b = document.createElement('div');
        b.id = 'vs-turbo-lock-banner';
        b.innerHTML =
            '<div class="vs-shimmer"></div>' +
            '<span class="vs-icon-slot"></span>' +
            '<span class="vs-tag">VSP</span>' +
            '<span class="vs-msg"></span>' +
            '<button type="button" class="vs-close" title="Dismiss" aria-label="Dismiss">&times;</button>';
        b.querySelector('.vs-close').addEventListener('click', (e) => {
            e.stopPropagation();
            hideLockBanner();
        });
        (document.body || document.documentElement).appendChild(b);
    }

    b.classList.remove('vs-hiding');
    b.setAttribute('data-variant', variant);

    const iconSlot = b.querySelector('.vs-icon-slot');
    if (variant === 'loading') {
        iconSlot.innerHTML = '<span class="vs-spinner"></span>';
    } else if (variant === 'success') {
        iconSlot.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    } else if (variant === 'error') {
        iconSlot.innerHTML = '<span class="vs-dot" style="background:#ff453a;animation:none;"></span>';
    } else if (variant === 'warn') {
        iconSlot.innerHTML = '<span class="vs-dot" style="background:#f5a623;animation:none;"></span>';
    } else {
        iconSlot.innerHTML = '<span class="vs-dot"></span>';
    }

    const msgEl = b.querySelector('.vs-msg');
    if (msgEl) msgEl.textContent = String(text || '');

    const hideDelay = autoHideMs !== null
        ? autoHideMs
        : (variant === 'loading' ? 0 : (variant === 'error' ? 6000 : 4000));
    if (hideDelay > 0) {
        _vsBannerHideTimer = setTimeout(hideLockBanner, hideDelay);
    }
}

// ============================================================================
// 1. PRODUCT PHOTO FILTER (Exclude user avatars & UI icons, keep all item photos)
// ============================================================================
function isAvatarOrJunkPhotoUrl(u) {
    if (!u || typeof u !== 'string' || !u.includes('vinted.net')) return true;
    const low = u.toLowerCase();
    const hardAvatarTokens = [
        '/users/', '/avatars/', 'avatar', 'profile_photo', '/member/', 'logo', 'icon', 'banner', '71499217',
        '/30x30/', '/40x40/', '/50x50/', '/60x60/', '/70x70/', '/80x80/', '/100x100/'
    ];
    if (hardAvatarTokens.some(tok => low.includes(tok))) return true;
    return false;
}

function extractBestPhotoUrl(photoObj) {
    if (!photoObj) return '';
    if (typeof photoObj === 'string') return photoObj.trim();
    if (Array.isArray(photoObj)) {
        for (const p of photoObj) {
            const u = extractBestPhotoUrl(p);
            if (u && !isAvatarOrJunkPhotoUrl(u)) return u;
        }
        return '';
    }
    if (typeof photoObj === 'object') {
        const direct = photoObj.full_size_url || photoObj.high_resolution?.url || photoObj.url || '';
        if (direct && !isAvatarOrJunkPhotoUrl(direct)) return direct;
        if (Array.isArray(photoObj.thumbnails) && photoObj.thumbnails.length) {
            const sorted = [...photoObj.thumbnails].sort((a, b) => (Number(b.width || 0) - Number(a.width || 0)));
            for (const th of sorted) {
                if (th && th.url && !isAvatarOrJunkPhotoUrl(th.url)) return th.url;
            }
        }
    }
    return '';
}

function isInsideExcludedDomNode(imgEl) {
    if (!imgEl || !imgEl.closest) return false;
    return Boolean(imgEl.closest(
        'header, nav, footer, aside [data-testid*="profile"], ' +
        '[data-testid*="user"], [data-testid*="profile"], [data-testid*="avatar"], [data-testid*="seller"], ' +
        '[class*="avatar"], [class*="user-photo"], [class*="Cell__image"], ' +
        'a[href*="/member/"], [data-testid*="item-box"], [data-testid*="feed-item"], [class*="feed-grid"]'
    ));
}

function extractProductOnlyPhotosFromDom(rootDoc) {
    const doc = rootDoc || document;
    const results = [];
    const seenFnames = new Set();

    // Öncelikle sadece ürün fotoğraf galerisi seçicilerine bak
    const gallerySelectors = [
        '[data-testid*="item-photo"] img',
        '[data-testid*="photo-carousel"] img',
        '.item-photo img',
        '.item-photos img',
        'figure.item-description img',
        '.item-page-View img[src*="vinted.net"]'
    ];

    let candidates = [];
    for (const sel of gallerySelectors) {
        const found = Array.from(doc.querySelectorAll(sel)).filter(im => !isInsideExcludedDomNode(im));
        if (found.length > 0) {
            candidates = candidates.concat(found);
        }
    }

    for (const im of candidates) {
        const src = im.getAttribute('data-src') || im.currentSrc || im.src || '';
        if (isAvatarOrJunkPhotoUrl(src)) continue;
        const fnMatch = src.match(/([a-zA-Z0-9_\-]+\.(?:jpeg|jpg|webp|png))/i);
        const fname = fnMatch ? fnMatch[1].toLowerCase() : src;
        if (!seenFnames.has(fname)) {
            seenFnames.add(fname);
            results.push(src);
        }
    }
    return results.slice(0, 10);
}

function extractProductOnlyPhotosFromHtml(htmlText) {
    if (!htmlText) return [];
    const results = [];
    const seenFnames = new Set();

    const addCleanUrl = (u) => {
        if (!u || isAvatarOrJunkPhotoUrl(u)) return;
        const fnMatch = u.match(/([a-zA-Z0-9_\-]+\.(?:jpeg|jpg|webp|png))/i);
        const fname = fnMatch ? fnMatch[1].toLowerCase() : u;
        if (!seenFnames.has(fname)) {
            seenFnames.add(fname);
            results.push(u);
        }
    };

    // 1. Önce DOMParser ile ürün galerisi etiketlerinden çek
    try {
        const doc = new DOMParser().parseFromString(htmlText, 'text/html');
        const domPhotos = extractProductOnlyPhotosFromDom(doc);
        domPhotos.forEach(addCleanUrl);
    } catch (e) {}

    // 2. SSR JSON içinden çek (Satıcı profil fotoğrafını ve diğer dolap ürünlerini keserek!)
    let norm = htmlText.replace(/\\\//g, '/').replace(/\\"/g, '"').replace(/\\u0026/g, '&').replace(/&amp;/g, '&');

    // Diğer ilanların bulunduğu bölümleri tamamen kes
    const cutMarkers = ['"member_items"', '"other_items"', '"similar_items"', '"closet_items"', '"promoted_items"', '"seller_items"'];
    for (const marker of cutMarkers) {
        if (norm.includes(marker)) {
            norm = norm.split(marker)[0];
        }
    }

    // Satıcı/Kullanıcı objelerinin içindeki profil fotoğrafı bloklarını temizle ("user":{..."photo":{...}})
    norm = norm.replace(/"(?:current_user|user|seller|buyer|opposite_user|sender)"\s*:\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, '');

    // Sadece ürünün "photos":[ ... ] dizisi içindeki full_size_url adreslerini al
    const photosArrayMatches = [...norm.matchAll(/"photos"\s*:\s*\[(\{[\s\S]*?\})\]/g)];
    for (const pm of photosArrayMatches) {
        const block = pm[1];
        const fullUrls = [...block.matchAll(/"full_size_url"\s*:\s*"(https:\/\/images\d*\.vinted\.net\/[^"]+)"/g)].map(m => m[1]);
        fullUrls.forEach(addCleanUrl);
        if (fullUrls.length === 0) {
            const stdUrls = [...block.matchAll(/"url"\s*:\s*"(https:\/\/images\d*\.vinted\.net\/[^"]+)"/g)].map(m => m[1]);
            stdUrls.forEach(addCleanUrl);
        }
    }

    // Hala bulunamadıysa kalan temiz ürün bloğundaki full_size_url'leri al
    if (results.length === 0) {
        const fallbackFull = [...norm.matchAll(/"full_size_url"\s*:\s*"(https:\/\/images\d*\.vinted\.net\/[^"]+)"/g)].map(m => m[1]);
        fallbackFull.forEach(addCleanUrl);
    }

    return results.slice(0, 10);
}

function scrapeCurrentItemPageIntel() {
    const idMatch = window.location.pathname.match(/\/items\/(\d+)/);
    const itemId = idMatch ? idMatch[1] : '';
    const titleEl = document.querySelector('[data-testid="item-title"], h1');
    const title = (titleEl ? titleEl.innerText.trim() : document.title.split('|')[0].split(' - Vinted')[0].trim());

    let price = 0;
    const priceCandidates = document.querySelectorAll('[data-testid*="item-price"], [data-testid*="price"], [id*="item-price"]');
    for (const el of priceCandidates) {
        const m = (el.innerText || '').match(/(\d+(?:[.,]\d{1,2})?)\s*€|€\s*(\d+(?:[.,]\d{1,2})?)/);
        if (m) {
            const val = parseFloat((m[1] || m[2]).replace(',', '.'));
            if (val > 0 && val < 5000) {
                price = val;
                break;
            }
        }
    }

    const descEl = document.querySelector('[itemprop="description"], [data-testid="item-description"]');
    const description = descEl ? descEl.innerText.trim() : '';

    let photos = extractProductOnlyPhotosFromDom(document);
    if (photos.length < 2) {
        const htmlPhotos = extractProductOnlyPhotosFromHtml(document.documentElement.innerHTML);
        for (const hp of htmlPhotos) {
            if (!photos.includes(hp)) photos.push(hp);
        }
    }

    return {
        item_id: itemId,
        url: window.location.origin + window.location.pathname,
        title,
        price,
        description,
        photos: photos.slice(0, 10)
    };
}

// ============================================================================
// 2. TURBO 3-AŞAMALI 3D SECURE OTO-KİLİT (İLAN -> ADRES/ÖDEME -> 3D SECURE)
// ============================================================================
let lastFastRedirectTs = 0;
let lastBuyClickTs = 0;
let lastPayClickTs = 0;

function isPageRateLimited() {
    const bodyTxt = (document.body && document.body.innerText ? document.body.innerText : '').slice(0, 1200).toLowerCase();
    return (
        bodyTxt.includes('you are rate limited') ||
        bodyTxt.includes('too many requests') ||
        bodyTxt.includes('access to this site is blocked') ||
        document.title.toLowerCase().includes('rate limit')
    );
}

function activateTurboLockSession() {
    sessionStorage.setItem('vs_autolock_ts', String(Date.now()));
    sessionStorage.removeItem('vs_autolock_redirected');
    const idM = window.location.pathname.match(/\/items\/(\d+)/) || window.location.search.match(/item_id(?:%5D|\])=(\d+)/i);
    if (idM) {
        sessionStorage.setItem('vs_autolock_item_id', idM[1]);
    }
}

if (window.location.search.includes('autolock=1')) {
    activateTurboLockSession();
}

function isTurboLockActive() {
    const ts = Number(sessionStorage.getItem('vs_autolock_ts') || 0);
    return ts > 0 && (Date.now() - ts < 90000);
}

function runTurboLockStep() {
    if (!isTurboLockActive()) return;

    // Rate-limit duvarına takıldıysak asla tekrar tıklama / yönlendirme yapma (banı uzatma!)
    if (isPageRateLimited()) {
        sessionStorage.removeItem('vs_autolock_ts');
        showLockBanner('Vinted rate limit detected — Fast Checkout paused. Refresh shortly.', 'linear-gradient(135deg, #ef4444, #dc2626)');
        return;
    }

    const path = window.location.pathname;
    const savedItemId = sessionStorage.getItem('vs_autolock_item_id') || (path.match(/\/items\/(\d+)/) || [])[1] || '';

    // AŞAMA 1: İLAN SAYFASINDAYSAK (/items/...) -> ANINDA ÖDEME EKRANINA GEÇ!
    if (path.includes('/items/') && !path.includes('/items/new')) {
        showLockBanner('Step 1/3: Listing matched, moving to checkout...', 'linear-gradient(135deg, #f59e0b, #d97706)');

        if (Date.now() - lastBuyClickTs >= 650) {
            const buySelectors = [
                '[data-testid="item-buy-button"]',
                'button[data-testid*="buy-button"]',
                'a[data-testid*="buy-button"]',
                'a[href*="/transaction/buy"]',
                'a[href*="/checkout"]'
            ];
            for (const sel of buySelectors) {
                const btn = document.querySelector(sel);
                if (btn && !btn.disabled && btn.offsetParent !== null) {
                    lastBuyClickTs = Date.now();
                    fireReactClick(btn);
                    return;
                }
            }

            // Metin bazlı Buy butonu taraması (İtalyanca 'Acquista', Fransızca 'Acheter' vb.)
            const buyExactWords = ['acquista', 'acquista ora', 'acheter', 'buy now', 'buy', 'kaufen', 'jetzt kaufen', 'comprar', 'kopen', 'kup teraz'];
            const ignoreWords = ['set', 'lot', 'bundle', 'offerta', 'offre', 'offer', 'messaggio', 'message', 'favori', 'preferiti'];
            const buttons = document.querySelectorAll('main button, main a, aside button, aside a');
            for (const b of buttons) {
                const txt = (b.innerText || '').trim().toLowerCase();
                if (!txt || txt.length > 26) continue;
                if (ignoreWords.some(iw => txt.includes(iw))) continue;
                if (buyExactWords.some(bw => txt === bw || txt.startsWith(bw))) {
                    lastBuyClickTs = Date.now();
                    fireReactClick(b);
                    return;
                }
            }
        }

        // Eğer 2.5 sn içinde buton tıklanıp sayfa değişmediyse, YALNIZCA 1 KEZ doğrudan Vinted Checkout URL'sine zıpla!
        const lockStart = Number(sessionStorage.getItem('vs_autolock_ts') || Date.now());
        const alreadyRedirected = sessionStorage.getItem('vs_autolock_redirected') === '1';
        if (savedItemId && !alreadyRedirected && (Date.now() - lockStart > 2500) && (Date.now() - lastFastRedirectTs > 4000)) {
            lastFastRedirectTs = Date.now();
            sessionStorage.setItem('vs_autolock_redirected', '1');
            window.location.href = `${window.location.origin}/transaction/buy?source_screen=item&transaction%5Bitem_id%5D=${savedItemId}&autolock=1`;
        }
        return;
    }

    // AŞAMA 2: ADRES, KARGO VE ÖDEME BİLGİLERİ EKRANI (/transaction/buy veya /checkout) -> 3D SECURE EKRANINA GEÇ!
    if (path.includes('/transaction/buy') || path.includes('/checkout')) {
        // 3D Secure iframe veya banka doğrulama ekranı açıldıysa kilitleme tamamlanmıştır!
        const has3dsIframe = document.querySelector('iframe[src*="3ds"], iframe[src*="acs"], iframe[src*="adyen"], iframe[src*="stripe"], iframe[name*="threeDS"], [data-testid*="3ds"]');
        if (has3dsIframe) {
            showLockBanner('Step 3/3: Locked at 3D Secure confirmation (Item reserved)', 'linear-gradient(135deg, #10b981, #059669)');
            sessionStorage.removeItem('vs_autolock_ts');
            return;
        }

        showLockBanner('Step 2/3: Verifying shipping, triggering checkout confirmation...', 'linear-gradient(135deg, #8b5cf6, #6d28d9)');

        // 2a. Eğer kargo tipi (Adrese teslim / Kargo noktası) seçilmemişse ilk aktif seçeneği işaretle
        const shippingRadios = document.querySelectorAll('input[type="radio"][name*="shipping"], input[type="radio"][name*="delivery"], [data-testid*="delivery"] input[type="radio"]');
        if (shippingRadios.length > 0) {
            const anyChecked = Array.from(shippingRadios).some(r => r.checked);
            if (!anyChecked && !shippingRadios[0].disabled) {
                fireReactClick(shippingRadios[0]);
            }
        }

        // 2b. Eğer kargo noktası (pickup point) onay modalı açıksa ilk/kayıtlı noktayı onayla
        const pickupConfirmBtns = document.querySelectorAll('[data-testid*="pickup-point"] button, [data-testid*="confirm-point"], [data-testid*="select-point"]');
        for (const pb of pickupConfirmBtns) {
            const ptxt = (pb.innerText || '').trim().toLowerCase();
            if (ptxt && (ptxt.includes('seleziona') || ptxt.includes('conferma') || ptxt.includes('choisir') || ptxt.includes('select') || ptxt.includes('confirm'))) {
                fireReactClick(pb);
                break;
            }
        }

        // 2c. Sayfayı ödeme butonunun olduğu alt kısma kaydır
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });

        // 2d. Ödeme ("Paga" / "Pay" / "Payer") butonunu bul ve tetikle!
        if (Date.now() - lastPayClickTs < 400) return;

        const paySelectors = [
            '[data-testid="checkout-pay-button"]',
            'button[data-testid*="pay-button"]',
            'button[data-testid*="confirm-payment"]',
            'button[data-testid*="purchase-button"]',
            'button[data-testid*="checkout-submit"]'
        ];
        for (const sel of paySelectors) {
            const payBtn = document.querySelector(sel);
            if (payBtn && !payBtn.disabled) {
                lastPayClickTs = Date.now();
                fireReactClick(payBtn);
                showLockBanner('3D Secure triggered — opening bank confirmation...', 'linear-gradient(135deg, #10b981, #059669)');
                return;
            }
        }

        const payWords = [
            'paga', 'paga ora', 'conferma e paga', 'procedi al pagamento', 'continua con il pagamento',
            'pay', 'pay now', 'confirm and pay', 'proceed to payment',
            'payer', 'commander et payer', 'passer au paiement',
            'bezahlen', 'jetzt bezahlen', 'kaufen', 'comprar ahora', 'pagar'
        ];
        const allBtns = document.querySelectorAll('button:not([disabled])');
        for (const b of allBtns) {
            const txt = (b.innerText || '').trim().toLowerCase();
            if (!txt || txt.length > 36) continue;
            if (payWords.some(pw => txt === pw || txt.startsWith(pw + ' ') || txt.endsWith(' ' + pw))) {
                lastPayClickTs = Date.now();
                fireReactClick(b);
                showLockBanner('3D Secure triggered — opening bank confirmation...', 'linear-gradient(135deg, #10b981, #059669)');
                return;
            }
        }
    }
}

setInterval(runTurboLockStep, 120);
runTurboLockStep();

// ============================================================================
// 3. TEK TIKLA YENİ İLAN YÜKLEYİCİ (/items/new?autolist=1)
// ============================================================================
if (window.location.pathname.includes('/items/new') && window.location.search.includes('autolist=1')) {
    const setReactInputValue = (el, val) => {
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
        const taSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        if (el.tagName === 'TEXTAREA' && taSetter) taSetter.call(el, val);
        else if (setter) setter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const runAutoLister = async () => {
        try {
            let data = await new Promise((resolve) => {
                try {
                    chrome.runtime.sendMessage({ type: 'GET_PENDING_RELIST' }, (resp) => {
                        resolve(resp && resp.ok ? resp.data : null);
                    });
                } catch (e) { resolve(null); }
            });
            if (!data) {
                const res = await fetch('http://127.0.0.1:5000/api/get_pending_relist');
                data = await res.json();
            }
            if (!data || !data.ok || !data.pkg) return;
            const pkg = data.pkg;

            showLockBanner('Auto-filling listing title, description, price & category...', 'linear-gradient(135deg, #8b5cf6, #6d28d9)');

            for (let attempt = 0; attempt < 30; attempt++) {
                await new Promise(r => setTimeout(r, 600));
                const titleInput = document.querySelector('input[name="title"], #title, [data-testid="title--input"]');
                const descInput = document.querySelector('textarea[name="description"], #description, [data-testid="description--input"]');
                const priceInput = document.querySelector('input[name="price"], #price, [data-testid="price-input--input"]');

                if (titleInput && descInput) {
                    // 1. Başlığı yaz ve React eventlerini tetikle
                    setReactInputValue(titleInput, pkg.title);
                    titleInput.focus();
                    titleInput.dispatchEvent(new Event('input', { bubbles: true }));
                    titleInput.dispatchEvent(new Event('change', { bubbles: true }));
                    titleInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: ' ' }));

                    // 2. Vinted otomatik kategori öneri çiplerini yakala ve tıkla
                    await new Promise(r => setTimeout(r, 800));
                    const suggestionSelectors = [
                        'button[data-testid*="category-suggestion"]',
                        '[data-testid*="category-suggestion"] button',
                        '[data-testid*="suggestion-item"]',
                        'button[data-testid*="suggestion"]',
                        'div[class*="suggestion"] button',
                        '[role="button"][class*="suggestion"]',
                        'button[class*="Chip"]'
                    ];

                    for (const sel of suggestionSelectors) {
                        const chips = Array.from(document.querySelectorAll(sel)).filter(el => {
                            const t = (el.textContent || '').trim();
                            return t.length > 2 && !t.includes('Fotoğraf') && !t.includes('Photo') && !t.includes('Kaldır');
                        });
                        if (chips.length > 0) {
                            let matched = null;
                            if (pkg.category) {
                                const normCat = pkg.category.toLowerCase();
                                const catWords = normCat.split(/[\s>/,]+/).filter(w => w.length >= 3);
                                matched = chips.find(c => {
                                    const ct = c.textContent.toLowerCase();
                                    return ct.includes(normCat) || catWords.some(w => ct.includes(w));
                                });
                            }
                            const targetChip = matched || chips[0];
                            targetChip.click();
                            break;
                        }
                    }

                    // 3. Açıklamayı doldur
                    await new Promise(r => setTimeout(r, 300));
                    setReactInputValue(descInput, pkg.description);

                    // 4. Fiyatı doldur
                    await new Promise(r => setTimeout(r, 300));
                    if (priceInput && pkg.price) {
                        setReactInputValue(priceInput, String(pkg.price));
                    }

                    // 5. Fotoğraf alanını kullanıcı için belirginleştir
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    const fileInput = document.querySelector('input[type="file"]');
                    if (fileInput) {
                        const dropZone = fileInput.closest('div') || fileInput.parentElement;
                        if (dropZone) {
                            dropZone.style.outline = '3px dashed #10b981';
                            dropZone.style.borderRadius = '12px';
                            dropZone.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.4)';
                        }
                    }

                    showLockBanner('Listing form filled! Upload your photos and publish.', 'linear-gradient(135deg, #10b981, #059669)');
                    break;
                }
            }
        } catch (e) {}
    };
    setTimeout(runAutoLister, 1000);
}

// ============================================================================
// 4. SİPARİŞLERİM (/my_orders) -> SOHBET (/inbox) -> İLAN (/items) ÜRÜN FOTO SENKRONU
// ============================================================================
async function resolveOrderItemPhotos(convId, txId, initialItemId, initialItemUrl, coverPhoto) {
    let itemId = initialItemId ? String(initialItemId) : '';
    let itemUrl = initialItemUrl ? String(initialItemUrl) : '';
    let allPhotos = [];
    let carrierName = '';
    let trackingCode = '';
    let trackingUrl = '';
    let carrierLastEvent = '';
    let buyerLogin = '';

    const extractShipmentFields = (txObj, convObj) => {
        const sh = (txObj && txObj.shipment) || (convObj && convObj.shipment) || {};
        if (!carrierName) {
            carrierName = (sh.carrier && sh.carrier.name) || (sh.package_type && sh.package_type.carrier_name) || sh.carrier_name || (txObj && txObj.carrier_name) || '';
        }
        if (!trackingCode) {
            trackingCode = sh.tracking_code || sh.carrier_tracking_code || (txObj && txObj.tracking_code) || '';
        }
        if (!trackingUrl) {
            trackingUrl = sh.tracking_url || sh.external_tracking_url || sh.carrier_tracking_url || (txObj && txObj.tracking_url) || '';
        }
        if (!carrierLastEvent) {
            carrierLastEvent = sh.status_title || sh.status_subtitle || (sh.latest_tracking_event && sh.latest_tracking_event.description) || sh.tracking_status || '';
        }
        if (convObj && convObj.opposite_user && convObj.opposite_user.login && !buyerLogin) {
            buyerLogin = convObj.opposite_user.login;
        }
        // Sohbet içindeki kargo takip kartlarından ve sistem mesajlarından gerçek kargo linkini ve son durumu çek
        const msgs = (convObj && Array.isArray(convObj.messages)) ? convObj.messages : [];
        for (let idx = msgs.length - 1; idx >= 0; idx--) {
            const m = msgs[idx] || {};
            const ent = m.entity || {};
            const titleTxt = [ent.title, ent.subtitle, ent.body, m.title, m.subtitle].filter(Boolean).join(' — ');
            if (!carrierLastEvent && /consegna|ritiro|transito|spedito|livraison|point relais|livré|delivery|pickup|transit|inpost|brt|poste|mondial/i.test(titleTxt)) {
                carrierLastEvent = titleTxt.slice(0, 140);
            }
            const actions = ent.actions || m.actions || [];
            for (const act of actions) {
                const u = act.url || act.tracking_url || '';
                if (!trackingUrl && /^https?:\/\//i.test(u) && !u.includes('vinted.')) {
                    trackingUrl = u;
                }
            }
            if (!trackingCode && ent.tracking_code) {
                trackingCode = String(ent.tracking_code);
            }
        }
    };

    const addCleanPhoto = (u) => {
        if (!u || typeof u !== 'string') return;
        let clean = u.replace(/\\\//g, '/').replace(/\\u0026/g, '&').replace(/&amp;/g, '&').trim();
        // Eğer '/tc/<klasör>/<8-hex>.webp' ise ve rakam değilse '/t/<klasör>/f800/<8-hex>.webp' ürün fotosuna dönüştür
        if (clean.includes('/tc/') && /\/[0-9a-f]{8}\.(?:webp|jpeg|jpg)/i.test(clean) && !/\/\d+\.(?:webp|jpeg|jpg)/i.test(clean)) {
            clean = clean.replace('/tc/', '/t/').replace(/\/([0-9a-f]{8}\.(?:webp|jpeg|jpg))/i, '/f800/$1');
        }
        if (isAvatarOrJunkPhotoUrl(clean)) return;
        const fnM = clean.match(/([a-zA-Z0-9_\-]+\.(?:jpeg|jpg|webp|png))/i);
        const fname = fnM ? fnM[1].toLowerCase() : clean;
        const existingIdx = allPhotos.findIndex(x => x.toLowerCase().includes(fname));
        if (existingIdx === -1) {
            allPhotos.push(clean);
        }
    };

    const validConvId = convId && String(convId).trim().length >= 4 ? String(convId).trim() : '';

    // 1. Vinted Sohbet API'si (/api/v2/conversations/{convId} - UUID veya Numeric destekler)
    if (validConvId) {
        try {
            const cRes = await fetch(`/api/v2/conversations/${validConvId}`, {
                credentials: 'include',
                headers: { 'Accept': 'application/json' }
            });
            if (cRes.ok) {
                const cData = await cRes.json();
                const conv = cData.conversation || cData || {};
                const tx = conv.transaction || {};
                extractShipmentFields(tx, conv);
                const itObj = tx.item || conv.item || (conv.items && conv.items[0]) || (tx.items && tx.items[0]) || {};

                if (!itemId) {
                    itemId = String(itObj.id || tx.item_id || conv.item_id || '');
                }
                if (!itemUrl) {
                    itemUrl = itObj.url || tx.item_url || conv.item_url || '';
                }
                if (!txId && tx.id) {
                    txId = String(tx.id);
                }
                const photoArrays = [itObj.photos, conv.item_photos, tx.item_photos, tx.photos].filter(Array.isArray);
                for (const pArr of photoArrays) {
                    for (const p of pArr) {
                        addCleanPhoto(extractBestPhotoUrl(p));
                    }
                }
                if (itObj.photo) addCleanPhoto(extractBestPhotoUrl(itObj.photo));
                if (conv.item_photo) addCleanPhoto(extractBestPhotoUrl(conv.item_photo));
            }
        } catch (e) {}
    }

    // 2. Transaction API (/api/v2/transactions/{txId}) & Journey Summary — product photos, buyer login & live tracking
    const lookupTxId = txId ? String(txId).trim() : '';
    let userSide = '';
    let jsStatus = '';
    if (lookupTxId && lookupTxId.length >= 4) {
        if (!itemId || allPhotos.length < 2 || !buyerLogin) {
            try {
                const tRes = await fetch(`/api/v2/transactions/${lookupTxId}`, {
                    credentials: 'include',
                    headers: { 'Accept': 'application/json' }
                });
                if (tRes.ok) {
                    const tData = await tRes.json();
                    const tx = tData.transaction || tData || {};
                    extractShipmentFields(tx, null);
                    if (!buyerLogin && tx.buyer && tx.buyer.login) {
                        buyerLogin = tx.buyer.login;
                    }
                    const orderItems = (tx.order && Array.isArray(tx.order.items) && tx.order.items) || [];
                    const itObj = orderItems[0] || tx.item || (tx.items && tx.items[0]) || {};
                    if (!itemId && (itObj.id || tx.item_id)) itemId = String(itObj.id || tx.item_id || '');
                    if (!itemUrl && itObj.url) itemUrl = itObj.url;
                    for (const p of (itObj.photos || tx.item_photos || [])) {
                        addCleanPhoto(extractBestPhotoUrl(p));
                    }
                    if (itObj.photo) addCleanPhoto(extractBestPhotoUrl(itObj.photo));
                }
            } catch (e) {}
        }

        try {
            const jRes = await fetch(`/api/v2/transactions/${lookupTxId}/shipment/journey_summary`, {
                credentials: 'include',
                headers: { 'Accept': 'application/json' }
            });
            if (jRes.ok) {
                const jData = await jRes.json();
                const js = jData.journey_summary || {};
                userSide = js.user_side || '';
                jsStatus = js.status || '';
                const cc = js.current_carrier || {};
                if (cc.name || cc.code) carrierName = cc.name || cc.code;
                if (cc.tracking_code) trackingCode = String(cc.tracking_code);
                if (cc.tracking_url) trackingUrl = String(cc.tracking_url);
                if (Array.isArray(js.details) && js.details[0] && js.details[0].message) {
                    carrierLastEvent = String(js.details[0].message);
                }
            }
        } catch (e) {}
    }

    // 3. Sohbet Web Sayfası (/inbox/{convId}) içindeki ilan linkini ve fotoğrafları yakala
    if ((!itemId || allPhotos.length < 2) && validConvId) {
        try {
            const inbRes = await fetch(`/inbox/${validConvId}`, { credentials: 'include' });
            if (inbRes.ok) {
                const inbHtml = await inbRes.text();
                const normInb = inbHtml.replace(/\\\//g, '/');
                const linkM = normInb.match(/href="((?:https:\/\/www\.vinted\.[a-z]+\/items\/|\/items\/)(\d{8,12})[^"]*)"/i)
                    || normInb.match(/((?:https:\/\/www\.vinted\.[a-z]+)?\/items\/(\d{8,12})(?:-[a-zA-Z0-9\-_]*)?)/i);
                if (linkM) {
                    if (!itemUrl) itemUrl = linkM[1];
                    if (!itemId) itemId = linkM[2];
                }
                if (!itemId) {
                    const idM = normInb.match(/"item_id"\s*:\s*"?(\d{8,12})"?/i);
                    if (idM) itemId = idM[1];
                }
                if (allPhotos.length < 2) {
                    const inbExtracted = extractProductOnlyPhotosFromHtml(inbHtml);
                    inbExtracted.forEach(addCleanPhoto);
                }
            }
        } catch (e) {}
    }

    if (itemUrl && itemUrl.startsWith('/')) {
        itemUrl = `${window.location.origin}${itemUrl}`;
    }
    if (!itemUrl && itemId && /^\d+$/.test(itemId)) {
        itemUrl = `${window.location.origin}/items/${itemId}`;
    }

    // 4. İlan ID biliniyorsa Vinted İlan API'sinden (/api/v2/items/{itemId}) sadece ürünün kendi "photos" dizisini çek
    if (allPhotos.length < 2 && itemId && /^\d+$/.test(itemId)) {
        try {
            const iRes = await fetch(`/api/v2/items/${itemId}`, {
                credentials: 'include',
                headers: { 'Accept': 'application/json' }
            });
            if (iRes.ok) {
                const iData = await iRes.json();
                const it = iData.item || iData || {};
                if (it.url) {
                    itemUrl = it.url.startsWith('http') ? it.url : `${window.location.origin}${it.url}`;
                }
                for (const p of (it.photos || [])) {
                    addCleanPhoto(extractBestPhotoUrl(p));
                }
                if (it.photo) addCleanPhoto(extractBestPhotoUrl(it.photo));
            }
        } catch (e) {}
    }

    // 5. Fetch item page HTML with logged-in buyer session as fallback for full gallery photos
    if (allPhotos.length < 2 && itemUrl && itemUrl.includes('/items/')) {
        try {
            const pageRes = await fetch(itemUrl, { credentials: 'include' });
            if (pageRes.ok) {
                const pageHtml = await pageRes.text();
                const extracted = extractProductOnlyPhotosFromHtml(pageHtml);
                extracted.forEach(addCleanPhoto);
            }
        } catch (e) {}
    }

    if (coverPhoto) {
        addCleanPhoto(coverPhoto);
    }

    return {
        itemId,
        itemUrl,
        allPhotos: allPhotos.slice(0, 10),
        carrierName,
        trackingCode,
        trackingUrl,
        carrierLastEvent,
        buyerLogin,
        userSide,
        jsStatus
    };
}

async function fetchOrdersListPage(p, orderKind = 'purchased', statusFilter = 'all') {
    // Vinted API requires ?type=sold or ?type=purchased and supports status=all & status=completed
    try {
        const res = await fetch(`/api/v2/my_orders?type=${orderKind}&status=${statusFilter}&page=${p}&per_page=20`, {
            credentials: 'include',
            headers: { 'Accept': 'application/json' }
        });
        if (res.status === 429 || res.status === 403) {
            return { rateLimited: true, items: [] };
        }
        if (res.ok) {
            const data = await res.json();
            const list = data.my_orders || data.orders || [];
            return { rateLimited: false, items: Array.isArray(list) ? list : [] };
        }
    } catch (e) {}
    return { rateLimited: false, items: [] };
}

async function fetchAllOrdersMultiStatus(orderKind = 'purchased', maxPagesPerStatus = 5) {
    const merged = [];
    const seenKeys = new Set();
    let hitRateLimit = false;

    // Fetch BOTH active/all AND completed orders so completed purchase/sale history is never missed
    const statusBuckets = ['all', 'completed'];
    for (const stBucket of statusBuckets) {
        for (let p = 1; p <= maxPagesPerStatus; p++) {
            const res = await fetchOrdersListPage(p, orderKind, stBucket);
            if (res.rateLimited) {
                hitRateLimit = true;
                break;
            }
            const list = res.items || [];
            if (!list.length) break;

            let newAdded = 0;
            for (const o of list) {
                const k = String(o.conversation_id || o.transaction_id || o.id || '');
                if (k && seenKeys.has(k)) continue;
                if (k) seenKeys.add(k);
                o.__bucket_status = stBucket;
                merged.push(o);
                newAdded++;
            }
            if (list.length < 20 || newAdded === 0) break;
            await new Promise(r => setTimeout(r, 260));
        }
        if (hitRateLimit) break;
        await new Promise(r => setTimeout(r, 220));
    }

    if (!merged.length && !hitRateLimit) {
        await new Promise(r => setTimeout(r, 700));
        return scrapeOrdersFromDomFallback();
    }
    return merged;
}

function isOrderAlreadyCompleted(rawSt, bucketStatus) {
    if (bucketStatus === 'completed') return true;
    const low = String(rawSt || '').toLowerCase();
    return [
        'completed', 'completat', 'consegnat', 'delivered', 'livré', 'finalis',
        'terminé', 'terminée', 'abgeschlossen', 'completado', 'ricevuto', 'received'
    ].some(w => low.includes(w)) && !['ritiro', 'pickup', 'relais', 'giacenza'].some(p => low.includes(p));
}

function scrapeOrdersFromDomFallback() {
    if (isPageRateLimited()) return [];
    const domOrders = [];
    const seenConv = new Set();
    const cancelWords = ['annull', 'cancel', 'rimbors', 'rembours', 'failed', 'iptal', 'rifiut', 'scadut', 'non riuscit', 'non pagat', 'unpaid', 'expir'];
    const links = document.querySelectorAll('a[href*="/inbox/"]');
    for (const a of links) {
        const m = (a.getAttribute('href') || '').match(/\/inbox\/([a-zA-Z0-9\-]+)/);
        if (!m) continue;
        const convId = m[1];
        if (seenConv.has(convId)) continue;
        const card = a.closest('[data-testid*="order"], li, article, .cell') || a;
        const fullTxtLow = (card.innerText || '').toLowerCase();
        if (cancelWords.some(w => fullTxtLow.includes(w))) continue;
        seenConv.add(convId);
        const txtLines = (card.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
        const title = txtLines[0] || 'Vinted Order';
        const priceM = (card.innerText || '').match(/(\d+(?:[.,]\d{1,2})?)\s*€|€\s*(\d+(?:[.,]\d{1,2})?)/);
        const price = priceM ? parseFloat((priceM[1] || priceM[2]).replace(',', '.')) : 0;
        const imgEl = card.querySelector('img[src*="vinted.net"]');
        domOrders.push({
            conversation_id: convId,
            title,
            price: { amount: price },
            status: txtLines[txtLines.length - 1] || 'waiting',
            photo: { url: imgEl ? imgEl.src : '' }
        });
    }
    return domOrders;
}

async function sendOrdersToBackend(orders, msgType = 'SYNC_VINTED_ORDERS', extra = {}) {
    const bgResult = await new Promise((resolve) => {
        try {
            chrome.runtime.sendMessage(Object.assign({ type: msgType, orders }, extra), (resp) => {
                if (chrome.runtime.lastError || !resp || !resp.ok) {
                    resolve(null);
                } else {
                    resolve(resp.data || { ok: true });
                }
            });
        } catch (e) {
            resolve(null);
        }
    });
    if (bgResult) return bgResult;

    const fallbackEp = msgType === 'SYNC_SOLD_ORDERS' ? '/api/erp/sync_sold_orders' : '/api/sync_my_orders';
    const res = await fetch(`http://127.0.0.1:5000${fallbackEp}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ orders }, extra))
    });
    return await res.json();
}

function findDomOrderPhoto(convId) {
    if (!convId) return '';
    try {
        const a = document.querySelector(`a[href*="/inbox/${convId}"]`);
        if (!a) return '';
        const card = a.closest('[data-testid*="order"], li, article, .cell') || a.parentElement || a;
        const imgs = card.querySelectorAll('img[src*="vinted.net"], img[data-src*="vinted.net"]');
        for (const im of imgs) {
            const src = im.getAttribute('data-src') || im.currentSrc || im.src || '';
            if (src && !isAvatarOrJunkPhotoUrl(src)) return src;
        }
    } catch (e) {}
    return '';
}

function extractOrderTimestamp(o) {
    const raw = o.date || o.created_at || o.updated_at || o.transaction?.created_at || o.transaction?.updated_at || '';
    if (!raw) return '';
    return String(raw).slice(0, 19);
}

async function collectNormalizedOrders(orderKind, maxPagesPerStatus, lightMode = false) {
    const isSoldMode = (orderKind === 'sold');
    const list = await fetchAllOrdersMultiStatus(orderKind, maxPagesPerStatus);
    const orders = [];
    const cancelTokens = [
        'cancel', 'annull', 'annul', 'rimbors', 'rembours', 'failed', 'iptal',
        'rifiut', 'refus', 'declin', 'unpaid', 'non pagat', 'abandon', 'expir',
        'scadut', 'non riuscit', 'échec', 'attesa di pagamento'
    ];

    for (let i = 0; i < list.length; i++) {
        const o = list[i];
        const rawSt = [
            o.__bucket_status === 'completed' ? 'completed' : '',
            o.status,
            o.subtitle,
            o.transaction_user_status
        ].filter(Boolean).join(' ') || 'waiting';
        const lowSt = rawSt.toLowerCase();
        if (cancelTokens.some(w => lowSt.includes(w))) {
            continue;
        }

        const priceObj = o.price || o.total_item_price || {};
        const numPrice = typeof priceObj === 'object' ? parseFloat(priceObj.amount || 0) : parseFloat(priceObj || 0);
        const convId = o.conversation_id || o.id || '';
        const txId = o.transaction_id || (o.transaction && o.transaction.id) || '';
        const coverPhoto =
            extractBestPhotoUrl(o.photo_url) ||
            extractBestPhotoUrl(o.photo) ||
            extractBestPhotoUrl(o.photos) ||
            extractBestPhotoUrl(o.item && o.item.photo) ||
            extractBestPhotoUrl(o.item && o.item.photos) ||
            extractBestPhotoUrl(o.transaction && o.transaction.item && o.transaction.item.photos) ||
            findDomOrderPhoto(convId) ||
            '';

        const alreadyDone = isOrderAlreadyCompleted(rawSt, o.__bucket_status);
        const orderDate = extractOrderTimestamp(o);

        if (!lightMode) {
            showLockBanner(
                `Syncing ${isSoldMode ? 'sales' : 'active + completed orders'} (${i + 1}/${list.length}): ${(o.title || '').slice(0, 26)}`,
                'loading'
            );
        }

        // Fast path: Completed orders with a valid photo (or light sold pre-sync) skip heavy tracking API calls -> avoids Home-IP rate limit!
        let resolved = {
            itemId: String(o.item_id || (o.item && o.item.id) || ''),
            itemUrl: String(o.item_url || (o.item && o.item.url) || ''),
            allPhotos: coverPhoto ? [coverPhoto] : [],
            carrierName: '',
            trackingCode: '',
            trackingUrl: '',
            carrierLastEvent: alreadyDone ? 'Delivered (Completed Order)' : '',
            buyerLogin: (o.opposite_user && o.opposite_user.login) || (o.buyer && o.buyer.login) || '',
            userSide: '',
            jsStatus: alreadyDone ? 'completed' : ''
        };

        const needsDeepResolve = !lightMode && (!alreadyDone || !coverPhoto);
        if (needsDeepResolve) {
            if (i > 0) await new Promise(r => setTimeout(r, 340));
            resolved = await resolveOrderItemPhotos(
                convId,
                txId,
                resolved.itemId,
                resolved.itemUrl,
                coverPhoto
            );
            if (isSoldMode && resolved.userSide === 'buyer') continue;
            if (!isSoldMode && resolved.userSide === 'seller') continue;
        }

        const finalPhotos = resolved.allPhotos && resolved.allPhotos.length
            ? resolved.allPhotos
            : (coverPhoto ? [coverPhoto] : []);

        orders.push({
            conversation_id: String(convId || txId || ''),
            transaction_id: String(txId || ''),
            item_id: resolved.itemId,
            item_url: resolved.itemUrl,
            chat_url: convId ? `${window.location.origin}/inbox/${convId}` : '',
            title: o.title || 'Vinted Order',
            paid_total: numPrice,
            sale_price: numPrice,
            order_date: orderDate,
            sold_date: orderDate,
            is_completed: alreadyDone,
            buyer: resolved.buyerLogin || '',
            status_text: [resolved.jsStatus, rawSt, resolved.carrierLastEvent].filter(Boolean).join(' '),
            carrier_name: resolved.carrierName || '',
            tracking_code: resolved.trackingCode || '',
            tracking_url: resolved.trackingUrl || '',
            carrier_last_event: resolved.carrierLastEvent || '',
            photo: finalPhotos[0] || coverPhoto || '',
            all_photos: finalPhotos
        });
    }
    return orders;
}

async function runOrdersFullSync() {
    if (!window.location.pathname.includes('/my_orders')) return;
    if (window.__vsSyncInProgress) return;
    window.__vsSyncInProgress = true;

    const isSoldMode = window.location.search.includes('sold');
    const orderKind = isSoldMode ? 'sold' : 'purchased';

    showLockBanner(
        isSoldMode
            ? 'Syncing all active & completed sales...'
            : 'Reading active, completed & sold orders for AI reconciliation...',
        'loading'
    );

    let orders = [];
    try {
        // When syncing Purchased Inventory, also pre-sync Sold Orders so AI can exclude items you already resold!
        if (!isSoldMode) {
            showLockBanner('Step 1/2: Reading your sold orders for AI matching...', 'loading');
            const soldOrders = await collectNormalizedOrders('sold', 5, true);
            if (soldOrders.length > 0) {
                try {
                    await sendOrdersToBackend(soldOrders, 'SYNC_SOLD_ORDERS');
                } catch (e) {}
            }
            showLockBanner('Step 2/2: Reading active & completed purchased orders...', 'loading');
        }
        orders = await collectNormalizedOrders(orderKind, 5, false);
    } catch (e) {}

    if (orders.length > 0) {
        try {
            showLockBanner(
                isSoldMode
                    ? `Uploading ${orders.length} sales to Accounting...`
                    : `AI checking ${orders.length} orders against your sold items...`,
                'loading'
            );
            const resp = await sendOrdersToBackend(
                orders,
                isSoldMode ? 'SYNC_SOLD_ORDERS' : 'SYNC_VINTED_ORDERS',
                { reconcile_sold: !isSoldMode }
            );
            const totalPhotos = orders.reduce((acc, x) => acc + (x.all_photos ? x.all_photos.length : 0), 0);
            const excludedCnt = Number((resp && resp.excluded_resold) || 0);
            const exclNote = excludedCnt > 0 ? ` · ${excludedCnt} resold excluded by AI` : '';
            showLockBanner(
                isSoldMode
                    ? `${orders.length} active & completed sales synced`
                    : `${orders.length} orders (${totalPhotos} photos) synced${exclNote}`,
                'success',
                5000
            );
        } catch (e) {
            showLockBanner('Could not reach cloud server — check URL & API key in extension.', 'error', 6000);
        }
    } else {
        showLockBanner('No active or completed orders found — refresh and retry.', 'warn', 4500);
    }

    // Remove autosync=1 from URL so manual page refreshes never auto-trigger sync again
    try {
        const u = new URL(window.location.href);
        if (u.searchParams.has('autosync')) {
            u.searchParams.delete('autosync');
            window.history.replaceState({}, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : ''));
        }
    } catch (e) {}

    window.__vsSyncInProgress = false;
}

// ONLY auto-trigger when explicitly launched by the extension with ?autosync=1
if (window.location.pathname.includes('/my_orders') && window.location.search.includes('autosync=1')) {
    setTimeout(runOrdersFullSync, 800);
}

// ============================================================================
// 5. VINTED CANLI GELEN KUTUSU -> 7/24 ÇANTA & ÜRÜN AI SATIŞ TEMSİLCİSİ KÖPRÜSÜ
// ============================================================================
function getVintedCsrfToken() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta && meta.content) return meta.content;
    return '';
}

async function uploadMessagePhotoToVinted(b64Data, filename, csrfToken) {
    try {
        const byteString = atob(b64Data);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
        const blob = new Blob([ab], { type: 'image/jpeg' });

        const fd = new FormData();
        fd.append('photo[type]', 'message');
        fd.append('photo[file]', blob, filename || `detail_${Date.now()}.jpg`);
        fd.append('photo[temp_uuid]', (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())));

        const headers = { 'Accept': 'application/json' };
        if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

        const res = await fetch('/api/v2/photos', {
            method: 'POST',
            credentials: 'include',
            headers,
            body: fd
        });
        if (res.ok) {
            const j = await res.json();
            return (j && (j.id || (j.photo && j.photo.id))) || null;
        }
    } catch (e) {}
    return null;
}

async function postReplyToVintedConversation(convId, replyText, photoIds, csrfToken) {
    const headers = {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    };
    if (csrfToken) headers['X-CSRF-Token'] = csrfToken;

    const payloads = [
        { reply: { body: replyText, photo_ids: photoIds, is_personal_data_sharing_check_skipped: false } },
        { body: replyText, photo_ids: photoIds }
    ];
    for (const pl of payloads) {
        try {
            const res = await fetch(`/api/v2/conversations/${convId}/replies`, {
                method: 'POST',
                credentials: 'include',
                headers,
                body: JSON.stringify(pl)
            });
            if (res.ok) return true;
        } catch (e) {}
    }
    return false;
}

const _seenInboxStamps = {};
async function runVintedInboxAutoResponder(forceBanner = false) {
    // Otomatik yanıt sistemi kullanıcı isteğiyle tamamen devre dışı bırakıldı (0 rate-limit, 0 token)
    if (forceBanner) {
        showLockBanner('AI buyer auto-reply is currently disabled.', 'linear-gradient(135deg, #64748b, #475569)');
    }
    return;
}

// Otomatik yanıt arka plan tarama zamanlayıcıları kullanıcı isteğiyle durduruldu (Rate Limit önleme)
/*
if (window.location.search.includes('autoreply=1')) {
    setTimeout(() => runVintedInboxAutoResponder(true), 1200);
}
*/

// ============================================================================
// 6. CHROME TOOLBAR POPUP İLE HABERLEŞME (Sayfada Kalabalık Yapmaz!)
// ============================================================================
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.action === 'GET_ITEM_PAGE_INTEL') {
        sendResponse(scrapeCurrentItemPageIntel());
        return true;
    }
    if (msg && msg.action === 'TRIGGER_TURBO_LOCK') {
        activateTurboLockSession();
        runTurboLockStep();
        sendResponse({ ok: true });
        return true;
    }
    if (msg && msg.action === 'TRIGGER_ORDERS_SYNC') {
        window.__vsSyncInProgress = false;
        runOrdersFullSync();
        sendResponse({ ok: true });
        return true;
    }
    if (msg && msg.action === 'TRIGGER_INBOX_AUTOREPLY') {
        runVintedInboxAutoResponder(true);
        sendResponse({ ok: true });
        return true;
    }
    if (msg && msg.action === 'FETCH_VINTED_CATALOG_RELAY') {
        (async () => {
            try {
                const params = new URLSearchParams({
                    search_text: String(msg.query || ''),
                    order: String(msg.order || 'price_low_to_high'),
                    page: String(msg.page || 1),
                    per_page: String(msg.per_page || 36),
                });
                if (msg.min_price) params.set('price_from', String(msg.min_price));
                if (msg.max_price) params.set('price_to', String(msg.max_price));
                const res = await fetch(`/api/v2/catalog/items?${params.toString()}`, {
                    credentials: 'include',
                    headers: { 'Accept': 'application/json' }
                });
                if (!res.ok) {
                    sendResponse({ ok: false, status: res.status, items: [] });
                    return;
                }
                const data = await res.json();
                sendResponse({
                    ok: true,
                    status: res.status,
                    origin: window.location.origin,
                    items: Array.isArray(data.items) ? data.items : []
                });
            } catch (e) {
                sendResponse({ ok: false, error: String(e), items: [] });
            }
        })();
        return true;
    }
    if (msg && msg.action === 'FETCH_VINTED_ITEM_DETAIL_RELAY') {
        (async () => {
            try {
                const itemId = String(msg.item_id || '').trim();
                if (!itemId) { sendResponse({ ok: false }); return; }
                const res = await fetch(`/api/v2/items/${itemId}`, {
                    credentials: 'include',
                    headers: { 'Accept': 'application/json' }
                });
                if (!res.ok) { sendResponse({ ok: false, status: res.status }); return; }
                const d = await res.json();
                const it = d.item || d || {};
                const photos = (it.photos || []).map(p => extractBestPhotoUrl(p)).filter(Boolean);
                sendResponse({
                    ok: true,
                    description: it.description || '',
                    photos: photos.slice(0, 6),
                    seller: (it.user && it.user.login) || '',
                    upload_age: it.created_at_ts ? '' : (it.status || '')
                });
            } catch (e) {
                sendResponse({ ok: false, error: String(e) });
            }
        })();
        return true;
    }
});
