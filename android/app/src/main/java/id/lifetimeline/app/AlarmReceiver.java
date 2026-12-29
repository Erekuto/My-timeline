package id.lifetimeline.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Dipanggil AlarmManager: pengingat harian atau timer fokus selesai. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        try {
            int kind = intent.getIntExtra(Reminders.EXTRA_KIND, Reminders.KIND_REM);
            if (kind == Reminders.KIND_TIMER) Reminders.timerFire(c);
            else Reminders.fire(c, intent.getLongExtra(Reminders.EXTRA_AT, 0L));
        } catch (Throwable t) {
            android.util.Log.w("LTA", "alarm", t);
            try { Reminders.schedule(c); } catch (Throwable ignored) { }
        }
    }
}
