import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, Calendar, ChevronDown, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NotificationDropdown } from './NotificationDropdown';
import { formatIndianDate, formatIndianTimeOnly } from '../utils/dateUtils';

export const Header = ({ onToggleSidebar, onToggleMobileSidebar }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
      return;
    }
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
      return;
    }
    if (location.pathname.includes('/projects/')) {
      navigate(sessionStorage.getItem('lastProjectSection') || '/my-projects');
      return;
    }
    navigate('/dashboard');
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-3.5 sm:px-6 shadow-xs">
      {/* Left: Hamburger Menu, User Title & Live DB Badge */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar || onToggleSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200 shrink-0 cursor-pointer"
          title="Open Navigation Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {!isDashboard && (
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-slate-700 hover:text-[#063832] text-xs font-semibold transition-colors shrink-0 cursor-pointer"
            title="Go back to previous page"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
        )}

        {/* User Role Title */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-bold text-[#15803d] truncate max-w-[140px] xs:max-w-[180px] sm:max-w-[280px] md:max-w-none">
            {user?.name}
            <span className="text-slate-600 font-normal">
              {' '}({user?.designation ? `${user.designation}/` : ''}{user?.role || 'Staff'})
            </span>
          </span>

          {/* Firebase Cloud Firestore Badge */}
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-900 text-[11px] font-bold border border-amber-300 shrink-0">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            FIRESTORE (thinkwaremanagement)
          </span>
        </div>
      </div>

      {/* Right: Date, Notifications & User Avatar */}
      <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
        {/* Date & Time in Indian Format (visible on xl screens) */}
        <div className="hidden xl:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{formatIndianDate(currentDateTime)} &bull; {formatIndianTimeOnly(currentDateTime)}</span>
        </div>

        {/* Notifications Dropdown */}
        <NotificationDropdown />

        <div className="h-5 w-px bg-slate-200" />

        {/* User Profile Avatar */}
        <div className="flex items-center gap-2 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-xs font-bold border border-emerald-700 shadow-2xs shrink-0">
            {getInitials(user?.name)}
          </div>
          <span className="hidden sm:inline-block text-xs font-semibold text-slate-800">
            {user?.name?.split(' ')[0]}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline-block" />
        </div>
      </div>
    </header>
  );
};
