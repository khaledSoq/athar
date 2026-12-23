package io.github.khaledsoq.athar;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The approximate place, once, when the page asks for it, the compass heading while the qibla screen is open, and the
 * notification channels, whose sound the Capacitor plugin cannot turn off.
 * Uses Android itself, not Google services. Never runs in the background.
 */
@CapacitorPlugin(name = "AtharDevice", permissions = { @Permission(alias = "place", strings = { Manifest.permission.ACCESS_COARSE_LOCATION }) })
public class DevicePlugin extends Plugin implements SensorEventListener {

    private SensorManager sensors;
    private int accuracy = -1;
    private long last = 0;

    /** Makes the given channels and removes the ones this app no longer uses. See channelsFor in src/lib/reminders.ts. */
    @PluginMethod
    public void channels(PluginCall call) {
        NotificationManager nm = getContext().getSystemService(NotificationManager.class);
        JSArray list = call.getArray("list");
        Set<String> keep = new HashSet<>();
        AudioAttributes how = new AudioAttributes.Builder().setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).setUsage(AudioAttributes.USAGE_NOTIFICATION).build();
        try {
            for (int i = 0; i < list.length(); i++) {
                JSONObject x = list.getJSONObject(i);
                NotificationChannel c = new NotificationChannel(x.getString("id"), x.getString("name"), x.getBoolean("high") ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
                String sound = x.getString("sound");
                if (sound.equals("none")) c.setSound(null, null);
                else if (sound.equals("file")) c.setSound(Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + getContext().getPackageName() + "/raw/" + x.getString("file")), how);
                else c.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), how);
                c.enableVibration(x.getBoolean("vibrate"));
                nm.createNotificationChannel(c);
                keep.add(c.getId());
            }
        } catch (JSONException e) { call.reject("bad list", e); return; }
        for (NotificationChannel c : nm.getNotificationChannels())
            if ((c.getId().startsWith("prayer") || c.getId().startsWith("adhkar")) && !keep.contains(c.getId())) nm.deleteNotificationChannel(c.getId());
        call.resolve();
    }

    /** ask: false never shows the permission question. */
    @PluginMethod
    public void locate(PluginCall call) {
        if (getPermissionState("place") == PermissionState.GRANTED) find(call);
        else if (call.getBoolean("ask", false)) requestPermissionForAlias("place", call, "afterAsk");
        else call.reject("denied", "denied");
    }

    @PermissionCallback
    private void afterAsk(PluginCall call) {
        if (getPermissionState("place") == PermissionState.GRANTED) find(call);
        else call.reject("denied", "denied");
    }

    @SuppressWarnings("MissingPermission")
    private void find(PluginCall call) {
        LocationManager lm = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
        if (lm == null || !LocationManagerCompat.isLocationEnabled(lm)) { call.reject("off", "off"); return; }
        boolean modern = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        List<String> on = lm.getProviders(true);
        // Before Android 12 an approximate permission covers the network provider only. GPS comes last: it is slower,
        // but it is the one that works outdoors with no internet.
        List<String> tries = new ArrayList<>();
        for (String p : new String[] { LocationManager.FUSED_PROVIDER, LocationManager.NETWORK_PROVIDER, LocationManager.GPS_PROVIDER })
            if (on.contains(p) && (modern || p.equals(LocationManager.NETWORK_PROVIDER))) tries.add(p);
        if (tries.isEmpty()) { call.reject("off", "off"); return; }
        next(call, lm, tries, 0);
    }

    @SuppressWarnings("MissingPermission")
    private void next(PluginCall call, LocationManager lm, List<String> tries, int i) {
        if (i == tries.size()) { answer(call, recent(lm, tries)); return; }
        CancellationSignal stop = new CancellationSignal();
        Handler handler = new Handler(Looper.getMainLooper());
        boolean[] done = { false };
        Runnable giveUp = () -> { if (!done[0]) { done[0] = true; stop.cancel(); next(call, lm, tries, i + 1); } };
        handler.postDelayed(giveUp, tries.get(i).equals(LocationManager.GPS_PROVIDER) ? 25000 : 8000);
        LocationManagerCompat.getCurrentLocation(lm, tries.get(i), stop, ContextCompat.getMainExecutor(getContext()), (Location found) -> {
            if (done[0]) return;
            done[0] = true;
            handler.removeCallbacks(giveUp);
            if (found != null) answer(call, found); else next(call, lm, tries, i + 1);
        });
    }

    /** The newest place the phone already knew, if it is less than six hours old. */
    @SuppressWarnings("MissingPermission")
    private Location recent(LocationManager lm, List<String> providers) {
        Location best = null;
        for (String p : providers) { Location l = lm.getLastKnownLocation(p); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; }
        return best != null && System.currentTimeMillis() - best.getTime() < 6 * 3600 * 1000L ? best : null;
    }

    private void answer(PluginCall call, Location l) {
        if (l == null) { call.reject("none", "none"); return; }
        JSObject o = new JSObject();
        o.put("lat", l.getLatitude());
        o.put("lng", l.getLongitude());
        call.resolve(o);
    }

    @PluginMethod
    public void startHeading(PluginCall call) {
        sensors = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        Sensor turn = sensors == null ? null : sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (turn == null && sensors != null) turn = sensors.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR);
        Sensor magnet = sensors == null ? null : sensors.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
        JSObject o = new JSObject();
        o.put("available", turn != null && magnet != null);
        if (turn != null && magnet != null) {
            sensors.unregisterListener(this);
            sensors.registerListener(this, turn, SensorManager.SENSOR_DELAY_UI);
            // Read only for how well the compass is calibrated.
            sensors.registerListener(this, magnet, SensorManager.SENSOR_DELAY_NORMAL);
        }
        call.resolve(o);
    }

    @PluginMethod
    public void stopHeading(PluginCall call) {
        stop();
        call.resolve();
    }

    private void stop() { if (sensors != null) sensors.unregisterListener(this); }

    @Override
    protected void handleOnPause() { stop(); super.handleOnPause(); }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) { accuracy = e.accuracy; return; }
        long now = System.currentTimeMillis();
        if (now - last < 50) return;
        last = now;
        float[] r = new float[9], v = new float[3];
        SensorManager.getRotationMatrixFromVector(r, e.values);
        SensorManager.getOrientation(r, v);
        JSObject o = new JSObject();
        o.put("heading", (Math.toDegrees(v[0]) + 360) % 360); // from magnetic north, to the top of the phone
        o.put("tilt", Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, r[8]))))); // 0 when the phone lies flat, screen up
        o.put("accuracy", accuracy); // 0 unreliable, 1 low, 2 medium, 3 high, -1 unknown
        notifyListeners("heading", o);
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) { if (s.getType() == Sensor.TYPE_MAGNETIC_FIELD) accuracy = a; }
}
