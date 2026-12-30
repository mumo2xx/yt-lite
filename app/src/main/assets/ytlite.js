(function () {
  if (window.__ytliteInit) return;
  window.__ytliteInit = true;

  // --- Giu trang luon "visible" de YouTube khong tu dong dung khi tat man hinh ---
  try {
    var def = function (obj, prop, val) {
      try { Object.defineProperty(obj, prop, { get: function () { return val; }, configurable: true }); } catch (e) {}
    };
    def(document, 'hidden', false);
    def(document, 'visibilityState', 'visible');
    def(document, 'webkitHidden', false);
    def(document, 'webkitVisibilityState', 'visible');
    var stop = function (e) { e.stopImmediatePropagation(); };
    document.addEventListener('visibilitychange', stop, true);
    document.addEventListener('webkitvisibilitychange', stop, true);
    window.addEventListener('pagehide', stop, true);
  } catch (e) {}

  // --- An cac khung quang cao ---
  try {
    var style = document.createElement('style');
    style.textContent = 'ytd-ad-slot-renderer,ytd-promoted-sparkles-web-renderer,ytd-display-ad-renderer,ytd-companion-slot-renderer,ytd-action-companion-ad-renderer,ytd-in-feed-ad-layout-renderer,ytd-promoted-video-renderer,.video-ads,#player-ads,.ytp-ad-module,.ytm-promoted-sparkles-web-renderer{display:none!important;}';
    (document.head || document.documentElement).appendChild(style);
  } catch (e) {}

  // --- Tu dong tua qua quang cao video ---
  var adWasPlaying = false;
  var savedMuted = false;
  setInterval(function () {
    try {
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
      } else if (adWasPlaying) {
        adWasPlaying = false;
        v.muted = savedMuted;
      }
    } catch (e) {}
  }, 300);
})();
