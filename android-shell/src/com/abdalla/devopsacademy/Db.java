package com.abdalla.devopsacademy;

import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteCursor;
import android.database.sqlite.SQLiteCursorDriver;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteProgram;
import android.database.sqlite.SQLiteQuery;
import android.database.sqlite.SQLiteStatement;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The learner's data. The file sits where expo-sqlite keeps it, so a later native build with the same key finds it. */
final class Db {
    private final SQLiteDatabase db;

    Db(Context c) {
        File dir = new File(c.getFilesDir(), "SQLite");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IllegalStateException("no folder for the data");
        db = SQLiteDatabase.openOrCreateDatabase(new File(dir, "academy.db").getPath(), null, new android.database.DatabaseErrorHandler() {
            // Android's own handler deletes a damaged file. Keep it: it may still be saved.
            @Override public void onCorruption(SQLiteDatabase d) { }
        });
    }

    void exec(String sql) { db.execSQL(sql); }

    long run(String sql, JSONArray params) throws JSONException {
        SQLiteStatement s = db.compileStatement(sql);
        try { bind(s, params); return s.executeUpdateDelete(); } finally { s.close(); }
    }

    JSONArray all(String sql, final JSONArray params) throws JSONException {
        Cursor c = db.rawQueryWithFactory(new SQLiteDatabase.CursorFactory() {
            @Override public Cursor newCursor(SQLiteDatabase d, SQLiteCursorDriver driver, String table, SQLiteQuery q) {
                try { bind(q, params); } catch (JSONException e) { throw new IllegalArgumentException(e); }
                return new SQLiteCursor(driver, table, q);
            }
        }, sql, null, null);
        try {
            JSONArray rows = new JSONArray();
            String[] names = c.getColumnNames();
            while (c.moveToNext()) {
                JSONObject row = new JSONObject();
                for (int i = 0; i < names.length; i++) {
                    switch (c.getType(i)) {
                        case Cursor.FIELD_TYPE_NULL: row.put(names[i], JSONObject.NULL); break;
                        case Cursor.FIELD_TYPE_INTEGER: row.put(names[i], c.getLong(i)); break;
                        case Cursor.FIELD_TYPE_FLOAT: row.put(names[i], c.getDouble(i)); break;
                        default: row.put(names[i], c.getString(i));
                    }
                }
                rows.put(row);
            }
            return rows;
        } finally { c.close(); }
    }

    private static void bind(SQLiteProgram p, JSONArray v) throws JSONException {
        for (int i = 0; i < v.length(); i++) {
            Object x = v.get(i);
            if (x == JSONObject.NULL) p.bindNull(i + 1);
            else if (x instanceof Integer || x instanceof Long) p.bindLong(i + 1, ((Number) x).longValue());
            else if (x instanceof Number) p.bindDouble(i + 1, ((Number) x).doubleValue());
            else if (x instanceof String) p.bindString(i + 1, (String) x);
            else throw new IllegalArgumentException("can't store " + x.getClass().getSimpleName());
        }
    }
}
