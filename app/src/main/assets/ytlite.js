(function () {
  function log(m) { try { console.log('YTLITE ' + m); } catch (e) {} }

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

  if (window.__ytliteInit) { log('init-skip'); return; }
  window.__ytliteInit = true;
  log('init');

  var noop = function (e) { e.stopImmediatePropagation(); };
  ['visibilitychange', 'webkitvisibilitychange', 'mozvisibilitychange', 'msvisibilitychange', 'pagehide', 'freeze'].forEach(function (ev) {
    document.addEventListener(ev, noop, true);
    window.addEventListener(ev, noop, true);
  });
  window.addEventListener('blur', function (e) { if (e.target === window) e.stopImmediatePropagation(); }, true);

  try {
    var style = document.createElement('style');
    style.textContent = 'ytd-ad-slot-renderer,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer,ytd-action-companion-ad-renderer,ytd-in-feed-ad-layout-renderer,ytd-promoted-video-renderer,.video-ads,#player-ads,.ytp-ad-module,.ytm-promoted-sparkles-web-renderer{display:none!important;}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}

  var userPaused = false;
  var forceUntil = 0;
  var lastPointer = 0;
  var wasPlayingWhenHidden = false;

  ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastPointer = Date.now(); }, true);
  });

  function tryResume(why) {
    try {
      if (userPaused && !isNativelyHidden() && Date.now() >= forceUntil) { log('resume-block userPaused ' + why); return; }
      var v = document.querySelector('video');
      if (!v) { log('resume-no-video ' + why); return; }
      if (v.ended) { log('resume-ended ' + why); return; }
      var player = document.querySelector('.html5-video-player');
      if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) { log('resume-ad ' + why); return; }
      if (v.paused) {
        log('resume-try ' + why + ' rs=' + v.readyState + ' src=' + (v.currentSrc ? 'y' : 'n'));
        var p = v.play();
        if (p && p.then) p.then(function () { log('resume-ok ' + why); }).catch(function (err) { log('resume-fail ' + why + ' ' + (err && err.name)); });
      } else {
        log('resume-playing ' + why);
      }
    } catch (e) { log('resume-err ' + e); }
  }

  window.__ytliteForcePlay = function () {
    userPaused = false;
    wasPlayingWhenHidden = true;
    forceUntil = Date.now() + 8000;
    log('forcePlay');
    tryResume('force');
  };

  window.__ytliteOnScreenOn = function () {
    log('screenOn wasPlaying=' + wasPlayingWhenHidden);
    if (wasPlayingWhenHidden) {
      forceUntil = Date.now() + 5000;
      tryResume('screenOn-sync');
    }
  };

  document.addEventListener('play', function (e) {
    if (e.target && e.target.tagName === 'VIDEO') {
      userPaused = false; forceUntil = 0;
      if (isNativelyHidden()) wasPlayingWhenHidden = true;
      log('play hidden=' + isNativelyHidden());
    }
  }, true);

  document.addEventListener('ended', function (e) {
    if (e.target && e.target.tagName === 'VIDEO') { userPaused = true; wasPlayingWhenHidden = false; log('ended'); }
  }, true);

  document.addEventListener('pause', function (e) {
    if (!e.target || e.target.tagName !== 'VIDEO') return;
    var hid = isNativelyHidden();
    var forced = Date.now() < forceUntil;
    var pt = Date.now() - lastPointer;
    log('pause hid=' + hid + ' force=' + forced + ' ptr=' + pt);
    if (hid) { wasPlayingWhenHidden = true; userPaused = false; }
    if (hid || forced) { setTimeout(function () { tryResume('pause'); }, 200); return; }
    if (pt < 2000) { userPaused = true; wasPlayingWhenHidden = false; log('userPaused'); return; }
  }, true);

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
        if (v.paused && !v.ended && (isNativelyHidden() || Date.now() < forceUntil)) {
          tryResume('interval');
        }
      }
    } catch (e) {}
  }, 300);
})();
