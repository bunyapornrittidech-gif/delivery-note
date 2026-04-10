"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"

interface BarcodeScannerProps {
  onScan: (value: string) => void
  onClose: () => void
}

const COOLDOWN_MS = 2000

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const scannerRef = useRef<HTMLDivElement>(null)
  const scannerInstanceRef = useRef<{
    stop: () => Promise<void>
    clear: () => void
    isScanning: boolean
  } | null>(null)
  const onScanRef = useRef(onScan)
  const lastScannedRef = useRef<{ text: string; time: number } | null>(null)
  const mountedRef = useRef(false)
  const [error, setError] = useState("")
  const [started, setStarted] = useState(false)
  const [lastScanned, setLastScanned] = useState("")
  const [flash, setFlash] = useState(false)

  onScanRef.current = onScan

  const handleDecoded = useCallback((decodedText: string) => {
    const now = Date.now()
    const last = lastScannedRef.current

    if (last && last.text === decodedText && now - last.time < COOLDOWN_MS) {
      return
    }

    lastScannedRef.current = { text: decodedText, time: now }
    onScanRef.current(decodedText)
    setLastScanned(decodedText)
    setFlash(true)
    setTimeout(() => setFlash(false), 600)
  }, [])

  useEffect(() => {
    if (mountedRef.current) return
    mountedRef.current = true
    let cancelled = false

    async function startScanner() {
      if (!scannerRef.current) return

      try {
        const {
          Html5Qrcode,
          Html5QrcodeSupportedFormats,
        } = await import("html5-qrcode")
        const scannerId = "barcode-scanner-region"

        if (!scannerRef.current) return
        scannerRef.current.id = scannerId

        const scanner = new Html5Qrcode(scannerId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.CODE_93,
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.ITF,
            Html5QrcodeSupportedFormats.CODABAR,
            Html5QrcodeSupportedFormats.DATA_MATRIX,
            Html5QrcodeSupportedFormats.AZTEC,
            Html5QrcodeSupportedFormats.PDF_417,
          ],
          useBarCodeDetectorIfSupported: true,
          verbose: false,
        })
        scannerInstanceRef.current = scanner

        const config = {
          fps: 10,
          aspectRatio: 1.5,
        }
        const successCb = (decodedText: string) => {
          handleDecoded(decodedText)
        }
        const errorCb = () => {}

        try {
          await scanner.start(
            { facingMode: "environment" },
            config,
            successCb,
            errorCb,
          )
        } catch {
          await scanner.start(
            { facingMode: "user" },
            config,
            successCb,
            errorCb,
          )
        }

        if (!cancelled) setStarted(true)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to access camera. Please check permissions.",
          )
        }
      }
    }

    startScanner()

    return () => {
      cancelled = true
      mountedRef.current = false
      stopScanner()
    }
  }, [handleDecoded])

  async function stopScanner() {
    try {
      const scanner = scannerInstanceRef.current
      if (scanner && scanner.isScanning) {
        await scanner.stop()
        scanner.clear()
        scannerInstanceRef.current = null
      }
    } catch {
      // already stopped
    }
  }

  async function handleClose() {
    await stopScanner()
    onClose()
  }

  return (
    <div className="rounded-lg border border-gray-300 bg-black p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-white">
          Scan Barcode / QR Code
        </h3>
        <Button variant="outline" size="sm" onClick={handleClose}>
          Close Scanner
        </Button>
      </div>

      <div className="relative">
        <div
          ref={scannerRef}
          className="mx-auto overflow-hidden rounded-md"
          style={{ maxWidth: "400px", minHeight: "250px" }}
        />
        {flash && (
          <div className="pointer-events-none absolute inset-0 animate-pulse rounded-md bg-green-400/30" />
        )}
      </div>

      {lastScanned && (
        <div className="mt-2 rounded-md bg-green-900/50 px-3 py-2 text-sm text-green-200">
          Last scanned: <strong>{lastScanned}</strong>
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-md bg-red-900/50 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!started && !error && (
        <div className="py-8 text-center text-sm text-gray-400">
          Starting camera...
        </div>
      )}
    </div>
  )
}
