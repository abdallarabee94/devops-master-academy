package com.abdalla.devopsacademy;

import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The calls the app's own page may make. See src/native/host.web.ts for the other side. */
final class Host {
    interface Phone {
        void copy(String text);
        void open(String url);
        void theme(String colour, boolean dark);
        void share(String name, String mime, String text) throws Exception;
        void save(int id, String name, String mime, String text);
        void pick(int id);
        void confirm(int id, String title, String body, String yes, String no);
        void print(String title, String html);
        void remind(JSONArray list) throws Exception;
        boolean notifyAllowed();
        void askNotify(int id);
        void view(String name, String mime, String base64) throws Exception;
        void voice(int id);
        void speak(int id, String text, float rate);
        void hush();
    }
    private final String token;
    private final Db db;
    private final Phone phone;

    Host(String token, Db db, Phone phone) { this.token = token; this.db = db; this.phone = phone; }

    @JavascriptInterface public String call(String key, String method, String args) {
        JSONObject out = new JSONObject();
        try {
            if (!token.equals(key)) throw new SecurityException("not allowed");
            Object v = run(method, new JSONArray(args));
            out.put("v", v == null ? JSONObject.NULL : v);
        } catch (Throwable e) {
            try { out.put("e", e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage()); } catch (JSONException never) { return "{\"e\":\"error\"}"; }
        }
        return out.toString();
    }

    private Object run(String m, JSONArray a) throws Exception {
        switch (m) {
            case "exec": db.exec(a.getString(0)); return null;
            case "run": return db.run(a.getString(0), a.getJSONArray(1));
            case "all": return db.all(a.getString(0), a.getJSONArray(1));
            case "copy": phone.copy(a.getString(0)); return null;
            case "open": phone.open(a.getString(0)); return null;
            case "theme": phone.theme(a.getString(0), a.getBoolean(1)); return null;
            case "share": phone.share(a.getString(0), a.getString(1), a.getString(2)); return null;
            case "save": phone.save(a.getInt(0), a.getString(1), a.getString(2), a.getString(3)); return null;
            case "pick": phone.pick(a.getInt(0)); return null;
            case "confirm": phone.confirm(a.getInt(0), a.getString(1), a.getString(2), a.getString(3), a.getString(4)); return null;
            case "print": phone.print(a.getString(0), a.getString(1)); return null;
            case "remind": phone.remind(a.getJSONArray(0)); return null;
            case "notifyAllowed": return phone.notifyAllowed();
            case "askNotify": phone.askNotify(a.getInt(0)); return null;
            case "view": phone.view(a.getString(0), a.getString(1), a.getString(2)); return null;
            case "voice": phone.voice(a.getInt(0)); return null;
            case "speak": phone.speak(a.getInt(0), a.getString(1), (float) a.getDouble(2)); return null;
            case "hush": phone.hush(); return null;
            default: throw new IllegalArgumentException("unknown call " + m);
        }
    }
}
