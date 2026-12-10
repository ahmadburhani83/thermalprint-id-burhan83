import React, { createContext, useCallback, useContext, useState } from 'react';
import { EscPosBuilder } from '../escpos/commands';
import {
  connectThermalPrinter,
  disconnectThermalPrinter,
  sendEscPosBytes,
} from '../services/printerTransport';
import { appendPrintHistory, savePrinterDevice } from '../services/storage';
import { PaperWidthMm, PrinterDevice, PrintJobResult } from '../types/printer';

interface PendingPrintJob {
  payload: Uint8Array;
  paperWidthMm: PaperWidthMm;
  jobType: 'image' | 'receipt';
  onSuccess?: (result: PrintJobResult) => void;
}

interface PrinterContextValue {
  connectedPrinter: PrinterDevice | null;
  isConnectModalOpen: boolean;
  isPrinting: boolean;
  lastResult: PrintJobResult | null;
  openConnectModal: () => void;
  closeConnectModal: () => void;
  connectAndPrintIfPending: (device: PrinterDevice) => Promise<void>;
  disconnectPrinter: () => void;
  requestPrint: (
    payload: Uint8Array,
    paperWidthMm: PaperWidthMm,
    jobType: 'image' | 'receipt',
    onSuccess?: (result: PrintJobResult) => void
  ) => Promise<void>;
  printTestPage: (device: PrinterDevice) => Promise<PrintJobResult>;
}

const PrinterContext = createContext<PrinterContextValue | null>(null);

export function PrinterProvider({ children }: { children: React.ReactNode }) {
  const [connectedPrinter, setConnectedPrinter] = useState<PrinterDevice | null>(null);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [lastResult, setLastResult] = useState<PrintJobResult | null>(null);
  const [pendingJob, setPendingJob] = useState<PendingPrintJob | null>(null);

  const executePrint = useCallback(
    async (device: PrinterDevice, job: PendingPrintJob) => {
      setIsPrinting(true);
      try {
        const result = await sendEscPosBytes(device, job.payload);
        setLastResult(result);
        await appendPrintHistory({
          id: `${Date.now()}`,
          jobType: job.jobType,
          printerName: device.name,
          paperWidthMm: job.paperWidthMm,
          bytesSent: result.bytesSent,
          status: result.mode === 'virtual' ? 'simulated' : 'success',
          createdAt: result.timestamp,
        });
        job.onSuccess?.(result);
      } finally {
        setIsPrinting(false);
      }
    },
    []
  );

  const openConnectModal = useCallback(() => {
    setIsConnectModalOpen(true);
  }, []);

  const closeConnectModal = useCallback(() => {
    setIsConnectModalOpen(false);
    setPendingJob(null);
  }, []);

  const connectAndPrintIfPending = useCallback(
    async (device: PrinterDevice) => {
      await connectThermalPrinter(device);
      setConnectedPrinter(device);
      await savePrinterDevice(device);
      setIsConnectModalOpen(false);
      if (pendingJob) {
        const job = pendingJob;
        setPendingJob(null);
        await executePrint(device, job);
      }
    },
    [pendingJob, executePrint]
  );

  const disconnectPrinter = useCallback(() => {
    disconnectThermalPrinter().catch(() => {});
    setConnectedPrinter(null);
  }, []);

  const requestPrint = useCallback(
    async (
      payload: Uint8Array,
      paperWidthMm: PaperWidthMm,
      jobType: 'image' | 'receipt',
      onSuccess?: (result: PrintJobResult) => void
    ) => {
      if (!connectedPrinter) {
        setPendingJob({ payload, paperWidthMm, jobType, onSuccess });
        setIsConnectModalOpen(true);
        return;
      }
      await executePrint(connectedPrinter, { payload, paperWidthMm, jobType, onSuccess });
    },
    [connectedPrinter, executePrint]
  );

  const printTestPage = useCallback(async (device: PrinterDevice): Promise<PrintJobResult> => {
    const builder = new EscPosBuilder()
      .initialize()
      .align('center')
      .setFont({ bold: true })
      .line('THERMALPRINT ID - TEST PRINT')
      .setFont({ bold: false })
      .line(`PRINTER: ${device.name}`)
      .line(`LEBAR KERTAS: ${device.paperWidthMm}MM`)
      .line('STATUS: KONEKSI OK')
      .feedLines(1);

    if (device.paperWidthMm === 80) {
      builder.cut(true);
    }

    return sendEscPosBytes(device, builder.build());
  }, []);

  return (
    <PrinterContext.Provider
      value={{
        connectedPrinter,
        isConnectModalOpen,
        isPrinting,
        lastResult,
        openConnectModal,
        closeConnectModal,
        connectAndPrintIfPending,
        disconnectPrinter,
        requestPrint,
        printTestPage,
      }}
    >
      {children}
    </PrinterContext.Provider>
  );
}

export function usePrinter() {
  const ctx = useContext(PrinterContext);
  if (!ctx) {
    throw new Error('usePrinter must be used within PrinterProvider');
  }
  return ctx;
}
