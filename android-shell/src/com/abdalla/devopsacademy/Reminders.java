package com.abdalla.devopsacademy;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Study reminders. The page works out the coming ones ({at, title, body, path, id}) and hands over the list;
 * this keeps it and shows each one on time, also after a restart of the phone or an update of the app.
 */
public final class Reminders extends BroadcastReceiver {
    static final String CHANNEL = "study", FIRE = "com.abdalla.devopsacademy.REMIND";
    /** A reminder the phone slept through is still shown, unless it is older than this. */
    static final long LATE = 3 * 3600_000L;

    private static SharedPreferences store(Context c) { return c.getSharedPreferences("reminders", Context.MODE_PRIVATE); }

    /** Replaces everything planned. An empty list turns reminders off. */
    static void set(Context c, JSONArray list) throws JSONException {
        for (int i = 0; i < list.length(); i++) { JSONObject r = list.getJSONObject(i); r.getLong("at"); r.getString("title"); r.getString("body"); r.getInt("id"); }
        store(c).edit().putString("list", list.toString()).apply();
        next(c, System.currentTimeMillis());
    }
    static JSONArray list(Context c) {
        try { return new JSONArray(store(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    private static PendingIntent alarm(Context c) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, Reminders.class).setAction(FIRE), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    /** Shows what is due, forgets what is past, and sets one alarm for the nearest one left. */
    static void next(Context c, long now) {
        JSONArray all = list(c), left = new JSONArray();
        long first = Long.MAX_VALUE;
        for (int i = 0; i < all.length(); i++) {
            JSONObject r = all.optJSONObject(i);
            if (r == null) continue;
            long at = r.optLong("at");
            if (at > now) { left.put(r); first = Math.min(first, at); } else if (now - at <= LATE) show(c, r);
        }
        store(c).edit().putString("list", left.toString()).apply();
        AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        // Inexact on purpose: it needs no special permission, and a study reminder may be a few minutes late.
        if (first == Long.MAX_VALUE) m.cancel(alarm(c)); else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, first, alarm(c));
    }
    static boolean allowed(Context c) { return ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled(); }

    private static void show(Context c, JSONObject r) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        m.createNotificationChannel(new NotificationChannel(CHANNEL, "تذكيرات المذاكرة", NotificationManager.IMPORTANCE_DEFAULT));
        int id = r.optInt("id");
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("path", r.optString("path", "/"));
        m.notify(id, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_note).setColor(0xFF0B7A75)
            .setContentTitle(r.optString("title")).setContentText(r.optString("body")).setStyle(new Notification.BigTextStyle().bigText(r.optString("body")))
            .setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
    }

    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (FIRE.equals(a) || Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) next(c, System.currentTimeMillis());
    }
}
