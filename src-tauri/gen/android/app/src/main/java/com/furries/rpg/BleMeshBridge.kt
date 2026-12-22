package com.furries.rpg

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.*
import android.bluetooth.le.*
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.ParcelUuid
import android.speech.tts.TextToSpeech
import android.util.Log
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.nio.charset.StandardCharsets
import java.util.Locale
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

/**
 * Native Android BLE Managed-Flooding Mesh & Local TTS Bridge for Furries Tauri v2 App.
 *
 * Service UUID:      f00d4f55-5252-4945-5300-4d4553480001 ("FOOD-FURRIES-MESH-1")
 * TX/RX Char UUID:   f00d4f55-5252-4945-5300-4d4553480002 (Write-Without-Response + Notify)
 *
 * Bridges discovered nearby BLE peers and incoming mesh packets directly to the Rust
 * FurriesMeshRouter / WebView bridge, and relays outbound mesh packets across all
 * connected GATT clients and BLE advertisements.
 */
class BleMeshBridge(
    private val context: Context,
    private val onPeerDiscovered: (peerJson: String) -> Unit,
    private val onPacketReceived: (packetJson: String) -> Unit
) {
    companion object {
        private const val TAG = "FurriesBleMesh"
        val MESH_SERVICE_UUID: UUID = UUID.fromString("f00d4f55-5252-4945-5300-4d4553480001")
        val MESH_PACKET_CHAR_UUID: UUID = UUID.fromString("f00d4f55-5252-4945-5300-4d4553480002")
        val CCCD_UUID: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
    }

    private val bluetoothManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    private val adapter: BluetoothAdapter? = bluetoothManager?.adapter
    private var gattServer: BluetoothGattServer? = null
    private var packetCharacteristic: BluetoothGattCharacteristic? = null
    private val connectedDevices = ConcurrentHashMap<String, BluetoothDevice>()
    private val activeClients = ConcurrentHashMap<String, BluetoothGatt>()
    private var scanning = false
    private var advertising = false
    private var tts: TextToSpeech? = null
    private var ttsReady = false

    init {
        tts = TextToSpeech(context) { status ->
            ttsReady = status == TextToSpeech.SUCCESS
            if (ttsReady) {
                tts?.language = Locale.US
            }
        }
    }

    fun hasBlePermissions(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_SCAN) == PackageManager.PERMISSION_GRANTED &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_ADVERTISE) == PackageManager.PERMISSION_GRANTED &&
                ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_CONNECT) == PackageManager.PERMISSION_GRANTED
        } else {
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        }
    }

    @SuppressLint("MissingPermission")
    fun startMesh(nodeCallsign: String, sfZone: String): Boolean {
        val bt = adapter ?: return false
        if (!bt.isEnabled || !hasBlePermissions()) return false

        startGattServer()
        startAdvertising(nodeCallsign, sfZone)
        startScanning()
        return true
    }

    @SuppressLint("MissingPermission")
    private fun startGattServer() {
        val mgr = bluetoothManager ?: return
        gattServer = mgr.openGattServer(context, object : BluetoothGattServerCallback() {
            override fun onConnectionStateChange(device: BluetoothDevice, status: Int, newState: Int) {
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    connectedDevices[device.address] = device
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    connectedDevices.remove(device.address)
                }
            }

            override fun onCharacteristicWriteRequest(
                device: BluetoothDevice,
                requestId: Int,
                characteristic: BluetoothGattCharacteristic,
                preparedWrite: Boolean,
                responseNeeded: Boolean,
                offset: Int,
                value: ByteArray?
            ) {
                if (characteristic.uuid == MESH_PACKET_CHAR_UUID && value != null) {
                    val json = String(value, StandardCharsets.UTF_8)
                    onPacketReceived(json)
                }
                if (responseNeeded) {
                    gattServer?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, null)
                }
            }
        })

        val service = BluetoothGattService(MESH_SERVICE_UUID, BluetoothGattService.SERVICE_TYPE_PRIMARY)
        val char = BluetoothGattCharacteristic(
            MESH_PACKET_CHAR_UUID,
            BluetoothGattCharacteristic.PROPERTY_WRITE or
                BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE or
                BluetoothGattCharacteristic.PROPERTY_NOTIFY,
            BluetoothGattCharacteristic.PERMISSION_WRITE or BluetoothGattCharacteristic.PERMISSION_READ
        )
        char.addDescriptor(
            BluetoothGattDescriptor(
                CCCD_UUID,
                BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE
            )
        )
        service.addCharacteristic(char)
        packetCharacteristic = char
        gattServer?.addService(service)
    }

    @SuppressLint("MissingPermission")
    private fun startAdvertising(callsign: String, sfZone: String) {
        val advertiser = adapter?.bluetoothLeAdvertiser ?: return
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_BALANCED)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
            .setConnectable(true)
            .build()

        val metaBytes = "${callsign.take(8)}|${sfZone.take(10)}".toByteArray(StandardCharsets.UTF_8)
        val data = AdvertiseData.Builder()
            .setIncludeDeviceName(false)
            .addServiceUuid(ParcelUuid(MESH_SERVICE_UUID))
            .addServiceData(ParcelUuid(MESH_SERVICE_UUID), metaBytes)
            .build()

        advertiser.startAdvertising(settings, data, object : AdvertiseCallback() {
            override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
                advertising = true
                Log.i(TAG, "BLE Mesh advertising active for $callsign @ $sfZone")
            }

            override fun onStartFailure(errorCode: Int) {
                advertising = false
                Log.w(TAG, "BLE Mesh advertise failed: $errorCode")
            }
        })
    }

    @SuppressLint("MissingPermission")
    private fun startScanning() {
        val scanner = adapter?.bluetoothLeScanner ?: return
        val filter = ScanFilter.Builder()
            .setServiceUuid(ParcelUuid(MESH_SERVICE_UUID))
            .build()
        val settings = ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build()

        scanner.startScan(listOf(filter), settings, scanCallback)
        scanning = true
    }

    private val scanCallback = object : ScanCallback() {
        @SuppressLint("MissingPermission")
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            val device = result.device ?: return
            val serviceData = result.scanRecord?.getServiceData(ParcelUuid(MESH_SERVICE_UUID))
            val meta = serviceData?.toString(StandardCharsets.UTF_8) ?: "Trainer|SF Bay"
            val parts = meta.split("|")
            val peerJson = JSONObject().apply {
                put("peerId", device.address)
                put("callsign", parts.getOrElse(0) { "BayTrainer" })
                put("sfZone", parts.getOrElse(1) { "San Francisco" })
                put("rssi", result.rssi)
                put("transport", "BLE_GATT")
            }.toString()
            onPeerDiscovered(peerJson)

            if (!activeClients.containsKey(device.address)) {
                connectPeerGatt(device)
            }
        }
    }

    @SuppressLint("MissingPermission")
    private fun connectPeerGatt(device: BluetoothDevice) {
        val gatt = device.connectGatt(context, false, object : BluetoothGattCallback() {
            override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    activeClients[device.address] = g
                    g.requestMtu(512)
                    g.discoverServices()
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    activeClients.remove(device.address)
                    g.close()
                }
            }

            override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
                val char = g.getService(MESH_SERVICE_UUID)?.getCharacteristic(MESH_PACKET_CHAR_UUID)
                if (char != null) {
                    g.setCharacteristicNotification(char, true)
                }
            }

            @Deprecated("API < 33 callback")
            override fun onCharacteristicChanged(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
                val payload = characteristic.value ?: return
                onPacketReceived(String(payload, StandardCharsets.UTF_8))
            }
        }, BluetoothDevice.TRANSPORT_LE)
        activeClients[device.address] = gatt
    }

    @SuppressLint("MissingPermission")
    fun broadcastPacket(packetJson: String): Int {
        val bytes = packetJson.toByteArray(StandardCharsets.UTF_8)
        var sentCount = 0
        // 1. Notify all subscribed central clients via our GATT server
        val char = packetCharacteristic
        if (char != null) {
            char.value = bytes
            for (device in connectedDevices.values) {
                gattServer?.notifyCharacteristicChanged(device, char, false)
                sentCount++
            }
        }
        // 2. Write to all remote peripheral GATT servers we scanned & connected to
        for (gatt in activeClients.values) {
            val remoteChar = gatt.getService(MESH_SERVICE_UUID)?.getCharacteristic(MESH_PACKET_CHAR_UUID)
            if (remoteChar != null) {
                remoteChar.value = bytes
                remoteChar.writeType = BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
                gatt.writeCharacteristic(remoteChar)
                sentCount++
            }
        }
        return sentCount
    }

    fun speakLocal(text: String, pitch: Float = 1.0f, rate: Float = 1.0f) {
        if (!ttsReady) return
        tts?.setPitch(pitch.coerceIn(0.6f, 1.5f))
        tts?.setSpeechRate(rate.coerceIn(0.7f, 1.5f))
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "furries_${System.currentTimeMillis()}")
    }

    @SuppressLint("MissingPermission")
    fun stopMesh() {
        if (scanning) {
            adapter?.bluetoothLeScanner?.stopScan(scanCallback)
            scanning = false
        }
        gattServer?.close()
        activeClients.values.forEach { it.close() }
        activeClients.clear()
        connectedDevices.clear()
        tts?.shutdown()
    }
}
