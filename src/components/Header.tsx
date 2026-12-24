import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Menu,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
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

interface NavItemConfig {
  id: ActivePage;
  label: string;
  compactLabel: string;
  shortMobileLabel: string;
  icon: typeof Store;
}

export function Header({ activePage, onNavigate, lang, t }: HeaderProps) {
  const { user, profile, signInWithGoogle } = useAuth();
  const isVi = lang === 'vi';
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const navItems: NavItemConfig[] = [
    {
      id: 'b2b',
      label: t.navB2B,
      compactLabel: isVi ? 'Chợ sỉ' : 'B2B',
      shortMobileLabel: isVi ? 'Chợ sỉ' : 'B2B',
      icon: Store,
    },
    {
      id: 'retail',
      label: t.navRetail,
      compactLabel: isVi ? 'Mua lẻ' : 'Retail',
      shortMobileLabel: isVi ? 'Mua lẻ' : 'Retail',
      icon: ShoppingBag,
    },
    {
      id: 'suppliers',
      label: t.navSuppliers,
      compactLabel: isVi ? 'Nhà máy' : 'Factories',
      shortMobileLabel: isVi ? 'Nhà máy' : 'Factories',
      icon: Building2,
    },
    {
      id: 'rfq',
      label: t.navRfq,
      compactLabel: isVi ? 'Báo giá' : 'RFQ',
      shortMobileLabel: isVi ? 'Báo giá' : 'RFQ',
      icon: ClipboardList,
    },
    {
      id: 'workspace',
      label: t.navWorkspace,
      compactLabel: isVi ? 'Quản trị' : 'Console',
      shortMobileLabel: isVi ? 'Quản trị' : 'Console',
      icon: LayoutDashboard,
    },
  ];

  const tabletPrimary = navItems.slice(0, 3);
  const tabletOverflow: NavItemConfig[] = [
    ...navItems.slice(3),
    {
      id: 'wiki',
      label: isVi ? 'Wiki Hướng dẫn' : 'Guide Wiki',
      compactLabel: 'Wiki',
      shortMobileLabel: 'Wiki',
      icon: BookOpen,
    },
  ];
  const allDrawerItems: NavItemConfig[] = [
    ...navItems,
    {
      id: 'wiki',
      label: isVi ? 'Wiki Hướng dẫn' : 'Guide Wiki',
      compactLabel: 'Wiki',
      shortMobileLabel: 'Wiki',
      icon: BookOpen,
    },
  ];

  const handleSelectPage = (page: ActivePage) => {
    onNavigate(page);
    setDrawerOpen(false);
    setMoreOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setMoreOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const isMoreActive = tabletOverflow.some((item) => item.id === activePage);

  return (
    <>
      <header className="sticky top-0 z-40 w-full max-w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-[0_1px_2px_rgba(15,41,74,0.04)]">
        <div className="max-w-[1360px] w-full min-w-0 mx-auto px-3 sm:px-5 lg:px-6 h-16 md:h-[70px] flex items-center justify-between gap-2 sm:gap-3 xl:gap-6">
          {/* Zone 1: Brand Mark + Compact Mobile Menu Trigger */}
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={isVi ? 'Mở menu điều hướng' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white text-[#0F294A] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleSelectPage('b2b')}
              className="inline-flex items-center gap-2 sm:gap-2.5 text-lg sm:text-xl xl:text-[22px] font-bold tracking-tight text-[#0F294A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
            >
              <img
                src={BRAND_ASSETS.logo}
                alt="VietSource Logo"
                referrerPolicy="no-referrer"
                className="w-9 h-9 sm:w-10 sm:h-10 xl:w-11 xl:h-11 rounded-xl object-contain border border-slate-200/90 bg-white p-0.5 shadow-[0_1px_4px_rgba(15,41,74,0.06)] shrink-0"
              />
              <span className="leading-none">
                Viet<span className="text-[#1D4ED8]">Source</span>
              </span>
            </button>
          </div>

          {/* Zone 2A: Tablet Navigation (768px – 1023px): 3 compact links + More overflow menu */}
          <nav
            aria-label={isVi ? 'Điều hướng máy tính bảng' : 'Tablet navigation'}
            className="hidden md:flex lg:hidden items-center justify-center gap-3 xl:gap-5 min-w-0 text-[13px] font-medium"
          >
            {tabletPrimary.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`relative py-4 px-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded ${
                    isActive
                      ? 'text-[#1D4ED8] font-semibold'
                      : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  {item.compactLabel}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-1 right-1 h-0.5 bg-[#1D4ED8] rounded-full"
                    />
                  )}
                </button>
              );
            })}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                aria-controls="tablet-overflow-menu"
                className={`inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  isMoreActive
                    ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1D4ED8] font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <span>{isVi ? 'Thêm' : 'More'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              </button>

              {moreOpen && (
                <div
                  id="tablet-overflow-menu"
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
                >
                  {tabletOverflow.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => handleSelectPage(item.id)}
                        className={`w-full px-3.5 py-2.5 text-left text-xs inline-flex items-center gap-2.5 transition-colors ${
                          isActive
                            ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 2B: Compact Desktop (1024px – 1279px) & Expanded Desktop (>= 1280px) */}
          <nav
            aria-label={isVi ? 'Điều hướng chính' : 'Primary navigation'}
            className="hidden lg:flex items-center justify-center gap-3.5 xl:gap-6 min-w-0 text-[13px] xl:text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`relative py-5 px-1 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded ${
                    isActive
                      ? 'text-[#1D4ED8] font-semibold'
                      : 'text-slate-600 hover:text-[#0F294A]'
                  }`}
                >
                  <span className="xl:hidden">{item.compactLabel}</span>
                  <span className="hidden xl:inline">{item.label}</span>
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

          {/* Zone 3: Primary Account Action */}
          <div className="min-w-0 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => handleSelectPage('workspace')}
                data-testid="header-account-btn"
                className="inline-flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-2.5 sm:pr-3.5 py-1 sm:py-1.5 text-xs font-semibold text-[#0F294A] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap max-w-[130px] sm:max-w-[180px]"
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
                data-testid="header-signin-btn"
                className="px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shadow-xs"
              >
                {t.signIn}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Accessible Navigation Drawer */}
        {drawerOpen && (
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="false"
            aria-label={isVi ? 'Menu điều hướng di động' : 'Mobile navigation menu'}
            className="md:hidden border-t border-slate-200 bg-white px-3 py-2.5 shadow-lg"
          >
            <div className="grid grid-cols-1 gap-1">
              {allDrawerItems.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPage(item.id)}
                    className={`w-full px-3 py-2.5 rounded-lg text-left text-sm inline-flex items-center gap-3 transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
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
                onClick={() => handleSelectPage(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-0 transition-colors ${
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
