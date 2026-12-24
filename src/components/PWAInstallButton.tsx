import { useState } from 'react';
import { Check, Download, Smartphone, WifiOff, X } from 'lucide-react';
import { LangCode } from '../types';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ lang }: { lang: LangCode }) {
  const { canInstall, isInstalled, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const isVi = lang === 'vi';

  if (isInstalled) {
    return (
      <span
        aria-label={isVi ? 'Đã cài ứng dụng' : 'App Installed'}
        title={isVi ? 'Đã cài ứng dụng' : 'App Installed'}
        className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 rounded-lg whitespace-nowrap shrink-0"
      >
        <Check className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isVi ? 'Đã cài ứng dụng' : 'App Installed'}</span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-label={isVi ? 'Cài ứng dụng VietSource' : 'Install VietSource App'}
        title={isVi ? 'Cài ứng dụng VietSource' : 'Install VietSource App'}
        onClick={() => {
          if (canInstall) {
            promptInstall();
          } else {
            setShowGuide(true);
          }
        }}
        className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
      >
        {canInstall ? <Download className="w-3.5 h-3.5 text-[#C2410C]" /> : <Smartphone className="w-3.5 h-3.5 text-[#C2410C]" />}
        <span className="hidden sm:inline">{isVi ? 'Cài ứng dụng' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isVi ? 'Hướng dẫn cài đặt ứng dụng' : 'Install App Guide'}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {isVi ? 'Cài đặt VietSource Global lên màn hình chính' : 'Install VietSource Global App'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 text-slate-400 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-600 leading-relaxed">
              <p>
                {isVi
                  ? 'Cài đặt trực tiếp lên điện thoại hoặc máy tính để truy cập nhanh danh bạ nhà máy, quản lý đơn ký quỹ và nhận thông báo giao thương.'
                  : 'Install directly to your phone or desktop for fast access to Vietnam factories, escrow tracking, and trade rooms.'}
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <p>
                  <strong className="text-slate-900">
                    {isVi ? 'Trên Chrome / Edge / Android:' : 'Chrome / Edge / Android:'}
                  </strong>{' '}
                  {isVi
                    ? 'Mở biểu tượng menu trình duyệt (⋮) và chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".'
                    : 'Open the browser menu and select "Install App" or "Add to Home Screen".'}
                </p>
                <p>
                  <strong className="text-slate-900">
                    {isVi ? 'Trên iPhone / iPad (Safari):' : 'iPhone / iPad (Safari):'}
                  </strong>{' '}
                  {isVi
                    ? 'Nhấn biểu tượng Chia sẻ ở thanh dưới cùng, sau đó chọn "Thêm vào Màn hình chính".'
                    : 'Tap the Share button in Safari and select "Add to Home Screen".'}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                {isVi ? 'Đã hiểu' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ lang }: { lang: LangCode }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 bg-amber-100 border border-amber-300 text-amber-950 rounded-xl shadow-md text-xs font-semibold">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {lang === 'vi'
          ? 'Đang ở chế độ ngoại tuyến — Dữ liệu mới sẽ tự đồng bộ khi có mạng.'
          : 'Offline mode — Changes will sync once connection returns.'}
      </span>
    </div>
  );
}
