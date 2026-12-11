import { useEffect, useRef, useState } from 'react';

interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<DetectedBarcode[]>;
}
type BarcodeDetectorCtor = new (options: { formats: string[] }) => BarcodeDetectorLike;

const Detector = (globalThis as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;

/** True where the browser can read QR codes natively (Chrome on Android/macOS, Edge…). */
export const cameraScanningSupported = typeof Detector === 'function' && !!navigator.mediaDevices?.getUserMedia;

/** Live camera preview that reports the first QR code it reads. */
export function CameraScanner({ onScan, onClose }: { onScan: (value: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Detector) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    const detector = new Detector({ formats: ['qr_code'] });

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then(async (media) => {
        stream = media;
        const video = videoRef.current!;
        video.srcObject = media;
        await video.play();
        timer = setInterval(async () => {
          const [code] = await detector.detect(video).catch(() => []);
          if (code?.rawValue) {
            clearInterval(timer);
            onScan(code.rawValue);
          }
        }, 400);
      })
      .catch(() => setError('Camera unavailable. Type the code instead.'));

    return () => {
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onScan]);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-ink">
      <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline />
      <div aria-hidden className="pointer-events-none absolute inset-10 rounded-2xl border-4 border-coral/80" />
      {error && <p className="absolute inset-x-0 top-1/2 text-center text-paper">{error}</p>}
      <button type="button" onClick={onClose} className="btn-ghost absolute bottom-3 right-3 !bg-paper">
        Stop camera
      </button>
    </div>
  );
}
