package com.daggerfallforever.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Offline WebView shell for Daggerfall Forever.
 *
 * The built web game lives in assets/www. It is served from the virtual
 * origin https://appassets.androidplatform.net so ES modules, workers,
 * IndexedDB and localStorage all behave as they do on a real https site,
 * and saves stay under one stable origin.
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/play/index.html";
    private static final int REQ_FILE = 1001;
    private static final int REQ_SAVE_DIR = 1002;
    private static final int REQ_MODS_DIR = 1003;   // update 61: the mods folder
    private static final String SAVE_FILE = "dreaded-quest-saves.json";
    private static final String SAVE_PREV = "dreaded-quest-saves-previous.json";

    private WebView web;
    private ValueCallback<Uri[]> pendingChooser;

    // LAN play (LanServer.java): the world this phone has open, the search for others, and the way to a friend's.
    private LanServer lan;
    private LanServer.Finder finder;
    private boolean finderPausedByLifecycle;
    private LanServer.Bridge bridge;
    private boolean freshStart;               // the page's process is gone: no state of it is kept
    private WebView lanPage;                 // hidden: its worker runs the game's server (assets/www/lan)
    private android.net.wifi.WifiManager.MulticastLock wifiEar;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(Color.BLACK));
        // Ask the screen for 60 Hz: on 90/120 Hz phones the WebView would
        // otherwise try to draw up to twice as often, which is most of the heat.
        WindowManager.LayoutParams rr = w.getAttributes();
        rr.preferredRefreshRate = 60f;
        w.setAttributes(rr);

        if (Build.VERSION.SDK_INT >= 28) {
            // Draw under the notch / camera cutout; the game's viewport-fit=cover
            // plus env(safe-area-inset-*) keep controls clear of it.
            WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(lp);
        }

        web = new DffWebView(this);
        web.setBackgroundColor(Color.BLACK);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        // Co-op: the game page is https (local assets) but a phone-hosted server is
        // plain ws:// and http:// on the local network, which counts as mixed content.
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(new NoLongClick()); // no text-selection menu
        web.addJavascriptInterface(new DffBridge(), "DffAndroid");
        web.setWebViewClient(new AssetClient());
        web.setWebChromeClient(new Chooser());

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) web.loadUrl(START_URL);   // nothing kept: from the title
    }

    // ---- asset server ------------------------------------------------

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("mjs", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("webmanifest", "application/manifest+json");
        MIME.put("wasm", "application/wasm");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("svg", "image/svg+xml");
        MIME.put("ttf", "font/ttf");
        MIME.put("woff", "font/woff");
        MIME.put("woff2", "font/woff2");
        MIME.put("mp3", "audio/mpeg");
        MIME.put("ogg", "audio/ogg");
        MIME.put("wav", "audio/wav");
    }

    private WebResourceResponse serveAsset(Uri u) {
        String p = u.getPath();
        if (p == null || p.isEmpty() || p.equals("/")) p = "/index.html";
        if (p.endsWith("/")) p += "index.html";
        if (p.contains("..")) return notFound();
        String rel = "www" + p;
        try {
            InputStream in = getAssets().open(rel);
            String ext = MimeTypeMap.getFileExtensionFromUrl(p);
            if (ext == null || ext.isEmpty()) {
                int dot = p.lastIndexOf('.');
                ext = dot >= 0 ? p.substring(dot + 1) : "";
            }
            ext = ext.toLowerCase();
            String mime = MIME.get(ext);
            if (mime == null) {
                mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            }
            if (mime == null) mime = "application/octet-stream";
            boolean text = mime.startsWith("text/") || mime.endsWith("json")
                || mime.endsWith("xml") || mime.endsWith("manifest+json");
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", h, in);
        } catch (IOException e) {
            return notFound();
        }
    }

    private WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
            new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    // ---- file chooser result ----------------------------------------

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_SAVE_DIR) { saveFolderPicked(res, data); return; }
        if (req == REQ_MODS_DIR) { modsFolderPicked(res, data); return; }
        if (req != REQ_FILE) { super.onActivityResult(req, res, data); return; }
        ValueCallback<Uri[]> cb = pendingChooser;
        pendingChooser = null;
        if (cb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            ClipData clip = data.getClipData();
            if (clip != null) {
                out = new Uri[clip.getItemCount()];
                for (int i = 0; i < out.length; i++) out[i] = clip.getItemAt(i).getUri();
            } else if (data.getData() != null) {
                out = new Uri[]{ data.getData() };
            }
        }
        cb.onReceiveValue(out);
    }

    // ---- save backup folder (Storage Access Framework) ---------------
    // The game keeps saves in the WebView's localStorage, which is lost when
    // the app is uninstalled or its data cleared. android.js sends them here
    // and they are written as one JSON file in a folder the player picked.

    private boolean rotatedThisRun = false;

    private SharedPreferences prefs() { return getSharedPreferences("dff", MODE_PRIVATE); }

    private Uri saveTree() {
        String t = prefs().getString("saveTree", null);
        return t == null ? null : Uri.parse(t);
    }

    private String folderLabel(Uri tree) {
        if (tree == null) return "";
        String id = DocumentsContract.getTreeDocumentId(tree);
        int c = id.indexOf(':');
        String path = c >= 0 ? id.substring(c + 1) : id;
        return path.isEmpty() ? "phone storage" : path;
    }

    private Uri findChild(Uri tree, String name) {
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree,
            DocumentsContract.getTreeDocumentId(tree));
        Cursor c = getContentResolver().query(kids, new String[]{
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME }, null, null, null);
        if (c == null) return null;
        try {
            while (c.moveToNext()) {
                if (name.equals(c.getString(1))) {
                    return DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0));
                }
            }
        } finally { c.close(); }
        return null;
    }

    private String readDoc(Uri doc) throws IOException {
        InputStream in = getContentResolver().openInputStream(doc);
        if (in == null) return "";
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } finally { in.close(); }
    }

    private void writeDoc(Uri tree, String name, String text) throws Exception {
        Uri doc = findChild(tree, name);
        if (doc == null) {
            Uri dir = DocumentsContract.buildDocumentUriUsingTree(tree,
                DocumentsContract.getTreeDocumentId(tree));
            doc = DocumentsContract.createDocument(getContentResolver(), dir, "application/json", name);
            if (doc == null) throw new IOException("could not create " + name);
        }
        OutputStream o = getContentResolver().openOutputStream(doc, "wt");
        if (o == null) throw new IOException("could not open " + name);
        try { o.write(text.getBytes("UTF-8")); } finally { o.close(); }
    }

    private void saveFolderPicked(int res, Intent data) {
        String label = "";
        if (res == RESULT_OK && data != null && data.getData() != null) {
            Uri tree = data.getData();
            try {
                getContentResolver().takePersistableUriPermission(tree,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                prefs().edit().putString("saveTree", tree.toString()).apply();
                rotatedThisRun = false;
                label = folderLabel(tree);
            } catch (Exception e) { label = ""; }
        }
        if (web != null) {
            web.evaluateJavascript("window.__dffSaveFolderPicked&&window.__dffSaveFolderPicked("
                + org.json.JSONObject.quote(label) + ")", null);
        }
    }

    // ---- update 61: mods from a folder on the phone -------------------------
    // The player picks a folder (Android's folder picker); each sub-folder with a manifest.json in it is one mod, as in
    // the desktop app's Mods folder (a manifest.json in the picked folder itself makes it one mod). android.js hands the
    // game a stand-in for the desktop bridge (list / readFile) built on modsList and modsRead below.

    private Uri modsTree() {
        String t = prefs().getString("modsTree", null);
        return t == null ? null : Uri.parse(t);
    }

    /** The children of a folder document: [documentId, name, mimeType] each. */
    private java.util.List<String[]> childrenOf(Uri tree, String docId) {
        java.util.List<String[]> out = new java.util.ArrayList<>();
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId);
        Cursor c = null;
        try {
            c = getContentResolver().query(kids, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                DocumentsContract.Document.COLUMN_MIME_TYPE }, null, null, null);
            if (c == null) return out;
            while (c.moveToNext()) out.add(new String[]{ c.getString(0), c.getString(1), c.getString(2) });
        } catch (Exception e) { /* an unreadable folder lists nothing */ }
        finally { if (c != null) c.close(); }
        return out;
    }

    private String childId(Uri tree, String docId, String name) {
        for (String[] k : childrenOf(tree, docId)) if (name.equals(k[1])) return k[0];
        return null;
    }

    /** One mod folder as the desktop bridge lists it: { id, folder, manifest } or { id, folder, error }. */
    private org.json.JSONObject modEntry(Uri tree, String docId, String name) throws Exception {
        String man = childId(tree, docId, "manifest.json");
        if (man == null) return null;
        org.json.JSONObject o = new org.json.JSONObject();
        o.put("folder", docId);
        try {
            org.json.JSONObject m = new org.json.JSONObject(readDoc(DocumentsContract.buildDocumentUriUsingTree(tree, man)));
            if (!m.has("id")) m.put("id", name);
            o.put("id", m.getString("id"));
            o.put("manifest", m);
        } catch (Exception e) {
            o.put("id", name);
            o.put("error", "manifest.json: " + e.getMessage());
        }
        return o;
    }

    private void modsFolderPicked(int res, Intent data) {
        String label = "";
        if (res == RESULT_OK && data != null && data.getData() != null) {
            Uri tree = data.getData();
            try {
                getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                prefs().edit().putString("modsTree", tree.toString()).apply();
                label = folderLabel(tree);
            } catch (Exception e) { label = ""; }
        }
        if (web != null) {
            web.evaluateJavascript("window.__dffModsFolderPicked&&window.__dffModsFolderPicked("
                + org.json.JSONObject.quote(label) + ")", null);
        }
    }

    class PickModsFolder implements Runnable {
        @Override
        public void run() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            try { startActivityForResult(i, REQ_MODS_DIR); }
            catch (Exception e) { modsFolderPicked(RESULT_CANCELED, null); }
        }
    }

    private final Object backupLock = new Object();
    private String backupNext;
    private boolean backupRunning;

    /** BACKUP-THREAD: writes the newest backup handed over, and any that comes while it writes. */
    class BackupJob implements Runnable {
        private final DffBridge bridge;
        BackupJob(DffBridge b) { bridge = b; }
        @Override
        public void run() {
            while (true) {
                String json;
                synchronized (backupLock) {
                    json = backupNext;
                    backupNext = null;
                    if (json == null) { backupRunning = false; return; }
                }
                runOnUiThread(new BackupSaid(bridge.writeSaves(json)));
            }
        }
    }

    class BackupSaid implements Runnable {
        private final String result;
        BackupSaid(String r) { result = r == null ? "error" : r; }
        @Override
        public void run() {
            if (web != null) web.evaluateJavascript("window.__dffBackupDone&&__dffBackupDone(" + org.json.JSONObject.quote(result) + ")", null);
        }
    }

    class PickFolder implements Runnable {
        @Override
        public void run() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            try { startActivityForResult(i, REQ_SAVE_DIR); }
            catch (Exception e) { saveFolderPicked(RESULT_CANCELED, null); }
        }
    }

    // ---- back button, lifecycle, immersive mode ----------------------

    /** Back acts as Escape inside the game (menus / pause). Leave with Home. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){var t=document.activeElement||document.body;"
            + "var o={key:'Escape',code:'Escape',keyCode:27,which:27,bubbles:true,cancelable:true};"
            + "t.dispatchEvent(new KeyboardEvent('keydown',o));"
            + "setTimeout(function(){t.dispatchEvent(new KeyboardEvent('keyup',o));},90);})();",
            null);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (!freshStart) web.saveState(out);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.resumeTimers();
        if (finderPausedByLifecycle) {
            finderPausedByLifecycle = false;
            lanLook(true);
        }
        hideSystemUi();
    }

    @Override
    protected void onPause() {
        // Fully stop the game loop while the app is in the background,
        // so it does not keep the CPU and GPU busy (and warm) off-screen.
        web.evaluateJavascript("window.__dffPutAway&&__dffPutAway()", null);   // saved before the page is stopped
        if (finder != null) {
            finderPausedByLifecycle = true;
            lanLook(false);
        }
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        // Proactively flush RAM-only caches before Android's OOM-killer terminates the WebView renderer.
        if (web != null && level >= TRIM_MEMORY_RUNNING_LOW) {
            web.clearCache(false);
            web.evaluateJavascript("window.__dffTrimMemory&&window.__dffTrimMemory(" + level + ")", null);
        }
    }

    @Override
    public void onLowMemory() {
        super.onLowMemory();
        if (web != null) {
            web.clearCache(false);
            web.evaluateJavascript("window.__dffTrimMemory&&window.__dffTrimMemory(80)", null);
        }
    }

    @Override
    protected void onDestroy() {
        lanClose();
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @SuppressWarnings("deprecation")
    private void hideSystemUi() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(
                    WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            w.getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    // ---- LAN play ------------------------------------------------------

    private synchronized void lanClose() {
        if (lan != null) { lan.stop(); lan = null; runOnUiThread(new LanPage(null)); }
        if (bridge != null) { bridge.stop(); bridge = null; }
        if (finder != null) { finder.stop(); finder = null; }
        lanEar();
    }

    /** Announcements are heard only while they are wanted: it costs battery. */
    private void lanEar() {
        boolean want = lan != null || finder != null;
        try {
            if (want && wifiEar == null) {
                android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
                if (wm == null) return;
                wifiEar = wm.createMulticastLock("dff-lan");
                wifiEar.setReferenceCounted(false);
                wifiEar.acquire();
            } else if (!want && wifiEar != null) { wifiEar.release(); wifiEar = null; }
        } catch (Exception e) { wifiEar = null; }
    }

    private synchronized String lanOpen(String name, int max) {
        if (lan != null && lan.isOpen() && lan.name().equals(name)) return lan.status();
        lanClose();
        byte[] k = new byte[16];
        new java.security.SecureRandom().nextBytes(k);
        String key = new java.math.BigInteger(1, k).toString(16);
        LanServer s = new LanServer(name, key, LanServer.PORT);
        try { s.start(); } catch (Exception e) {
            return "{\"open\":false,\"error\":\"Port " + LanServer.PORT + " is in use. Stop coop-host.sh in Termux, or restart the phone.\"}";
        }
        lan = s;
        lanEar();
        runOnUiThread(new LanPage("https://" + HOST + "/lan/host.html#port=" + LanServer.PORT + "&k=" + key + "&max=" + max + "&name=" + Uri.encode(name)));
        return s.status();
    }

    private synchronized int lanBridge(String host, int port) {
        if (bridge != null && bridge.host.equals(host) && bridge.hostPort == port) return bridgePort;
        lanClose();
        LanServer.Bridge b = new LanServer.Bridge(host, port);
        try { bridgePort = b.start(LanServer.BRIDGE_PORT); } catch (Exception e) { return 0; }
        bridge = b;
        return bridgePort;
    }
    private int bridgePort;

    private synchronized void lanLook(boolean on) {
        if (on && finder == null) { finder = new LanServer.Finder(); finder.start(); }
        else if (!on && finder != null) { finder.stop(); finder = null; }
        lanEar();
    }

    /** The hidden page put up (its address) or taken down (null). */
    class LanPage implements Runnable {
        private final String url;
        LanPage(String url) { this.url = url; }
        @Override
        public void run() {
            if (lanPage != null) {
                android.view.ViewGroup at = (android.view.ViewGroup) lanPage.getParent();
                if (at != null) at.removeView(lanPage);
                lanPage.destroy();
                lanPage = null;
            }
            if (url == null || web == null) return;
            WebView v = new WebView(MainActivity.this);
            WebSettings s = v.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            v.setWebViewClient(new AssetClient());
            v.setFocusable(false);
            v.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
            addContentView(v, new android.view.ViewGroup.LayoutParams(1, 1));   // on the window, so it is never put to sleep as hidden
            web.bringToFront();
            v.loadUrl(url);
            lanPage = v;
        }
    }

    // Named classes instead of anonymous ones/lambdas: the SDK's d8 8.2.2
    // crashes on this build's anonymous inner classes.

    /** Lets android.js read the battery temperature, to show it and to cool down when hot. */
    class DffBridge {
        @JavascriptInterface
        public float batteryTemp() {
            Intent i = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (i == null) return -1f;
            int t = i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
            return t == Integer.MIN_VALUE ? -1f : t / 10f;
        }

        /** Android's own word on heat: 0 none, 1 light, 2 moderate, 3 severe and up. 0 before Android 10. */
        @JavascriptInterface
        public int thermalStatus() {
            if (Build.VERSION.SDK_INT < 29) return 0;
            try {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                return pm == null ? 0 : pm.getCurrentThermalStatus();
            } catch (RuntimeException e) { return 0; }
        }

        /** Android's forecast of its own throttling in ten seconds: 1 is severe. -1 before Android 11, or not known. */
        @JavascriptInterface
        public float thermalHeadroom() {
            if (Build.VERSION.SDK_INT < 30) return -1f;
            try {
                android.os.PowerManager pm = (android.os.PowerManager) getSystemService(POWER_SERVICE);
                float h = pm == null ? -1f : pm.getThermalHeadroom(10);
                return Float.isNaN(h) ? -1f : h;
            } catch (RuntimeException e) { return -1f; }
        }

        @JavascriptInterface
        public boolean charging() {
            Intent i = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            return i != null && i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
        }

        /** LAN play: this phone's world opened to the Wi-Fi. Answers LanServer.status(). */
        @JavascriptInterface
        public String lanHost(String name, int max) { return lanOpen(name == null || name.isEmpty() ? "Daggerfall world" : name, max); }
        @JavascriptInterface
        public String lanStatus() { LanServer s = lan; return s == null ? "{\"open\":false}" : s.status(); }
        /** The world closed, the way to a friend's let go. */
        @JavascriptInterface
        public void lanStop() { lanClose(); }
        /** The way to a friend's world: the loopback port the game connects to, or 0. */
        @JavascriptInterface
        public int lanJoin(String host, int port) { return host == null || host.isEmpty() ? 0 : lanBridge(host, port); }
        @JavascriptInterface
        public void lanFind(boolean on) { lanLook(on); }
        /** The worlds open on this Wi-Fi, a JSON array of { host, card }. */
        @JavascriptInterface
        public String lanList() { LanServer.Finder f = finder; return f == null ? "[]" : f.list(); }
        /** The card of the world at one address, or "". */
        @JavascriptInterface
        public String lanAsk(String host, int port) { String c = host == null ? null : LanServer.ask(host, port, 2500); return c == null ? "" : c; }
        @JavascriptInterface
        public String phoneName() { return Build.MODEL == null ? "Phone" : Build.MODEL; }

        /** Folder chosen for save backups ("" = none yet, or access was lost). */
        @JavascriptInterface
        public String saveFolder() {
            Uri t = saveTree();
            if (t == null) return "";
            for (android.content.UriPermission p : getContentResolver().getPersistedUriPermissions()) {
                if (p.getUri().equals(t) && p.isWritePermission()) return folderLabel(t);
            }
            return "";
        }

        /** Opens Android's folder picker; the answer comes back in __dffSaveFolderPicked. */
        @JavascriptInterface
        public void pickSaveFolder() { runOnUiThread(new PickFolder()); }

        /** BACKUP-THREAD: the same write on a thread of its own - the page plays on. The answer comes back in __dffBackupDone. */
        @JavascriptInterface
        public String writeSavesLater(String json) {
            if (saveTree() == null) return "no folder";
            synchronized (backupLock) {
                backupNext = json;   // a newer one takes the place of one still waiting
                if (backupRunning) return "started";
                backupRunning = true;
            }
            new Thread(new BackupJob(this), "save-backup").start();
            return "started";
        }

        /** Writes the backup; the file it replaces is kept once per run as ...-previous.json. */
        @JavascriptInterface
        public synchronized String writeSaves(String json) {
            Uri t = saveTree();
            if (t == null) return "no folder";
            try {
                if (!rotatedThisRun) {
                    Uri old = findChild(t, SAVE_FILE);
                    if (old != null) {
                        String prev = readDoc(old);
                        if (SaveFile.whole(prev)) writeDoc(t, SAVE_PREV, prev);   // one cut short never takes the good one's place
                    }
                    rotatedThisRun = true;
                }
                writeDoc(t, SAVE_FILE, json);
                return "ok";
            } catch (Exception e) {
                return "error: " + e.getMessage();
            }
        }

        /** THE CREATION KIT: a mod's file, put in the phone's Downloads. False before Android 10, or when it could not be written. */
        @JavascriptInterface
        public boolean saveText(String name, String text) {
            if (Build.VERSION.SDK_INT < 29 || name == null || text == null) return false;
            try {
                android.content.ContentValues v = new android.content.ContentValues();
                v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[^\\p{L}\\p{N} ._-]", ""));
                v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/json");
                v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, "Download");
                Uri u = getContentResolver().insert(android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return false;
                try (java.io.OutputStream o = getContentResolver().openOutputStream(u)) {
                    if (o == null) return false;
                    o.write(text.getBytes("UTF-8"));
                }
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public void showKeyboard() { runOnUiThread(new Keyboard(true)); }

        @JavascriptInterface
        public void hideKeyboard() { runOnUiThread(new Keyboard(false)); }

        /** Update 61: the picked mods folder's name, or "" when none is picked (or its permission is gone). */
        @JavascriptInterface
        public String modsFolder() {
            Uri t = modsTree();
            if (t == null) return "";
            for (android.content.UriPermission p : getContentResolver().getPersistedUriPermissions()) {
                if (p.getUri().equals(t) && p.isReadPermission()) return folderLabel(t);
            }
            return "";
        }

        /** Opens Android's folder picker for the mods folder; the answer comes back in __dffModsFolderPicked. */
        @JavascriptInterface
        public void pickModsFolder() { runOnUiThread(new PickModsFolder()); }

        /** Every mod in the mods folder, as a JSON array (the desktop bridge's mods.list()). */
        @JavascriptInterface
        public String modsList() {
            org.json.JSONArray out = new org.json.JSONArray();
            Uri t = modsTree();
            if (t == null) return out.toString();
            try {
                String root = DocumentsContract.getTreeDocumentId(t);
                org.json.JSONObject self = modEntry(t, root, "mod");
                if (self != null) { out.put(self); return out.toString(); }
                for (String[] k : childrenOf(t, root)) {
                    if (!DocumentsContract.Document.MIME_TYPE_DIR.equals(k[2])) continue;
                    org.json.JSONObject e = modEntry(t, k[0], k[1]);
                    if (e != null) out.put(e);
                }
            } catch (Exception e) { /* what was listed */ }
            return out.toString();
        }

        /** A mod file's text (the desktop bridge's mods.readFile(folder, path)), or null when it is not there. */
        @JavascriptInterface
        public String modsRead(String folder, String rel) {
            Uri t = modsTree();
            if (t == null || folder == null || rel == null) return null;
            try {
                String id = folder;
                for (String part : rel.replace('\\', '/').split("/")) {
                    if (part.isEmpty() || part.equals(".")) continue;
                    if (part.equals("..")) return null;
                    id = childId(t, id, part);
                    if (id == null) return null;
                }
                return readDoc(DocumentsContract.buildDocumentUriUsingTree(t, id));
            } catch (Exception e) { return null; }
        }

        /** The backup's text - the one before it, where its own writing was cut short - or "" when there is none. */
        @JavascriptInterface
        public String readSaves() {
            Uri t = saveTree();
            if (t == null) return "";
            try {
                Uri doc = findChild(t, SAVE_FILE);
                String s = doc == null ? "" : readDoc(doc);
                if (SaveFile.whole(s)) return s;
                Uri old = findChild(t, SAVE_PREV);
                String prev = old == null ? "" : readDoc(old);
                return SaveFile.whole(prev) ? prev : s;
            } catch (Exception e) { return ""; }
        }
    }

    /** Keeps the keyboard from going full screen in landscape (the game's
     *  console stays visible above it while typing). */
    static class DffWebView extends WebView {
        DffWebView(android.content.Context c) { super(c); }
        @Override
        public InputConnection onCreateInputConnection(EditorInfo out) {
            InputConnection ic = super.onCreateInputConnection(out);
            if (out != null) {
                out.imeOptions |= EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN;
            }
            return ic;
        }
    }

    /** Shows or hides the phone keyboard (used by the game's console). */
    class Keyboard implements Runnable {
        private final boolean show;
        Keyboard(boolean show) { this.show = show; }
        @Override
        public void run() {
            if (web == null) return;
            InputMethodManager imm = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
            if (imm == null) return;
            if (show) {
                web.requestFocus();
                imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
            } else {
                imm.hideSoftInputFromWindow(web.getWindowToken(), 0);
                hideSystemUi();
            }
        }
    }

    static class NoLongClick implements View.OnLongClickListener {
        @Override
        public boolean onLongClick(View v) { return true; }
    }

    class AssetClient extends WebViewClient {
        /** The page's process was ended (memory, a graphics fault): the game opens again at its title instead of the app closing. */
        @Override
        public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
            if (view != web) {
                if (view == lanPage) {
                    android.view.ViewGroup at = (android.view.ViewGroup) view.getParent();
                    if (at != null) at.removeView(view);
                    view.destroy();
                    lanPage = null;
                }
                return true;
            }
            freshStart = true;
            recreate();
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            return serveAsset(u);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception ignored) { }
            return true;
        }
    }

    // The game asks for the player's own ARENA2 data as a .zip
    // (Android WebView cannot hand over a whole folder).
    class Chooser extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb,
                                         FileChooserParams params) {
            if (pendingChooser != null) pendingChooser.onReceiveValue(null);
            pendingChooser = cb;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,
                params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try {
                startActivityForResult(Intent.createChooser(i, "Choose file"), REQ_FILE);
            } catch (Exception e) {
                pendingChooser = null;
                cb.onReceiveValue(null);
                return false;
            }
            return true;
        }
    }
}
