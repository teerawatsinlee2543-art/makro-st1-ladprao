// ==UserScript==
// @name         Shelf-Life Monitor: send the BIP Buyer ID back
// @namespace    https://teerawatsinlee2543-art.github.io/makro-finder/
// @version      2.1
// @description  (1) Reads "Buyer ID" off the BIP Item Enquiry report and sends it back to the Shelf-Life Monitor page that opened this window (nothing is sent anywhere else). (2) On the Daily_StockMovement_Store_14_Days report opened from the "Stock Movement 14 วัน" button, chooses the store named in that link (STORE_ID; ST 1 ลาดพร้าว sends 1), fills in the Item No. and presses Apply. (3) A small zoom bar (− + ⤢ fit width) in both BIP windows. (4) The keys ← → (or , and . = the "<" ">" keys) pressed in a BIP window tell the Shelf-Life Monitor page to go to the previous / next item (the ‹ › buttons of its lifted card). (5) For the "Adjust_Movement Stock" tab: in the BI window that tab opens, downloads the Daily_StockMovement_Store_14_Days report of up to 4 Items as PDF with this browser's own BI login and hands the files to that tab (to the Shelf-Life Monitor site only); never touches BI's own password box. (6) 2.0: the BI name + password for BI's Web Service are asked on the Shelf-Life page itself (not in this window, kept in memory there, sent to BI only), and this BI window stays open and is reused by the next search. 2.1: up to 24 Items (M1-M24), fetched 4 at a time.
// @match        http://bip-app.siammakro.co.th:9714/*
// @match        http://raadw-app.siammakro.co.th:7777/*
// @grant        none
// @run-at       document-idle
// @downloadURL  https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/bip-buyer.user.js
// @updateURL    https://teerawatsinlee2543-art.github.io/makro-st1-ladprao/bip-buyer.user.js
// ==/UserScript==
(function () {
  'use strict';
  /* Runs once per page: Tampermonkey and the "Shelf-Life BI" Favorites button (a bookmark that loads this very file, for browsers without Tampermonkey, e.g. Edge) may both load it. */
  if (window.__slmBipLoaded) return;
  window.__slmBipLoaded = 1;
  function slmBipSender(origin,once){
    var seen='',chip=null;
    function say(m,ok){if(!document.body)return;if(!chip){chip=document.createElement('div');chip.style.cssText='position:fixed;right:8px;bottom:8px;z-index:99999;padding:5px 12px;border-radius:8px;font:13px sans-serif;color:#fff;box-shadow:0 2px 8px #0005';document.body.appendChild(chip)}chip.style.background=ok?'#1f7a45':'#555';chip.textContent=m}
    function texts(){var o=[document.body?document.body.innerText:''],f=document.querySelectorAll('iframe'),i,d;for(i=0;i<f.length;i++){try{d=f[i].contentDocument;if(d&&d.body)o.push(d.body.innerText)}catch(e){}}return o.join('\n')}
    function read(){var t=texts(),b=t.match(/Buyer ID:?\s*([A-Za-z0-9]{2,12})\b/),m=t.match(/(?:^|\n)\s*Item:\s*(\d{3,9})\b/);if(!b||!m)return null;var u=b[1].toUpperCase();if(u==='BUYER'||u==='NAME')return null;return{item:m[1],buyerId:u}}
    function send(){
      var r=read();
      if(!r){say('Shelf-Life: รอรายงานโหลด — ยังไม่พบ Buyer ID ในหน้านี้');return false}
      var k=r.item+':'+r.buyerId;
      if(k!==seen){
        seen=k;
        if(!window.opener){say('Shelf-Life: หน้านี้ไม่ได้ถูกเปิดจากปุ่ม Item Enquiry (ไม่มีหน้าต้นทางให้ส่งค่ากลับ) — Buyer ID = '+r.buyerId);return true}
        try{window.opener.postMessage({type:'slm-bip-buyer',v:1,item:r.item,buyerId:r.buyerId},origin);say('Shelf-Life: ส่ง Buyer ID '+r.buyerId+' (Item '+r.item+') แล้ว ✓',true)}catch(e){say('Shelf-Life: ส่งไม่สำเร็จ '+e)}
      }
      return true;
    }
    say('Shelf-Life: สคริปต์ทำงานแล้ว — รอรายงานโหลด…');
    if(once){send();return}
    var n=0,iv=setInterval(function(){send();if(++n>400)clearInterval(iv)},1500);
  }
  /* Stock Movement report: the Shelf-Life Monitor opens it as ...Daily_StockMovement_Store_14_Days.xdo#slm=<Item No>. The part after # never leaves this browser.
     The store named in the link (STORE_ID=…, ST 1 sends 1) is chosen, the Item No. typed into the "Item (*)" box and Apply pressed, once per Item No. (and again when the button is pressed for another item). */
  function slmFillReport(){
    var chip=null,done='',tries=0,iv=null;
    function say(m,ok){if(!document.body)return;if(!chip){chip=document.createElement('div');chip.style.cssText='position:fixed;right:8px;bottom:8px;z-index:99999;padding:5px 12px;border-radius:8px;font:13px sans-serif;color:#fff;box-shadow:0 2px 8px #0005';document.body.appendChild(chip)}chip.style.background=ok?'#1f7a45':'#555';chip.textContent=m}
    function wanted(){var m=String(location.hash).match(/slm=(\d{3,9})\b/);return m?m[1]:''}
    /* the store comes from the link that opened the report (STORE_ID= / STOREID=), so the same script is right for any store's buttons; a link without it = store 1 (ST 1 ลาดพร้าว) */
    function wantedStore(){var m=String(location.search).match(/[?&]STORE_?ID=0*(\d{1,4})(?:&|$)/i);return m?m[1]:'1'}
    function docs(){var o=[document],f=document.querySelectorAll('iframe'),i;for(i=0;i<f.length;i++){try{if(f[i].contentDocument&&f[i].contentDocument.body)o.push(f[i].contentDocument)}catch(e){}}return o}
    /* the first field after a label whose own text is e.g. "Item (*)" */
    function fieldAfter(d,re,sel){
      var all=d.querySelectorAll('td,th,label,span,div,b'),i,e,t,j,c,lab=null;
      for(i=0;i<all.length&&!lab;i++){e=all[i];t='';for(j=0;j<e.childNodes.length;j++)if(e.childNodes[j].nodeType===3)t+=e.childNodes[j].nodeValue;if(re.test(t.replace(/\s+/g,' ').trim()))lab=e}
      if(!lab)return null;
      c=d.querySelectorAll(sel);
      for(i=0;i<c.length;i++)if(lab.compareDocumentPosition(c[i])&4)return c[i];
      return null}
    function setVal(el,v){
      var proto=el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,d=Object.getOwnPropertyDescriptor(proto,'value');
      if(d&&d.set)d.set.call(el,v);else el.value=v;
      ['input','change','blur'].forEach(function(n){el.dispatchEvent(new Event(n,{bubbles:true}))})}
    function applyBtn(d){
      var b=d.querySelectorAll('input[type=button],input[type=submit],button,a'),i,t;
      for(i=0;i<b.length;i++){t=(b[i].value||b[i].textContent||'').replace(/\s+/g,' ').trim();if(/^Apply$/i.test(t))return b[i]}
      return d.getElementById('reportViewApply')||null}
    function attempt(item){
      var ds=docs(),i,d,box=null,st=null,btn=null;
      for(i=0;i<ds.length&&!box;i++){d=ds[i];box=fieldAfter(d,/^Item\s*\(\*\)\s*:?$/i,'input[type=text],input:not([type])');if(box){st=fieldAfter(d,/^Store\s*\(\*\)\s*:?$/i,'select');btn=applyBtn(d)}}
      if(!box)return false;
      if(st){var k,o=st.options,sid=wantedStore(),re=new RegExp('^\\s*0*'+sid+'(?!\\d)'),hit=false,list=false;
        for(k=0;k<o.length;k++){if(/^\s*\d/.test(o[k].text))list=true;if(re.test(o[k].text)){hit=true;if(st.selectedIndex!==k)setVal(st,o[k].value);break}}
        /* never run the report for another store: if the Store list lacks the wanted one, stop here and let the person choose */
        if(list&&!hit){setVal(box,item);say('Shelf-Life: ไม่พบสาขา '+sid+' ในช่อง Store — เลือกสาขาแล้วกด Apply เอง');return true}}
      setVal(box,item);
      /* give the page a moment to react to the changes (a Store change can reload the Item field) before pressing Apply */
      setTimeout(function(){var b2=btn;if(!b2)for(var j=0;j<ds.length&&!b2;j++)b2=applyBtn(ds[j]);
        var box2=null;for(var q=0;q<ds.length&&!box2;q++)box2=fieldAfter(ds[q],/^Item\s*\(\*\)\s*:?$/i,'input[type=text],input:not([type])');
        if(box2&&box2.value!==item)setVal(box2,item);
        if(b2){b2.click();say('Shelf-Life: กรอก Item '+item+' แล้ว และกด Apply ให้ ✓',true)}else say('Shelf-Life: กรอก Item '+item+' แล้ว — กด Apply เอง (ไม่พบปุ่ม Apply)',true)},900);
      return true}
    function tick(){
      var item=wanted();if(!item){say('Shelf-Life: สคริปต์ทำงานแล้ว — เปิดหน้านี้จากปุ่ม “Stock Movement 14 วัน” เพื่อให้กรอก Item ให้เอง');return}
      if(done===item)return;
      if(attempt(item)){done=item;tries=0;return}
      if(++tries<60)say('Shelf-Life: รอฟอร์มรายงานโหลด — จะกรอก Item '+item+' ให้');else say('Shelf-Life: ไม่พบช่อง “Item (*)” ในหน้านี้ — พิมพ์ Item '+item+' เอง')}
    window.addEventListener('hashchange',function(){done='';tries=0});
    tick();iv=setInterval(function(){tick();if(done&&!/slm=/.test(location.hash))clearInterval(iv)},700);
  }
  /* a small zoom bar (− 100% + ⤢) in the corner of both BIP windows: the reports are wide, so the right side (Buyer ID block, contacts) is cut off in the side window.
     "⤢" shrinks the page until its width fits the window; the level is remembered for the next time. Pinch / Ctrl + wheel / Ctrl +− of Chrome still work as usual. */
  function slmZoomBar(){
    var KEY='slmZoom',z=1,bar,pct;
    try{var s=parseFloat(localStorage.getItem(KEY));if(s>=.25&&s<=3)z=s}catch(e){}
    function apply(v){
      z=Math.max(.25,Math.min(3,Math.round(v*100)/100));
      document.documentElement.style.zoom=z===1?'':String(z);
      if(bar)bar.style.zoom=String(1/z);   // the bar itself keeps its size
      if(pct)pct.textContent=Math.round(z*100)+'%';
      try{localStorage.setItem(KEY,String(z))}catch(e){}}
    function fit(){
      var de=document.documentElement,old=de.style.zoom;de.style.zoom='';
      var w=Math.max(de.scrollWidth,document.body?document.body.scrollWidth:0),vw=window.innerWidth;
      de.style.zoom=old;
      apply(w>vw?Math.floor(vw/w*20)/20:1)}
    function btn(t,title,fn){var b=document.createElement('button');b.type='button';b.textContent=t;b.title=title;b.style.cssText='border:0;background:transparent;color:#fff;font:700 15px sans-serif;min-width:28px;height:26px;cursor:pointer;border-radius:6px';b.onmouseenter=function(){b.style.background='#fff3'};b.onmouseleave=function(){b.style.background='transparent'};b.onclick=fn;return b}
    function build(){
      if(!document.body||bar)return;
      bar=document.createElement('div');
      bar.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99999;display:flex;align-items:center;gap:2px;padding:3px 6px;border-radius:10px;background:#000b;box-shadow:0 2px 8px #0005;font:13px sans-serif;color:#fff;user-select:none';
      pct=document.createElement('span');pct.style.cssText='min-width:42px;text-align:center;cursor:pointer';pct.title='กลับเป็น 100%';pct.onclick=function(){apply(1)};
      bar.appendChild(btn('−','ซูมออก',function(){apply(z-.1)}));bar.appendChild(pct);bar.appendChild(btn('+','ซูมเข้า',function(){apply(z+.1)}));bar.appendChild(btn('⤢','พอดีความกว้างหน้าต่าง',fit));
      document.body.appendChild(bar);apply(z)}
    build();var n=0,iv=setInterval(function(){build();if(bar||++n>40)clearInterval(iv)},500);
  }
  /* ← / , = previous item, → / . = next item, pressed while this BIP window has the keyboard: sent back to the Shelf-Life Monitor page that opened it (the ‹ › buttons of its lifted card). Nothing else is sent.
     Keys are read by position (e.code), so the Thai keyboard works too. Not while typing in a box, and not with Ctrl / Alt / Cmd. The report is often in a frame of the same site: the listener is put on it as well. */
  function slmKeys(origin){
    if(window.top!==window)return;
    function cmd(e){
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing)return '';
      var t=e.target,n=t&&t.tagName;
      if(n==='INPUT'||n==='TEXTAREA'||n==='SELECT'||(t&&t.isContentEditable))return '';
      var c=e.code;
      return (c==='ArrowRight'||c==='Period')?'next':(c==='ArrowLeft'||c==='Comma')?'prev':'';
    }
    function on(e){
      var c=cmd(e);if(!c||!window.opener)return;
      e.preventDefault();e.stopPropagation();
      try{window.opener.postMessage({type:'slm-key',v:1,cmd:c},origin)}catch(x){}
    }
    function bind(d){try{if(d&&!d.__slmKeys){d.__slmKeys=1;d.addEventListener('keydown',on,true)}}catch(e){}}
    function scan(){bind(document);var f=document.querySelectorAll('iframe'),i;for(i=0;i<f.length;i++){try{bind(f[i].contentDocument)}catch(e){}}}
    /* "I am running": said to the Shelf-Life page every few seconds (it lights the ⌨ sign on its lifted card), and shown here for a few seconds when the page has loaded */
    function hello(){try{if(window.opener)window.opener.postMessage({type:'slm-key',v:1,cmd:'hello'},origin)}catch(x){}}
    function badge(){
      if(!document.body||document.getElementById('slmKeyBadge'))return;
      var b=document.createElement('div');b.id='slmKeyBadge';
      b.style.cssText='position:fixed;right:8px;bottom:44px;z-index:99999;padding:4px 10px;border-radius:8px;font:13px sans-serif;color:#fff;background:#1f7a45;box-shadow:0 2px 8px #0005;transition:opacity .6s';
      b.textContent='Shelf-Life: ← → หรือ , . = รายการก่อนหน้า / ถัดไป ✓';
      document.body.appendChild(b);setTimeout(function(){b.style.opacity='0'},6000);setTimeout(function(){if(b.parentNode)b.parentNode.removeChild(b)},7000);
    }
    var tick=0;scan();hello();badge();setInterval(function(){scan();if(++tick%3===0)hello()},1000);
  }
  /* (5) The "Adjust_Movement Stock" tab of the Shelf-Life Monitor: its ค้นหาทั้งหมด button opens BI in a small window with the job after the #
     ("#slmadj=<id>|<store>|<from dd-MM-yyyy>|<to>|1:<item>,2:<item>", up to 4 Items). Here, with THIS browser's own BI login, the report Daily_StockMovement_Store_14_Days
     of each Item is downloaded as a PDF (its BI address with the report's parameters PM_LOC / PM_ITEM / PM_FROM_DATE / PM_DATE) and the files are posted to the page
     that opened this window (to that site only). Nothing is sent anywhere else, and this script never touches BI's password box: when BI shows its login page the
     person signs in there and the job carries on (it is kept in this window's sessionStorage). The window closes itself when every report arrived. */
  function slmAdjFetch(origin){
    var KEY='slmAdjJob',DONE='slmAdjDone',LOGIN='slmAdjLoginAt',
        REPORT='/Makro_RA_Report/StoreOperation/DailyStockMovementStore14Days/Daily_StockMovement_Store_14_Days.xdo',busy=false,again=false,box=null,loginWait=false,credWait=null;
    function parse(txt){
      var p=String(txt||'').split('|'),items=[],seen={};
      if(p.length!==5||!/^[a-z0-9]{4,24}$/.test(p[0])||!/^\d{1,4}$/.test(p[1])||!/^\d{2}-\d{2}-\d{4}$/.test(p[2])||!/^\d{2}-\d{2}-\d{4}$/.test(p[3]))return null;
      p[4].split(',').forEach(function(x){var m=x.match(/^(\d{1,2}):([A-Za-z0-9_-]{1,20})$/);if(m&&+m[1]>=1&&+m[1]<=24&&!seen[+m[1]]){seen[+m[1]]=1;items.push({slot:+m[1],item:m[2]})}});
      return items.length?{id:p[0],store:p[1],from:p[2],to:p[3],items:items,got:[],t:Date.now()}:null}
    function load(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(e){return null}}
    function keep(j){try{sessionStorage.setItem(KEY,JSON.stringify(j))}catch(e){}}
    function current(){
      var m=String(location.hash).match(/[#&]slmadj=([^&]*)/),j=null,old=load(),done='',t;
      try{done=sessionStorage.getItem(DONE)||''}catch(e){}
      if(m){t=m[1];try{t=decodeURIComponent(t)}catch(e){}j=parse(t)}
      if(j&&old&&old.id===j.id)j=old;                 /* the same job seen again (e.g. after BI's login page): keep what already arrived */
      if(!j&&old&&Date.now()-old.t<15*60000)j=old;    /* BI's login page moved on without the # */
      if(!j||j.id===done)return null;
      keep(j);return j}
    function post(m,tr){if(!window.opener)return;m.type='slm-adj';m.v=1;try{window.opener.postMessage(m,origin,tr||[])}catch(e){}}
    function show(head,lines,bg){
      if(!document.body)return;
      if(!box){box=document.createElement('div');box.style.cssText='position:fixed;right:10px;top:10px;z-index:2147483647;width:380px;max-width:calc(100vw - 20px);padding:10px 14px;border-radius:10px;color:#fff;font:13px/1.55 Tahoma,sans-serif;box-shadow:0 4px 18px #0006';document.body.appendChild(box)}
      box.style.background=bg||'#0b3d6e';box.textContent='';
      var h=document.createElement('div');h.style.cssText='font-weight:700;margin-bottom:4px';h.textContent=head;box.appendChild(h);
      (lines||[]).forEach(function(t){var d=document.createElement('div');d.textContent=t;box.appendChild(d)})}
    function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
    /* runs fn on every element of list, n at a time; resolves when all are done (an unexpected error is thrown after the rest finished) */
    function pool(list,n,fn){var i=0,err=null;function next(){if(i>=list.length)return Promise.resolve();var x=list[i++];return Promise.resolve().then(function(){return fn(x)}).catch(function(e){if(!err)err=e}).then(next)}var w=[],k;for(k=0;k<Math.min(n,list.length);k++)w.push(next());return Promise.all(w).then(function(){if(err)throw err})}
    /* BI's login page = a password box the person can see (a hidden one somewhere on a BI page does not count) */
    function pwShown(){return [].some.call(document.querySelectorAll('input[type=password]:not([data-slm])'),function(e){return e.offsetWidth>0||e.offsetHeight>0||e.getClientRects().length>0})}
    async function get(u){
      var ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},240000);
      try{
        var r=await fetch(u,{credentials:'include',cache:'no-store',signal:ctl.signal}),b=await r.arrayBuffer(),h=new Uint8Array(b,0,Math.min(1024,b.byteLength)),i,t='';
        for(i=0;i+3<h.length;i++)if(h[i]===0x25&&h[i+1]===0x50&&h[i+2]===0x44&&h[i+3]===0x46)return{pdf:i?b.slice(i):b};   /* "%PDF" */
        try{t=new TextDecoder('utf-8').decode(b)}catch(e){}
        return{html:t,url:r.url||u,status:r.status}}
      catch(e){return{net:e&&e.name==='AbortError'?'BI ไม่ตอบภายใน 4 นาที':'ติดต่อ BI ไม่ได้ ('+String(e&&e.message||e)+')'}}
      finally{clearTimeout(tm)}}
    function isLogin(r){return /<input[^>]+type\s*=\s*["']?password/i.test(r.html||'')||/\/login/i.test(r.url||'')}
    /* when BI answers with its viewer page instead of the file: the address of the document inside it (same site, PDF only, never a sign-out link) */
    function inner(r){
      var out=[],seen={},res=[],m,re=/["'](\/xmlpserver\/[^"'\s<>]*?(?:_xf=pdf|\.pdf)[^"'\s<>]*)["']/gi;
      try{var d=new DOMParser().parseFromString(r.html||'','text/html');[].forEach.call(d.querySelectorAll('iframe[src],frame[src],embed[src],object[data]'),function(e){out.push(e.getAttribute('src')||e.getAttribute('data')||'')})}catch(e){}
      while((m=re.exec(r.html||''))&&out.length<12)out.push(m[1].replace(/&amp;/g,'&'));
      out.forEach(function(s){try{var u=new URL(s,r.url||location.href);if(u.origin===location.origin&&/_xf=pdf|\.pdf\b/i.test(u.href)&&!/log_?out|sign_?out|logoff/i.test(u.href)&&!seen[u.href]){seen[u.href]=1;res.push(u.href)}}catch(e){}});
      return res.slice(0,3)}
    async function one(j,item){
      var p='&_paramsPM_LOC='+encodeURIComponent(j.store)+'&_paramsPM_ITEM='+encodeURIComponent(item)+'&_paramsPM_FROM_DATE='+j.from+'&_paramsPM_DATE='+j.to,
          b=location.origin+'/xmlpserver'+REPORT+'?_xpf=&_xdo='+encodeURIComponent(REPORT),
          urls=[b+'&_xpt=1&_xmode=4'+p+'&_xf=pdf&_xautorun=true',b+'&_xpt=0&_xmode=4'+p+'&_xf=pdf&_xautorun=true'],last='',web=false,k,n,i,r,r2,links,tt;
      for(k=0;k<urls.length;k++){
        for(n=0;n<2;n++){
          r=await get(urls[k]);
          if(r.pdf)return r;
          if(r.net||r.status>=500){last=r.net||('BI ตอบ HTTP '+r.status);if(n===0){await wait(3000);continue}break}
          if(isLogin(r))return{login:1,err:'ต้องเข้าระบบ BI ก่อน'};
          links=inner(r);
          for(i=0;i<links.length;i++){r2=await get(links[i]);if(r2.pdf)return r2}
          tt=((r.html||'').match(/<title[^>]*>\s*([^<]{1,80})/i)||[])[1];
          last='BI ตอบเป็นหน้าเว็บ ไม่ใช่ไฟล์ PDF (HTTP '+r.status+(tt?', '+tt.trim():'')+')';web=true;break}
      }
      return{err:last||'ไม่ได้ไฟล์ PDF',soap:web}}   /* soap: BI answered with a web page (not down, not the login page) = the address route does not give the file here: the Web Service route (below) is the one the Excel helper used */
    /* The Web Service route, exactly what stock-movement.ps1 sent: runReport on /xmlpserver/services/v2/ReportService with the user's BI name + password in the message and the
       parameters PM_LOC / PM_ITEM / PM_FROM_DATE / PM_DATE (dd-MM-yyyy); the PDF comes back as base64 in <reportBytes>. Same address as this page, so the browser allows it (it is
       not possible from the Shelf-Life page itself: BI does not let other sites read its answers). The password is typed by the person into the blue box, kept only in this
       function's memory, sent to BI only, and tried ONCE per job (a wrong one is not repeated, so the BI account does not get locked). */
    async function soap(j,item,c){
      var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')},
          pv=function(n,v){return '<v:item><v:name>'+n+'</v:name><v:values><v:item>'+esc(v)+'</v:item></v:values></v:item>'},
          env='<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" xmlns:v="http://xmlns.oracle.com/oxp/service/v2"><s:Body><v:runReport><v:reportRequest>'+
            '<v:attributeFormat>pdf</v:attributeFormat><v:attributeLocale>en-US</v:attributeLocale><v:byPassCache>true</v:byPassCache><v:flattenXML>false</v:flattenXML>'+
            '<v:parameterNameValues><v:listOfParamNameValues>'+pv('PM_LOC',j.store)+pv('PM_ITEM',item)+pv('PM_FROM_DATE',j.from)+pv('PM_DATE',j.to)+'</v:listOfParamNameValues></v:parameterNameValues>'+
            '<v:reportAbsolutePath>'+REPORT+'</v:reportAbsolutePath><v:sizeOfDataChunkDownload>-1</v:sizeOfDataChunkDownload></v:reportRequest>'+
            '<v:userID>'+esc(c.u)+'</v:userID><v:password>'+esc(c.p)+'</v:password></v:runReport></s:Body></s:Envelope>',
          ctl=new AbortController(),tm=setTimeout(function(){ctl.abort()},240000),r,t='',m,bin,a,i,f;
      try{
        r=await fetch(location.origin+'/xmlpserver/services/v2/ReportService',{method:'POST',credentials:'omit',cache:'no-store',signal:ctl.signal,headers:{'Content-Type':'text/xml; charset=utf-8','SOAPAction':'""'},body:env});
        t=await r.text()}
      catch(e){return{err:e&&e.name==='AbortError'?'BI ไม่ตอบภายใน 4 นาที':'ติดต่อ Web Service ของ BI ไม่ได้ ('+String(e&&e.message||e)+')'}}
      finally{clearTimeout(tm)}
      m=t.match(/<(?:[\w-]+:)?reportBytes[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?reportBytes>/);
      if(m){
        try{bin=atob(m[1].replace(/\s+/g,''))}catch(e){return{err:'Web Service ส่งข้อมูลที่อ่านไม่ได้'}}
        a=new Uint8Array(bin.length);for(i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
        if(a.length>100&&a[0]===0x25&&a[1]===0x50&&a[2]===0x44&&a[3]===0x46)return{pdf:a.buffer};
        return{err:'Web Service ไม่ได้ส่งไฟล์ PDF (ไม่มีข้อมูลของ Item นี้หรือรายงานว่าง)'}}
      f=((t.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/)||[])[1]||'').replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,160);
      return{err:'Web Service ตอบ HTTP '+r.status+(f?' · '+f:''),auth:r.status===401||r.status===403||/password|authenticat|logon|log on|login|credential|user ?id|unauthor|access denied|not authori/i.test(f)}}
    /* the blue box asks for the name + password (the browser's own password manager may offer the saved BI login); resolves {u,p}, or null when the person presses ข้าม */
    function ownBox(j,n){
      return new Promise(function(resolve){
        show('Shelf-Life · ดึงด้วย Web Service ของ BI (วิธีเดียวกับไฟล์ Excel)',['BI ไม่ส่งไฟล์ PDF ให้ตามที่อยู่เว็บ ('+n+' รายการ) — ใส่ชื่อผู้ใช้และรหัสผ่าน BI ของคุณเอง','ส่งไปที่ BI อย่างเดียว (หน้า Shelf-Life ไม่เห็น) · ไม่ถูกเก็บ · ลองครั้งเดียว กันบัญชี BI ถูกล็อก'],'#0b3d6e');
        function field(type,ph){var e=document.createElement('input');e.type=type;e.placeholder=ph;e.setAttribute('data-slm','1');e.autocomplete=type==='password'?'current-password':'username';
          e.style.cssText='display:block;width:100%;box-sizing:border-box;margin:6px 0 0;padding:6px 8px;border:0;border-radius:6px;font:13px Tahoma,sans-serif;color:#000;background:#fff';return e}
        function button(txt,bg){var b=document.createElement('button');b.type='button';b.textContent=txt;b.style.cssText='margin:8px 8px 0 0;padding:6px 14px;border:0;border-radius:6px;font:700 13px Tahoma,sans-serif;cursor:pointer;color:#fff;background:'+bg;return b}
        var u=field('text','ชื่อผู้ใช้ BI'),p=field('password','รหัสผ่าน BI'),go=button('ดึงรายงาน','#1f7a45'),no=button('ข้าม','#6b7280'),err=document.createElement('div');
        err.style.cssText='margin-top:6px;color:#ffd7d7';
        function fin(v){u.value='';p.value='';resolve(v)}
        go.onclick=function(){var a=u.value.trim(),b=p.value;if(!a||!b){err.textContent=!a?'ยังไม่ได้ใส่ชื่อผู้ใช้':'ยังไม่ได้ใส่รหัสผ่าน';return}fin({u:a,p:b})};
        no.onclick=function(){fin(null)};
        p.onkeydown=u.onkeydown=function(e){if(e.key==='Enter'){e.preventDefault();go.onclick()}};
        box.appendChild(u);box.appendChild(p);box.appendChild(err);box.appendChild(go);box.appendChild(no);
        try{u.focus()}catch(e){}})}
    function hideBox(){if(box&&box.parentNode)box.parentNode.removeChild(box);box=null}
    /* 2.0: the Shelf-Life page keeps the BI name + password in its memory (typed once, or handed over by the browser's own password safe) and answers "hello" at once with them:
       then the Web Service route is used straight away, without waiting for the web-address route to fail first. No answer within 0.9 s = the old way. */
    function preCred(j){
      if(!window.opener)return Promise.resolve(null);
      return new Promise(function(resolve){
        var t=null;
        function fin(v){clearTimeout(t);window.removeEventListener('message',on);resolve(v)}
        function on(e){var d=e.data;if(e.source!==window.opener||e.origin!==origin||!d||d.type!=='slm-adj-cred'||d.id!==j.id)return;if(d.pre&&d.u&&d.p)fin({u:String(d.u),p:String(d.p)})}
        window.addEventListener('message',on);t=setTimeout(function(){fin(null)},900)})}
    /* 2.0: the name + password are asked on the SHELF-LIFE page (a blue card in the middle of its screen, same window the person is working in) and come back as a message from it
       (that page only; kept in memory only). Only when that page does not answer within 2.5 s (an older page) is the blue box of 1.9 shown in this window. */
    function askCred(j,n){
      return new Promise(function(resolve){
        var ack=false,fin=false,t=null;
        function done(v){if(fin)return;fin=true;clearTimeout(t);window.removeEventListener('message',on);credWait=null;hideBox();resolve(v)}
        function on(e){var d=e.data;if(e.source!==window.opener||e.origin!==origin||!d||d.type!=='slm-adj-cred'||d.id!==j.id)return;
          if(d.ack){ack=true;clearTimeout(t);show('Shelf-Life · รอรหัสผ่านจากแท็บ Shelf-Life',['กลับไปที่แท็บ Shelf-Life (หน้า ST 1) แล้วใส่ชื่อผู้ใช้และรหัสผ่าน BI ในกรอบสีฟ้ากลางจอ','หน้าต่างนี้ไม่ต้องทำอะไร'],'#0b3d6e');return}
          if(d.skip)done(null);else if(d.u&&d.p)done({u:String(d.u),p:String(d.p)})}
        window.addEventListener('message',on);credWait=function(){done(null)};
        post({id:j.id,state:'cred',ask:1,n:n});
        t=setTimeout(function(){if(ack||fin)return;ownBox(j,n).then(done)},2500)})}
    async function run(j){
      if(!j.fail)j.fail=[];
      var st={},todo=j.items.filter(function(x){return j.got.indexOf(x.slot)<0&&j.fail.indexOf(x.slot)<0}),need=[],alt=[],got,all,at=0;
      j.items.forEach(function(x){st[x.slot]=j.got.indexOf(x.slot)>=0?'ได้แล้ว':j.fail.indexOf(x.slot)>=0?'ไม่สำเร็จ':'รอคิว'});
      function paint(head,bg){
        var ls,a=0,b=0,w=0,r=0;
        if(j.items.length<=8)ls=j.items.map(function(x){return 'M'+x.slot+' · Item '+x.item+' : '+st[x.slot]});
        else{j.items.forEach(function(x){var s=st[x.slot]||'';if(/^ได้แล้ว/.test(s))a++;else if(/^ไม่สำเร็จ/.test(s))b++;else if(s==='รอคิว')w++;else r++});ls=['ได้แล้ว '+a+' · กำลังดึง '+r+' · รอคิว '+w+' · ไม่สำเร็จ '+b+' (จาก '+j.items.length+' รายการ)']}
        show(head,ls,bg)}
      function gotIt(x,r,t0){j.got.push(x.slot);keep(j);st[x.slot]='ได้แล้ว ('+Math.round((Date.now()-t0)/1000)+' วินาที)';post({id:j.id,state:'ok',slot:x.slot,item:x.item,ms:Date.now()-t0,pdf:r.pdf},[r.pdf])}
      function failed(x,msg,auth){j.fail.push(x.slot);keep(j);st[x.slot]='ไม่สำเร็จ: '+msg;post({id:j.id,state:'err',slot:x.slot,item:x.item,msg:msg,auth:auth?1:0})}
      function pf(x){return x.err?x.err+' · ':''}
      paint('Shelf-Life · ดึงรายงาน Movement 14 วัน (สาขา '+j.store+', '+j.from+' ถึง '+j.to+')');
      var pre=await preCred(j);   /* the page already has the BI name + password: Web Service straight away */
      var skip1=!!pre,soapErr='';
      var try1=async function(x){
        post({id:j.id,state:'start',slot:x.slot,item:x.item});st[x.slot]='กำลังดึง…';paint('Shelf-Life · กำลังดึงรายงาน…');
        var t0=Date.now(),r=skip1?{soap:1,err:soapErr}:await one(j,x.item);
        if(r.soap&&!skip1){skip1=true;soapErr=r.err}   /* the web address does not give the file for the first Item: no point in asking BI the same thing for every other Item */
        if(r.pdf)gotIt(x,r,t0);
        else if(r.login){need.push(x);st[x.slot]='ต้องเข้าระบบ BI ก่อน'}
        else if(r.soap){alt.push({x:x,err:r.err});st[x.slot]='รออีกวิธี (Web Service)'}
        else failed(x,r.err);
        paint('Shelf-Life · กำลังดึงรายงาน…')};
      if(todo.length){await try1(todo[0]);await pool(todo.slice(1),4,try1)}   /* up to 24 Items: the first alone, then 4 at a time (BI is not flooded) */
      /* the Web Service route for the Items BI would not hand over as a file (only when no sign-in is pending: that one reloads this page first and the job carries on after it) */
      if(alt.length&&!need.length){
        var c=pre||await askCred(j,alt.length),bad=false;
        var go=async function(e){
          var t1,r;
          if(!c){failed(e.x,pf(e)+'ข้ามวิธี Web Service');return}
          if(bad){failed(e.x,pf(e)+'Web Service: รหัสผ่านไม่ผ่าน (ไม่ลองซ้ำ กันบัญชี BI ถูกล็อก)',true);return}
          post({id:j.id,state:'start',slot:e.x.slot,item:e.x.item});st[e.x.slot]='กำลังดึง (Web Service)…';paint('Shelf-Life · กำลังดึงด้วย Web Service…','#0b3d6e');
          t1=Date.now();r=await soap(j,e.x.item,c);
          if(r.pdf)gotIt(e.x,r,t1);else{if(r.auth)bad=true;failed(e.x,pf(e)+'Web Service: '+r.err,r.auth)}
          paint('Shelf-Life · กำลังดึงด้วย Web Service…','#0b3d6e')};
        /* the first Item alone: a wrong password is tried ONCE, not four times at the same moment (BI locks the account after a few); when it was accepted the others go together */
        await go(alt[0]);
        await pool(alt.slice(1),4,go);
        c=null;pre=null}
      if(need.length){
        try{at=+sessionStorage.getItem(LOGIN)||0}catch(e){}
        if(Date.now()-at>60000){ /* BI's session ran out: go to BI's own login page (at most once a minute); after the person signs in there the job carries on */
          try{sessionStorage.setItem(LOGIN,String(Date.now()))}catch(e){}
          post({id:j.id,state:'login'});paint('Shelf-Life · เข้าระบบ BI ก่อน (พิมพ์ชื่อผู้ใช้และรหัสผ่านในหน้า BI เอง) แล้วรายงานจะดึงต่อเอง','#8a5a00');
          location.href=location.origin+'/xmlpserver'+REPORT;return}
        /* BI asks for a login again right after one: stop here instead of going round in circles */
        need.forEach(function(x){j.fail.push(x.slot);st[x.slot]='BI ยังขอให้เข้าระบบ';post({id:j.id,state:'err',slot:x.slot,item:x.item,msg:'BI ยังขอให้เข้าระบบ — เข้าระบบ BI ในหน้าต่าง BI ให้เรียบร้อย แล้วกด ดึง อีกครั้ง'})})}
      try{sessionStorage.setItem(DONE,j.id);sessionStorage.removeItem(KEY)}catch(e){}
      got=j.got.length;all=j.items.length;
      post({id:j.id,state:'done',ok:got,total:all});
      /* 2.0: the window is NOT closed any more: it stays open (in the background) and the next search of the Shelf-Life page reuses it, so nothing jumps to the front again */
      if(got===all)paint('Shelf-Life · ได้ครบ '+all+' รายการแล้ว — รูปเข้าช่องในแท็บ Adjust_Movement Stock แล้ว · หน้าต่างนี้เปิดค้างไว้ให้ค้นหาครั้งต่อไปใช้ต่อ (ปิดได้ทุกเมื่อ)','#1f7a45');
      else paint('Shelf-Life · ได้ '+got+'/'+all+' รายการ — กลับไปแท็บ Shelf-Life ดูสาเหตุ แล้วกด ดึง ที่ช่องนั้นเพื่อลองใหม่','#9a3412')}
    function tick(){
      if(busy){again=true;return}
      var j=current();
      if(!j){ /* started from the Favorites button on a page that has no job (no # in the address and none kept from before): say so instead of doing nothing */
        if(window.__slmBm&&!noJob){noJob=true;show('Shelf-Life · Adjust_Movement Stock',['ไม่พบงานดึงรายงานในหน้านี้','กด ค้นหาทั้งหมด ในแท็บ Adjust_Movement Stock ของ Shelf-Life ก่อน (ถ้าเพิ่งเข้าระบบ BI ให้กด ค้นหาทั้งหมด อีกครั้ง แล้วกดปุ่ม Favorites นี้อีกที)'],'#555')}
        return}
      if(!window.opener){show('Shelf-Life · Adjust_Movement Stock',['เปิดหน้าต่างนี้จากปุ่ม ค้นหาทั้งหมด ในแท็บ Adjust_Movement Stock ของ Shelf-Life Monitor'],'#555');return}
      post({id:j.id,state:'hello',ver:'2.1',via:window.__slmBm?'bm':'tm'});   /* via: started by the Favorites button (bm) or by Tampermonkey (tm) */
      if(window.__slmBm&&!pwShown()){try{window.opener.focus()}catch(e){}}   /* Favorites button pressed in a BI tab: ask the browser to show the Shelf-Life tab again (the blue card is there); a browser may refuse, then the person clicks back */
      if(pwShown()){loginWait=true;sawPw=true;post({id:j.id,state:'login'});
        show('Shelf-Life · Adjust_Movement Stock',['เข้าระบบ BI Publisher ในหน้านี้ก่อน (พิมพ์ชื่อผู้ใช้และรหัสผ่านเอง)','เข้าแล้วจะดึงรายงานต่อให้เอง '+j.items.length+' รายการ'],'#8a5a00');return}
      loginWait=false;busy=true;
      run(j).then(function(){busy=false;if(again){again=false;tick()}},function(e){busy=false;show('Shelf-Life · ดึงรายงานไม่สำเร็จ',[String(e&&e.message||e)],'#9a3412')})}
    var has=!!current(),sawPw=false,noJob=false;
    window.addEventListener('hashchange',function(){if(credWait)credWait();tick()});   /* the page sends the next job to this same window (only the # changes); a password still being waited for belongs to the old job */
    setInterval(function(){if(loginWait&&sawPw&&!busy&&!pwShown())tick()},2000);   /* BI's login box went away without a new page: signed in */
    tick();
    return has}
  slmKeys('https://teerawatsinlee2543-art.github.io');
  slmZoomBar();
  if(/raadw-app/i.test(location.hostname)){
    if(!slmAdjFetch('https://teerawatsinlee2543-art.github.io'))slmFillReport();
  }else{
    // the Shelf-Life Monitor page is the only recipient
    slmBipSender('https://teerawatsinlee2543-art.github.io', false);
  }
})();
