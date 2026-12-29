// ANES-pain 共用：讀取用 JSONP，寫入用 POST（no-cors）後以 rid 回查結果
function pnJsonp(params) {
  return new Promise(function (resolve, reject) {
    var cb = 'pn_cb_' + Date.now() + '_' + Math.floor(Math.random() * 1e6), s = document.createElement('script');
    var done = function () { delete window[cb]; s.remove(); clearTimeout(timer); };
    var timer = setTimeout(function () { done(); reject(new Error('timeout')); }, 30000);
    window[cb] = function (d) { done(); resolve(d); };
    s.onerror = function () { done(); reject(new Error('network')); };
    s.src = window.PAIN_API + '?' + new URLSearchParams(Object.assign({ callback: cb }, params)).toString();
    document.head.appendChild(s);
  });
}
function pnPost(action, key, data) {
  var rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  return fetch(window.PAIN_API, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ action: action, k: key, rid: rid, data: JSON.stringify(data) }) })
    .then(function () {
      var tries = 0;
      var poll = function () {
        return pnJsonp({ action: 'result', k: key, rid: rid }).then(function (r) {
          if (r && r.pending && ++tries < 10) return wait(1200).then(poll);
          return r && r.pending ? { ok: false, error: '沒有收到結果，請到清單確認是否已存' } : r;
        });
      };
      return wait(800).then(poll);
    });
}
function pnEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
