(function () {
  if (window.__ema3dLoaded) return;
  window.__ema3dLoaded = true;

  var APP_URL = 'https://garaj44izmir-droid.github.io/ema-3d-magaza/';
  var APP_ORIGIN = 'https://garaj44izmir-droid.github.io';
  var HASH = '#3d-magaza';
  var YELLOW = '#FFD21F';
  var overlay = null, iframe = null, closeBtn = null, prevOverflow = '', lastCartId = null;

  function onCheckout() {
    return /^\/(checkout|cart|sepet|account)/i.test(location.pathname);
  }

  function css(el, s) { for (var k in s) el.style[k] = s[k]; return el; }

  function cubeIcon(size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>';
  }

  // ---- Kalıcı "3D Mağazayı Gez" butonu ----
  var fab = document.createElement('button');
  fab.type = 'button';
  fab.setAttribute('aria-label', '3D Mağazayı Gez');
  fab.innerHTML = cubeIcon(20) + '<span style="white-space:nowrap">3D Mağazayı Gez</span>';
  css(fab, {
    position: 'fixed', left: '16px', bottom: '20px', zIndex: '2147483000',
    display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 18px',
    background: '#111215', color: YELLOW, border: '2px solid ' + YELLOW, borderRadius: '999px',
    font: '700 14px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif', letterSpacing: '.2px',
    boxShadow: '0 8px 24px rgba(0,0,0,.35)', cursor: 'pointer', transition: 'transform .15s ease'
  });
  fab.onmouseenter = function () { fab.style.transform = 'translateY(-2px)'; };
  fab.onmouseleave = function () { fab.style.transform = ''; };
  fab.onclick = function () { open(); };

  function placeFab() {
    if (!document.body) return;
    var small = window.innerWidth < 640;
    fab.style.padding = small ? '10px 14px' : '12px 18px';
    fab.style.fontSize = small ? '13px' : '14px';
    fab.style.bottom = small ? '16px' : '20px';
    fab.style.display = onCheckout() || overlay ? 'none' : 'flex';
    if (!fab.isConnected) document.body.appendChild(fab);
  }

  // ---- Tam ekran 3D pencere ----
  function open() {
    if (overlay) return;
    lastCartId = null;
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    overlay = css(document.createElement('div'), {
      position: 'fixed', top: '0', left: '0', right: '0', bottom: '0', zIndex: '2147483600', background: '#111215'
    });
    var loading = document.createElement('div');
    loading.innerHTML = cubeIcon(42) + '<div style="margin-top:14px">3D mağaza yükleniyor…</div>';
    css(loading, {
      position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center',
      color: YELLOW, font: '600 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif'
    });
    iframe = document.createElement('iframe');
    iframe.src = APP_URL + '?embed=ikas&catalog=2';
    iframe.title = 'EMA Tedarik 3D Sanal Mağaza';
    iframe.setAttribute('allow', 'fullscreen; autoplay; xr-spatial-tracking');
    iframe.setAttribute('allowfullscreen', '');
    css(iframe, { position: 'absolute', top: '0', left: '0', width: '100%', height: '100%', border: '0', background: 'transparent' });
    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Kapat');
    closeBtn.innerHTML = '&#10005;';
    css(closeBtn, {
      position: 'absolute', top: '14px', right: '14px', width: '42px', height: '42px', borderRadius: '50%',
      border: '1px solid rgba(255,255,255,.25)', background: 'rgba(0,0,0,.6)', color: '#fff', fontSize: '18px', cursor: 'pointer'
    });
    closeBtn.onclick = close;
    overlay.appendChild(loading);
    overlay.appendChild(iframe);
    overlay.appendChild(closeBtn);
    document.body.appendChild(overlay);
    placeFab();
    // Uygulama "hazırım" demezse yedek kapat düğmesi görünür kalır.
  }

  function close() {
    if (!overlay) return;
    overlay.remove();
    overlay = iframe = closeBtn = null;
    document.documentElement.style.overflow = prevOverflow;
    if (location.hash === HASH) {
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {}
    }
    placeFab();
  }

  function goTo(url) {
    if (typeof url !== 'string' || url.charAt(0) !== '/' || url.charAt(1) === '/') return;
    close();
    var r = window.next && window.next.router;
    if (r && typeof r.push === 'function') r.push(url); else location.href = url;
  }

  // Sepet bitince doğrudan ödeme adımına geçer (ikas: /checkout?id=<sepet>&step=info).
  function goCheckout() {
    var id = lastCartId;
    try { id = id || localStorage.getItem('cartId'); } catch (e) {}
    if (!id || !/^[0-9a-f-]{20,}$/i.test(id)) { goTo('/cart'); return; }
    close();
    location.href = '/checkout?id=' + encodeURIComponent(id) + '&step=info';
  }

  // Use the host's public storefront route. Never forward host settings to the frame.
  var SF_URL = 'https://api.myikas.com/api/sf/graphql';
  var QUERY = 'query searchProducts($input:SearchInput!){searchProducts(input:$input){totalCount results{id name deleted description shortDescription metaData{slug} brand{name} categories{name path{name}} variants{id deleted isActive sku sellIfOutOfStock images{id isMain isVideo order fileName} prices{priceListId sellPrice discountPrice currencyCode} stocks{stockLocationId stockCount} variantValues{variantTypeId variantValueId}}}}}';
  var ID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

  function plainText(value) {
    // Decode entities as text only. Never mount merchant HTML or load its resources.
    var text = String(value || '').slice(0, 120000)
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<(br\b[^>]*|\/(?:p|div|li|h[1-6]|ul|ol|tr))\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, '').replace(/</g, '&lt;');
    var box = document.createElement('textarea');
    box.innerHTML = text;
    return box.value.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function pictures(rows, merchant) {
    if (!ID.test(merchant)) throw new Error('merchant');
    return (rows || []).filter(function (a) { return a && !a.isVideo && ID.test(a.id); })
      .sort(function (a,b) { return Number(!!b.isMain) - Number(!!a.isMain) || (a.order || 0) - (b.order || 0); })
      .map(function (a) {
        var dir = 'https://cdn.myikas.com/images/' + merchant + '/' + a.id + '/';
        function address(size) {
          return dir + (a.fileName ? size + '/' + encodeURIComponent(a.fileName) : 'image_' + size) + '.webp';
        }
        return { id:a.id, thumb:address(360), image:address(1080) };
      });
  }

  function normalizeProduct(p, route, conf) {
    if (!p || p.deleted || !ID.test(p.id) || !p.metaData || !p.metaData.slug) return null;
    var slug = String(p.metaData.slug);
    if (!slug || /[\/\\?#\u0000-\u001f]/.test(slug) || slug==='.' || slug==='..') return null;
    var stockLocations = new Set(conf.stockLocationIds || []);
    var merchant = conf.merchantSettings.merchantId;
    var variants = (p.variants || []).filter(function (v) {
      return v && ID.test(v.id) && !v.deleted && v.isActive !== false;
    }).map(function (v) {
      var priceRows = v.prices || [];
      var price = priceRows.find(function (row) { return (row.priceListId || null)===(route.priceListId || null); })
        || priceRows.find(function (row) { return !row.priceListId; });
      if (!price || (price.currencyCode && price.currencyCode!=='TRY') ||
          price.sellPrice == null || !Number.isFinite(Number(price.sellPrice)) || Number(price.sellPrice)<0) return null;
      var list = Number(price.sellPrice), discounted = Number(price.discountPrice);
      var onSale = discounted>0 && discounted<list;
      var qty = (v.stocks || []).reduce(function (sum,row) {
        if (stockLocations.size && !stockLocations.has(row.stockLocationId)) return sum;
        return sum + Math.max(0, Number(row.stockCount) || 0);
      },0);
      return { id:v.id, sku:v.sku || null, price:onSale ? discounted : list, originalPrice:onSale ? list : null,
        stock:qty, inStock:qty>0 || v.sellIfOutOfStock===true, unlimited:v.sellIfOutOfStock===true,
        images:pictures(v.images,merchant) };
    }).filter(Boolean);
    if (!variants.length) return null;
    var categories = (p.categories || []).map(function (c) {
      return (c.path || []).map(function (v) { return v.name; }).concat(c.name).filter(Boolean);
    }).filter(function (v) { return v.length; }).sort(function (a,b) { return b.length-a.length; });
    var desc = plainText(p.description);
    return { id:p.id, name:String(p.name || '').trim(), slug:slug, brand:p.brand && p.brand.name || null,
      categories:categories, description:desc, shortDescription:plainText(p.shortDescription) || desc.slice(0,180),
      variants:variants };
  }

  async function readBatch(ids, conf, route) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 10000);
    try {
      var fields = {locale:route.locale || 'tr', salesChannelId:conf.salesChannelId, productIdList:ids,
        page:1, perPage:ids.length, showStockOption:'SHOW_ALL'};
      if (route.priceListId) fields.priceListId = route.priceListId;
      var resp = await fetch(SF_URL, {
        method:'POST', mode:'cors', credentials:'omit', cache:'no-store', redirect:'error', referrerPolicy:'origin',
        headers:{'Content-Type':'application/json','x-sfid':conf.storefrontId,
          'x-sfrid':conf.storefrontRoutingId,'x-api-key':conf.apiKey},
        body:JSON.stringify({operationName:'searchProducts',query:QUERY,variables:{input:fields}}),
        signal:controller.signal
      });
      if (!resp.ok) throw new Error('storefront');
      var data = await resp.json();
      var list = data.data && data.data.searchProducts;
      if ((data.errors && data.errors.length) || !list || !Array.isArray(list.results) ||
          list.totalCount !== list.results.length) throw new Error('incomplete');
      var wanted = new Set(ids);
      return list.results.filter(function (p) { return p && wanted.delete(p.id); })
        .map(function (p) { return normalizeProduct(p,route,conf); }).filter(Boolean);
    } finally { clearTimeout(timer); }
  }

  async function readCatalog(ids) {
    if (!Array.isArray(ids) || !ids.length || ids.length>400 || !ids.every(function (v) { return typeof v==='string' && ID.test(v); })) throw new Error('ids');
    var conf = window.__NEXT_DATA__.props.pageProps.configJson;
    var route = (conf.routings || []).find(function (row) { return row.id===conf.storefrontRoutingId; });
    if (!conf.apiKey || !conf.storefrontId || !conf.salesChannelId || !route) throw new Error('configuration');
    var unique = Array.from(new Set(ids)), jobs=[];
    for (var offset=0; offset<unique.length; offset+=100) jobs.push(readBatch(unique.slice(offset,offset+100),conf,route));
    return (await Promise.all(jobs)).flat();
  }

  // Compatibility for a frame still using the previous, cached app.
  function liveProduct(slug) {
    var nd = window.__NEXT_DATA__ || {};
    if (!slug || !/^[a-z0-9-]+$/i.test(slug)) return Promise.resolve(null);
    var url = '/_next/data/' + nd.buildId + '/' + nd.locale + '/' + slug + '.json?slug=' + slug;
    return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return null;
      var found = null;
      (function walk(o, depth) {
        if (found || !o || typeof o !== 'object' || depth > 14) return;
        if (Array.isArray(o.variants) && o.metaData && o.metaData.slug === slug) { found = o; return; }
        for (var k in o) walk(o[k], depth + 1);
      })(j, 0);
      if (!found) return null;
      return {
        variants: found.variants.filter(function (v) { return !v.deleted; }).map(function (v) {
          var p = (v.prices || []).filter(function (x) { return !x.priceListId; })[0] || (v.prices || [])[0] || v.price || {};
          var sell = Number(p.sellPrice) || 0;
          var disc = p.discountPrice != null && Number(p.discountPrice) > 0 && Number(p.discountPrice) < sell ? Number(p.discountPrice) : null;
          var stock = typeof v.stock === 'number' ? v.stock : (v.stocks || []).reduce(function (a, s) { return a + (Number(s.stockCount) || 0); }, 0);
          return {
            id: v.id,
            price: disc != null ? disc : sell,
            originalPrice: disc != null ? sell : null,
            stock: stock,
            inStock: v.isActive !== false && (stock > 0 || !!v.sellIfOutOfStock)
          };
        })
      };
    }).catch(function () { return null; });
  }

  function reply(id, payload) {
    if (iframe && iframe.contentWindow) iframe.contentWindow.postMessage({ source: 'ema3d-host', replyTo: id, payload: payload }, APP_ORIGIN);
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== APP_ORIGIN || !iframe || e.source !== iframe.contentWindow) return;
    var d = e.data || {};
    if (d.source !== 'ema3d-app') return;
    var p = d.payload || {};
    if (d.type === 'ready') { if (closeBtn) closeBtn.style.display = 'none'; }
    else if (d.type === 'close') close();
    else if (d.type === 'navigate') goTo(p.url);
    else if (d.type === 'checkout') goCheckout();
    else if (d.type === 'catalog-v2') {
      var target = iframe;
      readCatalog(p.ids).then(function (products) {
        if (target===iframe) reply(d.id, {ok:true, products:products});
      }).catch(function () { if (target===iframe) reply(d.id, {ok:false}); });
    }
    else if (d.type === 'product') liveProduct(p.slug).then(function (r) { reply(d.id, r); });
    else if (d.type === 'add-v2') {
      var sourceFrame = iframe;
      (async function () {
        var rows = await readCatalog([p.productId]);
        if (iframe !== sourceFrame) return;
        var product = rows[0] || null;
        var v = product && product.variants.find(function (v) { return v.id === p.variantId; });
        var reason = !v || !v.inStock ? 'stock' : v.price !== p.price ? 'price' : null;
        if (reason) return reply(d.id, {ok:false,reason:reason,product:product});
        if (typeof window.addToCart !== 'function') return reply(d.id, {ok:false,reason:'cart'});
        var result = await window.addToCart({variantId:v.id,quantity:1});
        if (iframe!==sourceFrame) return;
        var data = result && result.response && result.response.data;
        if (data && data.id) lastCartId = data.id;
        reply(d.id, {ok:!!(result && result.success),product:product,reason:result && result.success ? null : 'cart'});
      })().catch(function () { if (sourceFrame===iframe) reply(d.id, {ok:false,reason:'network'}); });
    }
    else if (d.type === 'add') {
      var q = Math.max(1, Math.min(20, parseInt(p.quantity, 10) || 1));
      if (typeof window.addToCart !== 'function' || typeof p.variantId !== 'string') { reply(d.id, { ok: false }); return; }
      Promise.resolve(window.addToCart({ variantId: p.variantId, quantity: q })).then(function (r) {
        var data = r && r.response && r.response.data;
        if (data && data.id) lastCartId = data.id;
        var items = (data && data.items) || [];
        reply(d.id, { ok: !!(r && r.success), cartCount: items.reduce(function (a, i) { return a + (i.quantity || 0); }, 0) });
      }).catch(function () { reply(d.id, { ok: false }); });
    }
  });

  // Menü, banner ya da reklam bağlantısı: href="#3d-magaza" olan her bağlantı mağazayı açar.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf(HASH) === -1) return;
    e.preventDefault();
    open();
  }, true);

  function checkHash() { if (location.hash === HASH || /[?&]3d=1(&|$)/.test(location.search)) open(); }
  window.addEventListener('hashchange', checkHash);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && overlay) close(); });

  function boot() { placeFab(); checkHash(); setInterval(placeFab, 1500); window.addEventListener('resize', placeFab); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
