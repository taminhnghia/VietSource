import { Download, Sparkles, X } from 'lucide-react';
import { LangCode } from '../types';
import { BRAND_ASSETS } from '../data/seedCatalog';

interface BrandKitModalProps {
  lang: LangCode;
  onClose: () => void;
}

export function BrandKitModal({ lang, onClose }: BrandKitModalProps) {
  const isVi = lang === 'vi';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F294A]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Bộ nhận diện thương hiệu VietSource' : 'VietSource Brand Identity Kit'}
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-white via-[#F7FAFF] to-[#EFF6FF] border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-semibold text-[#1D4ED8] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {isVi ? 'Bộ Nhận diện Thương hiệu Sáng & Sang' : 'Bright Luxury Brand Identity Kit'}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F294A]">
              {isVi
                ? 'Logo · Avatar · Favicon · Thumbnail Chia sẻ VietSource Global'
                : 'VietSource Global Logo, Avatar, Favicon & Social Thumbnail'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
            className="p-2 rounded-lg text-slate-500 hover:text-[#0F294A] hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Asset Cards Grid */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 bg-[#F8FAFC]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Primary Brand Logo */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="aspect-square bg-white border border-slate-100 rounded-xl flex items-center justify-center p-4 overflow-hidden">
                  <img
                    src={BRAND_ASSETS.logo}
                    alt="VietSource Global Logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi ? '1. Logo chính thức (1:1)' : '1. Primary Brand Logo (1:1)'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isVi
                      ? 'Biểu tượng chữ V kết hợp sóng biển & địa cầu, nền trắng sứ chuẩn in ấn và website.'
                      : 'Architectural V + ocean trade wave + global meridian mark on crisp pearl white.'}
                  </p>
                </div>
              </div>

              <a
                href="/vietsource-logo.jpg"
                download="vietsource-logo.jpg"
                className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {isVi ? 'Tải Logo (JPG)' : 'Download Logo'}
              </a>
            </div>

            {/* 2. Brand Avatar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="aspect-square bg-[#F0F7FF] border border-slate-100 rounded-xl flex items-center justify-center p-5 overflow-hidden">
                  <img
                    src={BRAND_ASSETS.avatarPng}
                    alt="VietSource Global Avatar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow-sm"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi ? '2. Avatar Mạng xã hội & App' : '2. Social & App Avatar'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isVi
                      ? 'Khung tròn viền Xanh Lam Hoàng Gia nổi bật cho Facebook, Zalo, LinkedIn và đại diện gian hàng.'
                      : 'Circular Royal Sapphire medallion optimized for social profiles and app badges.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href="/vietsource-avatar.png"
                  download="vietsource-avatar.png"
                  className="py-2 px-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-xl hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG
                </a>
                <a
                  href="/vietsource-avatar.svg"
                  download="vietsource-avatar.svg"
                  className="py-2 px-2.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl hover:bg-[#DBEAFE] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  SVG
                </a>
              </div>
            </div>

            {/* 3. Favicon & PWA App Icon */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="aspect-square bg-[#F8FAFC] border border-slate-100 rounded-xl flex flex-col items-center justify-center gap-4 p-4">
                  <img
                    src={BRAND_ASSETS.faviconSvg}
                    alt="VietSource Favicon"
                    referrerPolicy="no-referrer"
                    className="w-24 h-24 rounded-2xl shadow-sm"
                  />
                  <div className="flex items-center gap-3 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-600">
                    <img
                      src={BRAND_ASSETS.faviconPng}
                      alt="Tab preview"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-xs"
                    />
                    <span className="font-medium truncate max-w-[140px]">VietSource Global</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    {isVi ? '3. Favicon & Biểu tượng PWA' : '3. Browser Favicon & PWA Icon'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {isVi
                      ? 'Đã gắn tự động trên tab trình duyệt, màn hình chính iPhone/Android (32px, 180px, 192px, 512px).'
                      : 'Active on browser tabs, iOS home screen, and Android PWA splash (SVG + PNG).'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href="/icon.svg"
                  download="vietsource-favicon.svg"
                  className="py-2 px-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-xl hover:bg-[#1D4ED8] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  SVG
                </a>
                <a
                  href="/pwa-512x512.png"
                  download="vietsource-icon-512.png"
                  className="py-2 px-2.5 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl hover:bg-[#DBEAFE] inline-flex items-center justify-center gap-1 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  512px
                </a>
              </div>
            </div>
          </div>

          {/* 4. Wide 16:9 Social Share Thumbnail */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center gap-5">
            <div className="w-full md:w-3/5 aspect-video bg-slate-100 rounded-xl overflow-hidden border border-slate-200 shrink-0">
              <img
                src={BRAND_ASSETS.thumbnail}
                alt="VietSource Global OpenGraph Social Thumbnail"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3 flex-1">
              <div>
                <div className="text-[11px] font-semibold text-[#0284C7]">
                  {isVi ? 'OpenGraph · Facebook · Zalo · LinkedIn (16:9)' : 'OpenGraph · X · LinkedIn Card (16:9)'}
                </div>
                <h3 className="text-base font-bold text-[#0F294A] mt-0.5">
                  {isVi ? '4. Thumbnail Chia sẻ Đường dẫn (16:9)' : '4. Social Share Thumbnail (16:9)'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {isVi
                    ? 'Ảnh bìa đại diện sáng rực rỡ chuẩn quốc tế (cảng biển xuất khẩu Việt Nam & nhà triển lãm kính hiện đại), đã tích hợp sẵn vào thẻ chia sẻ OpenGraph & Twitter Card.'
                    : 'Sunlit wide-angle Vietnam maritime trade pavilion & container port thumbnail, live in OpenGraph and Twitter social meta tags.'}
                </p>
              </div>

              <a
                href="/og-thumbnail.jpg"
                download="vietsource-thumbnail-16x9.jpg"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-xl hover:bg-[#1E40AF] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {isVi ? 'Tải Thumbnail 16:9 (JPG)' : 'Download 16:9 Thumbnail'}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
