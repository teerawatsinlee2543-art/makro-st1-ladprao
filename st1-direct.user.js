// ==UserScript==
// @name         Shelf-Life Monitor ST 1: Movement Stock direct (no BI window)
// @namespace    https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/direct
// @version      1.1
// @description  For the "Adjust_Movement Stock" tab of the ST 1 Shelf-Life Monitor: fetches the Daily_StockMovement_Store_14_Days report of up to 24 Items from BI's Web Service (the same call the Excel helper makes) straight from that page, so no BI tab or window has to open. The BI name + password are typed on the Shelf-Life page for each browser session and are sent to BI only; the PDFs are handed back to that page only. Nothing is stored and nothing goes anywhere else.
// @match        https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/shelf-life.html*
// @connect      raadw-app.siammakro.co.th
// @grant        GM_xmlhttpRequest
// @grant        GM.xmlHttpRequest
// @run-at       document-idle
// @noframes
// @downloadURL  https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/st1-direct.user.js
// @updateURL    https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/st1-direct.user.js
// ==/UserScript==
(function () {
  'use strict';
  /* Talks to the Shelf-Life page in this same window only (window.postMessage, same origin). The page sends a request
     {type:'slm-direct-req', id, store, from, to, items:[{slot,item}], u, p}; this script asks BI's Web Service for each Item
     (the first one alone, so a wrong password is tried ONCE and not 24 times, then 4 at a time) and posts back
     {type:'slm-direct', id, state:'start'|'ok'|'err'|'done', slot, item, pdf, msg, auth}. The address of BI is fixed below, the page cannot choose another one. */
  if (window.__slmDirectLoaded) return;
  window.__slmDirectLoaded = 1;
  var VER = '1.1',
      BI = 'http://raadw-app.siammakro.co.th:7777',
      REPORT = '/Makro_RA_Report/StoreOperation/DailyStockMovementStore14Days/Daily_StockMovement_Store_14_Days.xdo',
      ORIGIN = location.origin,
      cancelled = {};
  function post(m) { m.type = 'slm-direct'; m.v = 1; try { window.postMessage(m, ORIGIN); } catch (e) {} }
  /* Tampermonkey gives GM_xmlhttpRequest, Violentmonkey / Greasemonkey 4 give GM.xmlHttpRequest */
  function gmx() { return typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : (typeof GM !== 'undefined' && GM && typeof GM.xmlHttpRequest === 'function' ? GM.xmlHttpRequest : null); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /* runs fn on every element of list, n at a time */
  function pool(list, n, fn) {
    var i = 0, w = [], k;
    function next() { if (i >= list.length) return Promise.resolve(); var x = list[i++]; return Promise.resolve().then(function () { return fn(x); }).catch(function () {}).then(next); }
    for (k = 0; k < Math.min(n, list.length); k++) w.push(next());
    return Promise.all(w);
  }
  /* what BI answered -> {pdf} or {err, auth} (the same reading as the BI-window script) */
  function read(status, t) {
    var m = String(t || '').match(/<(?:[\w-]+:)?reportBytes[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?reportBytes>/), bin, a, i, f;
    if (m) {
      try { bin = atob(m[1].replace(/\s+/g, '')); } catch (e) { return { err: 'Web Service ส่งข้อมูลที่อ่านไม่ได้' }; }
      a = new Uint8Array(bin.length); for (i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      if (a.length > 100 && a[0] === 0x25 && a[1] === 0x50 && a[2] === 0x44 && a[3] === 0x46) return { pdf: a.buffer };
      return { err: 'Web Service ไม่ได้ส่งไฟล์ PDF (ไม่มีข้อมูลของ Item นี้หรือรายงานว่าง)' };
    }
    f = ((String(t || '').match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/) || [])[1] || '').replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 160);
    return { err: 'Web Service ตอบ HTTP ' + status + (f ? ' · ' + f : ''), auth: status === 401 || status === 403 || /password|authenticat|logon|log on|login|credential|user ?id|unauthor|access denied|not authori/i.test(f) };
  }
  /* The Web Service call, exactly what stock-movement.ps1 sent: runReport on /xmlpserver/services/v2/ReportService with the BI name + password in the message and the
     parameters PM_LOC / PM_ITEM / PM_FROM_DATE / PM_DATE (dd-MM-yyyy); the PDF comes back as base64 in <reportBytes>. No cookies are sent or kept. */
  function soap(q, item, c) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) { if (!done) { done = true; resolve(v); } }
      var pv = function (n, v) { return '<v:item><v:name>' + n + '</v:name><v:values><v:item>' + esc(v) + '</v:item></v:values></v:item>'; },
          env = '<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:v="http://xmlns.oracle.com/oxp/service/v2"><s:Body><v:runReport><v:reportRequest>' +
            '<v:attributeFormat>pdf</v:attributeFormat><v:attributeLocale>en-US</v:attributeLocale><v:byPassCache>true</v:byPassCache><v:flattenXML>false</v:flattenXML>' +
            '<v:parameterNameValues><v:listOfParamNameValues>' + pv('PM_LOC', q.store) + pv('PM_ITEM', item) + pv('PM_FROM_DATE', q.from) + pv('PM_DATE', q.to) + '</v:listOfParamNameValues></v:parameterNameValues>' +
            '<v:reportAbsolutePath>' + REPORT + '</v:reportAbsolutePath><v:sizeOfDataChunkDownload>-1</v:sizeOfDataChunkDownload></v:reportRequest>' +
            '<v:userID>' + esc(c.u) + '</v:userID><v:password>' + esc(c.p) + '</v:password></v:runReport></s:Body></s:Envelope>';
      try {
        var gx = gmx();
        if (!gx) { fin({ err: 'ผู้จัดการสคริปต์ไม่ให้ใช้ GM_xmlhttpRequest (ต้องเป็น Tampermonkey)' }); return; }
        gx({
          method: 'POST', url: BI + '/xmlpserver/services/v2/ReportService', anonymous: true, timeout: 240000, responseType: 'text', data: env,
          headers: { 'Content-Type': 'text/xml; charset=utf-8', 'SOAPAction': '""' },
          onload: function (x) { fin(read(x.status, x.responseText)); },
          onerror: function () { fin({ err: 'ติดต่อ BI ไม่ได้ — ถ้า Tampermonkey ถามสิทธิ์ให้สคริปต์เชื่อมต่อ raadw-app.siammakro.co.th ให้กด Allow / Always allow แล้วกด ค้นหาทั้งหมด ใหม่ (หรือ BI / VPN ไม่พร้อมใช้งาน)' }); },
          ontimeout: function () { fin({ err: 'BI ไม่ตอบภายใน 4 นาที' }); },
          onabort: function () { fin({ err: 'ถูกยกเลิก' }); }
        });
      } catch (e) { fin({ err: 'Tampermonkey เรียกใช้ไม่ได้ (' + String(e && e.message || e) + ')' }); }
    });
  }
  async function run(q) {
    var items = q.items, bad = false, c = { u: q.u, p: q.p }, ok = 0;
    async function go(x) {
      var t0, r;
      if (cancelled[q.id]) return;
      if (bad) { post({ id: q.id, state: 'err', slot: x.slot, item: x.item, msg: 'Web Service: รหัสผ่านไม่ผ่าน (ไม่ลองซ้ำ กันบัญชี BI ถูกล็อก)', auth: 1 }); return; }
      post({ id: q.id, state: 'start', slot: x.slot, item: x.item });
      t0 = Date.now();
      r = await soap(q, x.item, c);
      if (r.pdf) { ok++; post({ id: q.id, state: 'ok', slot: x.slot, item: x.item, ms: Date.now() - t0, pdf: r.pdf }); }
      else { if (r.auth) bad = true; post({ id: q.id, state: 'err', slot: x.slot, item: x.item, msg: 'Web Service: ' + r.err, auth: r.auth ? 1 : 0 }); }
    }
    await go(items[0]);                       /* the first Item alone: a wrong password is tried once; when it was accepted the others go 4 at a time */
    await pool(items.slice(1), 4, go);
    c = null; q.p = '';
    post({ id: q.id, state: 'done', ok: ok, total: items.length });
  }
  function valid(d) {
    var items = [], seen = {}, i, x;
    if (!/^[a-z0-9]{4,24}$/.test(String(d.id)) || !/^\d{1,4}$/.test(String(d.store)) || !/^\d{2}-\d{2}-\d{4}$/.test(String(d.from)) || !/^\d{2}-\d{2}-\d{4}$/.test(String(d.to))) return null;
    if (typeof d.u !== 'string' || typeof d.p !== 'string' || !d.u || !d.p || d.u.length > 200 || d.p.length > 200 || !Array.isArray(d.items)) return null;
    for (i = 0; i < d.items.length && i < 24; i++) {
      x = d.items[i];
      if (x && +x.slot >= 1 && +x.slot <= 24 && !seen[+x.slot] && /^[A-Za-z0-9_-]{1,20}$/.test(String(x.item))) { seen[+x.slot] = 1; items.push({ slot: +x.slot, item: String(x.item) }); }
    }
    return items.length ? { id: String(d.id), store: String(d.store), from: d.from, to: d.to, items: items, u: d.u, p: d.p } : null;
  }
  window.addEventListener('message', function (e) {
    var d = e.data, q;
    if (e.origin !== ORIGIN || !d || typeof d !== 'object') return;
    if (d.type === 'slm-direct-ping') { post({ state: 'ready', ver: VER }); return; }
    if (d.type === 'slm-direct-cancel') { cancelled[String(d.id)] = 1; return; }
    if (d.type !== 'slm-direct-req' || d.v !== 1) return;
    q = valid(d);
    if (!q) { post({ id: String(d.id || ''), state: 'err', slot: 0, msg: 'คำขอจากหน้า Shelf-Life ไม่ถูกต้อง' }); return; }
    post({ id: q.id, state: 'ack' });   /* "got it": the page falls back to the BI window when this does not come within 2.5 s */
    run(q).catch(function (err) { post({ id: q.id, state: 'err', slot: 0, msg: 'สคริปต์ผิดพลาด: ' + String(err && err.message || err) }); });
  });
  post({ state: 'ready', ver: VER });   /* the page learns that the direct way is available */
})();
