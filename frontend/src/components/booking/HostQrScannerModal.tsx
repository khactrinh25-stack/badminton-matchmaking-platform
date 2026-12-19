import { useEffect, useId, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { extractApiErrorMessage } from '../../services/api';
import { bookingService, type CheckInResponse } from '../../services/bookingService';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface HostQrScannerModalProps {
  isOpen: boolean;
  sessionTitle?: string;
  onClose: () => void;
}

type ScanState = 'starting' | 'scanning' | 'processing' | 'success' | 'error';

export function HostQrScannerModal({
  isOpen,
  sessionTitle,
  onClose,
}: HostQrScannerModalProps) {
  const queryClient = useQueryClient();
  const containerId = useId().replace(/:/g, '');
  const regionId = `qr-reader-${containerId}`;

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanLockedRef = useRef(false);

  const [scanState, setScanState] = useState<ScanState>('starting');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInResponse | null>(null);
  const [checkedInCount, setCheckedInCount] = useState(0);

  const checkInMutation = useMutation({
    mutationFn: (bookingId: string) => bookingService.checkInBooking(bookingId),
    onSuccess: (data) => {
      setResult(data);
      setActionError(null);
      setScanState('success');
      setCheckedInCount((prev) => prev + 1);
      queryClient.invalidateQueries({ queryKey: ['sessions', 'my-hosted'] });
      queryClient.invalidateQueries({ queryKey: ['sessions', 'detail'] });
      queryClient.invalidateQueries({ queryKey: ['bookings', 'my-bookings'] });
    },
    onError: (err) => {
      setResult(null);
      setActionError(
        extractApiErrorMessage(err, 'Không thể điểm danh mã QR này.'),
      );
      setScanState('error');
    },
  });

  const handleDecodedTextRef = useRef<(decodedText: string) => void>(() => {});
  handleDecodedTextRef.current = (decodedText: string) => {
    if (scanLockedRef.current) return;
    scanLockedRef.current = true;

    const trimmed = decodedText.trim();
    if (!UUID_REGEX.test(trimmed)) {
      setResult(null);
      setActionError(
        'Mã QR không đúng định dạng đơn đặt chỗ. Vui lòng quét mã QR trong mục "Đơn đặt chỗ của tôi".',
      );
      setScanState('error');
      return;
    }

    setActionError(null);
    setResult(null);
    setScanState('processing');
    checkInMutation.mutate(trimmed);
  };

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    scanLockedRef.current = false;
    setScanState('starting');
    setCameraError(null);
    setActionError(null);
    setResult(null);
    setCheckedInCount(0);

    const scanner = new Html5Qrcode(regionId);
    scannerRef.current = scanner;

    const startCamera = async () => {
      try {
        await scanner.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 240, height: 240 },
          },
          (decodedText) => {
            handleDecodedTextRef.current(decodedText);
          },
          () => {
            // Bỏ qua lỗi frame chưa nhận diện được QR
          },
        );
        if (!cancelled) {
          setScanState('scanning');
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message.toLowerCase() : '';
          if (message.includes('permission') || message.includes('denied')) {
            setCameraError(
              'Trình duyệt chưa được cấp quyền truy cập camera. Vui lòng cho phép camera để quét mã điểm danh.',
            );
          } else {
            setCameraError(
              'Không thể mở camera trên thiết bị này. Vui lòng đảm bảo trang đang chạy trên HTTPS hoặc localhost và thiết bị có camera.',
            );
          }
          setScanState('error');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance) {
        const cleanup = async () => {
          try {
            if (instance.isScanning) {
              await instance.stop();
            }
          } catch {
            // Bỏ qua lỗi khi camera đã dừng trước đó
          }
          try {
            instance.clear();
          } catch {
            // Bỏ qua lỗi dọn DOM scanner
          }
        };
        void cleanup();
      }
    };
  }, [isOpen, regionId]);

  if (!isOpen) return null;

  const handleResumeScan = () => {
    setResult(null);
    setActionError(null);
    scanLockedRef.current = false;
    setScanState('scanning');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quét mã QR điểm danh"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Camera className="h-5 w-5 text-emerald-600" />
              Quét mã QR điểm danh
            </h2>
            {sessionTitle && (
              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                {sessionTitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng trình quét QR"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="relative overflow-hidden rounded-xl bg-slate-950">
            <div id={regionId} className="min-h-[280px] w-full" />

            {scanState === 'starting' && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/85 text-sm text-white">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                <span>Đang khởi động camera trực tiếp...</span>
              </div>
            )}

            {scanState === 'processing' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-sm text-white">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                <span>Đang xác thực mã điểm danh...</span>
              </div>
            )}
          </div>

          <p className="text-center text-xs text-slate-500">
            Chỉ hỗ trợ quét trực tiếp bằng camera tại sân (không hỗ trợ tải ảnh từ thư viện máy).
          </p>

          {cameraError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          {actionError && !cameraError && (
            <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={handleResumeScan}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Thử quét lại
              </button>
            </div>
          )}

          {scanState === 'success' && result && (
            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">{result.message}</p>
                  <p className="mt-1 text-xs text-emerald-900">
                    Người chơi:{' '}
                    <span className="font-semibold">{result.guest_name}</span> •{' '}
                    {result.slots_count} vị trí
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    Lúc{' '}
                    {new Date(result.checked_in_at).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResumeScan}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Camera className="h-3.5 w-3.5" />
                Quét tiếp người chơi khác
              </button>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>
              Đã điểm danh trong phiên quét:{' '}
              <strong className="text-slate-900">{checkedInCount}</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
