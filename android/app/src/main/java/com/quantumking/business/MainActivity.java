package com.quantumking.business;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebStorage;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {

    private static final String LIVE_URL = "https://quantumking176.github.io/business-game/";
    private static final String FALLBACK_URL = "file:///android_asset/www/index.html";
    private static final String PREFS = "business_ota_prefs";
    private static final String KEY_WEB_VER = "web_version";
    private static final String KEY_WEB_BUILD = "web_build";

    private WebView webView;
    private SharedPreferences prefs;

    @SuppressLint({"SetJavaScriptEnabled"})
    @SuppressWarnings("deprecation")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        webView = new WebView(this);
        webView.setBackgroundColor(0xFF1A76CC);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        // Prevent Android / MIUI / HyperOS Force Dark from turning white board & dice black!
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            s.setAlgorithmicDarkeningAllowed(false);
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            s.setForceDark(WebSettings.FORCE_DARK_OFF);
        }

        webView.addJavascriptInterface(new OtaBridge(), "AndroidOTA");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            private boolean fellBack = false;

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && !fellBack) {
                    fellBack = true;
                    view.loadUrl(FALLBACK_URL);
                }
            }
        });

        if (isOnline()) {
            String ver = prefs.getString(KEY_WEB_VER, "1.0.0");
            webView.loadUrl(LIVE_URL + "?v=" + ver);
        } else {
            webView.loadUrl(FALLBACK_URL);
        }
    }

    private boolean isOnline() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return false;
        NetworkInfo info = cm.getActiveNetworkInfo();
        return info != null && info.isConnected();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    public class OtaBridge {
        @JavascriptInterface
        public String getUpdateUrl() {
            return LIVE_URL;
        }

        @JavascriptInterface
        public String getAppVersion() {
            String webVer = prefs.getString(KEY_WEB_VER, "1.0.0");
            int webBuild = prefs.getInt(KEY_WEB_BUILD, 1);
            return "{\"apkVersion\":\"3.1.0\",\"webVersion\":\"" + webVer + "\",\"webBuild\":" + webBuild + "}";
        }

        @JavascriptInterface
        public void applyUpdate(String version, int build) {
            runOnUiThread(() -> {
                if (version != null && !version.isEmpty()) {
                    prefs.edit()
                        .putString(KEY_WEB_VER, version)
                        .putInt(KEY_WEB_BUILD, build)
                        .apply();
                }
                webView.clearCache(true);
                WebStorage.getInstance().deleteAllData();
                String target = LIVE_URL + "?v=" + version + "&t=" + System.currentTimeMillis();
                Toast.makeText(MainActivity.this, "Updated to v" + version + "!", Toast.LENGTH_SHORT).show();
                webView.loadUrl(target);
            });
        }
    }
}
