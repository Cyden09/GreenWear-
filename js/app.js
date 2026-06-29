/* GreenWear — motor compartido del sitio (vanilla JS). Estado en localStorage. */
(function () {
  'use strict';
  var D = window.GW_DATA;
  var ADMIN = D.adminEmails.map(function (e) { return e.toLowerCase(); });
  var RATE = D.exchangeRate;
  var PRODUCTS_VERSION = 4, SALES_VERSION = 3;
  // Claves namespaced para NO chocar con otras apps en el mismo navegador (preview).
  var K = { users: 'gws_users', session: 'gws_session', cart: 'gws_cart', fav: 'gws_favorites',
    products: 'gws_products', pver: 'gws_products_v', sales: 'gws_sales', sver: 'gws_sales_v', trash: 'gws_trash' };

  var LS = {
    get: function (k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function money(n) { return 'S/ ' + Number(n || 0).toFixed(2); }
  function toSoles(usd) { return Math.round(usd * RATE * 100) / 100; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---- seed / migración ---- */
  function products() {
    if (LS.get(K.pver, 0) !== PRODUCTS_VERSION) { LS.set(K.pver, PRODUCTS_VERSION); LS.set(K.products, D.products); return D.products.slice(); }
    return LS.get(K.products, D.products);
  }
  function sales() {
    if (LS.get(K.sver, 0) !== SALES_VERSION) { LS.set(K.sver, SALES_VERSION); LS.set(K.sales, D.salesSeed); return D.salesSeed.slice(); }
    return LS.get(K.sales, D.salesSeed);
  }
  function setProducts(v) { LS.set(K.products, v); emit(); }
  function setSales(v) { LS.set(K.sales, v); emit(); }
  function trash() { return LS.get(K.trash, []); }
  function setTrash(v) { LS.set(K.trash, v); emit(); }
  function cart() { return LS.get(K.cart, []); }
  function setCart(v) { LS.set(K.cart, v); emit(); renderCart(); updateCartCount(); }
  function favorites() { return LS.get(K.fav, []); }
  function setFav(v) { LS.set(K.fav, v); emit(); }
  function users() { return LS.get(K.users, []); }
  function setUsers(v) { LS.set(K.users, v); }
  function session() { return LS.get(K.session, null); }

  function emit() { window.dispatchEvent(new CustomEvent('gw:change')); }

  /* ---- usuario / roles ---- */
  function user() { return session(); }
  function isAdmin() { var u = user(); return !!u && u.role === 'admin'; }
  function daysLeft(iso) { return iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000)) : 0; }
  function premiumActive() { var u = user(); return !!u && !!u.tier && (!u.premiumExpires || new Date(u.premiumExpires).getTime() > Date.now()); }
  // Impulso ahora vive en los productos (pago por producto). El usuario "tiene impulso activo"
  // si alguna de SUS prendas está impulsada y vigente — solo para el indicador de la barra.
  function myBoostedActive() { var u = user(); if (!u) return []; return products().filter(function (p) { return p.ownerEmail === u.email && p.boosted && (!p.boostExpires || new Date(p.boostExpires).getTime() > Date.now()); }); }
  function boostActive() { return myBoostedActive().length > 0; }
  function premiumDays() { return premiumActive() ? daysLeft(user().premiumExpires) : 0; }
  function boostDays() { var arr = myBoostedActive(); if (!arr.length) return 0; return Math.max.apply(null, arr.map(function (p) { return daysLeft(p.boostExpires); })); }
  function canSell() { return !!user() && (isAdmin() || premiumActive()); }

  function setSession(s) { LS.set(K.session, s); emit(); renderChrome(); }
  function patchUser(fields) {
    var u = user(); if (!u) return;
    setUsers(users().map(function (x) { return x.email === u.email ? Object.assign({}, x, fields) : x; }));
    setSession(Object.assign({}, u, fields));
  }
  function sessionFromUser(u, extra) {
    return Object.assign({ name: u.name, email: u.email, role: 'client', premium: !!u.premium, tier: u.tier,
      whatsapp: u.whatsapp, createdAt: u.createdAt, provider: u.provider, premiumExpires: u.premiumExpires,
      premiumActivatedAt: u.premiumActivatedAt, boostExpires: u.boostExpires, boostPlan: u.boostPlan, avatar: u.avatar }, extra || {});
  }

  /* ---- expiración automática ---- */
  function checkExpiry() {
    var u = user(); if (!u) return;
    var now = Date.now(), changed = false, expP = false, f = {};
    if (u.tier && u.premiumExpires && new Date(u.premiumExpires).getTime() <= now) { f.tier = null; f.premium = false; f.premiumExpires = null; changed = true; expP = true; }
    if (changed) { patchUser(f); if (expP) flash('Tu plan Premium venció. Renuévalo para reactivar tus beneficios.'); }
  }

  /* ---- auth ---- */
  function register(name, email, pwd, whatsapp) {
    if (!name || !email || !pwd) return { error: 'Completa todos los campos.' };
    if (!whatsapp) return { error: 'Ingresa tu número de WhatsApp para que los compradores puedan contactarte.' };
    var e = email.toLowerCase();
    if (ADMIN.indexOf(e) >= 0) return { error: 'Este correo está reservado para administradoras. Inicia sesión con tu contraseña.' };
    var us = users();
    if (us.some(function (u) { return u.email.toLowerCase() === e; })) return { error: 'Ya existe una cuenta con ese correo. Inicia sesión.' };
    var nu = { name: name, email: email, password: pwd, premium: false, whatsapp: whatsapp, createdAt: todayISO(), provider: 'email' };
    us.push(nu); setUsers(us);
    setSession({ name: name, email: email, premium: false, role: 'client', whatsapp: whatsapp, createdAt: nu.createdAt, provider: 'email' });
    return null;
  }
  function login(email, pwd) {
    var e = email.toLowerCase();
    if (ADMIN.indexOf(e) >= 0) {
      if (pwd !== D.adminPassword) return { error: 'Contraseña de administradora incorrecta.' };
      setSession({ name: 'Administradora', email: e, premium: true, role: 'admin' });
      return null;
    }
    var u = users().find(function (x) { return x.email.toLowerCase() === e; });
    if (!u) return { error: 'No encontramos una cuenta con ese correo. Regístrate.' };
    if (u.password !== pwd) return { error: 'Contraseña incorrecta. Intenta de nuevo.' };
    setSession(sessionFromUser(u));
    return null;
  }
  function loginWithGoogle(acct) {
    var e = acct.email.toLowerCase();
    if (ADMIN.indexOf(e) >= 0) { flash('Esa cuenta es de administradora; ingresa con tu contraseña.'); return { admin: true }; }
    var us = users(), u = us.find(function (x) { return x.email.toLowerCase() === e; }), isNew = false;
    if (!u) { u = { name: acct.name, email: acct.email, password: null, provider: 'google', premium: false, whatsapp: '', createdAt: todayISO() }; us.push(u); isNew = true; }
    else { u.provider = 'google'; }
    setUsers(us);
    setSession(sessionFromUser(u, { provider: 'google' }));
    return { isNew: isNew, name: u.name };
  }
  function logout() { localStorage.removeItem(K.session); emit(); location.href = pageUrl('home'); }

  /* ---- carrito ---- */
  function addToCart(p) {
    if (!user()) { flash('Inicia sesión para agregar prendas al carrito.'); setTimeout(function(){ location.href = pageUrl('login'); }, 700); return; }
    var c = cart(), ex = c.find(function (it) { return it.id === p.id; });
    if (ex) c = c.map(function (it) { return it.id === p.id ? Object.assign({}, it, { qty: it.qty + 1 }) : it; });
    else c = c.concat([Object.assign({}, p, { qty: 1 })]);
    setCart(c); flash('“' + p.name + '” agregado al carrito'); openCart();
  }
  function setQty(id, qty) { setCart(qty <= 0 ? cart().filter(function (it) { return it.id !== id; }) : cart().map(function (it) { return it.id === id ? Object.assign({}, it, { qty: qty }) : it; })); }
  function removeFromCart(id) { setCart(cart().filter(function (it) { return it.id !== id; })); }

  function payOfficial(items) {
    if (!user()) { location.href = pageUrl('login'); return; }
    var total = items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
    closeCart();
    openPayment({ title: 'Pagar productos GreenWear', subtitle: items.length + ' producto(s) · Yape oficial', amount: total, qr: D.yape.qrProductos, onConfirm: function () {
      items.forEach(function (it) { recordSale({ type: 'producto', item: it.name, buyer: user().name, seller: 'GreenWear', amount: it.price * it.qty, status: 'Pagado', income: true }); });
      setCart(cart().filter(function (it) { return !items.some(function (x) { return x.id === it.id; }); }));
      closePayment(); flash('¡Compra realizada! Gracias por elegir moda sostenible. 🌿');
    } });
  }
  function contactSeller(items) {
    if (!user()) { location.href = pageUrl('login'); return; }
    var it0 = items[0], multi = items.length > 1;
    var names = items.map(function (it) { return it.name + ' (S/ ' + it.price + ')'; }).join(', ');
    var phrase = multi ? 'los productos: ' + names : 'el producto ' + it0.name;
    var msg = 'Hola, estoy interesado(a) en ' + phrase + ' que publicaste en GreenWear. ¿Sigue' + (multi ? 'n' : '') + ' disponible' + (multi ? 's' : '') + '?';
    var num = (it0.sellerWhatsapp || '').replace(/\D/g, ''); if (num && num.length <= 9) num = '51' + num;
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(msg), '_blank');
    items.forEach(function (it) { recordSale({ type: 'usuario', item: it.name, buyer: user().name, seller: it.seller, amount: it.price * it.qty, status: 'Contactado', income: false }); });
    setCart(cart().filter(function (it) { return !items.some(function (x) { return x.id === it.id; }); }));
    closeCart(); flash('Abrimos WhatsApp para que coordines con el vendedor. 💬');
  }

  /* ---- favoritos ---- */
  function toggleFav(p) { var f = favorites(); setFav(f.indexOf(p.id) >= 0 ? f.filter(function (x) { return x !== p.id; }) : f.concat([p.id])); }

  /* ---- productos ---- */
  function addProduct(p) {
    var u = user();
    var prod = Object.assign({}, p, { id: 'u' + Date.now(), seller: isAdmin() ? 'GreenWear Oficial' : (u && u.name) || 'Usuario',
      sellerWhatsapp: isAdmin() ? '' : (u && u.whatsapp) || '', ownerEmail: (u && u.email) || '', visits: 0, publishedAt: todayISO(),
      boosted: false, boostExpires: null });
    setProducts([prod].concat(products())); return prod;
  }
  function updateProduct(p) { setProducts(products().map(function (x) { return x.id === p.id ? Object.assign({}, x, p) : x; })); flash('Producto actualizado.'); }
  function deleteProduct(prod) {
    setProducts(products().filter(function (x) { return x.id !== prod.id; }));
    setTrash([Object.assign({}, prod, { deletedAt: todayISO() })].concat(trash()));
    flash('Producto movido a la papelera.');
  }
  function restoreProduct(id) { var p = trash().find(function (x) { return x.id === id; }); if (!p) return; var c = Object.assign({}, p); delete c.deletedAt; setProducts([c].concat(products())); setTrash(trash().filter(function (x) { return x.id !== id; })); flash('Producto restaurado.'); }
  function purgeProduct(id) { setTrash(trash().filter(function (x) { return x.id !== id; })); flash('Producto eliminado definitivamente.'); }
  function viewProduct(p) { setProducts(products().map(function (x) { return x.id === p.id ? Object.assign({}, x, { visits: (x.visits || 0) + 1 }) : x; })); }

  function recordSale(s) { setSales([Object.assign({ id: 's' + Date.now() + Math.random().toString(36).slice(2, 5), date: todayISO() }, s)].concat(sales())); }

  /* ---- planes ---- */
  function subscribePlan(plan) {
    if (!user()) { location.href = pageUrl('login'); return; }
    function finalize(paid) {
      var now = Date.now(), expires = new Date(now + 30 * 86400000).toISOString().slice(0, 10);
      patchUser({ tier: plan.tier, premium: plan.tier === 'plus', premiumActivatedAt: todayISO(), premiumExpires: expires });
      recordSale({ type: 'premium', item: plan.name, buyer: user().name, seller: 'GreenWear', amount: paid ? toSoles(plan.price) : 0, status: paid ? 'Pagado' : 'Activado (admin)', income: paid, planKind: 'Premium', expiresAt: expires });
      flash('¡Bienvenido a ' + plan.name + '! 🌿 Plan activo por 30 días.');
    }
    if (isAdmin()) { finalize(false); return; }
    openPayment({ title: 'Suscribirte a ' + plan.name, subtitle: 'Plan ' + plan.name + ' · pago con Yape', amount: toSoles(plan.price), usd: plan.price, qr: D.yape.qrPlanes, onConfirm: function () { closePayment(); finalize(true); } });
  }
  function chooseBoost(plan, opts) {
    opts = opts || {};
    if (!user()) { location.href = pageUrl('login'); return; }
    // Administradora: puede impulsar cualquier producto del catálogo (gratis).
    // Cliente: solo sus propios productos.
    var mine = isAdmin() ? products().slice() : products().filter(function (p) { return p.ownerEmail === user().email; });
    if (!mine.length) { openNoProductsNotice(); return; }
    openProductPicker(plan, mine);
  }
  // Desde «Mis productos»: producto conocido, se elige el plan.
  function boostProduct(id) {
    var p = products().find(function (x) { return x.id === id; });
    if (!p) return;
    openPlanPicker(p);
  }
  // Pago por producto: aplica el impulso a UNA prenda concreta.
  function payAndApplyBoost(product, plan) {
    var days = parseInt(plan.duration, 10) || 30;
    var expires = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
    function done(paid) {
      setProducts(products().map(function (p) { return p.id === product.id ? Object.assign({}, p, { boosted: true, boostPlan: plan.name, boostExpires: expires }) : p; }));
      recordSale({ type: 'impulsar', item: plan.name + ' · ' + product.name, buyer: user().name, seller: 'GreenWear', amount: paid ? toSoles(plan.price) : 0, status: paid ? 'Pagado' : 'Activado (admin)', income: paid, planKind: 'Impulsar', expiresAt: expires });
      flash('⚡ ' + plan.name + ' aplicado a «' + product.name + '». Aparecerá primero por ' + days + ' días.');
      setTimeout(function () { location.href = pageUrl('catalog'); }, 900);
    }
    if (isAdmin()) { done(false); return; }
    openPayment({ title: 'Impulsar «' + product.name + '»', subtitle: plan.name + ' · ' + plan.duration + ' · pago con Yape', amount: toSoles(plan.price), usd: plan.price, qr: D.yape.qrPlanes, onConfirm: function () { closePayment(); done(true); } });
  }
  function openNoProductsNotice() {
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 135; ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.innerHTML = '<div class="modal" style="width:min(440px,100%);padding:28px 30px 24px;text-align:center"><button class="modal-x" id="np-x">' + icon('x', 20) + '</button>' +
      '<div style="width:64px;height:64px;border-radius:50%;background:var(--green-100);color:var(--green-600);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">' + icon('rocket', 28) + '</div>' +
      '<h3 style="font-size:22px">Primero publica un producto</h3>' +
      '<p style="font-size:14.5px;color:var(--text-muted);line-height:1.6;margin:10px 0 22px">Para impulsar necesitas tener al menos una prenda publicada. Adquiere un plan <b>Premium</b> para poder vender y publicar; luego podrás impulsar tus productos.</p>' +
      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="' + pageUrl('premium') + '">Ver Premium</a><a class="btn btn-secondary" href="' + pageUrl('sell') + '">Ir a Vender</a></div></div>';
    document.body.appendChild(ov);
    document.getElementById('np-x').onclick = function () { ov.remove(); };
  }
  // Selector de PRODUCTO (plan ya elegido en la página Impulsar).
  function openProductPicker(plan, mine) {
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 135; ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    var rows = mine.map(function (p) {
      var on = p.boosted && (!p.boostExpires || new Date(p.boostExpires).getTime() > Date.now());
      return '<button class="gw-boost-pick" data-id="' + p.id + '" style="display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:1.5px solid var(--border-default);background:#fff;border-radius:var(--radius-lg);padding:10px 12px;cursor:pointer;font-family:var(--font-sans)">' +
        '<div style="width:54px;height:54px;border-radius:var(--radius-md);overflow:hidden;flex:none;background:var(--placeholder)">' + (p.image ? '<img src="' + esc(p.image) + '" style="width:100%;height:100%;object-fit:cover">' : '') + '</div>' +
        '<div style="flex:1;min-width:0"><div style="font-weight:600;color:var(--ink-900)">' + esc(p.name) + (on ? ' <span class="chip" style="background:linear-gradient(135deg,#f9c31f,#e0a82e);color:#fff">⚡ Activo</span>' : '') + '</div><div style="font-size:13px;color:var(--text-muted)">' + money(p.price) + ' · Talla ' + esc(p.size || '-') + '</div></div>' +
        '<span style="color:var(--green-600);flex:none">' + icon('arrowRight', 18) + '</span></button>';
    }).join('');
    var priceLine = isAdmin() ? 'Gratis para administradoras.' : 'Costo: US$ ' + plan.price.toFixed(2) + ' (≈ ' + money(toSoles(plan.price)) + ') por este producto.';
    ov.innerHTML = '<div class="modal" style="width:min(460px,100%);padding:28px 30px 24px"><button class="modal-x" id="bp-x">' + icon('x', 20) + '</button>' +
      '<h3 style="font-size:22px;margin-bottom:4px">¿Qué producto quieres impulsar?</h3>' +
      '<p style="font-size:14px;color:var(--text-muted);margin-bottom:6px">Con <b>' + esc(plan.name) + '</b> la prenda elegida aparecerá primero en el catálogo.</p>' +
      '<p style="font-size:13px;color:var(--green-700);font-weight:600;margin-bottom:16px">' + priceLine + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px;max-height:50vh;overflow-y:auto">' + rows + '</div></div>';
    document.body.appendChild(ov);
    document.getElementById('bp-x').onclick = function () { ov.remove(); };
    ov.querySelectorAll('.gw-boost-pick').forEach(function (b) { b.onclick = function () { ov.remove(); payAndApplyBoost(mine.find(function (p) { return p.id === b.getAttribute('data-id'); }), plan); }; });
  }
  // Selector de PLAN (producto ya elegido en «Mis productos»).
  function openPlanPicker(product) {
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 135; ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    var rows = D.boostPlans.map(function (pl) {
      var gold = pl.accent === 'gold';
      var price = isAdmin() ? 'Gratis' : 'US$ ' + pl.price.toFixed(2);
      return '<button class="gw-plan-pick" data-id="' + pl.id + '" style="display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:1.5px solid var(--border-default);background:#fff;border-radius:var(--radius-lg);padding:12px 14px;cursor:pointer;font-family:var(--font-sans)">' +
        '<span style="width:46px;height:46px;border-radius:var(--radius-md);flex:none;display:flex;align-items:center;justify-content:center;' + (gold ? 'background:var(--gold-50);color:var(--gold-500)' : 'background:var(--green-100);color:var(--green-600)') + '">' + icon(pl.icon === 'clock' ? 'clock' : 'rocket', 22) + '</span>' +
        '<div style="flex:1;min-width:0"><div style="font-weight:700;color:var(--ink-900)">' + esc(pl.name) + '</div><div style="font-size:13px;color:var(--text-muted)">' + esc(pl.tagline) + ' · ' + pl.duration + '</div></div>' +
        '<span style="font-weight:800;color:var(--ink-900);flex:none">' + price + '</span></button>';
    }).join('');
    ov.innerHTML = '<div class="modal" style="width:min(460px,100%);padding:28px 30px 24px"><button class="modal-x" id="pp-x">' + icon('x', 20) + '</button>' +
      '<h3 style="font-size:22px;margin-bottom:4px">Impulsar «' + esc(product.name) + '»</h3>' +
      '<p style="font-size:14px;color:var(--text-muted);margin-bottom:16px">Elige el plan de impulso para esta prenda. El pago es por este producto.</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' + rows + '</div></div>';
    document.body.appendChild(ov);
    document.getElementById('pp-x').onclick = function () { ov.remove(); };
    ov.querySelectorAll('.gw-plan-pick').forEach(function (b) { b.onclick = function () { ov.remove(); payAndApplyBoost(product, D.boostPlans.find(function (x) { return x.id === b.getAttribute('data-id'); })); }; });
  }
  function updateProfile(fields) {
    patchUser(fields);
    if (fields.whatsapp != null) setProducts(products().map(function (p) { return p.ownerEmail === user().email ? Object.assign({}, p, { sellerWhatsapp: fields.whatsapp }) : p; }));
    flash('Perfil actualizado.');
  }

  /* ============ ICONS ============ */
  var IC = {
    cart: '<path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 6"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 4 13C4 8 9 4 20 4c0 7-4 16-9 16z"/><path d="M4 20c4-4 7-7 9-9"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M15 14.7c3.4.4 6 2.3 6 5.3"/>',
    spark: '<path fill="currentColor" stroke="none" d="M12 2l1.8 5.5L19 9l-5.2 1.5L12 16l-1.8-5.5L5 9l5.2-1.5L12 2z"/>',
    upload: '<path d="M12 16V5"/><path d="M7 9l5-5 5 5"/><path d="M5 19h14"/>',
    arrowRight: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    arrowLeft: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6L6 18"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>',
    edit: '<path d="M4 20h4L18.5 9.5l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    rocket: '<path d="M5 15c-1.5 1-2 5-2 5s4-.5 5-2"/><path d="M9 15l-1.5-1.5a14 14 0 0 1 9-9C19 4 20 4 20 4s0 1-.5 3.5a14 14 0 0 1-9 9L9 15z"/><circle cx="15" cy="9" r="1.4"/>',
    mapPin: '<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.4"/>',
    send: '<path d="M21 4L3 11l7 2.5L13 21l8-17z"/><path d="M10 13.5L21 4"/>',
    bike: '<circle cx="5.5" cy="17.5" r="3.2"/><circle cx="18.5" cy="17.5" r="3.2"/><path d="M5.7 17.5l3.3-7.5h5l-3 7.5"/><path d="M9 6h3.2l2.8 4.2"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
    chevronRight: '<path d="M9 5l7 7-7 7"/>',
    phone: '<path d="M5 4h3l2 5-2 1c1 3 3 5 6 6l1-2 5 2v3a2 2 0 0 1-2 2C13 24 3 14 3 6a2 2 0 0 1 2-2z"/>',
    pkg: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    tag: '<path d="M3 11V4a1 1 0 0 1 1-1h7l9 9-8 8-9-9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/>'
  };
  function icon(name, size) {
    var s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (IC[name] || '') + '</svg>';
  }
  function stars(n) { var h = ''; for (var i = 0; i < (n || 5); i++) h += icon('spark', 16); return '<span class="stars">' + h + '</span>'; }

  /* ============ NAV + FOOTER ============ */
  var PAGES = { home: 'index.html', catalog: 'explorar.html', sell: 'vender.html', greenrider: 'greenrider.html', boost: 'impulsar.html', premium: 'premium.html', sales: 'ventas.html', contact: 'contacto.html', profile: 'perfil.html', login: 'login.html' };
  function pageUrl(id) { return PAGES[id] || 'index.html'; }
  function curPage() { return document.body.getAttribute('data-page') || ''; }

  function renderChrome() { renderNav(); renderFooter(); updateCartCount(); }
  function renderNav() {
    var host = document.getElementById('gw-nav'); if (!host) return;
    var u = user(), adm = isAdmin(), cur = curPage();
    var links = [['home', 'Inicio'], ['catalog', 'Explorar'], ['sell', 'Vender'], ['greenrider', 'GreenRider'], ['boost', 'Impulsar'], ['premium', 'Premium']];
    if (adm) links.push(['sales', 'Ventas']);
    var linksH = links.map(function (l) { return '<a class="nav-link' + (cur === l[0] ? ' active' : '') + '" href="' + pageUrl(l[0]) + '">' + l[1] + '</a>'; }).join('');
    var acct;
    if (u) {
      var initials = (u.name || '?').split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
      var chips = '';
      if (adm) chips += '<span class="chip chip-admin">Administradora</span>';
      if (!adm && premiumActive()) chips += '<span class="chip chip-prem">' + icon('spark', 11) + 'Premium · ' + premiumDays() + 'd</span>';
      if (!adm && boostActive()) chips += '<span class="chip chip-boost">⚡ Impulso · ' + boostDays() + 'd</span>';
      acct = '<div class="acct"><a class="acct-btn" href="' + pageUrl('profile') + '" title="Mi Perfil"><span class="avatar' + (premiumActive() ? ' prem' : '') + '">' + esc(initials) + (premiumActive() ? '<span class="crown">' + icon('spark', 12) + '</span>' : '') + '</span><span class="acct-col"><span class="acct-name">' + esc(u.name) + '</span><span class="acct-chips">' + chips + '</span></span></a><button class="link-btn" id="gw-logout">Salir</button></div>';
    } else {
      acct = '<a class="btn btn-primary" href="' + pageUrl('login') + '">' + icon('user', 18) + 'Ingresar</a>';
    }
    host.className = 'nav';
    host.innerHTML = '<div class="nav-inner">' +
      '<a class="nav-logo" href="' + pageUrl('home') + '" aria-label="GreenWear inicio"><img src="assets/logo-greenwear-seal.png" alt="GreenWear"></a>' +
      '<nav class="nav-links">' + linksH + '</nav>' +
      '<div class="nav-search">' + icon('search', 18) + '<input type="search" id="gw-search" placeholder="Buscar prendas..." aria-label="Buscar"></div>' +
      '<div class="nav-actions">' +
        '<button class="icon-btn" id="gw-cart-btn" aria-label="Carrito">' + icon('cart', 20) + '<span class="cart-count" id="gw-cart-count" style="display:none">0</span></button>' +
        acct +
      '</div></div>';
    var lo = document.getElementById('gw-logout'); if (lo) lo.onclick = logout;
    var cb = document.getElementById('gw-cart-btn'); if (cb) cb.onclick = openCart;
    var se = document.getElementById('gw-search');
    if (se) { se.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.href = pageUrl('catalog') + '?q=' + encodeURIComponent(se.value); }); }
    updateCartCount();
  }
  function renderFooter() {
    var host = document.getElementById('gw-footer'); if (!host) return;
    function col(title, items) { return '<div class="footer-col"><h4>' + title + '</h4>' + items.map(function (it) { return '<a href="' + pageUrl(it[1]) + '">' + it[0] + '</a>'; }).join('') + '</div>'; }
    host.className = 'footer';
    host.innerHTML = '<div class="footer-inner">' +
      '<div class="footer-brand footer-col"><a class="nav-logo" href="' + pageUrl('home') + '"><img src="assets/logo-greenwear-seal.png" alt="GreenWear" style="height:46px"></a><p>Moda sostenible: compra, vende y renueva tu estilo sin dañar el planeta.</p></div>' +
      col('Compañía', [['Inicio', 'home'], ['Explorar', 'catalog'], ['Premium', 'premium']]) +
      col('Soporte', [['GreenRider', 'greenrider'], ['Impulsar productos', 'boost'], ['Vender', 'sell'], ['Contáctanos', 'contact']]) +
      '<div class="footer-col"><h4>Síguenos</h4><div class="footer-soc"><a class="soc" href="' + D.instagram + '" target="_blank" rel="noopener" aria-label="Instagram">' + icon('instagram', 18) + '</a></div><a href="' + D.instagram + '" target="_blank" rel="noopener" style="color:var(--green-600);font-weight:600;margin-top:4px">@greenwear0</a></div>' +
      '</div>' +
      '<div class="footer-bottom"><div class="container"><span>© ' + new Date().getFullYear() + ' GreenWear. Moda con propósito.</span><span>Hecho con 🌿 en Lima, Perú</span></div></div>';
  }

  /* ============ CART DRAWER ============ */
  function ensureCartDrawer() {
    if (document.getElementById('gw-drawer')) return;
    var sc = document.createElement('div'); sc.className = 'drawer-scrim'; sc.id = 'gw-scrim'; sc.onclick = closeCart;
    var dr = document.createElement('aside'); dr.className = 'drawer'; dr.id = 'gw-drawer';
    document.body.appendChild(sc); document.body.appendChild(dr);
  }
  function openCart() { ensureCartDrawer(); renderCart(); document.getElementById('gw-scrim').classList.add('open'); document.getElementById('gw-drawer').classList.add('open'); }
  function closeCart() { var s = document.getElementById('gw-scrim'), d = document.getElementById('gw-drawer'); if (s) s.classList.remove('open'); if (d) d.classList.remove('open'); }
  function updateCartCount() { var el = document.getElementById('gw-cart-count'); if (!el) return; var n = cart().reduce(function (s, it) { return s + it.qty; }, 0); el.textContent = n; el.style.display = n ? 'flex' : 'none'; }
  function renderCart() {
    var dr = document.getElementById('gw-drawer'); if (!dr) return;
    var items = cart();
    var head = '<div class="drawer-head"><h3 style="font-size:19px;display:flex;align-items:center;gap:10px">Tu carrito' + (items.length ? ' <span class="chip" style="background:var(--green-500);color:#fff">' + items.reduce(function (s, it) { return s + it.qty; }, 0) + '</span>' : '') + '</h3><button class="icon-btn" style="border:none" id="gw-cart-x" aria-label="Cerrar">' + icon('x', 20) + '</button></div>';
    var body;
    if (!items.length) { body = '<div class="drawer-body"><div class="empty">' + icon('cart', 40) + '<p>Tu carrito está vacío</p><span style="font-size:14px">Agrega prendas desde el catálogo.</span></div></div>'; }
    else {
      var groups = [], official = items.filter(function (it) { return !it.sellerWhatsapp; });
      if (official.length) groups.push({ k: '__o', seller: 'GreenWear Oficial', official: true, items: official });
      var by = {}; items.filter(function (it) { return it.sellerWhatsapp; }).forEach(function (it) { (by[it.seller] = by[it.seller] || []).push(it); });
      Object.keys(by).forEach(function (s) { groups.push({ k: s, seller: s, official: false, items: by[s] }); });
      body = '<div class="drawer-body">' + groups.map(function (g, gi) {
        var sub = g.items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
        var rows = g.items.map(function (it) {
          return '<div class="cart-row"><div class="cart-thumb">' + (it.image ? '<img src="' + esc(it.image) + '" alt="">' : '') + '</div>' +
            '<div style="flex:1;min-width:0"><div style="font-size:14.5px;font-weight:600;color:var(--ink-900)">' + esc(it.name) + '</div><div style="font-size:12.5px;color:var(--text-muted)">Talla ' + esc(it.size || '-') + '</div><div class="price" style="font-size:14px">' + money(it.price) + '</div></div>' +
            '<div style="display:flex;flex-direction:column;align-items:flex-end;justify-content:space-between"><div class="stepper"><button data-act="dec" data-id="' + it.id + '">' + icon('minus', 14) + '</button><span style="min-width:20px;text-align:center;font-weight:600">' + it.qty + '</span><button data-act="inc" data-id="' + it.id + '">' + icon('plus', 14) + '</button></div><button data-act="rm" data-id="' + it.id + '" style="border:none;background:none;cursor:pointer;color:var(--grey-400);padding:4px">' + icon('trash', 16) + '</button></div></div>';
        }).join('');
        var cta = g.official
          ? '<button class="btn btn-primary btn-block" data-pay="' + gi + '">' + icon('check', 17) + 'Pagar con Yape</button>'
          : '<button class="btn btn-block" style="background:#25D366;color:#fff" data-wa="' + gi + '">' + icon('phone', 17) + 'Contactar por WhatsApp</button><p style="font-size:11.5px;color:var(--text-muted);margin-top:4px">El pago se coordina con ' + esc(g.seller) + '.</p>';
        return '<div class="cart-group"><div style="display:flex;justify-content:space-between;align-items:center"><span class="chip" style="' + (g.official ? 'background:var(--green-100);color:var(--green-700)' : 'background:#E7F9EE;color:#1a8a4a') + '">' + (g.official ? icon('leaf', 13) : icon('phone', 13)) + ' ' + esc(g.seller) + '</span><b>' + money(sub) + '</b></div>' + rows + cta + '</div>';
      }).join('') + '<p style="font-size:12px;color:var(--text-muted);line-height:1.5">Las prendas de GreenWear se pagan con Yape. Las de otros usuarios se coordinan por WhatsApp.</p></div>';
      window.__cartGroups = groups;
    }
    dr.innerHTML = head + body;
    document.getElementById('gw-cart-x').onclick = closeCart;
    dr.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () { var id = b.getAttribute('data-id'), a = b.getAttribute('data-act'), it = cart().find(function (x) { return x.id === id; }); if (!it) return; if (a === 'inc') setQty(id, it.qty + 1); else if (a === 'dec') setQty(id, it.qty - 1); else removeFromCart(id); };
    });
    dr.querySelectorAll('[data-pay]').forEach(function (b) { b.onclick = function () { payOfficial(window.__cartGroups[+b.getAttribute('data-pay')].items); }; });
    dr.querySelectorAll('[data-wa]').forEach(function (b) { b.onclick = function () { contactSeller(window.__cartGroups[+b.getAttribute('data-wa')].items); }; });
  }

  /* ============ TOAST ============ */
  var toastT;
  function flash(msg) {
    var w = document.getElementById('gw-toast-wrap');
    if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; w.id = 'gw-toast-wrap'; w.innerHTML = '<div class="toast" id="gw-toast"></div>'; document.body.appendChild(w); }
    var t = document.getElementById('gw-toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ============ PAYMENT MODAL ============ */
  function openPayment(o) {
    closePayment();
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'gw-pay'; ov.style.zIndex = 130;
    ov.onclick = function (e) { if (e.target === ov) closePayment(); };
    var conv = o.usd != null ? '<span style="font-size:12px;color:var(--text-muted);margin-top:2px">≈ US$ ' + Number(o.usd).toFixed(2) + ' · T.C. S/ ' + RATE.toFixed(2) + '</span>' : '';
    ov.innerHTML = '<div class="modal" style="width:min(420px,100%);padding:30px 30px 26px;text-align:left">' +
      '<button class="modal-x" id="gw-pay-x">' + icon('x', 20) + '</button>' +
      '<div style="text-align:center;margin-bottom:18px"><span class="yape-badge">Yape</span><h3 style="font-size:22px;margin:12px 0 0">' + esc(o.title || 'Pagar con Yape') + '</h3>' + (o.subtitle ? '<p style="font-size:14px;color:var(--text-muted);margin-top:6px">' + esc(o.subtitle) + '</p>' : '') + '</div>' +
      '<div style="display:flex;align-items:center;gap:18px;justify-content:center;margin-bottom:16px"><div class="qr-card"><img src="' + (o.qr || D.yape.qrProductos) + '" alt="QR Yape"></div><div style="display:flex;flex-direction:column;gap:4px"><span style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em">Total a pagar</span><span class="price" style="font-size:30px">' + money(o.amount) + '</span>' + conv + '</div></div>' +
      '<div style="background:var(--sage-50);border-radius:var(--radius-md);padding:12px 16px;display:flex;flex-direction:column;gap:6px;margin-bottom:16px"><div style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:var(--ink-900)">' + icon('user', 16) + esc(D.yape.holder) + '</div><div style="display:flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:var(--ink-900)">' + icon('phone', 16) + esc(D.yape.phone) + '</div></div>' +
      '<ol class="steps-ol" style="margin-bottom:20px"><li><span class="step-n">1</span>Abre tu app <b>Yape</b> y toca «Yapear».</li><li><span class="step-n">2</span>Escanea este código QR.</li><li><span class="step-n">3</span>Ingresa <b>' + money(o.amount) + '</b> y confirma.</li><li><span class="step-n">4</span>Pulsa el botón para registrar tu pago.</li></ol>' +
      '<button class="btn btn-primary btn-block btn-lg" id="gw-pay-ok">' + icon('check', 18) + 'Confirmar pago</button>' +
      '<p style="font-size:12px;color:var(--text-muted);text-align:center;margin-top:12px">Pago seguro. El dinero llega a la cuenta de la administradora de GreenWear.</p></div>';
    document.body.appendChild(ov);
    document.getElementById('gw-pay-x').onclick = closePayment;
    document.getElementById('gw-pay-ok').onclick = function () {
      var m = ov.querySelector('.modal');
      m.innerHTML = '<button class="modal-x" id="gw-pay-x2">' + icon('x', 20) + '</button><div style="text-align:center;padding:18px 6px"><div style="width:76px;height:76px;border-radius:50%;background:var(--green-100);color:var(--green-600);display:flex;align-items:center;justify-content:center;margin:0 auto 18px">' + icon('check', 38) + '</div><h3 style="font-size:22px">¡Pago confirmado!</h3><p style="font-size:14px;color:var(--text-muted);margin:6px 0 20px">Registramos tu pago de <b>' + money(o.amount) + '</b> con Yape.</p><button class="btn btn-primary btn-block btn-lg" id="gw-pay-cont">Continuar</button></div>';
      document.getElementById('gw-pay-x2').onclick = closePayment;
      document.getElementById('gw-pay-cont').onclick = function () { if (o.onConfirm) o.onConfirm(); };
    };
  }
  function closePayment() { var e = document.getElementById('gw-pay'); if (e) e.remove(); }

  /* ============ GOOGLE PICKER ============ */
  function googleG(s) { s = s || 20; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48"><path fill="#4285F4" d="M45 24c0-1.6-.1-3.1-.4-4.6H24v8.7h11.8c-.5 2.8-2 5.1-4.4 6.7v5.6h7.1C42.7 36.5 45 30.8 45 24z"/><path fill="#34A853" d="M24 46c6 0 11-2 14.6-5.4l-7.1-5.6c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.4-9.1H4.3v5.8C7.9 41.1 15.4 46 24 46z"/><path fill="#FBBC05" d="M11.6 27.9c-.4-1.3-.7-2.6-.7-4s.3-2.7.7-4v-5.8H4.3C2.8 17 2 20.4 2 24s.8 7 2.3 9.9l7.3-6z"/><path fill="#EA4335" d="M24 10.8c3.3 0 6.2 1.1 8.5 3.3l6.3-6.3C35 4.2 30 2 24 2 15.4 2 7.9 6.9 4.3 14.1l7.3 5.8C13.3 14.7 18.2 10.8 24 10.8z"/></svg>'; }
  function openGooglePicker(onPick) {
    var accts = [{ name: 'María Fernández', email: 'maria.fernandez@gmail.com', color: '#DB4437' }, { name: 'José Quispe', email: 'jose.quispe@gmail.com', color: '#0F9D58' }, { name: 'Lucía Ramírez', email: 'lucia.ramirez@gmail.com', color: '#4285F4' }];
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 150; ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    var list = accts.map(function (a, i) { return '<button class="gp-acct" data-i="' + i + '"><span class="gp-av" style="background:' + a.color + '">' + a.name.charAt(0) + '</span><span style="display:flex;flex-direction:column"><span style="font-size:14.5px;font-weight:600;color:var(--ink-900)">' + esc(a.name) + '</span><span style="font-size:13px;color:var(--text-muted)">' + esc(a.email) + '</span></span></button>'; }).join('');
    ov.innerHTML = '<div class="modal" style="width:min(420px,100%);padding:26px 28px 20px"><button class="modal-x" id="gp-x">' + icon('x', 20) + '</button>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">' + googleG(26) + '<span style="font-size:17px;font-weight:600;color:var(--ink-900)">Inicia sesión con Google</span></div>' +
      '<div style="font-size:14px;color:var(--text-muted);margin-bottom:16px">Elige una cuenta para continuar a <b>GreenWear</b></div>' +
      '<div id="gp-list">' + list + '<button class="gp-acct" data-other="1"><span class="gp-av" style="background:var(--grey-100);color:var(--grey-500)">' + icon('user', 18) + '</span><span style="font-size:14.5px;font-weight:600;color:var(--ink-900)">Usar otra cuenta</span></button></div>' +
      '<div style="font-size:11.5px;color:var(--text-muted);margin-top:16px;border-top:1px solid var(--border-soft);padding-top:12px">Para continuar, Google compartirá tu nombre y correo con GreenWear.</div></div>';
    document.body.appendChild(ov);
    document.getElementById('gp-x').onclick = function () { ov.remove(); };
    ov.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { var a = accts[+b.getAttribute('data-i')]; ov.remove(); onPick({ name: a.name, email: a.email }); }; });
    var other = ov.querySelector('[data-other]');
    other.onclick = function () {
      document.getElementById('gp-list').innerHTML = '<div style="display:flex;flex-direction:column;gap:10px"><input class="input" id="gp-n" placeholder="Nombre y apellido"><input class="input" id="gp-e" placeholder="tucorreo@gmail.com"><div style="display:flex;gap:10px"><button class="btn btn-secondary" id="gp-back">Atrás</button><button class="btn btn-primary" style="flex:2" id="gp-go">Continuar</button></div></div>';
      document.getElementById('gp-back').onclick = function () { ov.remove(); openGooglePicker(onPick); };
      document.getElementById('gp-go').onclick = function () { var em = (document.getElementById('gp-e').value || '').trim() || 'invitado@gmail.com'; var nm = (document.getElementById('gp-n').value || '').trim() || em.split('@')[0]; ov.remove(); onPick({ name: nm, email: em }); };
    };
  }

  /* ============ confirm delete ============ */
  function confirmDelete(prod, onYes) {
    var ov = document.createElement('div'); ov.className = 'overlay'; ov.style.zIndex = 140; ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.innerHTML = '<div class="modal" style="width:min(420px,100%);padding:30px;text-align:center"><div style="width:64px;height:64px;border-radius:50%;background:#FDECEC;color:var(--danger);display:flex;align-items:center;justify-content:center;margin:0 auto 16px">' + icon('trash', 26) + '</div><h3 style="font-size:22px">¿Eliminar este producto?</h3><p style="font-size:14.5px;color:var(--text-muted);line-height:1.6;margin:10px 0 22px">«' + esc(prod.name) + '» se moverá a la Papelera.</p><div style="display:flex;gap:12px;justify-content:center"><button class="btn btn-secondary" id="cf-no">Cancelar</button><button class="btn btn-danger" id="cf-yes">Mover a papelera</button></div></div>';
    document.body.appendChild(ov);
    document.getElementById('cf-no').onclick = function () { ov.remove(); };
    document.getElementById('cf-yes').onclick = function () { ov.remove(); onYes(); };
  }

  /* ============ API pública ============ */
  window.GW = {
    D: D, LS: LS, K: K, RATE: RATE, icon: icon, stars: stars, money: money, toSoles: toSoles, esc: esc, pageUrl: pageUrl, daysLeft: daysLeft,
    user: user, isAdmin: isAdmin, premiumActive: premiumActive, boostActive: boostActive, premiumDays: premiumDays, boostDays: boostDays, canSell: canSell,
    products: products, trash: trash, sales: sales, cart: cart, favorites: favorites,
    register: register, login: login, loginWithGoogle: loginWithGoogle, logout: logout, openGooglePicker: openGooglePicker,
    addToCart: addToCart, openCart: openCart, toggleFav: toggleFav,
    addProduct: addProduct, updateProduct: updateProduct, deleteProduct: deleteProduct, restoreProduct: restoreProduct, purgeProduct: purgeProduct, viewProduct: viewProduct, confirmDelete: confirmDelete,
    subscribePlan: subscribePlan, chooseBoost: chooseBoost, boostProduct: boostProduct, updateProfile: updateProfile, recordSale: recordSale,
    flash: flash, openPayment: openPayment
  };

  document.addEventListener('DOMContentLoaded', function () { checkExpiry(); renderChrome(); initReveal(); });
  function initReveal() {
    var els = [].slice.call(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('shown'); }); return; }
    var io = new IntersectionObserver(function (ents) { ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('shown'); io.unobserve(en.target); } }); }, { threshold: 0.12 });
    var vh = window.innerHeight || 800;
    els.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < vh) e.classList.add('shown'); else io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add('shown'); }); }, 1500);
  }
  window.addEventListener('gw:change', function () { /* pages can listen */ });
})();
