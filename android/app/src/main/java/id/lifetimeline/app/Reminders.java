package id.lifetimeline.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Pengingat habit, pagi & malam, serta timer fokus.
 * Daftar pengingat dikirim dari aplikasi web (JSON) lalu dijadwalkan dengan AlarmManager,
 * sehingga tetap muncul walau aplikasi ditutup. Hanya satu alarm (yang paling dekat) yang dipasang;
 * setelah berbunyi, alarm berikutnya dijadwalkan ulang.
 */
public final class Reminders {
    private Reminders() { }

    static final String CH_REM = "lta_rem";
    static final String CH_TIMER = "lta_timer";
    static final String EXTRA_KIND = "kind";
    static final String EXTRA_AT = "at";
    static final int KIND_REM = 1;
    static final int KIND_TIMER = 2;
    private static final int RC_REM = 100;
    private static final int RC_TIMER = 101;
    private static final int NID_TIMER = 7001;
    private static final int NID_GENERIC = 7002;

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel a = new NotificationChannel(CH_REM, "Pengingat harian", NotificationManager.IMPORTANCE_DEFAULT);
        a.setDescription("Pengingat habit, pagi, dan cek malam");
        nm.createNotificationChannel(a);
        NotificationChannel b = new NotificationChannel(CH_TIMER, "Timer fokus", NotificationManager.IMPORTANCE_HIGH);
        b.setDescription("Pemberitahuan saat sesi fokus atau istirahat selesai");
        b.enableVibration(true);
        nm.createNotificationChannel(b);
    }

    static boolean canNotify(Context c) {
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm == null || nm.areNotificationsEnabled();
    }

    static void save(Context c, String json) {
        try {
            new JSONArray(json); // validasi
            App.prefs(c).edit().putString("reminders", json).apply();
        } catch (Exception ignored) {
        }
        schedule(c);
    }

    private static JSONArray list(Context c) {
        try {
            return new JSONArray(App.prefs(c).getString("reminders", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** Hari 0=Minggu … 6=Sabtu (sama seperti JavaScript). Kosong = setiap hari. */
    private static boolean dayOk(JSONObject r, Calendar cal) {
        JSONArray d = r.optJSONArray("days");
        if (d == null || d.length() == 0) return true;
        int js = cal.get(Calendar.DAY_OF_WEEK) - 1;
        for (int i = 0; i < d.length(); i++) if (d.optInt(i, -1) == js) return true;
        return false;
    }

    private static int[] hm(JSONObject r) {
        String t = r.optString("time", "");
        if (!t.matches("\\d{2}:\\d{2}")) return null;
        int h = Integer.parseInt(t.substring(0, 2)), m = Integer.parseInt(t.substring(3));
        if (h > 23 || m > 59) return null;
        return new int[]{h, m};
    }

    /** Waktu berikutnya (>= from) untuk satu pengingat, atau -1. */
    private static long nextOf(JSONObject r, long from) {
        int[] t = hm(r);
        if (t == null) return -1;
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(from);
        cal.set(Calendar.HOUR_OF_DAY, t[0]);
        cal.set(Calendar.MINUTE, t[1]);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        for (int i = 0; i < 8; i++) {
            if (cal.getTimeInMillis() >= from && dayOk(r, cal)) return cal.getTimeInMillis();
            cal.add(Calendar.DAY_OF_MONTH, 1);
            cal.set(Calendar.HOUR_OF_DAY, t[0]);
            cal.set(Calendar.MINUTE, t[1]);
        }
        return -1;
    }

    static void schedule(Context c) {
        JSONArray l = list(c);
        long now = System.currentTimeMillis(), best = Long.MAX_VALUE;
        for (int i = 0; i < l.length(); i++) {
            JSONObject r = l.optJSONObject(i);
            if (r == null) continue;
            long n = nextOf(r, now + 1000);
            if (n > 0 && n < best) best = n;
        }
        PendingIntent pi = pending(c, KIND_REM, RC_REM, best == Long.MAX_VALUE ? 0 : best);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        am.cancel(pi);
        if (best != Long.MAX_VALUE) setAlarm(c, am, best, pi);
    }

    private static PendingIntent pending(Context c, int kind, int rc, long at) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.putExtra(EXTRA_KIND, kind);
        i.putExtra(EXTRA_AT, at);
        return PendingIntent.getBroadcast(c, rc, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void setAlarm(Context c, AlarmManager am, long at, PendingIntent pi) {
        try {
            boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }

    /** Dipanggil AlarmReceiver: tampilkan semua pengingat yang jatuh pada menit tersebut. */
    static void fire(Context c, long at) {
        long now = System.currentTimeMillis();
        if (at > 0 && Math.abs(now - at) < 15 * 60000L) {
            Calendar cal = Calendar.getInstance();
            cal.setTimeInMillis(at);
            String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(at));
            JSONArray l = list(c);
            for (int i = 0; i < l.length(); i++) {
                JSONObject r = l.optJSONObject(i);
                if (r == null) continue;
                int[] t = hm(r);
                if (t == null || t[0] != cal.get(Calendar.HOUR_OF_DAY) || t[1] != cal.get(Calendar.MINUTE) || !dayOk(r, cal)) continue;
                if (today.equals(r.optString("skip", ""))) continue; // habit sudah dicentang hari ini
                String id = r.optString("id", "r" + i);
                show(c, CH_REM, id.hashCode() & 0x7fffffff, r.optString("title", "Life Timeline"),
                        r.optString("body", ""), r.optString("hash", "today"));
            }
        }
        schedule(c);
    }

    static void timer(Context c, long endAt, String text) {
        App.prefs(c).edit().putString("timerText", text).apply();
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        PendingIntent pi = pending(c, KIND_TIMER, RC_TIMER, endAt);
        am.cancel(pi);
        if (endAt > System.currentTimeMillis()) setAlarm(c, am, endAt, pi);
    }

    static void timerCancel(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am != null) am.cancel(pending(c, KIND_TIMER, RC_TIMER, 0));
    }

    static void timerFire(Context c) {
        show(c, CH_TIMER, NID_TIMER, "Timer fokus", App.prefs(c).getString("timerText", "Waktu habis"), "focus");
    }

    static void now(Context c, String title, String body) {
        show(c, CH_REM, NID_GENERIC + (title.hashCode() & 0xfff), title, body, "today");
    }

    static void show(Context c, String channel, int id, String title, String body, String hash) {
        if (!canNotify(c)) return;
        ensureChannels(c);
        Intent open = new Intent(c, MainActivity.class);
        open.putExtra(MainActivity.EXTRA_HASH, hash);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, channel)
                .setSmallIcon(R.drawable.ic_notif)
                .setColor(0xFF7C8CFF)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        try {
            if (nm != null) nm.notify(id, n);
        } catch (SecurityException ignored) {
        }
    }
}
