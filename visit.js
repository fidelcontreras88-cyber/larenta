/* Larenta visit notes. On the public pages (home, tenants, sign-in and the demo) this notes how long a visit lasted, how far
   down it went, where it stopped and which buttons were tapped. It never records a name, an email or anything typed. The number
   that ties one visit together lives in this tab and is gone when the tab closes. It stops the moment someone signs in, and it
   stays off for anyone whose browser says "don't track me". The privacy page says the same in plain words. */
(function () {
  'use strict';
  var URL_ = 'https://qaahczahhuuiustpzpph.supabase.co', KEY = 'sb_publishable_-7Qso0PK0DGgU2cR5yu-2w_S2q49SUb';
  var get = function (s, k) { try { return s.getItem(k); } catch (e) { return null; } }, put = function (s, k, v) { try { s.setItem(k, v); } catch (e) {} };
  var L, T; try { L = localStorage; T = sessionStorage; T.setItem('lr-vt', '1'); } catch (e) { return; }
  if (get(L, 'lr-nocount') === '1' || get(T, 'lr-nocount') === '1' || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;

  /* the parts of each page, top to bottom, with the names the stats page shows */
  var PARTS = {
    home: [['#hero', 'Front door'], ['#landlords', 'For landlords'], ['#acts', 'A month at 402 Maple'], ['#collect', 'Rent comes in'], ['#record', 'The faucet receipt'], ['#bills', 'One bill, three units'], ['#file', 'The tax packet'], ['#tenants', 'The tenant app'], ['#ask', 'Ask about your books'], ['#tools', 'More tools'], ['#pricing', 'Pricing'], ['#questions', 'Questions'], ['.end', 'Bottom of the page']],
    tenants: [['h1', 'Top of the page'], ['#film', 'The film'], ['#own-record', 'On your own'], ['#own-record~.pair', 'Rent going up'], ['.pair~.filmrow', 'Better together'], ['#rent', 'Pay and receipts'], ['#rent~.pair', 'Repairs and messages'], ['#rent~.pair~.row:not(.flip)', 'Building news'], ['#rent~.row.flip', 'Utility costs'], ['#rent~.row.flip~.pair', 'Lease and Ask'], ['#who', 'Who sees what'], ['#faq', 'Questions'], ['#own', 'Own the building?']]
  };
  var fetch_ = window.__rf || window.fetch.bind(window), path = location.pathname.replace(/\.html$/, ''), app = /\/app$/.test(path);
  var ua = navigator.userAgent || '', q = function (s) { return document.querySelector(s); }, cut = function (s, n) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, n); };

  /* one number for this tab, and how many times this browser has come by */
  var sid = get(T, 'lr-vs');
  if (!sid) {
    try { sid = crypto.randomUUID(); } catch (e) { sid = 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); }); }
    put(T, 'lr-vs', sid); put(L, 'lr-nth', String(Math.min(999, (parseInt(get(L, 'lr-nth'), 10) || 0) + 1)));
  }
  /* the kind of phone or computer, in plain words. The full browser string is never sent as part of a visit. */
  var device = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'Android phone' : 'Android tablet') : /Windows/.test(ua) ? 'Windows computer' : /CrOS/.test(ua) ? 'Chromebook' : /Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux computer' : 'Other device';
  var browser = /Instagram/.test(ua) ? 'Instagram app' : /Messenger/i.test(ua) ? 'Messenger app' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook app' : /TikTok|musical_ly|BytedanceWebview/i.test(ua) ? 'TikTok app' : /Edg/.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Other browser';
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var bot = navigator.webdriver === true || /bot|crawl|spider|headless|preview|facebookexternalhit|lighthouse|pingdom|monitor/i.test(ua);

  var S = null, page = '', timer = 0, sent = '', off = false, last = Date.now(), soon = 0, was = '', still = 0, told = '';
  var films = function () { return Array.prototype.slice.call(document.querySelectorAll('video')); };
  var FILM = { 'film-landlord': 'Landlord film', 'film-tenant': 'Tenant film', 'film-hub': 'Both apps film', intro: 'Intro tour' };

  function where() {
    var P = PARTS[page], at = 0; if (!P) return -1;
    for (var i = 0; i < P.length; i++) { var e = q(P[i][0]); if (e && e.getBoundingClientRect().top <= innerHeight * 0.6) at = i; }
    if (scrollY > 10 && scrollY + innerHeight >= document.documentElement.scrollHeight - 30) at = P.length - 1;
    return at;
  }
  function look() {
    var i = where(); if (i < 0) return;
    S.stop = PARTS[page][i][1]; if (i > S.n) { S.n = i; S.far = S.stop; }
    var h = document.documentElement.scrollHeight; S.deep = Math.max(S.deep, Math.min(100, Math.round((scrollY + innerHeight) / Math.max(1, h) * 100)));
  }
  function tick() {
    if (off || !S || document.visibilityState !== 'visible') return;
    var playing = films().filter(function (v) { return !v.paused && !v.ended && v.readyState > 2; });
    playing.forEach(function (v) { var k = FILM[(v.currentSrc || '').split('/').pop().split('.')[0]]; if (k) S.films[k] = (S.films[k] || 0) + 1; });
    if (Date.now() - last > 9e4 && !playing.length) return;          // walked away from the screen
    S.secs++; look(); var w = S.stop || page; S.spent[w] = (S.spent[w] || 0) + 1;
    if (page === 'demo') screen_();
    /* phones often close a tab without a word, so it reports as it goes: when they settle on a new part, and every 10 seconds */
    still = S.stop === was ? still + 1 : 0; was = S.stop;
    if (S.secs === 3 || S.secs % 10 === 0 || (still === 1 && S.stop !== told)) send();
  }
  function keep() { put(T, 'lr-v-' + page, JSON.stringify(S)); }
  function tap(k, dud) {
    if (!S || !k) return; var n = S.taps.length, p = S.taps[n - 1]; S.human = true; if (n >= 40 || (p && p.k === k && S.secs - p.t < 2)) return;
    var o = { t: S.secs, k: k }; if (S.stop) o.s = S.stop; if (dud) { if (S.taps.filter(function (x) { return x.x; }).length > 7) return; o.x = 1; } S.taps.push(o); keep();
    clearTimeout(soon); soon = setTimeout(send, 1200);
  }
  /* in the demo only the names of the screens are noted, never what's on them */
  var DEMO_ = { home: 'Home', ledger: 'Ledger', add: 'Add', property: 'Homes', advisor: 'Ask', tools: 'Tools' }, seen = '';
  function screen_() { var h = location.hash.replace(/^#\/?/, '').split(/[\/?&]/)[0]; if (h !== seen && DEMO_[h]) { seen = h; tap('Demo: ' + DEMO_[h]); } }

  function send() { if (off || !S) return; clearTimeout(soon); keep(); told = S.stop; post(S, page); }
  function post(S, page) {
    var v = { sid: sid, page: page, secs: S.secs, deep: S.deep, far: S.far, n: S.n, stop: S.stop, spent: S.spent, taps: S.taps, films: S.films, human: S.human, bot: bot, joined: !!S.joined, acct: get(L, 'lr-known') === '1', src: get(T, 'lr-src') || 'direct', device: device, browser: browser, w: innerWidth, lang: navigator.language || '', tz: tz, nth: parseInt(get(L, 'lr-nth'), 10) || 1 };
    var b = JSON.stringify({ v: v }); if (b === sent) return; sent = b;
    try { fetch_(URL_ + '/rest/v1/rpc/larenta_seen', { method: 'POST', keepalive: b.length < 6e4, headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: b }).then(function (r) { if (r.status === 404 || r.status === 401) off = true; }).catch(function () {}); } catch (e) {}
  }
  function start(p) {
    if (page === p) return; if (S) send(); page = p; sent = '';
    /* the last word from the page they were just on, in case it was cut off on the way out */
    var from = get(T, 'lr-vp'); if (from && from !== p) { try { var o = JSON.parse(get(T, 'lr-v-' + from) || 'null'); if (o) post(o, from); } catch (e) {} } put(T, 'lr-vp', p);
    var old = null; try { old = JSON.parse(get(T, 'lr-v-' + p) || 'null'); } catch (e) {}
    S = old || { secs: 0, deep: 0, far: '', n: -1, stop: '', spent: {}, taps: [], films: {}, human: false }; look(); send();
    if (!timer) timer = setInterval(tick, 1000);
  }

  document.addEventListener('click', function (e) {
    if (off || !S || !e.isTrusted) return; var t = e.target; if (!t || !t.closest) return;
    if (page === 'demo') { if (t.closest('[data-demo-signup]')) tap('Demo: Sign up free'); setTimeout(screen_, 60); return; }
    var b = t.closest('a,button,summary,label.chk');
    if (b) tap(b.matches('label') ? 'Agree box' : b.id === 'gShow' ? 'Show password' : cut(String(b.innerText || '').trim().split('\n')[0], 56) || cut(b.getAttribute('aria-label'), 56) || 'A button');
    else if (page === 'home' || page === 'tenants') { if (t.closest('video')) tap('The film'); else if (t.closest('img,picture,figure,.ph,.card')) tap('A picture', 1); else if (t.closest('h1,h2,h3,li,p,dt,dd')) tap('Some text', 1); }
  }, true);
  /* on the sign-in page: that a box was used, never what went in it */
  document.addEventListener('focusin', function (e) { if (page !== 'signin' || !S || !e.target) return; var k = { gEmail: 'Email box', gPass: 'Password box', gCode: 'Code box' }[e.target.id]; if (k && !S.taps.some(function (x) { return x.k === k; })) tap(k); });
  ['pointerdown', 'touchstart', 'keydown', 'wheel', 'pointermove', 'scroll'].forEach(function (n) { addEventListener(n, function (e) { last = Date.now(); if (S && e.isTrusted && n !== 'scroll') S.human = true; }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(); else last = Date.now(); });
  addEventListener('pagehide', send);

  if (!app) { start(/\/tenants$/.test(path) ? 'tenants' : 'home'); return; }
  /* the app itself: the demo and the sign-in page only. Once someone is in, nothing is noted. */
  var watch = setInterval(function () {
    if (window.__demo) { clearInterval(watch); start('demo'); return; }
    if (window.__lrIn) {
      clearInterval(watch); clearInterval(timer);
      if (!S && get(T, 'lr-vj') !== '1') { try { S = JSON.parse(get(T, 'lr-v-signin') || 'null'); page = 'signin'; } catch (e) {} }
      if (S) { S.joined = true; send(); put(T, 'lr-vj', '1'); } off = true; S = null; return;
    }
    if (document.documentElement.classList.contains('gated')) start('signin');
  }, 400);
})();
