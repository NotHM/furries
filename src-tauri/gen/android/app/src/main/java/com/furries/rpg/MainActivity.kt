package com.furries.rpg

import android.Manifest
import android.annotation.SuppressLint
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat

/**
 * Tauri v2 compatible Android MainActivity exposing native BLE Mesh Chat & Local Android TTS
 * to the Furries WebView (`window.FurriesAndroidBridge`) and compatible with `android-cli-plugin`.
 */
class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView
    private lateinit var bleMesh: BleMeshBridge

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        requestBleAndAudioPermissions()

        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            webViewClient = WebViewClient()
        }

        bleMesh = BleMeshBridge(
            context = this,
            onPeerDiscovered = { peerJson ->
                runOnUiThread {
                    val escaped = peerJson.replace("\\", "\\\\").replace("'", "\\'")
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('furries:ble-peer', { detail: JSON.parse('$escaped') }));",
                        null
                    )
                }
            },
            onPacketReceived = { packetJson ->
                runOnUiThread {
                    val escaped = packetJson.replace("\\", "\\\\").replace("'", "\\'")
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('furries:ble-packet', { detail: JSON.parse('$escaped') }));",
                        null
                    )
                }
            }
        )

        webView.addJavascriptInterface(AndroidJsBridge(), "FurriesAndroidBridge")
        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun requestBleAndAudioPermissions() {
        val perms = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            perms += listOf(
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_ADVERTISE,
                Manifest.permission.BLUETOOTH_CONNECT
            )
        } else {
            perms += Manifest.permission.ACCESS_FINE_LOCATION
        }
        ActivityCompat.requestPermissions(this, perms.toTypedArray(), 1042)
    }

    inner class AndroidJsBridge {
        @JavascriptInterface
        fun startBleMesh(callsign: String, sfZone: String): Boolean =
            bleMesh.startMesh(callsign, sfZone)

        @JavascriptInterface
        fun broadcastBlePacket(packetJson: String): Int =
            bleMesh.broadcastPacket(packetJson)

        @JavascriptInterface
        fun speakLocalTts(text: String, pitch: Float, rate: Float) {
            bleMesh.speakLocal(text, pitch, rate)
        }

        @JavascriptInterface
        fun hasBlePermissions(): Boolean = bleMesh.hasBlePermissions()
    }

    override fun onDestroy() {
        bleMesh.stopMesh()
        super.onDestroy()
    }
}
