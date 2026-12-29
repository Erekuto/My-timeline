package id.lifetimeline.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.KeyguardManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Locale;

/**
 * Layar utama Life Timeline: tampilan web (folder web/ yang sama dengan versi website) di dalam WebView,
 * ditambah jembatan "LTAndroid" ke fitur HP: pengingat, notifikasi, getar, bagikan gambar,
 * dan kunci aplikasi memakai keamanan HP (sidik jari / wajah / PIN / pola / kata sandi).
 */
public class MainActivity extends Activity {

    public static final String EXTRA_HASH = "hash";
    private static final String BASE = "https://appassets.androidplatform.net/assets/index.html";
    private static final int REQ_NOTIF = 2;
    private static final int REQ_FILE = 3;
    private static final int REQ_CONFIRM = 4;
    private static final int BG = 0xFF0B0E1A;

    private WebView web;
    private FrameLayout rootView;
    private final Handler main = new Handler(Looper.getMainLooper());
    private boolean pageReady = false;
    private String pendingHash = null;
    private String insetsJs = "";
    private ValueCallback<Uri[]> fileCb;

    // ---- kunci aplikasi ----
    private View lockView;
    private TextView lockMsg;
    private boolean locked = false;
    private boolean authBusy = false;     // dialog sidik jari/PIN sedang tampil (jangan kunci ulang)
    private boolean autoPrompt = true;    // tampilkan dialog otomatis; mati setelah pengguna membatalkan
    private boolean externalBusy = false; // pemilih foto / bagikan / pengaturan sedang dibuka
    private long stoppedAt = 0;
    private String pendingLockJson = null; // perubahan pengaturan kunci menunggu verifikasi
    private CancellationSignal authCancel;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        safe("window", this::setupWindow);
        rootView = new FrameLayout(this);
        rootView.setBackgroundColor(BG);
        setContentView(rootView);
        applySecureFlag();

        String crash = App.prefs(this).getString("crash", "");
        if (!crash.isEmpty()) {
            showError("Life Timeline sempat berhenti", "Laporan di bawah membantu memperbaiki masalahnya. "
                    + "Ketuk Salin laporan lalu kirimkan, atau ketuk Buka lagi.", crash);
            return;
        }
        try {
            startWeb();
        } catch (Throwable t) {
            App.saveCrash(this, "startWeb", t);
            String msg = String.valueOf(t);
            boolean noWebView = msg.toLowerCase(Locale.ROOT).contains("webview");
            showError(noWebView ? "Komponen WebView bermasalah" : "Aplikasi gagal dimulai",
                    noWebView ? "Perbarui \"Android System WebView\" dan \"Google Chrome\" di Play Store, lalu buka lagi."
                            : "Ketuk Salin laporan lalu kirimkan agar bisa diperbaiki.",
                    App.prefs(this).getString("crash", msg));
            return;
        }
        if (lockOn() && deviceSecure()) {
            locked = true;
            showLock();
        }
        safe("channels", () -> Reminders.ensureChannels(this));
        safe("schedule", () -> Reminders.schedule(this));
    }

    private void safe(String where, Runnable r) {
        try {
            r.run();
        } catch (Throwable t) {
            android.util.Log.w("LTA", where, t);
        }
    }

    private float dp() {
        return getResources().getDisplayMetrics().density;
    }

    /** Layar error native sederhana (tanpa WebView) dengan tombol salin dan coba lagi. */
    private void showError(String title, String body, final String report) {
        rootView.removeAllViews();
        float d = dp();
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (24 * d);
        col.setPadding(pad, (int) (64 * d), pad, pad);
        TextView t = new TextView(this);
        t.setText(title);
        t.setTextColor(0xFFFFFFFF);
        t.setTextSize(24);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        TextView b = new TextView(this);
        b.setText(body);
        b.setTextColor(0xFFC9CEE8);
        b.setTextSize(15);
        b.setPadding(0, (int) (10 * d), 0, (int) (16 * d));
        LinearLayout row = new LinearLayout(this);
        Button copy = new Button(this);
        copy.setText("Salin laporan");
        copy.setOnClickListener(v -> {
            copyText("Laporan Life Timeline", report);
            copy.setText("Tersalin ✓");
        });
        Button retry = new Button(this);
        retry.setText("Buka lagi");
        retry.setOnClickListener(v -> {
            App.prefs(this).edit().remove("crash").commit();
            recreate();
        });
        row.addView(copy);
        row.addView(retry);
        ScrollView sv = new ScrollView(this);
        TextView log = new TextView(this);
        log.setText(report);
        log.setTextColor(0xFF9AA3C7);
        log.setTextSize(11);
        log.setTypeface(Typeface.MONOSPACE);
        log.setTextIsSelectable(true);
        log.setPadding(0, (int) (16 * d), 0, 0);
        sv.addView(log);
        col.addView(t);
        col.addView(b);
        col.addView(row);
        col.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1f));
        rootView.addView(col, new FrameLayout.LayoutParams(-1, -1));
    }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void startWeb() {
        web = new WebView(this);
        web.setBackgroundColor(BG);
        rootView.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));

        rootView.setOnApplyWindowInsetsListener((v, insets) -> {
            applyInsets(insets);
            return insets;
        });

        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);
        ws.setTextZoom(100);
        ws.setMediaPlaybackRequiresUserGesture(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try {
                    externalBusy = true;
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                    externalBusy = false;
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, android.webkit.WebResourceError err) {
                if (req.isForMainFrame()) {
                    showError("Tampilan aplikasi gagal dimuat", "Ketuk Buka lagi. Jika tetap gagal, salin laporan dan kirimkan.",
                            err.getDescription() + " (kode " + err.getErrorCode() + ")\n" + req.getUrl());
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
                // Mesin WebView berhenti (mis. memori penuh): buat ulang tampilan, jangan tutup aplikasi.
                if (view == web) {
                    rootView.removeView(web);
                    web.destroy();
                    web = null;
                    pageReady = false;
                    main.post(() -> {
                        try {
                            startWeb();
                        } catch (Throwable t) {
                            App.saveCrash(MainActivity.this, "renderer", t);
                            recreate();
                        }
                    });
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                if (!insetsJs.isEmpty()) view.evaluateJavascript(insetsJs, null);
                if (pendingHash != null) {
                    goHash(pendingHash);
                    pendingHash = null;
                }
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    Intent i = params.createIntent();
                    if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    externalBusy = true;
                    startActivityForResult(i, REQ_FILE);
                    return true;
                } catch (Exception e) {
                    fileCb = null;
                    externalBusy = false;
                    toast("Tidak ada aplikasi pemilih file");
                    return false;
                }
            }
        });
        web.addJavascriptInterface(new Bridge(), "LTAndroid");

        String hash = getIntent() != null ? getIntent().getStringExtra(EXTRA_HASH) : null;
        web.loadUrl(BASE + (hash != null && !hash.isEmpty() ? "#" + hash : ""));
    }

    private void setupWindow() {
        Window w = getWindow();
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        setBarsLight(false);
    }

    /** light=true: tema terang → ikon status bar gelap. */
    @SuppressWarnings("deprecation")
    private void setBarsLight(boolean light) {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (c != null) c.setSystemBarsAppearance(light ? mask : 0, mask);
        } else {
            int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (light) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            w.getDecorView().setSystemUiVisibility(flags);
        }
    }

    /** Teruskan ukuran status bar, bar navigasi, dan potongan layar ke CSS (--sat, --sab, --sal, --sar). */
    @SuppressWarnings("deprecation")
    private void applyInsets(WindowInsets in) {
        int t, b, l, r;
        if (Build.VERSION.SDK_INT >= 30) {
            android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            t = i.top; b = i.bottom; l = i.left; r = i.right;
        } else {
            t = in.getSystemWindowInsetTop(); b = in.getSystemWindowInsetBottom();
            l = in.getSystemWindowInsetLeft(); r = in.getSystemWindowInsetRight();
        }
        float d = dp();
        insetsJs = String.format(Locale.US,
                "(function(s){s.setProperty('--sat','%.1fpx');s.setProperty('--sab','%.1fpx');s.setProperty('--sal','%.1fpx');s.setProperty('--sar','%.1fpx')})(document.documentElement.style)",
                t / d, b / d, l / d, r / d);
        if (pageReady && web != null) web.evaluateJavascript(insetsJs, null);
    }

    private void js(final String code) {
        main.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    private void goHash(String hash) {
        if (web != null) web.evaluateJavascript("location.hash=" + JSONObject.quote(hash), null);
    }

    private void toast(String s) {
        main.post(() -> Toast.makeText(this, s, Toast.LENGTH_LONG).show());
    }

    private void copyText(String label, String text) {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText(label, text));
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String hash = intent.getStringExtra(EXTRA_HASH);
        if (hash == null || hash.isEmpty()) return;
        if (pageReady && web != null) goHash(hash);
        else pendingHash = hash;
    }

    @Override
    protected void onResume() {
        super.onResume();
        checkLockOnResume();
        if (pageReady && web != null && !locked) web.evaluateJavascript("window.onNativeResume&&onNativeResume()", null);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (pageReady && web != null) web.evaluateJavascript("window.onNativePause&&onNativePause()", null);
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (authBusy) return;
        stoppedAt = System.currentTimeMillis();
        autoPrompt = true;
        // "Langsung": tutup tampilan sekarang juga agar isi tidak terlihat saat kembali.
        if (lockOn() && deviceSecure() && !locked && !externalBusy && lockTimeout() == 0) {
            locked = true;
            showLock();
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (locked) {
            moveTaskToBack(true);
            return;
        }
        if (!pageReady || web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript("window.onNativeBack?onNativeBack():false", value -> {
            if (!"true".equals(value)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE) {
            Uri[] res = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    ClipData cd = data.getClipData();
                    res = new Uri[cd.getItemCount()];
                    for (int i = 0; i < cd.getItemCount(); i++) res[i] = cd.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    res = new Uri[]{data.getData()};
                }
            }
            if (fileCb != null) fileCb.onReceiveValue(res);
            fileCb = null;
        } else if (requestCode == REQ_CONFIRM) {
            authBusy = false;
            authResult(resultCode == RESULT_OK);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIF) safe("schedule", () -> Reminders.schedule(this));
    }

    @Override
    protected void onDestroy() {
        if (authCancel != null) authCancel.cancel();
        if (web != null) {
            web.removeJavascriptInterface("LTAndroid");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    // =====================================================================
    // Kunci aplikasi (mengikuti keamanan HP)
    // =====================================================================

    private SharedPreferences p() {
        return App.prefs(this);
    }

    private boolean lockOn() {
        return p().getBoolean("lock_on", false);
    }

    private int lockTimeout() {
        return p().getInt("lock_to", 60);
    }

    private boolean deviceSecure() {
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        return km != null && km.isDeviceSecure();
    }

    @SuppressWarnings("deprecation")
    private boolean bioAvailable() {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                BiometricManager bm = getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                BiometricManager bm = getSystemService(BiometricManager.class);
                return bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
            }
            return getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
        } catch (Throwable t) {
            return false;
        }
    }

    private void applySecureFlag() {
        if (p().getBoolean("lock_fs", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    private void checkLockOnResume() {
        if (authBusy) return;
        boolean wasExternal = externalBusy;
        externalBusy = false;
        if (!lockOn() || !deviceSecure()) {
            if (locked) unlock();
            return;
        }
        if (!locked && stoppedAt > 0) {
            // Kembali dari pemilih foto / bagikan: beri kelonggaran sampai 10 menit.
            long limit = (wasExternal ? Math.max(lockTimeout(), 600) : lockTimeout()) * 1000L;
            if (System.currentTimeMillis() - stoppedAt >= limit) {
                locked = true;
                showLock();
            }
        }
        stoppedAt = 0;
        if (locked && autoPrompt) main.postDelayed(() -> {
            if (locked && !authBusy && !isFinishing()) authenticate("Buka Life Timeline");
        }, 200);
    }

    private void showLock() {
        if (lockView != null) {
            lockView.setVisibility(View.VISIBLE);
            if (lockMsg != null) lockMsg.setText("");
            return;
        }
        float d = dp();
        FrameLayout ov = new FrameLayout(this);
        ov.setBackgroundColor(BG);
        ov.setClickable(true);
        ov.setFocusable(true);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        int pad = (int) (28 * d);
        col.setPadding(pad, pad, pad, pad);

        TextView logo = new TextView(this);
        logo.setText("∞");
        logo.setTextSize(40);
        logo.setTextColor(0xFFFFFFFF);
        logo.setGravity(Gravity.CENTER);
        GradientDrawable g = new GradientDrawable(GradientDrawable.Orientation.TL_BR, new int[]{0xFF7C8CFF, 0xFFB07CFF});
        g.setCornerRadius(22 * d);
        logo.setBackground(g);
        col.addView(logo, new LinearLayout.LayoutParams((int) (76 * d), (int) (76 * d)));

        TextView t = new TextView(this);
        t.setText("Life Timeline terkunci");
        t.setTextColor(0xFFFFFFFF);
        t.setTextSize(22);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setGravity(Gravity.CENTER);
        t.setPadding(0, (int) (18 * d), 0, (int) (6 * d));
        col.addView(t);

        TextView s = new TextView(this);
        s.setText("Gunakan sidik jari, wajah, atau PIN / pola / kata sandi HP");
        s.setTextColor(0xFF9AA3C7);
        s.setTextSize(14);
        s.setGravity(Gravity.CENTER);
        col.addView(s);

        Button b = new Button(this);
        b.setText("🔓  Buka kunci");
        b.setAllCaps(false);
        b.setTextColor(0xFFFFFFFF);
        b.setTextSize(16);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable bg = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, new int[]{0xFF7C8CFF, 0xFFB07CFF});
        bg.setCornerRadius(16 * d);
        b.setBackground(bg);
        b.setOnClickListener(v -> authenticate("Buka Life Timeline"));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, (int) (54 * d));
        lp.topMargin = (int) (28 * d);
        col.addView(b, lp);

        lockMsg = new TextView(this);
        lockMsg.setTextColor(0xFFFF9AA8);
        lockMsg.setTextSize(13);
        lockMsg.setGravity(Gravity.CENTER);
        lockMsg.setPadding(0, (int) (12 * d), 0, 0);
        col.addView(lockMsg);

        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams((int) Math.min(400 * d, getResources().getDisplayMetrics().widthPixels), -2, Gravity.CENTER);
        ov.addView(col, cp);
        lockView = ov;
        rootView.addView(ov, new FrameLayout.LayoutParams(-1, -1));
        if (web != null) web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
    }

    private void unlock() {
        locked = false;
        if (lockView != null) lockView.setVisibility(View.GONE);
        if (web != null) {
            web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_AUTO);
            if (pageReady) web.evaluateJavascript("window.onNativeResume&&onNativeResume()", null);
        }
    }

    /** Tampilkan dialog keamanan sistem HP. Hasilnya diteruskan ke authResult(). */
    @SuppressWarnings("deprecation")
    private void authenticate(String title) {
        if (authBusy) return;
        if (!deviceSecure()) {
            authBusy = false;
            authResult(true); // HP tanpa kunci layar: tidak ada yang bisa diverifikasi
            return;
        }
        authBusy = true;
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                BiometricPrompt.Builder bld = new BiometricPrompt.Builder(this)
                        .setTitle(title)
                        .setSubtitle("Sidik jari, wajah, atau PIN / pola / kata sandi HP");
                if (Build.VERSION.SDK_INT >= 30) {
                    bld.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK
                            | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                } else {
                    bld.setDeviceCredentialAllowed(true);
                }
                authCancel = new CancellationSignal();
                bld.build().authenticate(authCancel, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                        authBusy = false;
                        authResult(true);
                    }

                    @Override
                    public void onAuthenticationError(int code, CharSequence msg) {
                        authBusy = false;
                        if (lockMsg != null && code != BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                                && code != BiometricPrompt.BIOMETRIC_ERROR_CANCELED) lockMsg.setText(msg);
                        authResult(false);
                    }
                });
            } else {
                KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
                Intent i = km.createConfirmDeviceCredentialIntent(title, "Gunakan PIN / pola / kata sandi atau sidik jari HP");
                if (i == null) {
                    authBusy = false;
                    authResult(true);
                    return;
                }
                startActivityForResult(i, REQ_CONFIRM);
            }
        } catch (Throwable t) {
            authBusy = false;
            android.util.Log.w("LTA", "auth", t);
            if (lockMsg != null) lockMsg.setText("Gagal membuka dialog keamanan: " + t.getMessage());
            authResult(false);
        }
    }

    private void authResult(boolean ok) {
        if (pendingLockJson != null) {
            String j = pendingLockJson;
            pendingLockJson = null;
            if (ok) applyLock(j);
            js("window.onNativeLock&&onNativeLock(" + ok + ")");
            return;
        }
        if (ok) unlock();
        else autoPrompt = false; // tunggu pengguna mengetuk "Buka kunci", jangan muncul berulang
    }

    private void applyLock(String json) {
        try {
            JSONObject o = new JSONObject(json);
            int to = o.optInt("timeout", lockTimeout());
            if (to < 0) to = 0;
            p().edit()
                    .putBoolean("lock_on", o.optBoolean("on", lockOn()))
                    .putInt("lock_to", Math.min(to, 3600))
                    .putBoolean("lock_fs", o.optBoolean("flagSecure", p().getBoolean("lock_fs", false)))
                    .apply();
            applySecureFlag();
        } catch (Exception ignored) {
        }
    }

    private String lockJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("on", lockOn());
            o.put("timeout", lockTimeout());
            o.put("secure", deviceSecure());
            o.put("bio", bioAvailable());
            o.put("flagSecure", p().getBoolean("lock_fs", false));
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    /** Mengaktifkan/mematikan kunci selalu butuh verifikasi; pengaturan lain langsung disimpan. */
    private void setLockFromJs(String json) {
        try {
            JSONObject o = new JSONObject(json);
            boolean wantOn = o.optBoolean("on", lockOn());
            if (wantOn != lockOn()) {
                if (wantOn && !deviceSecure()) {
                    toast("Atur kunci layar HP dulu (sidik jari / PIN / pola)");
                    js("window.onNativeLock&&onNativeLock(false)");
                    return;
                }
                pendingLockJson = json;
                authenticate(wantOn ? "Aktifkan kunci aplikasi" : "Matikan kunci aplikasi");
            } else {
                applyLock(json);
                js("window.onNativeLock&&onNativeLock(true)");
            }
        } catch (Exception e) {
            js("window.onNativeLock&&onNativeLock(false)");
        }
    }

    // =====================================================================
    // Berbagi gambar
    // =====================================================================

    private void shareImage(String b64, String name) {
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            File dir = new File(getCacheDir(), "share");
            if (!dir.exists() && !dir.mkdirs()) throw new IllegalStateException("cache");
            String safeName = name == null || name.isEmpty() ? "laporan.png" : name.replaceAll("[^A-Za-z0-9._-]", "_");
            File f = new File(dir, safeName);
            try (FileOutputStream out = new FileOutputStream(f)) {
                out.write(bytes);
            }
            Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("image/png");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            externalBusy = true;
            startActivity(Intent.createChooser(send, "Bagikan laporan"));
        } catch (Throwable t) {
            externalBusy = false;
            toast("Gagal membagikan gambar");
        }
    }

    // =====================================================================
    // Jembatan JavaScript: window.LTAndroid
    // =====================================================================
    public class Bridge {
        @JavascriptInterface
        public String version() {
            return App.version(MainActivity.this);
        }

        @JavascriptInterface
        public void setReminders(String json) {
            main.post(() -> safe("rem", () -> Reminders.save(MainActivity.this, json)));
        }

        @JavascriptInterface
        public void notify(String title, String body) {
            main.post(() -> safe("notify", () -> Reminders.now(MainActivity.this, title, body)));
        }

        @JavascriptInterface
        public void requestNotif() {
            main.post(() -> safe("perm", () -> {
                if (Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
                } else if (!Reminders.canNotify(MainActivity.this)) {
                    Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                    externalBusy = true;
                    startActivity(i);
                }
            }));
        }

        @JavascriptInterface
        public boolean canNotify() {
            return Reminders.canNotify(MainActivity.this);
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v != null && v.hasVibrator()) v.vibrate(VibrationEffect.createOneShot(Math.max(10, Math.min(ms, 1000)), VibrationEffect.DEFAULT_AMPLITUDE));
            } catch (Throwable ignored) {
            }
        }

        @JavascriptInterface
        public void timerNotify(String endAt, String text) {
            main.post(() -> safe("timer", () -> Reminders.timer(MainActivity.this, Long.parseLong(endAt), text)));
        }

        @JavascriptInterface
        public void timerCancel() {
            main.post(() -> safe("timer", () -> Reminders.timerCancel(MainActivity.this)));
        }

        @JavascriptInterface
        public void shareImage(String b64, String name) {
            main.post(() -> MainActivity.this.shareImage(b64, name));
        }

        @JavascriptInterface
        public void copy(String text) {
            main.post(() -> copyText("Life Timeline", text));
        }

        @JavascriptInterface
        public void setBars(boolean light) {
            main.post(() -> safe("bars", () -> setBarsLight(light)));
        }

        @JavascriptInterface
        public String getLock() {
            return lockJson();
        }

        @JavascriptInterface
        public void setLock(String json) {
            main.post(() -> setLockFromJs(json));
        }

        @JavascriptInterface
        public void openSecurity() {
            main.post(() -> safe("security", () -> {
                externalBusy = true;
                startActivity(new Intent(Settings.ACTION_SECURITY_SETTINGS));
            }));
        }
    }
}
