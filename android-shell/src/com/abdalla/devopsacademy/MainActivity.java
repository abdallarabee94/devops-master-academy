package com.abdalla.devopsacademy;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** One screen: the app's own page, served from the APK, plus the few things only Android can do for it. */
public final class MainActivity extends Activity implements Host.Phone {
    private static final int PICK = 1, SAVE = 2, IMAGE = 3, NOTIFY = 4, MAX_FILE = 30 * 1024 * 1024;
    private static Db db; // one per process: the page may be rebuilt while the app lives
    private FrameLayout root;
    WebView web;
    private Site site;
    private int waiting;           // the page's request a file window belongs to
    private String saving;         // the text that waits for a place to be saved
    private View video;            // YouTube's full screen view
    private ValueCallback<Uri[]> image; // the page's own picture field
    private WebView paper;         // kept while Android prints it
    private int asking;            // the page's request for the notification permission
    private WebChromeClient.CustomViewCallback videoDone;
    private Speaker speaker;       // the phone's reading voice, made when it is first asked for

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        byte[] r = new byte[24];
        new SecureRandom().nextBytes(r);
        StringBuilder t = new StringBuilder();
        for (byte b : r) t.append(String.format("%02x", b));
        String token = t.toString();
        if (db == null) db = new Db(getApplicationContext());
        site = new Site(getAssets(), token);
        root = new FrameLayout(this);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT); // the splash shows until the page paints
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false); // the person already pressed play on our button
        s.setSupportMultipleWindows(true);
        s.setTextZoom(Math.min(s.getTextZoom(), 130)); // a larger size would push buttons off small screens
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Host(token, db, this), "DmaHost");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        String at = state == null ? null : state.getString("at");
        String path = state == null ? path(getIntent()) : null;
        web.loadUrl(path != null ? Site.HOME + path.substring(1) : at != null && Site.ours(Uri.parse(at)) ? at : Site.HOME);
    }

    /** The screen a reminder asks for. Any app can start this one, so only plain paths of ours are taken. */
    private static String path(Intent i) {
        String p = i == null ? null : i.getStringExtra("path");
        return p != null && p.length() < 80 && p.matches("/[a-z0-9/-]*") ? p : null;
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String p = path(i);
        if (p != null) web.evaluateJavascript("window.__dma && window.__dma.go(" + JSONObject.quote(p) + ")", null);
    }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { return site.get(q.getUrl()); }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            if (!q.isForMainFrame() || Site.ours(q.getUrl())) return false;
            try { open(q.getUrl().toString()); } catch (RuntimeException e) { /* nothing on the phone opens it */ }
            return true;
        }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    }

    private final class Chrome extends WebChromeClient {
        /** A link that asks for a new window, such as "Watch on YouTube" in the player. */
        @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean tapped, Message m) {
            if (!tapped) return false;
            final WebView w = new WebView(MainActivity.this);
            w.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest q) {
                    try { open(q.getUrl().toString()); } catch (RuntimeException e) { /* nothing opens it */ }
                    x.post(new Runnable() { @Override public void run() { w.destroy(); } });
                    return true;
                }
            });
            ((WebView.WebViewTransport) m.obj).setWebView(w);
            m.sendToTarget();
            return true;
        }
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
            if (image != null) image.onReceiveValue(null);
            image = done;
            try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(kind(p)), IMAGE); }
            catch (ActivityNotFoundException e) { image = null; return false; }
            return true;
        }
        /** Pictures where the page asks for pictures, any file where it doesn't. */
        private String kind(FileChooserParams p) {
            String[] a = p == null ? null : p.getAcceptTypes();
            return a != null && a.length > 0 && a[0] != null && a[0].startsWith("image/") ? "image/*" : "*/*";
        }
        @Override public void onShowCustomView(View v, CustomViewCallback c) {
            if (video != null) { c.onCustomViewHidden(); return; }
            video = v; videoDone = c;
            v.setBackgroundColor(Color.BLACK);
            root.addView(v, new FrameLayout.LayoutParams(-1, -1));
            web.setVisibility(View.INVISIBLE);
            bars(false);
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        }
        @Override public void onHideCustomView() { closeVideo(); }
    }

    private void closeVideo() {
        if (video == null) return;
        root.removeView(video);
        video = null;
        web.setVisibility(View.VISIBLE);
        bars(true);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        videoDone.onCustomViewHidden();
        videoDone = null;
    }

    @SuppressWarnings("deprecation") private void bars(boolean show) {
        View d = getWindow().getDecorView();
        int hide = View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
        d.setSystemUiVisibility(show ? d.getSystemUiVisibility() & ~hide : d.getSystemUiVisibility() | hide);
        if (show) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override @SuppressWarnings("deprecation") public void onBackPressed() {
        if (video != null) { closeVideo(); return; }
        web.evaluateJavascript("!!(window.__dma && window.__dma.back())", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) { if (!"true".equals(handled)) moveTaskToBack(true); }
        });
    }

    /** Sends the answer to a call that had to wait for the person. */
    private void reply(final int id, Object value, String error) {
        final String js = "window.__dma && window.__dma.reply(" + id + "," + (value == null ? "null" : value instanceof String ? JSONObject.quote((String) value) : value)
            + "," + (error == null ? "null" : JSONObject.quote(error)) + ")";
        runOnUiThread(new Runnable() { @Override public void run() { web.evaluateJavascript(js.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"), null); } });
    }

    // ---- what the page can ask for. These calls arrive on the WebView's own thread.
    @Override public void copy(String text) { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("DevOps Academy", text)); }

    @Override public void open(String url) {
        Uri u = Uri.parse(url);
        if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) throw new IllegalArgumentException("not a web link");
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { throw new IllegalStateException("no browser"); }
    }

    @Override public void theme(final String colour, final boolean dark) {
        final int c = Color.parseColor(colour);
        runOnUiThread(new Runnable() { @Override @SuppressWarnings("deprecation") public void run() {
            Window w = getWindow();
            w.setStatusBarColor(c);
            w.setNavigationBarColor(c);
            View d = w.getDecorView();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(dark ? d.getSystemUiVisibility() & ~light : d.getSystemUiVisibility() | light);
            root.setBackgroundColor(c);
        } });
    }

    /** Puts one file where the other app can read it, and removes the one before. */
    private File lend(String name, byte[] data) throws IOException {
        File dir = ShareProvider.dir(this);
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        dir.mkdirs();
        File f = new File(dir, new File(name).getName());
        OutputStream o = new FileOutputStream(f);
        try { o.write(data); } finally { o.close(); }
        return f;
    }
    /** Opens a file the learner attached, or offers to send it when no app here can show it. */
    @Override public void view(String name, String mime, String base64) throws IOException {
        Uri u = ShareProvider.uri(lend(name, Base64.decode(base64, Base64.DEFAULT)));
        try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
        catch (ActivityNotFoundException e) { send(u, name, mime); }
    }
    @Override public void share(String name, String mime, String text) throws IOException {
        File f = lend(name, text.getBytes(StandardCharsets.UTF_8));
        send(ShareProvider.uri(f), f.getName(), mime);
    }
    private void send(Uri u, String name, String mime) {
        Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(name, u));
        startActivity(Intent.createChooser(i, name));
    }

    @Override public void save(final int id, final String name, final String mime, final String text) {
        runOnUiThread(new Runnable() { @Override public void run() {
            cancelWaiting();
            waiting = id; saving = text;
            window(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), SAVE);
        } });
    }
    @Override public void pick(final int id) {
        runOnUiThread(new Runnable() { @Override public void run() {
            cancelWaiting();
            waiting = id;
            window(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK);
        } });
    }
    private void cancelWaiting() { if (waiting != 0) { reply(waiting, null, null); waiting = 0; saving = null; } }
    private void window(Intent i, int code) {
        try { startActivityForResult(i, code); } catch (ActivityNotFoundException e) { int id = waiting; waiting = 0; saving = null; reply(id, null, "no-file-app"); }
    }

    @Override protected void onActivityResult(final int code, int result, Intent data) {
        if (code == IMAGE) {
            if (image != null) image.onReceiveValue(result == RESULT_OK && data != null && data.getData() != null ? new Uri[] { data.getData() } : null);
            image = null;
            return;
        }
        final int id = waiting;
        final String text = saving;
        waiting = 0; saving = null;
        if (id == 0) return; // the page was rebuilt meanwhile; there is no one to answer
        final Uri u = result == RESULT_OK && data != null ? data.getData() : null;
        if (u == null) { reply(id, code == SAVE ? (Object) false : null, null); return; }
        new Thread(new Runnable() { @Override public void run() {
            try {
                if (code == SAVE) {
                    OutputStream o = getContentResolver().openOutputStream(u, "wt");
                    if (o == null) throw new IOException("no file");
                    try { o.write(text.getBytes(StandardCharsets.UTF_8)); } finally { o.close(); }
                    reply(id, true, null);
                } else {
                    InputStream in = getContentResolver().openInputStream(u);
                    if (in == null) throw new IOException("no file");
                    reply(id, new String(Site.read(in, MAX_FILE), StandardCharsets.UTF_8), null);
                }
            } catch (Exception e) { reply(id, null, String.valueOf(e.getMessage())); }
        } }).start();
    }

    @Override public void confirm(final int id, final String title, final String body, final String yes, final String no) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (isFinishing()) { reply(id, false, null); return; }
            new AlertDialog.Builder(MainActivity.this).setTitle(title).setMessage(body)
                .setPositiveButton(yes, new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { reply(id, true, null); } })
                .setNegativeButton(no, new DialogInterface.OnClickListener() { @Override public void onClick(DialogInterface d, int w) { reply(id, false, null); } })
                .setOnCancelListener(new DialogInterface.OnCancelListener() { @Override public void onCancel(DialogInterface d) { reply(id, false, null); } })
                .show();
        } });
    }

    /** Opens Android's print screen, where "Save as PDF" is one of the printers. */
    @Override public void print(final String title, final String html) {
        runOnUiThread(new Runnable() { @Override public void run() {
            paper = new WebView(MainActivity.this);
            paper.setWebViewClient(new WebViewClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) { return site.get(q.getUrl()); }
                @Override public void onPageFinished(WebView v, String u) {
                    if (paper == null) return;
                    ((PrintManager) getSystemService(PRINT_SERVICE)).print(title, v.createPrintDocumentAdapter(title), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                }
            });
            paper.loadDataWithBaseURL(Site.HOME, html, "text/html", "UTF-8", null);
        } });
    }

    @Override public void remind(JSONArray list) throws JSONException { Reminders.set(getApplicationContext(), list); }
    @Override public boolean notifyAllowed() { return Reminders.allowed(this); }
    /** Answers true when notifications may be shown, asking for the permission on Android 13 and newer. */
    @Override public void askNotify(final int id) {
        runOnUiThread(new Runnable() { @Override public void run() {
            if (notifyAllowed() || Build.VERSION.SDK_INT < 33) { reply(id, notifyAllowed(), null); return; }
            if (asking != 0) reply(asking, false, null);
            asking = id;
            requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, NOTIFY);
        } });
    }
    @Override public void onRequestPermissionsResult(int code, String[] names, int[] given) {
        if (code != NOTIFY || asking == 0) return;
        int id = asking;
        asking = 0;
        reply(id, notifyAllowed(), null);
    }

    // ---- reading a lesson aloud
    private synchronized Speaker speaker() {
        if (speaker == null) speaker = new Speaker(getApplicationContext(), new Speaker.Answer() { @Override public void answer(int id, Object v, String e) { reply(id, v, e); } });
        return speaker;
    }
    @Override public void voice(int id) { speaker().voice(id); }
    @Override public void speak(int id, String text, float rate) { speaker().speak(id, text, rate); }
    @Override public synchronized void hush() { if (speaker != null) speaker.hush(); }

    // ---- the app's life
    @Override protected void onStop() { super.onStop(); hush(); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putString("at", web.getUrl()); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { synchronized (this) { if (speaker != null) speaker.close(); speaker = null; } closeVideo(); root.removeAllViews(); web.destroy(); super.onDestroy(); }
}
