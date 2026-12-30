(function () {
  // Luu getter goc cua document.hidden truoc khi ghi de
  var nativeHiddenGetter = null;
  try {
    var d = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');
    if (d && d.get) nativeHiddenGetter = d.get;
  } catch (e) {}

  function isNativelyHidden() {
    try { return nativeHiddenGetter ? nativeHiddenGetter.call(document) : false; } catch (e) { return false; }
  }

  function applyVisibilityOverride() {
    try {
      var def = function (obj, prop, val) {
        try { Object.defineProperty(obj, prop, { get: function () { return val; }, configurable: true }); } catch (e) {}
      };
      def(document, 'hidden', false);
      def(document, 'visibilityState', 'visible');
      def(document, 'webkitHidden', false);
      def(document, 'webkitVisibilityState', 'visible');
      try { document.hasFocus = function () { return true; }; } catch (e) {}
    } catch (e) {}
  }
  window.__ytliteEnsure = applyVisibilityOverride;
  applyVisibilityOverride();

  if (window.__ytliteInit) return;
  window.__ytliteInit = true;

  var noop = function (e) { e.stopImmediatePropagation(); };
  ['visibilitychange', 'webkitvisibilitychange', 'mozvisibilitychange', 'msvisibilitychange', 'pagehide', 'freeze'].forEach(function (ev) {
    document.addEventListener(ev, noop, true);
    window.addEventListener(ev, noop, true);
  });
  window.addEventListener('blur', function (e) { if (e.target === window) e.stopImmediatePropagation(); }, true);

  // An khung quang cao
  try {
    var style = document.createElement('style');
    style.textContent = 'ytd-ad-slot-renderer,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer,ytd-action-companion-ad-renderer,ytd-in-feed-ad-layout-renderer,ytd-promoted-video-renderer,.video-ads,#player-ads,.ytp-ad-module,.ytm-promoted-sparkles-web-renderer{display:none!important;}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}

  var userPaused = false;
  var forceUntil = 0;
  var lastPointer = 0;

  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastPointer = Date.now(); }, true);
  });

  function tryResume() {
    try {
      if (userPaused) return;
      var v = document.querySelector('video');
      if (!v || v.ended) return;
      var player = document.querySelector('.html5-video-player');
      if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) return;
      if (v.paused) v.play().catch(function () {});
    } catch (e) {}
  }

  window.__ytliteForcePlay = function () {
    forceUntil = Date.now() + 8000;
    tryResume();
  };

  window.__ytliteClearUserPause = function () {
    userPaused = false;
  };

  document.addEventListener('play', function (e) {
    if (e.target && e.target.tagName === 'VIDEO') { userPaused = false; forceUntil = 0; }
  }, true);

  document.addEventListener('ended', function (e) {
    if (e.target && e.target.tagName === 'VIDEO') userPaused = true;
  }, true);

  document.addEventListener('pause', function (e) {
    if (!e.target || e.target.tagName !== 'VIDEO') return;
    // 1) Trang bi an (tat man hinh / chay nen) hoac dang trong cua so ep phat -> luon phat lai
    if (isNativelyHidden() || Date.now() < forceUntil) {
      setTimeout(tryResume, 200);
      return;
    }
    // 2) Trang dang hien, nguoi dung vua cham man hinh -> ton trong y muon tam dung
    if (Date.now() - lastPointer < 2000) {
      userPaused = true;
      return;
    }
    // 3) Pause khi trang hien ma khong co thao tac -> YouTube tu dong bo, bo qua
  }, true);

  // Tu dong tua qua quang cao video + giu trang "visible" + phat lai khi can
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
        if (v.paused && !v.ended && !userPaused && (isNativelyHidden() || Date.now() < forceUntil)) {
          tryResume();
        }
      }
    } catch (e) {}
  }, 300);
})();
