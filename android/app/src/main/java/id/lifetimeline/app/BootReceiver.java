package id.lifetimeline.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Menjadwalkan ulang pengingat setelah HP dinyalakan ulang, aplikasi diperbarui, atau jam berubah. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        try {
            Reminders.schedule(c);
        } catch (Throwable t) {
            android.util.Log.w("LTA", "boot", t);
        }
    }
}
