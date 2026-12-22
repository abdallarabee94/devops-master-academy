package com.abdalla.devopsacademy;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Answers every request to the app's own address from the files inside the APK, so the app needs no internet. */
final class Site {
    static final String HOST = "com.abdalla.devopsacademy";
    static final String HOME = "https://" + HOST + "/";
    private static final String POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com; "
        + "font-src 'self' data:; connect-src 'self'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'none'";
    private final AssetManager assets;
    private final String token;

    Site(AssetManager assets, String token) { this.assets = assets; this.token = token; }

    static boolean ours(Uri u) { return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPort() == -1; }

    /** null when the address is not ours: the WebView then goes to the internet. */
    WebResourceResponse get(Uri u) {
        if (!ours(u)) return null;
        String path = u.getPath() == null ? "" : u.getPath().replaceFirst("^/+", "");
        try {
            if (!path.isEmpty() && !path.equals("index.html") && !path.contains("..")) {
                try { return answer(200, "OK", ShareProvider.mime(path), assets.open("www/" + path), "max-age=31536000"); } catch (IOException missing) { /* a screen, not a file */ }
                if (path.substring(path.lastIndexOf('/') + 1).contains(".")) return answer(404, "Not Found", "text/plain", new ByteArrayInputStream(new byte[0]), "no-store");
            }
            String html = new String(read(assets.open("www/index.html"), Integer.MAX_VALUE), StandardCharsets.UTF_8)
                .replaceFirst("<head>", "<head><meta name=\"dma-token\" content=\"" + token + "\">");
            return answer(200, "OK", "text/html", new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)), "no-store");
        } catch (IOException e) {
            return answer(500, "Error", "text/plain", new ByteArrayInputStream(new byte[0]), "no-store");
        }
    }

    private static WebResourceResponse answer(int code, String reason, String mime, InputStream body, String cache) {
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", cache);
        h.put("X-Content-Type-Options", "nosniff");
        if (mime.equals("text/html")) { h.put("Content-Security-Policy", POLICY); h.put("Referrer-Policy", "strict-origin-when-cross-origin"); }
        return new WebResourceResponse(mime, mime.startsWith("text/") || mime.equals("application/json") ? "utf-8" : null, code, reason, h, body);
    }

    static byte[] read(InputStream in, int max) throws IOException {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) {
                if (out.size() + n > max) throw new IOException("too-big");
                out.write(b, 0, n);
            }
            return out.toByteArray();
        } finally { in.close(); }
    }
}
