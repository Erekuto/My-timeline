package id.lifetimeline.app;

import android.app.Application;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;

import java.io.PrintWriter;
import java.io.StringWriter;

/**
 * Menangkap error fatal tak terduga dan menyimpannya, agar saat dibuka lagi pengguna melihat
 * laporan yang bisa disalin, bukan aplikasi yang tertutup tanpa penjelasan.
 */
public class App extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                saveCrash(this, "Thread " + t.getName(), e);
            } catch (Throwable ignored) {
            }
            if (prev != null) prev.uncaughtException(t, e);
        });
    }

    public static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("lta", Context.MODE_PRIVATE);
    }

    public static String version(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }

    public static void saveCrash(Context c, String where, Throwable e) {
        StringWriter sw = new StringWriter();
        e.printStackTrace(new PrintWriter(sw));
        String info = "Life Timeline " + version(c) + "\n"
                + "Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n"
                + "Perangkat: " + Build.MANUFACTURER + " " + Build.MODEL + "\n"
                + "Lokasi error: " + where + "\n\n" + sw;
        if (info.length() > 12000) info = info.substring(0, 12000);
        prefs(c).edit().putString("crash", info).commit();
    }
}
