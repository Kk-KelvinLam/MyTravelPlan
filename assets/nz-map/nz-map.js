/* 紐西蘭 New Zealand 行程地圖：喺現有頁 #nz section 入面加一個地圖 section（React 重新渲染後會自動補返） */
(function () {
  if (window.__nzMapLoaded) return; window.__nzMapLoaded = true;
  var SEC_ID = 'nz-map';
  var COLORS = { booked: '#1e3a34', planned: '#9a3412', optional: '#8a8178' };
  var STATUS = { booked: '已訂', planned: '計劃・未訂', optional: '可選' };
  var KIND = { stay: '住宿', airport: '機場', activity: '活動', sight: '景點', food: '食', ferry: '渡輪' };
  var VIEWS = [
    ['全程', null],
    ['基督城 Christchurch', ['chc_apt','jollie','cardboard','botanic','antigua','newregent','riverside','riccarton']],
    ['南島 South Island', ['chc_apt','jollie','riccarton','burkes','tekapo','pukaki','hcs','lindis','goldfield','milford','arrowtown','albert','roys','jacks','zqn_apt']],
    ['皇后鎮 Queenstown', ['goldfield','nzone','hayes','arrowtown','shotover','skyline','wilson','jacks','deerpark','zqn_apt']],
    ['瓦納卡 Wānaka', ['wanaka_tree','alleyway','paddle','albert','roys']],
    ['羅托魯瓦 Rotorua', ['rot_apt','hells','rot_lake','comfort','waiotapu','huka','taupo','redwoods']],
    ['北島 North Island', ['rot_apt','hells','comfort','waiotapu','taupo','glowworm','remuera','waiheke','akl_apt']]
  ];
  var map = null, currentView = 0, building = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mapsUrl(p) { return p.maps || ('https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lon); }
  function pinHtml(p, label) {
    var c = COLORS[p.status] || COLORS.planned;
    var st = 'background:' + c + ';color:#fff;border:2px solid #fff;';
    if (p.status === 'planned') st = 'background:#fffdf8;color:' + c + ';border:2.5px solid ' + c + ';';
    if (p.status === 'optional') st = 'background:#fffdf8;color:' + c + ';border:2px dashed ' + c + ';';
    if (p.kind === 'stay') st += 'border-radius:5px;';
    return '<div class="nzm-pin" style="width:22px;height:22px;' + st + '">' + esc(label || '') + '</div>';
  }
  function popupHtml(p) {
    var b = '<span class="nzm-badge" style="background:' + (p.status === 'booked' ? '#1e3a34' : '#efe6d6') + ';color:' + (p.status === 'booked' ? '#f4efe6' : '#1c1915') + '">' + STATUS[p.status] + '</span>';
    return '<div class="nzm-pop"><b>' + esc(p.name) + '</b>' + b + '<span class="nzm-badge" style="background:#efe6d6">' + (KIND[p.kind] || '') + '</span><div>' + esc(p.days) + '</div><a href="' + esc(mapsUrl(p)) + '" target="_blank" rel="noopener">Google Maps</a></div>';
  }

  function buildSection() {
    var sec = document.createElement('div');
    sec.id = SEC_ID;
    sec.className = 'nzm-sec';
    sec.setAttribute('data-nz-map', '1');
    var h = '';
    h += '<p class="nzm-kicker">紐西蘭 New Zealand · 地圖 Map</p>';
    h += '<h3 class="display nzm-title">行程地圖：地點同路線</h3>';
    h += '<p class="nzm-sub">2/13 基督城 Christchurch 入 → 2/27 奧克蘭 Auckland 出。撳標記睇詳情同 Google Maps。</p>';
    h += '<div class="nzm-views" role="group" aria-label="地圖範圍">';
    VIEWS.forEach(function (v, i) { h += '<button type="button" class="nzm-btn" data-view="' + i + '" aria-pressed="' + (i === 0) + '">' + esc(v[0]) + '</button>'; });
    h += '</div>';
    h += '<div class="nzm-map" id="nz-map-canvas" aria-label="紐西蘭 New Zealand 行程地圖"></div>';
    h += '<div class="nzm-legend">' +
      '<span><i class="nzm-lg-line"></i>自駕路線</span>' +
      '<span><i class="nzm-lg-coach"></i>遊覽車（米佛 Milford）</span>' +
      '<span><i class="nzm-lg-flight"></i>航班</span>' +
      '<span><i class="nzm-lg-ferry"></i>渡輪</span>' +
      '<span><i class="nzm-lg-opt"></i>可選</span>' +
      '<span><i class="nzm-lg-dot" style="background:#1e3a34;border:2px solid #fff"></i>已訂</span>' +
      '<span><i class="nzm-lg-dot" style="background:#fffdf8;border:2.5px solid #9a3412"></i>計劃・未訂</span>' +
      '<span><i class="nzm-lg-dot" style="background:#fffdf8;border:2px dashed #8a8178"></i>可選／後備</span>' +
      '<span><i class="nzm-lg-dot" style="background:#1e3a34;border-radius:4px"></i>方形＝住宿</span>' +
      '</div>';
    h += '<div class="nzm-list" id="nz-map-list"></div>';
    sec.innerHTML = h;
    return sec;
  }

  function firstDayNum(p) { var m = /2\/(\d+)/.exec(p.days || ''); return m ? +m[1] : 99; }

  function buildList(D) {
    var byDay = {};
    Object.keys(D.places).forEach(function (id) {
      if (id === 'hkg') return;
      var p = D.places[id]; var d = firstDayNum(p);
      (byDay[d] = byDay[d] || []).push(id);
    });
    var html = '';
    Object.keys(byDay).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
      html += '<div class="nzm-day"><h4><span>2/' + d + '</span><button type="button" data-day="' + d + '">睇呢日</button></h4><ol>';
      byDay[d].forEach(function (id) {
        var p = D.places[id];
        html += '<li data-place="' + id + '"><i class="nzm-lg-dot" style="margin-top:3px;flex-shrink:0;' + (p.status === 'booked' ? 'background:#1e3a34;border:2px solid #fff' : p.status === 'optional' ? 'background:#fffdf8;border:2px dashed #8a8178' : 'background:#fffdf8;border:2.5px solid #9a3412') + (p.kind === 'stay' ? ';border-radius:3px' : '') + '"></i><span>' + esc(p.name) + '</span></li>';
      });
      html += '</ol>';
      D.legs.filter(function (l) { return l.day === '2/' + d; }).forEach(function (l) {
        var m = { drive: '自駕', 'drive-optional': '自駕（可選）', coach: '遊覽車', flight: '航班', ferry: '渡輪' }[l.mode] || l.mode;
        html += '<div class="nzm-leg">' + m + '：' + esc(l.label) + '</div>';
      });
      html += '</div>';
    });
    return html;
  }

  function curve(a, b, bend) {
    var pts = [], n = 48;
    var my = (a[0] + b[0]) / 2, mx = (a[1] + b[1]) / 2;
    var dy = b[0] - a[0], dx = b[1] - a[1];
    var cy = my - dx * bend, cx = mx + dy * bend;
    for (var i = 0; i <= n; i++) { var t = i / n; pts.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * cy + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * cx + t * t * b[1]]); }
    return pts;
  }

  function fit(D, ids) {
    var b = [];
    (ids || Object.keys(D.places).filter(function (k) { return k !== 'hkg'; })).forEach(function (id) { var p = D.places[id]; if (p) b.push([p.lat, p.lon]); });
    if (b.length) map.fitBounds(b, { padding: [28, 28] });
  }

  function initMap(sec) {
    var D = window.NZ_MAP_DATA;
    if (!window.L || !D) return;
    var el = sec.querySelector('#nz-map-canvas');
    if (!el || el._leaflet_id) return;
    map = L.map(el, { scrollWheelZoom: false, tap: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    var groups = { drive: L.layerGroup(), coach: L.layerGroup(), flight: L.layerGroup(), ferry: L.layerGroup(), optional: L.layerGroup(), places: L.layerGroup() };
    var markers = {};
    D.legs.forEach(function (l) {
      var line, g;
      if (l.mode === 'drive') { line = L.polyline(l.pts, { color: '#9a3412', weight: 4, opacity: .8 }); g = groups.drive; }
      else if (l.mode === 'drive-optional') { line = L.polyline(l.pts, { color: '#9a3412', weight: 3, opacity: .55, dashArray: '2 7' }); g = groups.optional; }
      else if (l.mode === 'coach') { line = L.polyline(l.pts, { color: '#1e3a34', weight: 4, opacity: .8, dashArray: '8 7' }); g = groups.coach; }
      else if (l.mode === 'flight') { line = L.polyline(curve(l.pts[0], l.pts[1], 0.18), { color: '#1d4ed8', weight: 3, opacity: .9, dashArray: '10 7' }); g = groups.flight; }
      else if (l.mode === 'ferry') { line = L.polyline(curve(l.pts[0], l.pts[1], -0.25), { color: '#0e7490', weight: 3.5, opacity: .95, dashArray: '1 7' }); g = groups.ferry; }
      if (!line) return;
      line.bindTooltip(esc(l.day + ' · ' + l.label), { sticky: true, className: 'nzm-tip' });
      line.addTo(g);
    });
    // 國際航班：只畫一小段方向線，唔縮到香港
    var chc = D.places.chc_apt, akl = D.places.akl_apt;
    L.polyline([[chc.lat, chc.lon], [chc.lat + 1.3, chc.lon - 2.2]], { color: '#1d4ed8', weight: 3, opacity: .7, dashArray: '10 7' }).bindTooltip('2/13 CX119 由香港 Hong Kong 抵達（已出票）', { className: 'nzm-tip' }).addTo(groups.flight);
    L.polyline([[akl.lat, akl.lon], [akl.lat + 1.6, akl.lon - 2.4]], { color: '#1d4ed8', weight: 3, opacity: .7, dashArray: '10 7' }).bindTooltip('2/27 CX198 飛返香港 Hong Kong（已出票）', { className: 'nzm-tip' }).addTo(groups.flight);
    Object.keys(D.places).forEach(function (id) {
      if (id === 'hkg') return;
      var p = D.places[id];
      var m = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: '', html: pinHtml(p, ''), iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -10] }), title: p.name, alt: p.name, riseOnHover: true });
      m.bindPopup(popupHtml(p));
      m.addTo(groups.places);
      markers[id] = m;
    });
    Object.keys(groups).forEach(function (k) { groups[k].addTo(map); });
    L.control.layers(null, { '自駕路線': groups.drive, '遊覽車 Coach': groups.coach, '航班': groups.flight, '渡輪': groups.ferry, '可選路線': groups.optional }, { collapsed: true, position: 'topright' }).addTo(map);
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    map.on('mouseout', function () { map.scrollWheelZoom.disable(); });
    fit(D, VIEWS[currentView][1]);

    sec.querySelector('.nzm-views').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-view]'); if (!btn) return;
      currentView = +btn.getAttribute('data-view');
      sec.querySelectorAll('.nzm-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      fit(D, VIEWS[currentView][1]);
    });
    var list = sec.querySelector('#nz-map-list');
    list.innerHTML = buildList(D);
    list.addEventListener('click', function (e) {
      var li = e.target.closest('li[data-place]');
      if (li && markers[li.getAttribute('data-place')]) { var m = markers[li.getAttribute('data-place')]; map.setView(m.getLatLng(), Math.max(map.getZoom(), 13)); m.openPopup(); return; }
      var db = e.target.closest('button[data-day]');
      if (db) {
        var d = +db.getAttribute('data-day'); var b = [];
        Object.keys(D.places).forEach(function (id) { if (id !== 'hkg' && firstDayNum(D.places[id]) === d) b.push([D.places[id].lat, D.places[id].lon]); });
        D.legs.forEach(function (l) { if (l.day === '2/' + d) l.stops.forEach(function (s) { if (s !== 'hkg') b.push([D.places[s].lat, D.places[s].lon]); }); });
        if (d === 12) b.push([D.places.chc_apt.lat, D.places.chc_apt.lon]);
        if (b.length) map.fitBounds(b, { padding: [30, 30], maxZoom: 14 });
        sec.querySelector('.nzm-map').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    window.__nzMap = map; window.__nzMapMarkers = markers;
    setTimeout(function () { map.invalidateSize(); }, 300);
  }

  function ensureNav(nz) {
    var bar = document.querySelector('div.sticky.top-14');
    if (!bar || bar.querySelector('[data-nz-map-nav]')) return;
    var row = bar.firstElementChild || bar;
    var a = document.createElement('a');
    a.href = '#nz-map';
    a.setAttribute('data-nz-map-nav', '1');
    a.className = 'nzm-nav h-11 shrink-0 rounded-full px-4 text-sm bg-card text-ink';
    a.textContent = '地圖';
    a.addEventListener('click', function (e) {
      var t = document.getElementById(SEC_ID);
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); if (history.replaceState) history.replaceState(null, '', '#nz-map'); }
    });
    var dayBtn = Array.prototype.find.call(row.querySelectorAll('button'), function (b) { return b.textContent.trim() === '行程追蹤'; }) || Array.prototype.find.call(row.querySelectorAll('button'), function (b) { return b.textContent.trim() === '逐日'; });
    if (dayBtn && dayBtn.nextSibling) row.insertBefore(a, dayBtn.nextSibling); else row.appendChild(a);
  }

  function ensure() {
    if (building) return;
    var nz = document.getElementById('nz');
    if (!nz) return;
    building = true;
    try {
      var tracking = nz.getAttribute('data-lens') === 'track';
      var navEl = document.querySelector('[data-nz-map-nav]');
      if (tracking) {
        var existing = document.getElementById(SEC_ID);
        if (existing) existing.hidden = true;
        if (navEl) navEl.hidden = true;
        return;
      }
      ensureNav(nz);
      var sec = document.getElementById(SEC_ID);
      if (!sec || !nz.contains(sec)) {
        if (sec) sec.remove();
        sec = buildSection();
        // 放喺「逐日／行程追蹤」之後、「仍要處理」之前
        var aside = nz.querySelector('aside');
        var grid = aside ? aside.parentNode : null;
        if (grid && grid.parentNode === nz) nz.insertBefore(sec, grid.nextSibling); else nz.appendChild(sec);
        map = null;
      }
      sec.hidden = false;
      var navShown = document.querySelector('[data-nz-map-nav]');
      if (navShown) navShown.hidden = false;
      initMap(sec);
      if (location.hash === '#nz-map' && !sec._scrolled) { sec._scrolled = true; setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 200); }
    } finally { building = false; }
  }

  var pending = null;
  function schedule() { if (pending) return; pending = setTimeout(function () { pending = null; ensure(); }, 60); }
  function start() {
    ensure();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', function () { setTimeout(ensure, 300); });
})();
