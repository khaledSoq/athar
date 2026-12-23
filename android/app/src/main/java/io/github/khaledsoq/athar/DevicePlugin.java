package io.github.khaledsoq.athar;

import android.Manifest;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.List;

/**
 * The approximate place, once, when the page asks for it, and the compass heading while the qibla screen is open.
 * Uses Android itself, not Google services. Never runs in the background.
 */
@CapacitorPlugin(name = "AtharDevice", permissions = { @Permission(alias = "place", strings = { Manifest.permission.ACCESS_COARSE_LOCATION }) })
public class DevicePlugin extends Plugin implements SensorEventListener {

    private SensorManager sensors;
    private int accuracy = -1;
    private long last = 0;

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
        // Before Android 12 an approximate permission covers the network provider only.
        String provider = modern && on.contains(LocationManager.FUSED_PROVIDER) ? LocationManager.FUSED_PROVIDER
            : on.contains(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER
            : modern && on.contains(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER : null;
        if (provider == null) { call.reject("off", "off"); return; }
        CancellationSignal stop = new CancellationSignal();
        Handler handler = new Handler(Looper.getMainLooper());
        boolean[] done = { false };
        Runnable giveUp = () -> { if (!done[0]) { done[0] = true; stop.cancel(); answer(call, recent(lm, provider)); } };
        handler.postDelayed(giveUp, 30000);
        LocationManagerCompat.getCurrentLocation(lm, provider, stop, ContextCompat.getMainExecutor(getContext()), (Location found) -> {
            if (done[0]) return;
            done[0] = true;
            handler.removeCallbacks(giveUp);
            answer(call, found != null ? found : recent(lm, provider));
        });
    }

    @SuppressWarnings("MissingPermission")
    private Location recent(LocationManager lm, String provider) {
        Location l = lm.getLastKnownLocation(provider);
        return l != null && System.currentTimeMillis() - l.getTime() < 6 * 3600 * 1000L ? l : null;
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
