import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  CalendarDaysIcon,
  TicketIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import { useState } from 'react';

export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation = [
    { name: 'Events', href: '/events', icon: CalendarDaysIcon },
    { name: 'My Bookings', href: '/bookings', icon: TicketIcon },
  ];

  const adminNavigation = [
    { name: 'Admin Events', href: '/admin/events', icon: Cog6ToothIcon },
  ];

  const allNav = isAdmin ? [...navigation, ...adminNavigation] : navigation;

  const isRouteActive = (href: string) =>
    location.pathname === href ||
    (href !== '/events' && location.pathname.startsWith(href)) ||
    (href === '/events' && location.pathname.startsWith('/events/'));

  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Frosted Glass Top Navigation */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to="/events" className="flex items-center gap-2.5 group flex-shrink-0">
            <div className="h-9 w-9 rounded-xl bg-stone-900 flex items-center justify-center shadow-sm group-hover:bg-primary-600 transition-colors">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-stone-900 font-display">
              EventBook
            </span>
          </Link>

          {/* Desktop Nav Pills */}
          <nav className="hidden md:flex items-center gap-1 p-1 rounded-full bg-stone-200/60 border border-stone-300/50">
            {allNav.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium rounded-full transition-all duration-150 ${
                    active
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* Desktop User Profile & Sign Out */}
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full glass-pill">
              <div className="h-7 w-7 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-bold">
                {initials}
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-stone-900 max-w-[120px] truncate">
                    {user?.name}
                  </span>
                  {isAdmin && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800">
                      ADMIN
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 max-w-[140px] truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-stone-600 hover:text-red-600 hover:bg-red-50/70 rounded-xl transition-colors"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl bg-white/80 border border-stone-200 text-stone-700 hover:bg-white transition-colors"
          >
            {mobileMenuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Glass Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200/80 bg-white/90 backdrop-blur-xl px-4 py-4 space-y-2 shadow-lg">
            {allNav.map((item) => {
              const active = isRouteActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors ${
                    active
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.name}
                </Link>
              );
            })}
            <div className="pt-3 mt-3 border-t border-stone-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-full bg-stone-900 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900 truncate">{user?.name}</p>
                  <p className="text-xs text-stone-500 truncate">{user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 rounded-lg"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
        <Outlet />
      </main>

      {/* Clean Subtle Footer */}
      <footer className="border-t border-stone-200/70 py-5 px-4 sm:px-6 lg:px-8 text-center text-xs text-stone-500">
        EventBook &mdash; Curated live concerts, conferences, sports &amp; theatre.
      </footer>
    </div>
  );
}
