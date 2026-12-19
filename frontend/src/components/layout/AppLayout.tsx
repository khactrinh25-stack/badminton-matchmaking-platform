import {
  Calendar,
  LogOut,
  MapPin,
  PlusCircle,
  Ticket,
  User,
  Wallet,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';

export function AppLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-emerald-50 text-emerald-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const bottomNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
      isActive ? 'text-emerald-700' : 'text-slate-500 active:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 md:py-3">
          <Link to="/sessions" className="flex items-center gap-2 text-emerald-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
              BM
            </span>
            <span className="font-bold tracking-tight text-slate-900">
              BadmintonMatch
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1 md:flex lg:gap-2">
            <NavLink to="/sessions" end className={navLinkClass}>
              <MapPin className="h-4 w-4" />
              <span>Tìm sân</span>
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              <Ticket className="h-4 w-4" />
              <span>Đã đặt</span>
            </NavLink>
            <NavLink to="/sessions/create" className={navLinkClass}>
              <PlusCircle className="h-4 w-4" />
              <span>Tạo kèo</span>
            </NavLink>
            <NavLink to="/sessions/host" className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              <span>Kèo tôi tạo</span>
            </NavLink>
            <NavLink to="/wallet" className={navLinkClass}>
              <Wallet className="h-4 w-4" />
              <span>Ví</span>
            </NavLink>
            <NavLink to="/profile" className={navLinkClass}>
              <User className="h-4 w-4" />
              <span>{user?.full_name || 'Hồ sơ'}</span>
            </NavLink>

            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden lg:inline">Đăng xuất</span>
              </button>
            ) : (
              <Link
                to="/login"
                className="ml-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Đăng nhập
              </Link>
            )}
          </nav>

          {/* Compact mobile header actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <User className="h-4 w-4" />
              <span>Hồ sơ</span>
            </NavLink>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 pb-24 md:py-5 md:pb-6">
        <Outlet />
      </main>

      {/* Mobile bottom navigation bar (1-tap access at court) */}
      <nav
        aria-label="Điều hướng chính trên điện thoại"
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <NavLink to="/sessions" end className={bottomNavLinkClass}>
          <MapPin className="h-5 w-5" />
          <span>Tìm sân</span>
        </NavLink>
        <NavLink to="/bookings" className={bottomNavLinkClass}>
          <Ticket className="h-5 w-5" />
          <span>Đã đặt</span>
        </NavLink>
        <NavLink
          to="/sessions/create"
          className={({ isActive }) =>
            `flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-emerald-700' : 'text-emerald-600'
            }`
          }
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <PlusCircle className="h-5 w-5" />
          </span>
          <span>Tạo kèo</span>
        </NavLink>
        <NavLink to="/sessions/host" className={bottomNavLinkClass}>
          <Calendar className="h-5 w-5" />
          <span>Quản lý</span>
        </NavLink>
        <NavLink to="/wallet" className={bottomNavLinkClass}>
          <Wallet className="h-5 w-5" />
          <span>Ví</span>
        </NavLink>
      </nav>
    </div>
  );
}
