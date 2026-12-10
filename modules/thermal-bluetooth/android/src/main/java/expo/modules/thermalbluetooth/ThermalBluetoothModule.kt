package expo.modules.thermalbluetooth

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID

class ThermalBluetoothModule : Module() {
  companion object {
    // Standard Serial Port Profile (SPP) UUID for RPP02N, Xprinter, Eppos, Panda, Zjiang
    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
  }

  private var activeSocket: BluetoothSocket? = null
  private var activeAddress: String? = null

  private fun getAdapter(): BluetoothAdapter? {
    val ctx = appContext.reactContext ?: return null
    val manager = ctx.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
    return manager?.adapter
  }

  @SuppressLint("MissingPermission")
  private fun openSppSocket(device: BluetoothDevice): BluetoothSocket {
    val adapter = getAdapter()
    adapter?.cancelDiscovery()

    return try {
      val sock = device.createRfcommSocketToServiceRecord(SPP_UUID)
      sock.connect()
      sock
    } catch (primaryErr: Exception) {
      // Fallback RFCOMM channel 1 for printers with non-standard SDP records (e.g. some RPP02N batches)
      try {
        val m = device.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
        val fallbackSock = m.invoke(device, 1) as BluetoothSocket
        fallbackSock.connect()
        fallbackSock
      } catch (fallbackErr: Exception) {
        throw IOException("Gagal terhubung ke ${device.name ?: device.address}: ${primaryErr.message}")
      }
    }
  }

  @SuppressLint("MissingPermission")
  override fun definition() = ModuleDefinition {
    Name("ThermalBluetooth")

    AsyncFunction("isBluetoothEnabled") {
      val adapter = getAdapter()
      adapter != null && adapter.isEnabled
    }

    AsyncFunction("getPairedDevices") {
      val adapter = getAdapter() ?: throw Exception("Bluetooth tidak tersedia di perangkat ini.")
      if (!adapter.isEnabled) {
        throw Exception("Bluetooth belum aktif. Silakan aktifkan Bluetooth terlebih dahulu.")
      }
      val bonded = try {
        adapter.bondedDevices ?: emptySet()
      } catch (se: SecurityException) {
        throw Exception("Izin Perangkat di Sekitar (Bluetooth) belum diberikan di Android 12.")
      }
      bonded.map { dev ->
        mapOf(
          "name" to (dev.name ?: "Thermal Printer"),
          "address" to dev.address,
          "isPaired" to true
        )
      }
    }

    AsyncFunction("scanDevices") {
      val ctx = appContext.reactContext ?: throw Exception("Context tidak tersedia.")
      val adapter = getAdapter() ?: throw Exception("Bluetooth tidak tersedia.")
      if (!adapter.isEnabled) {
        throw Exception("Bluetooth belum aktif. Silakan aktifkan Bluetooth terlebih dahulu.")
      }

      val found = linkedMapOf<String, Map<String, Any>>()
      // Include already paired devices first
      adapter.bondedDevices?.forEach { dev ->
        found[dev.address] = mapOf(
          "name" to (dev.name ?: "Paired Printer"),
          "address" to dev.address,
          "isPaired" to true
        )
      }

      val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
          if (intent?.action == BluetoothDevice.ACTION_FOUND) {
            val device: BluetoothDevice? =
              if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java)
              } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE)
              }
            if (device != null && device.address != null) {
              if (!found.containsKey(device.address)) {
                found[device.address] = mapOf(
                  "name" to (device.name ?: "Bluetooth Device"),
                  "address" to device.address,
                  "isPaired" to (device.bondState == BluetoothDevice.BOND_BONDED)
                )
              }
            }
          }
        }
      }

      val filter = IntentFilter(BluetoothDevice.ACTION_FOUND)
      ctx.registerReceiver(receiver, filter)
      try {
        if (adapter.isDiscovering) adapter.cancelDiscovery()
        adapter.startDiscovery()
        runBlocking {
          delay(4500L)
        }
      } finally {
        try {
          adapter.cancelDiscovery()
        } catch (_: Exception) {}
        try {
          ctx.unregisterReceiver(receiver)
        } catch (_: Exception) {}
      }

      found.values.toList()
    }

    AsyncFunction("connect") { address: String ->
      val adapter = getAdapter() ?: throw Exception("Bluetooth tidak tersedia.")
      if (!adapter.isEnabled) {
        throw Exception("Bluetooth belum aktif.")
      }
      if (activeAddress == address && activeSocket?.isConnected == true) {
        return@AsyncFunction true
      }
      try {
        activeSocket?.close()
      } catch (_: Exception) {}
      activeSocket = null
      activeAddress = null

      val device = adapter.getRemoteDevice(address)
      val sock = openSppSocket(device)
      activeSocket = sock
      activeAddress = address
      true
    }

    AsyncFunction("printBluetooth") { address: String, base64Bytes: String ->
      val adapter = getAdapter() ?: throw Exception("Bluetooth tidak tersedia.")
      if (!adapter.isEnabled) {
        throw Exception("Bluetooth belum aktif.")
      }
      val payload = Base64.decode(base64Bytes, Base64.DEFAULT)

      var sock = activeSocket
      if (sock == null || activeAddress != address || !sock.isConnected) {
        try {
          sock?.close()
        } catch (_: Exception) {}
        val device = adapter.getRemoteDevice(address)
        sock = openSppSocket(device)
        activeSocket = sock
        activeAddress = address
      }

      try {
        val out = sock.outputStream
        val chunkSize = 128
        var offset = 0
        while (offset < payload.size) {
          val len = minOf(chunkSize, payload.size - offset)
          out.write(payload, offset, len)
          out.flush()
          offset += len
          if (offset < payload.size) {
            Thread.sleep(25)
          }
        }
        out.flush()
      } catch (writeErr: Exception) {
        // Reconnect once if stale socket dropped
        try {
          sock.close()
        } catch (_: Exception) {}
        val device = adapter.getRemoteDevice(address)
        val freshSock = openSppSocket(device)
        activeSocket = freshSock
        activeAddress = address
        val out = freshSock.outputStream
        val chunkSize = 128
        var offset = 0
        while (offset < payload.size) {
          val len = minOf(chunkSize, payload.size - offset)
          out.write(payload, offset, len)
          out.flush()
          offset += len
          if (offset < payload.size) {
            Thread.sleep(25)
          }
        }
        out.flush()
      }

      payload.size
    }

    AsyncFunction("printTcp") { host: String, port: Int, base64Bytes: String ->
      val payload = Base64.decode(base64Bytes, Base64.DEFAULT)
      runBlocking {
        withContext(Dispatchers.IO) {
          Socket().use { socket ->
            socket.connect(InetSocketAddress(host, port), 4000)
            val out = socket.getOutputStream()
            val chunkSize = 512
            var offset = 0
            while (offset < payload.size) {
              val len = minOf(chunkSize, payload.size - offset)
              out.write(payload, offset, len)
              offset += len
              if (offset < payload.size) {
                Thread.sleep(10)
              }
            }
            out.flush()
          }
        }
      }
      payload.size
    }

    AsyncFunction("disconnect") {
      try {
        activeSocket?.close()
      } catch (_: Exception) {}
      activeSocket = null
      activeAddress = null
      true
    }
  }
}
