package com.adnanpyw.adowser;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import java.util.ArrayList;
import java.util.List;

/**
 * Adowser (Android) — Adnan Browser'ın masaüstü sürümüyle aynı görünümde,
 * sade ve hızlı bir tarayıcı. Sekmeler, adres çubuğu, indirme ve ayarlar.
 */
public class MainActivity extends AppCompatActivity {

    private static final String HOME = "file:///android_asset/home.html";
    private static final String GOOGLE = "https://www.google.com/";

    private WebView web;
    private EditText omni;
    private ProgressBar progress;
    private SwipeRefreshLayout swipe;
    private LinearLayout tabsBar;
    private TextView tabTitle;

    private final List<String> tabUrls = new ArrayList<>();
    private final List<String> tabTitles = new ArrayList<>();
    private int current = 0;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        web = findViewById(R.id.web);
        omni = findViewById(R.id.omni);
        progress = findViewById(R.id.progress);
        swipe = findViewById(R.id.swipe);
        tabsBar = findViewById(R.id.tabs);
        tabTitle = findViewById(R.id.tabTitle);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString().replace("; wv", ""));
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                return handleUrl(req.getUrl().toString());
            }

            @Override
            public void onPageStarted(WebView v, String url, Bitmap favicon) {
                progress.setVisibility(View.VISIBLE);
                if (!url.startsWith("file:///android_asset")) {
                    omni.setText(url);
                    tabUrls.set(current, url);
                }
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                progress.setVisibility(View.GONE);
                swipe.setRefreshing(false);
                if (!url.startsWith("file:///android_asset")) {
                    tabTitles.set(current, v.getTitle() == null ? url : v.getTitle());
                    renderTabs();
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView v, int p) {
                progress.setProgress(p);
                progress.setVisibility(p >= 100 ? View.GONE : View.VISIBLE);
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> request.grant(request.getResources()));
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin,
                                                           GeolocationPermissions.Callback cb) {
                cb.invoke(origin, false, false);
            }
        });

        /* İndirme: sistem indirme yöneticisine devret */
        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String ua, String disposition,
                                        String mime, long size) {
                try {
                    String name = URLUtil.guessFileName(url, disposition, mime);
                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setMimeType(mime);
                    req.addRequestHeader("User-Agent", ua);
                    req.setTitle(name);
                    req.setNotificationVisibility(
                            DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalPublicDir(
                            android.os.Environment.DIRECTORY_DOWNLOADS, name);
                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) dm.enqueue(req);
                    Toast.makeText(MainActivity.this, "İndiriliyor: " + name, Toast.LENGTH_SHORT).show();
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "İndirilemedi", Toast.LENGTH_SHORT).show();
                }
            }
        });

        swipe.setOnRefreshListener(() -> web.reload());

        /* Adres çubuğu: Enter → gezin */
        omni.setOnEditorActionListener((v, actionId, event) -> {
            boolean enter = actionId == EditorInfo.IME_ACTION_GO
                    || actionId == EditorInfo.IME_ACTION_DONE
                    || (event != null && event.getKeyCode() == KeyEvent.KEYCODE_ENTER);
            if (enter) {
                go(omni.getText().toString());
                hideKeyboard();
                omni.clearFocus();
                return true;
            }
            return false;
        });

        findViewById(R.id.btnBack).setOnClickListener(v -> { if (web.canGoBack()) web.goBack(); });
        findViewById(R.id.btnForward).setOnClickListener(v -> { if (web.canGoForward()) web.goForward(); });
        findViewById(R.id.btnReload).setOnClickListener(v -> web.reload());
        findViewById(R.id.btnHome).setOnClickListener(v -> loadHome());
        findViewById(R.id.btnNewTab).setOnClickListener(v -> addTab());
        findViewById(R.id.btnClose).setOnClickListener(v -> closeTab(current));
        findViewById(R.id.btnMenu).setOnClickListener(v -> showMenu());

        tabUrls.add(HOME);
        tabTitles.add("Yeni sekme");
        loadHome();
        renderTabs();

        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    private boolean handleUrl(String url) {
        if (url.startsWith("file:///android_asset")) return false;
        if (url.startsWith("http://") || url.startsWith("https://")) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception ignored) { }
        return true;
    }

    /** Adres mi arama mı? Ona göre yükle. */
    private void go(String text) {
        String raw = text == null ? "" : text.trim();
        if (raw.isEmpty()) return;
        String target;
        if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("file://")) {
            target = raw;
        } else if (raw.matches("^[^\\s.]+\\.[^\\s]{2,}.*$") && !raw.contains(" ")) {
            target = "https://" + raw;
        } else {
            target = GOOGLE + "search?q=" + Uri.encode(raw);
        }
        web.loadUrl(target);
    }

    private void loadHome() {
        tabUrls.set(current, HOME);
        tabTitles.set(current, "Yeni sekme");
        web.loadUrl(HOME);
        omni.setText("");
        renderTabs();
    }

    private void addTab() {
        tabUrls.add(HOME);
        tabTitles.add("Yeni sekme");
        current = tabUrls.size() - 1;
        loadHome();
    }

    private void closeTab(int i) {
        if (tabUrls.size() <= 1) { loadHome(); return; }
        tabUrls.remove(i);
        tabTitles.remove(i);
        if (current >= tabUrls.size()) current = tabUrls.size() - 1;
        openTab(current);
    }

    private void openTab(int i) {
        current = i;
        String url = tabUrls.get(i);
        web.loadUrl(url);
        omni.setText(url.startsWith("file:///android_asset") ? "" : url);
        renderTabs();
    }

    /** Üstteki ince sekme şeridi (masaüstü sürümü gibi). */
    private void renderTabs() {
        tabsBar.removeAllViews();
        for (int i = 0; i < tabUrls.size(); i++) {
            final int idx = i;
            TextView t = new TextView(this);
            String label = tabTitles.get(i);
            if (label != null && label.length() > 18) label = label.substring(0, 18) + "…";
            t.setText(label == null || label.isEmpty() ? "Yeni sekme" : label);
            t.setTextSize(12f);
            t.setSingleLine(true);
            t.setPadding(24, 10, 24, 10);
            t.setTextColor(i == current ? 0xFFE8EAF0 : 0xFF8A90A0);
            t.setBackgroundColor(i == current ? 0xFF23262F : 0x00000000);
            t.setOnClickListener(v -> openTab(idx));
            t.setOnLongClickListener(v -> { closeTab(idx); return true; });
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT);
            lp.setMargins(0, 0, 6, 0);
            tabsBar.addView(t, lp);
        }
        String title = tabTitles.get(current);
        tabTitle.setText(title == null ? "" : title);
    }

    private void showMenu() {
        String[] items = {"Yeni sekme", "İndirilenler", "Geçmişi temizle", "Google", "Adnan Devs", "Hakkında"};
        new androidx.appcompat.app.AlertDialog.Builder(this)
                .setItems(items, (d, which) -> {
                    switch (which) {
                        case 0: addTab(); break;
                        case 1: startActivity(new Intent(DownloadManager.ACTION_VIEW_DOWNLOADS)); break;
                        case 2:
                            web.clearHistory();
                            web.clearCache(true);
                            CookieManager.getInstance().removeAllCookies(null);
                            Toast.makeText(this, "Temizlendi", Toast.LENGTH_SHORT).show();
                            break;
                        case 3: web.loadUrl(GOOGLE); break;
                        case 4: web.loadUrl("https://adnanpyw.github.io/Adnan-Devs/"); break;
                        default:
                            new androidx.appcompat.app.AlertDialog.Builder(this)
                                    .setTitle("Adowser 0.6.2")
                                    .setMessage("Adnan Browser'ın Android sürümü.\nAdnanpyw tarafından yapıldı.")
                                    .setPositiveButton("Tamam", null)
                                    .show();
                    }
                })
                .show();
    }

    private void hideKeyboard() {
        InputMethodManager im = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (im != null) im.hideSoftInputFromWindow(omni.getWindowToken(), 0);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putStringArrayList("urls", new ArrayList<>(tabUrls));
        out.putStringArrayList("titles", new ArrayList<>(tabTitles));
        out.putInt("current", current);
    }

    @Override
    protected void onRestoreInstanceState(Bundle in) {
        super.onRestoreInstanceState(in);
        ArrayList<String> u = in.getStringArrayList("urls");
        ArrayList<String> t = in.getStringArrayList("titles");
        if (u != null && !u.isEmpty()) {
            tabUrls.clear(); tabUrls.addAll(u);
            tabTitles.clear();
            if (t != null) tabTitles.addAll(t);
            while (tabTitles.size() < tabUrls.size()) tabTitles.add("Yeni sekme");
            current = Math.min(in.getInt("current", 0), tabUrls.size() - 1);
            openTab(current);
        }
    }
}
