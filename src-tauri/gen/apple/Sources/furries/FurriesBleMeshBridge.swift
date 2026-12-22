import Foundation
import CoreBluetooth
import AVFoundation

/**
 * Native iOS CoreBluetooth Managed-Flooding Mesh & AVSpeechSynthesizer Bridge for Furries.
 * Uses identical Service/Characteristic UUIDs as Android BleMeshBridge.kt for full cross-OS BLE mesh chat.
 */
final class FurriesBleMeshBridge: NSObject, CBCentralManagerDelegate, CBPeripheralManagerDelegate, CBPeripheralDelegate {
    static let meshServiceUUID = CBUUID(string: "f00d4f55-5252-4945-5300-4d4553480001")
    static let meshPacketCharUUID = CBUUID(string: "f00d4f55-5252-4945-5300-4d4553480002")

    private var centralManager: CBCentralManager!
    private var peripheralManager: CBPeripheralManager!
    private var packetChar: CBMutableCharacteristic?
    private var discoveredPeripherals: [UUID: CBPeripheral] = [:]
    private let synthesizer = AVSpeechSynthesizer()

    var onPeerDiscovered: ((String) -> Void)?
    var onPacketReceived: ((String) -> Void)?

    private var localCallsign = "SF_Trainer"
    private var localZone = "Pacifica"

    override init() {
        super.init()
        centralManager = CBCentralManager(delegate: self, queue: .main)
        peripheralManager = CBPeripheralManager(delegate: self, queue: .main)
    }

    func startMesh(callsign: String, sfZone: String) {
        self.localCallsign = callsign
        self.localZone = sfZone
        if centralManager.state == .poweredOn {
            centralManager.scanForPeripherals(
                withServices: [Self.meshServiceUUID],
                options: [CBCentralManagerScanOptionAllowDuplicatesKey: false]
            )
        }
        if peripheralManager.state == .poweredOn {
            publishMeshService()
        }
    }

    private func publishMeshService() {
        let char = CBMutableCharacteristic(
            type: Self.meshPacketCharUUID,
            properties: [.writeWithoutResponse, .write, .notify],
            value: nil,
            permissions: [.readable, .writeable]
        )
        let service = CBMutableService(type: Self.meshServiceUUID, primary: true)
        service.characteristics = [char]
        self.packetChar = char
        peripheralManager.removeAllServices()
        peripheralManager.add(service)
        peripheralManager.startAdvertising([
            CBAdvertisementDataServiceUUIDsKey: [Self.meshServiceUUID],
            CBAdvertisementDataLocalNameKey: "\(localCallsign.prefix(8))|\(localZone.prefix(10))"
        ])
    }

    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        if central.state == .poweredOn {
            central.scanForPeripherals(withServices: [Self.meshServiceUUID], options: nil)
        }
    }

    func peripheralManagerDidUpdateState(_ peripheral: CBPeripheralManager) {
        if peripheral.state == .poweredOn {
            publishMeshService()
        }
    }

    func centralManager(
        _ central: CBCentralManager,
        didDiscover peripheral: CBPeripheral,
        advertisementData: [String: Any],
        rssi RSSI: NSNumber
    ) {
        discoveredPeripherals[peripheral.identifier] = peripheral
        peripheral.delegate = self
        central.connect(peripheral, options: nil)

        let rawName = (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? "BayTrainer|SF Bay"
        let parts = rawName.split(separator: "|").map(String.init)
        let peerJson = """
        {"peerId":"\(peripheral.identifier.uuidString)","callsign":"\(parts.first ?? "BayTrainer")","sfZone":"\(parts.count > 1 ? parts[1] : "SF Bay")","rssi":\(RSSI.intValue),"transport":"BLE_COREBLUETOOTH"}
        """
        onPeerDiscovered?(peerJson)
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        peripheral.discoverServices([Self.meshServiceUUID])
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        guard let services = peripheral.services else { return }
        for s in services where s.uuid == Self.meshServiceUUID {
            peripheral.discoverCharacteristics([Self.meshPacketCharUUID], for: s)
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        guard let chars = service.characteristics else { return }
        for c in chars where c.uuid == Self.meshPacketCharUUID {
            peripheral.setNotifyValue(true, for: c)
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        if let data = characteristic.value, let text = String(data: data, encoding: .utf8) {
            onPacketReceived?(text)
        }
    }

    func peripheralManager(_ peripheral: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]) {
        for req in requests {
            if let data = req.value, let text = String(data: data, encoding: .utf8) {
                onPacketReceived?(text)
            }
            peripheral.respond(to: req, withResult: .success)
        }
    }

    func broadcastPacket(_ packetJson: String) -> Int {
        guard let data = packetJson.data(using: .utf8) else { return 0 }
        var sent = 0
        if let char = packetChar {
            if peripheralManager.updateValue(data, for: char, onSubscribedCentrals: nil) {
                sent += 1
            }
        }
        for p in discoveredPeripherals.values where p.state == .connected {
            if let s = p.services?.first(where: { $0.uuid == Self.meshServiceUUID }),
               let c = s.characteristics?.first(where: { $0.uuid == Self.meshPacketCharUUID }) {
                p.writeValue(data, for: c, type: .withoutResponse)
                sent += 1
            }
        }
        return sent
    }

    func speakLocal(_ text: String, pitch: Float = 1.0, rate: Float = 0.52) {
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = AVSpeechSynthesisVoice(language: "en-US")
        utterance.pitchMultiplier = max(0.6, min(1.5, pitch))
        utterance.rate = max(0.35, min(0.65, rate))
        synthesizer.stopSpeaking(at: .immediate)
        synthesizer.speak(utterance)
    }
}
