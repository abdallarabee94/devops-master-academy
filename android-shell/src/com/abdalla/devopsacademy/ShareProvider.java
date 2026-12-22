package com.abdalla.devopsacademy;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.Locale;

/** Lets the app the person picks in the share sheet read that one file, and nothing else. */
public final class ShareProvider extends ContentProvider {
    static File dir(Context c) { return new File(c.getCacheDir(), "share"); }
    static Uri uri(File f) { return new Uri.Builder().scheme("content").authority("com.abdalla.devopsacademy.share").appendPath(f.getName()).build(); }

    private File file(Uri u) throws FileNotFoundException {
        String name = u.getLastPathSegment();
        if (name == null || u.getPathSegments().size() != 1 || name.contains("/") || name.startsWith(".")) throw new FileNotFoundException();
        File f = new File(dir(getContext()), name);
        if (!f.isFile()) throw new FileNotFoundException();
        return f;
    }
    @Override public boolean onCreate() { return true; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!"r".equals(mode)) throw new FileNotFoundException("read only");
        return ParcelFileDescriptor.open(file(u), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] cols, String s, String[] a, String o) {
        if (cols == null) cols = new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor c = new MatrixCursor(cols);
        try {
            File f = file(u);
            MatrixCursor.RowBuilder r = c.newRow();
            for (String col : cols) r.add(OpenableColumns.DISPLAY_NAME.equals(col) ? f.getName() : OpenableColumns.SIZE.equals(col) ? (Object) f.length() : null);
        } catch (FileNotFoundException e) { /* an empty answer */ }
        return c;
    }
    @Override public String getType(Uri u) { return mime(String.valueOf(u.getLastPathSegment())); }
    @Override public Uri insert(Uri u, ContentValues v) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri u, String s, String[] a) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { throw new UnsupportedOperationException(); }

    static String mime(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        if (n.endsWith(".html")) return "text/html";
        if (n.endsWith(".js")) return "text/javascript";
        if (n.endsWith(".css")) return "text/css";
        if (n.endsWith(".json")) return "application/json";
        if (n.endsWith(".ttf")) return "font/ttf";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".ico")) return "image/x-icon";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".md") || n.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }
}
