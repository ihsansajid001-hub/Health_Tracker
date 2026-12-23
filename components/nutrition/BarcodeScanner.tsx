'use client';

import { useState, useRef, useEffect } from 'react';
import { Camera, X, Loader2, AlertTriangle, ScanLine } from 'lucide-react';

interface BarcodeScannerProps {
  onScanSuccess: (product: any) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScanSuccess, onClose }: BarcodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => { streamRef.current?.getTracks().forEach(t => t.stop()); };
  }, []);

  const startCamera = async () => {
    try {
      setError(null);
      setIsScanning(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
    } catch {
      setError('Unable to access camera. Please check permissions or enter barcode manually.');
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setIsScanning(false);
  };

  const lookupBarcode = async (barcode: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/nutrition/barcode?barcode=${encodeURIComponent(barcode)}`);
      const data = await res.json();
      if (res.ok) { onScanSuccess(data.product); }
      else { setError(data.error || 'Product not found'); }
    } catch {
      setError('Failed to lookup product. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualBarcode.trim()) lookupBarcode(manualBarcode.trim());
  };

  // Reading barcodes from the camera is built into some browsers, mainly Chrome on Android.
  const handleCaptureFrame = async () => {
    const Detector = (window as any).BarcodeDetector;
    if (!Detector) {
      stopCamera();
      setError('This browser cannot read barcodes from the camera. Please type the number below.');
      return;
    }
    try {
      const [code] = await new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }).detect(videoRef.current);
      if (!code) { setError('No barcode found. Hold it steady and try again.'); return; }
      stopCamera();
      await lookupBarcode(code.rawValue);
    } catch {
      setError('Could not read the barcode. Please type the number below.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-surface max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand/10 flex items-center justify-center">
              <ScanLine className="w-5 h-5 text-brand" />
            </div>
            <h3 className="text-ink">Scan Barcode</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 bg-raised hover:bg-line flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-muted" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Camera section */}
          {!isScanning ? (
            <div className="text-center py-4">
              <div className="w-20 h-20 bg-brand/10 flex items-center justify-center mx-auto mb-4">
                <Camera className="w-10 h-10 text-brand" />
              </div>
              <p className="text-sm text-muted font-semibold mb-4">Scan the barcode on your food package</p>
              <button onClick={startCamera} className="w-full py-3 bg-brand hover:bg-brand-dark text-black font-black text-sm transition-all">
                Start Camera
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative bg-black overflow-hidden">
                <video ref={videoRef} className="w-full h-56 object-cover" playsInline muted />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-28 border-2 border-brand flex items-center justify-center">
                    <span className="text-white text-xs font-semibold bg-black/40 px-2 py-1">Position barcode here</span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={handleCaptureFrame} className="py-2.5 bg-brand hover:bg-brand-dark text-black font-bold text-sm transition-colors">Capture</button>
                <button onClick={stopCamera} className="py-2.5 bg-raised hover:bg-line text-ink font-bold text-sm transition-colors">Stop</button>
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-raised" />
            <span className="text-xs text-muted font-semibold">or enter manually</span>
            <div className="flex-1 h-px bg-raised" />
          </div>

          {/* Manual entry */}
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <input
              type="text"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="Enter barcode number…"
              className="w-full px-4 py-3 border border-line text-sm font-semibold text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-brand bg-raised"
            />
            <button
              type="submit"
              disabled={!manualBarcode.trim() || loading}
              className="w-full py-3 bg-brand hover:bg-brand-dark disabled:bg-raised disabled:text-muted text-black font-black text-sm transition-all flex items-center justify-center gap-2"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Looking up…</> : 'Lookup Product'}
            </button>
          </form>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/40">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-400 font-semibold">{error}</p>
            </div>
          )}

          {/* Tips */}
          <div className="bg-brand/10 p-4">
            <p className="text-xs font-black text-brand mb-2">Tips for scanning</p>
            <ul className="space-y-1 text-xs text-brand font-semibold">
              <li>• Ensure good lighting</li>
              <li>• Hold steady and focus on the barcode</li>
              <li>• Try different angles if not working</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
