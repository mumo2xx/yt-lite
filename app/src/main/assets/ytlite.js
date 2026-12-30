(function () {
  // --- 1. Luon bao trang la "visible" (idempotent, co the goi lai) ---
  function applyVisibilityOverride() {
    try {
      var def = function (obj, prop, val) {
        try { Object.defineProperty(obj, prop, { get: function () { return val; }, configurable: true }); } catch (e) {}
      };
      def(document, 'hidden', false);
      def(document, 'visibilityState', 'visible');
      def(document, 'webkitHidden', false);
      def(document, 'webkitVisibilityState', 'visible');
    } catch (e) {}
  }
  window.__ytliteEnsure = applyVisibilityOverride;
  applyVisibilityOverride();

  if (window.__ytliteInit) return;
  window.__ytliteInit = true;

  // --- 2. Chan cac su kien bao trang bi an ---
  var noop = function (e) { e.stopImmediatePropagation(); };
  ['visibilitychange', 'webkitvisibilitychange', 'mozvisibilitychange', 'msvisibilitychange', 'pagehide', 'freeze'].forEach(function (ev) {
    document.addEventListener(ev, noop, true);
    window.addEventListener(ev, noop, true);
  });
  window.addEventListener('blur', function (e) { if (e.target === window) e.stopImmediatePropagation(); }, true);

  // --- 3. An khung quang cao ---
  try {
    var style = document.createElement('style');
    style.textContent = 'ytd-ad-slot-renderer,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer,ytd-action-companion-ad-renderer,ytd-in-feed-ad-layout-renderer,ytd-promoted-video-renderer,.video-ads,#player-ads,.ytp-ad-module,.ytm-promoted-sparkles-web-renderer{display:none!important;}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}

  // --- 4. Ghi nho khi nguoi dung tu bam (de khong tu phat lai khi ho chu dong tam dung) ---
  var userActionUntil = 0;
  var markUser = function () { userActionUntil = Date.now() + 4000; };
  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, markUser, true);
  });

  // --- 5. Neu video bi tam dung khong phai do nguoi dung -> phat lai ---
  function resumeIfNeeded(v) {
    try {
      if (!v || v.tagName !== 'VIDEO') return;
      if (v.ended) return;
      if (Date.now() < userActionUntil) return;
      if (v.paused) v.play().catch(function () {});
    } catch (e) {}
  }
  document.addEventListener('pause', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO') return;
    setTimeout(function () { resumeIfNeeded(v); }, 200);
  }, true);

  // --- 6. Tu dong tua qua quang cao video ---
  var adWasPlaying = false;
  var savedMuted = false;
  setInterval(function () {
    try {
      applyVisibilityOverride();
      var v = document.querySelector('video');
      if (!v) return;
      var player = document.querySelector('.html5-video-player');
      var adShowing = player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'));
      if (adShowing) {
        if (!adWasPlaying) { savedMuted = v.muted; adWasPlaying = true; }
        v.muted = true;
        if (isFinite(v.duration) && v.duration > 0) { v.currentTime = v.duration - 0.01; }
        var skip = document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button');
        if (skip) skip.click();
      } else {
        if (adWasPlaying) { adWasPlaying = false; v.muted = savedMuted; }
        resumeIfNeeded(v);
      }
    } catch (e) {}
  }, 300);
})();
