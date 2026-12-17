import { Building2, ClipboardList, LayoutDashboard, ShoppingBag, Store } from 'lucide-react';
import { ActivePage, LangCode } from '../types';
import { Dictionary } from '../i18n/translations';
import { useAuth } from '../context/AuthContext';
import { BRAND_ASSETS } from '../data/seedCatalog';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  lang: LangCode;
  t: Dictionary;
}

export function Header({ activePage, onNavigate, lang, t }: HeaderProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';

  const navItems: {
    id: ActivePage;
    label: string;
    shortMobileLabel: string;
    icon: typeof Store;
  }[] = [
    { id: 'b2b', label: t.navB2B, shortMobileLabel: isVi ? 'Chợ sỉ' : 'B2B', icon: Store },
    { id: 'retail', label: t.navRetail, shortMobileLabel: isVi ? 'Mua lẻ' : 'Retail', icon: ShoppingBag },
    { id: 'suppliers', label: t.navSuppliers, shortMobileLabel: isVi ? 'Nhà máy' : 'Factories', icon: Building2 },
    { id: 'rfq', label: t.navRfq, shortMobileLabel: isVi ? 'Báo giá' : 'RFQ', icon: ClipboardList },
    { id: 'workspace', label: t.navWorkspace, shortMobileLabel: isVi ? 'Quản trị' : 'Console', icon: LayoutDashboard },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_2px_rgba(15,41,74,0.04)]">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 h-16 md:h-[74px] flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Logo Mark + Wordmark (Balanced Executive Scale) */}
          <button
            type="button"
            onClick={() => onNavigate('b2b')}
            className="inline-flex items-center gap-2.5 sm:gap-3 text-xl md:text-[22px] font-bold tracking-tight text-[#0F294A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="VietSource Logo"
              referrerPolicy="no-referrer"
              className="w-10 h-10 md:w-12 md:h-12 rounded-xl object-contain border border-slate-200/90 bg-white p-0.5 shadow-[0_1px_4px_rgba(15,41,74,0.06)]"
            />
            <span className="leading-none">
              Viet<span className="text-[#1D4ED8]">Source</span>
            </span>
          </button>

          {/* Zone 2: 5 clean single-line text navigation links on desktop */}
          <nav
            aria-label={isVi ? 'Điều hướng chính' : 'Primary navigation'}
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded ${
                    isActive
                      ? 'text-[#1D4ED8] font-semibold'
                      : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#1D4ED8] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('workspace')}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 md:pr-3.5 py-1 md:py-1.5 text-xs font-semibold text-[#0F294A] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 max-w-[165px] sm:max-w-[195px]"
              >
                <img
                  src={user.photoURL || BRAND_ASSETS.avatarPng}
                  alt={profile?.displayName || user.displayName || 'Avatar'}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0 bg-white"
                />
                <span className="truncate">
                  {profile?.displayName || user.displayName || t.navWorkspace}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="px-3.5 md:px-4 py-1.5 md:py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Native-Style Bright Bottom Tab Navigation Bar */}
      <nav
        aria-label={isVi ? 'Điều hướng di động' : 'Mobile navigation'}
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,41,74,0.06)]"
      >
        <div className="grid grid-cols-5 h-14">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive ? 'text-[#1D4ED8]' : 'text-slate-500 active:text-[#0F294A]'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2.4 : 1.9} />
                <span className={`text-[10px] leading-tight truncate max-w-full px-1 ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.shortMobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
