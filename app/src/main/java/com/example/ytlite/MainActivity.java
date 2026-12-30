package com.example.ytlite;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final String HOME = "https://m.youtube.com/";
    private static final String UA = "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

    private static final String[] BLOCKED_HOSTS = {
            "doubleclick.net", "googlesyndication.com", "googleadservices.com",
            "adservice.google.com", "2mdn.net", "googletagservices.com",
            "ads.youtube.com", "ad.youtube.com", "pagead2.googlesyndication.com",
            "google-analytics.com", "googletagmanager.com"
    };

    private static final String[] BLOCKED_PATHS = {
            "/pagead/", "/api/stats/ads", "/get_midroll_info", "/ptracking",
            "/youtubei/v1/player/ad_break", "/api/stats/atr", "/youtubei/v1/ads",
            "/api/stats/adbreak"
    };

    private static final String[] ALLOWED_HOSTS = {
            "youtube.com", "youtu.be", "google.com", "googlevideo.com", "ytimg.com",
            "gstatic.com", "googleusercontent.com", "ggpht.com", "googleapis.com"
    };

    private WebView webView;
    private TextView debugLog;
    private final java.util.ArrayList<String> logLines = new java.util.ArrayList<>();
    private FrameLayout fullscreenContainer;
    private WebChromeClient chromeClient;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;
    private static final int REQ_MIC = 1002;
    private PermissionRequest pendingPermissionRequest;
    private final Handler keepAlive = new Handler(Looper.getMainLooper());
    private final Runnable keepAliveTask = new Runnable() {
        @Override
        public void run() {
            keepAlive.postDelayed(this, 5000);
            try {
                if (webView != null) {
                    webView.resumeTimers();
                    webView.evaluateJavascript("window.__ytliteEnsure&&window.__ytliteEnsure()", null);
                }
            } catch (Exception ignored) {
            }
        }
    };

    private final BroadcastReceiver screenReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || intent.getAction() == null || webView == null) return;
            if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                addLog("native: SCREEN_OFF");
                try {
                    webView.resumeTimers();
                    webView.evaluateJavascript("window.__ytliteEnsure&&window.__ytliteEnsure();window.__ytliteForcePlay&&window.__ytliteForcePlay();", null);
                } catch (Exception ignored) {
                }
            } else if (Intent.ACTION_SCREEN_ON.equals(intent.getAction())) {
                addLog("native: SCREEN_ON");
                injectScript();
                try {
                    webView.evaluateJavascript("window.__ytliteOnScreenOn&&window.__ytliteOnScreenOn();", null);
                } catch (Exception ignored) {
                }
            }
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.webview);
        fullscreenContainer = findViewById(R.id.fullscreen_container);
        debugLog = findViewById(R.id.debug_log);
        addLog("native: start v" + BuildConfig.VERSION_NAME);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(UA);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setAllowFileAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return handleUrl(request.getUrl().toString());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleUrl(url);
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (isBlocked(url)) {
                    return new WebResourceResponse(
                            "text/plain", "utf-8", 204, "No Content", null,
                            new ByteArrayInputStream(new byte[0]));
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                injectScript();
            }
        });

        chromeClient = new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                fullscreenContainer.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                fullscreenContainer.setVisibility(View.VISIBLE);
                webView.setVisibility(View.GONE);
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                hideSystemUi();
            }

            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage cm) {
                if (cm != null && cm.message() != null && cm.message().startsWith("YTLITE ")) {
                    addLog(cm.message().substring(7));
                }
                return true;
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        boolean wantsAudio = false;
                        for (String res : request.getResources()) {
                            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) { wantsAudio = true; break; }
                        }
                        if (!wantsAudio) { request.deny(); return; }
                        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                        } else {
                            if (pendingPermissionRequest != null) {
                                try { pendingPermissionRequest.deny(); } catch (Exception ignored) {}
                            }
                            pendingPermissionRequest = request;
                            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                        }
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (pendingPermissionRequest == request) pendingPermissionRequest = null;
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                fullscreenContainer.removeView(customView);
                fullscreenContainer.setVisibility(View.GONE);
                webView.setVisibility(View.VISIBLE);
                customView = null;
                if (customViewCallback != null) {
                    customViewCallback.onCustomViewHidden();
                    customViewCallback = null;
                }
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                showSystemUi();
            }
        };
        webView.setWebChromeClient(chromeClient);

        PlaybackService.start(this);
        keepAlive.postDelayed(keepAliveTask, 5000);

        IntentFilter screenFilter = new IntentFilter();
        screenFilter.addAction(Intent.ACTION_SCREEN_OFF);
        screenFilter.addAction(Intent.ACTION_SCREEN_ON);
        registerReceiver(screenReceiver, screenFilter);

        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
        }

        if (savedInstanceState == null) {
            webView.loadUrl(HOME);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    private void addLog(final String line) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    String t = new java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.US).format(new java.util.Date());
                    logLines.add(t + " " + line);
                    while (logLines.size() > 12) logLines.remove(0);
                    if (debugLog != null) {
                        StringBuilder sb = new StringBuilder();
                        for (String l : logLines) sb.append(l).append("\n");
                        debugLog.setText(sb.toString());
                    }
                } catch (Exception ignored) {
                }
            }
        });
    }

    private void injectScript() {
        try {
            InputStream is = getAssets().open("ytlite.js");
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n;
            while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
            is.close();
            String js = bo.toString("UTF-8");
            webView.evaluateJavascript(js, null);
        } catch (Exception ignored) {
        }
    }

    private boolean handleUrl(String url) {
        if (url == null) return false;
        Uri uri = Uri.parse(url);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        for (String h : ALLOWED_HOSTS) {
            if (host.equals(h) || host.endsWith("." + h)) return false;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception ignored) {
        }
        return true;
    }

    private boolean isBlocked(String url) {
        String lower = url.toLowerCase(Locale.ROOT);
        Uri uri = Uri.parse(url);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        for (String h : BLOCKED_HOSTS) {
            if (host.equals(h) || host.endsWith("." + h)) return true;
        }
        for (String p : BLOCKED_PATHS) {
            if (lower.contains(p)) return true;
        }
        return false;
    }

    private void hideSystemUi() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    private void showSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_MIC && pendingPermissionRequest != null) {
            boolean granted = grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            try {
                if (granted) pendingPermissionRequest.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                else pendingPermissionRequest.deny();
            } catch (Exception ignored) {}
            pendingPermissionRequest = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (customView != null) {
            chromeClient.onHideCustomView();
            return;
        }
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        // Khong goi webView.onPause() de nhac tiep tuc chay khi tat man hinh
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        addLog("native: onResume");
        webView.onResume();
        webView.resumeTimers();
        injectScript();
    }

    @Override
    protected void onStop() {
        super.onStop();
        addLog("native: onStop");
        // Giu WebView/JS timer chay tiep khi man hinh tat
        try {
            webView.resumeTimers();
            webView.evaluateJavascript("window.__ytliteEnsure&&window.__ytliteEnsure()", null);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(screenReceiver); } catch (Exception ignored) {}
        keepAlive.removeCallbacks(keepAliveTask);
        PlaybackService.stop(this);
        webView.destroy();
        super.onDestroy();
    }
}
