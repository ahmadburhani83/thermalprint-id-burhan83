import { requireOptionalNativeModule } from 'expo-modules-core';

export interface NativeBluetoothDevice {
  name: string;
  address: string;
  isPaired: boolean;
}

interface ThermalBluetoothNative {
  isBluetoothEnabled(): Promise<boolean>;
  getPairedDevices(): Promise<NativeBluetoothDevice[]>;
  scanDevices(): Promise<NativeBluetoothDevice[]>;
  connect(address: string): Promise<boolean>;
  printBluetooth(address: string, base64Bytes: string): Promise<number>;
  printTcp(host: string, port: number, base64Bytes: string): Promise<number>;
  disconnect(): Promise<boolean>;
}

export const ThermalBluetooth =
  requireOptionalNativeModule<ThermalBluetoothNative>('ThermalBluetooth');
