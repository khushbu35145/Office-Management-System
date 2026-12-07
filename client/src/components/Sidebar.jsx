import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  ClockAlert,
  Users,
  LogOut,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

/**
 * Tender/ERP-Style Side Navigation with Alternating Dark & Light Sage Rows
 * Fully responsive toggle & mobile drawer support:
 * - Desktop: w-64 (256px) or w-16 (64px) collapsed
 * - Mobile (<lg): Off-canvas slide-out drawer (w-72) with backdrop overlay and auto-close on navigate
 */
export const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobile }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [overdueCount, setOverdueCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const isProjectsRouteActive =
    location.pathname.startsWith('/all-projects') ||
    location.pathname.startsWith('/my-projects') ||
    location.pathname.startsWith('/my-tasks') ||
    location.pathname.startsWith('/projects');

  const [isProjectsExpanded, setIsProjectsExpanded] = useState(isProjectsRouteActive || true);

  useEffect(() => {
    if (isProjectsRouteActive) {
      setIsProjectsExpanded(true);
    }
  }, [location.pathname, isProjectsRouteActive]);

  // Track last visited projects sub-section so active state persists inside /projects/:id
  useEffect(() => {
    if (location.pathname.startsWith('/my-projects')) {
      sessionStorage.setItem('lastProjectSection', '/my-projects');
    } else if (location.pathname.startsWith('/all-projects')) {
      sessionStorage.setItem('lastProjectSection', '/all-projects');
    } else if (location.pathname.startsWith('/my-tasks')) {
      sessionStorage.setItem('lastProjectSection', '/my-tasks');
    }
  }, [location.pathname]);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [timeRes, notifRes] = await Promise.all([
          api.get('/tasks/time-exceeded'),
          api.get('/notifications'),
        ]);
        if (timeRes.data.success) setOverdueCount(timeRes.data.count);
        if (notifRes.data.success) setUnreadCount(notifRes.data.unreadCount);
      } catch (err) {
        // Silently catch in polling
      }
    };
    fetchCounts();
    const interval = setInterval(fetchCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isClient = user?.role === 'New Client';

  const projectSubMenuItems = isClient
    ? [
        { name: '1. My Projects', path: '/my-projects' },
        { name: '2. Project Tasks', path: '/my-tasks' },
      ]
    : [
        { name: '1. All Projects', path: '/all-projects' },
        { name: '2. My Projects', path: '/my-projects' },
        { name: '3. View All Tasks', path: '/my-tasks' },
      ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#C1D8C3] text-[#063832] transition-all duration-300 ease-in-out border-r border-[#a8c9ba] shadow-xl lg:shadow-md select-none ${
        isCollapsed ? 'lg:w-16' : 'lg:w-64'
      } w-72 lg:translate-x-0 ${
        isMobileOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`flex items-center ${
          isCollapsed ? 'lg:justify-center justify-between px-4' : 'justify-between px-4'
        } h-14 bg-[#063832] text-white shrink-0`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <LayoutGrid className="w-5 h-5 text-sky-400 shrink-0" />
          <span className={`font-extrabold text-base tracking-wider text-white truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
            YES SECURITY
          </span>
        </div>

        {/* Mobile Close Button (<lg) */}
        <button
          type="button"
          onClick={closeMobile}
          className="lg:hidden p-1.5 rounded text-[#9ecbbd] hover:text-white hover:bg-emerald-950 transition-colors focus:outline-none cursor-pointer"
          title="Close Navigation"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Desktop Collapse Toggle (lg+) */}
        <button
          type="button"
          onClick={toggleCollapse}
          className={`hidden lg:flex p-1.5 rounded text-[#9ecbbd] hover:text-white hover:bg-emerald-950 transition-colors focus:outline-none cursor-pointer`}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation List with Alternating Dark & Light Sage Rows */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* ROW 1: Dashboard (Light Sage #D5E5D5) */}
        <NavLink
          to="/dashboard"
          onClick={() => closeMobile?.()}
          className={({ isActive }) =>
            `w-full flex items-center ${
              isCollapsed ? 'lg:justify-center lg:px-0 lg:py-4 px-4 py-3.5 gap-3' : 'gap-3 px-4 py-3.5'
            } text-xs transition-colors ${
              isActive
                ? 'bg-white text-[#d614e6] font-bold shadow-2xs'
                : 'bg-[#D5E5D5] text-[#063832] font-semibold hover:bg-[#c6dfc7]'
            }`
          }
          title="Dashboard"
        >
          {({ isActive }) => (
            <>
              <LayoutDashboard
                className={`w-5 h-5 shrink-0 ${
                  isActive ? 'text-[#d614e6]' : 'text-pink-600'
                }`}
              />
              <span className={`flex-1 truncate tracking-wide ${isCollapsed ? 'lg:hidden' : ''}`}>
                Dashboard
              </span>
            </>
          )}
        </NavLink>

        {/* ROW 2: Projects Dropdown Menu (Dark Sage #C1D8C3) */}
        <div>
          <button
            type="button"
            onClick={() => {
              if (isCollapsed) {
                toggleCollapse();
                setIsProjectsExpanded(true);
              } else {
                setIsProjectsExpanded(!isProjectsExpanded);
              }
            }}
            className={`w-full flex items-center ${
              isCollapsed ? 'lg:justify-center lg:px-0 lg:py-4 px-4 py-3.5 gap-3' : 'gap-3 px-4 py-3.5'
            } text-xs transition-colors cursor-pointer ${
              (!isCollapsed || isMobileOpen) && isProjectsExpanded
                ? 'bg-[#063832] text-white font-bold'
                : isProjectsRouteActive
                ? 'bg-white text-[#d614e6] font-bold shadow-2xs'
                : 'bg-[#C1D8C3] text-[#063832] font-semibold hover:bg-[#b0ccb3]'
            }`}
            title="Projects"
          >
            <FolderKanban
              className={`w-5 h-5 shrink-0 ${
                (!isCollapsed || isMobileOpen) && isProjectsExpanded
                  ? 'text-sky-300'
                  : isProjectsRouteActive
                  ? 'text-[#d614e6]'
                  : 'text-cyan-700'
              }`}
            />
            <span className={`flex-1 text-left truncate tracking-wide ${isCollapsed ? 'lg:hidden' : ''}`}>
              Projects
            </span>
            <div className={isCollapsed ? 'lg:hidden' : ''}>
              {isProjectsExpanded ? (
                <ChevronUp className="w-4 h-4 text-sky-300" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#063832]" />
              )}
            </div>
          </button>

          {/* Submenu: 1. All Projects, 2. My Projects, 3. My Tasks */}
          {(!isCollapsed || isMobileOpen) && isProjectsExpanded && (
            <div>
              {projectSubMenuItems.map((sub, sIdx) => {
                let isSubActive = location.pathname.startsWith(sub.path);

                if (location.pathname.startsWith('/projects/')) {
                  const activeSection =
                    location.state?.from ||
                    sessionStorage.getItem('lastProjectSection') ||
                    '/my-projects';
                  isSubActive = activeSection === sub.path;
                }

                const subBg = sIdx % 2 === 0 ? 'bg-[#D5E5D5]' : 'bg-[#C1D8C3]';
                const subHover = sIdx % 2 === 0 ? 'hover:bg-[#c6dfc7]' : 'hover:bg-[#b0ccb3]';

                return (
                  <NavLink
                    key={sub.name}
                    to={sub.path}
                    onClick={() => closeMobile?.()}
                    className={`block w-full px-8 py-3 text-xs tracking-wider transition-colors ${
                      isSubActive
                        ? 'bg-white text-[#d614e6] font-extrabold shadow-2xs'
                        : `${subBg} text-[#063832] font-bold ${subHover}`
                    }`}
                  >
                    <span className="uppercase">{sub.name}</span>
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>

        {/* ROW 3: View Time Overdue (Hidden for Client) */}
        {!isClient && (
          <NavLink
            to="/time-exceeded"
            onClick={() => closeMobile?.()}
            className={({ isActive }) =>
              `w-full flex items-center ${
                isCollapsed ? 'lg:justify-center lg:px-0 lg:py-4 px-4 py-3.5 gap-3' : 'gap-3 px-4 py-3.5'
              } text-xs transition-colors ${
                isActive
                  ? 'bg-white text-[#d614e6] font-bold shadow-2xs'
                  : 'bg-[#D5E5D5] text-[#063832] font-semibold hover:bg-[#c6dfc7]'
              }`
            }
            title="View Time Overdue"
          >
            {({ isActive }) => (
              <>
                <div className="relative flex items-center justify-center shrink-0">
                  <ClockAlert
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-[#d614e6]' : 'text-rose-600'
                    }`}
                  />
                  {isCollapsed && overdueCount > 0 && (
                    <span className="hidden lg:block absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-600 ring-2 ring-white" />
                  )}
                </div>
                <span className={`flex-1 truncate tracking-wide ${isCollapsed ? 'lg:hidden' : ''}`}>
                  View Time Overdue
                </span>
                {overdueCount > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white ${isCollapsed ? 'lg:hidden' : ''}`}>
                    {overdueCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        )}

        {/* ROW 4: Office Employee List (Hidden for Client) */}
        {!isClient && (
          <NavLink
            to="/employees"
            onClick={() => closeMobile?.()}
            className={({ isActive }) =>
              `w-full flex items-center ${
                isCollapsed ? 'lg:justify-center lg:px-0 lg:py-4 px-4 py-3.5 gap-3' : 'gap-3 px-4 py-3.5'
              } text-xs transition-colors ${
                isActive
                  ? 'bg-white text-[#d614e6] font-bold shadow-2xs'
                  : 'bg-[#C1D8C3] text-[#063832] font-semibold hover:bg-[#b0ccb3]'
              }`
            }
            title="Office Employee List"
          >
            {({ isActive }) => (
              <>
                <Users
                  className={`w-5 h-5 shrink-0 ${
                    isActive ? 'text-[#d614e6]' : 'text-teal-700'
                  }`}
                />
                <span className={`flex-1 truncate tracking-wide ${isCollapsed ? 'lg:hidden' : ''}`}>
                  Office Employee List
                </span>
              </>
            )}
          </NavLink>
        )}
      </nav>

      {/* Bottom User Profile & Logout */}
      <div className="p-2.5 border-t border-[#a8c9ba] bg-[#C1D8C3] shrink-0">
        <div className={`mb-2 px-3 py-2 rounded bg-white/85 text-xs border border-[#a8c9ba] shadow-2xs ${isCollapsed ? 'lg:hidden' : ''}`}>
          <p className="font-bold text-[#063832] truncate">{user?.name || 'Employee'}</p>
          <p className="text-[11px] text-[#215a50] truncate">{user?.designation || user?.role || 'Staff'} ({user?.role || 'Staff'})</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center ${
            isCollapsed ? 'lg:justify-center lg:p-2.5 p-2 gap-2.5' : 'gap-3 px-3 py-2'
          } rounded-lg text-xs font-bold text-rose-700 hover:bg-rose-100 hover:text-rose-900 transition-colors cursor-pointer`}
          title="Logout"
        >
          <LogOut className="w-5 h-5 shrink-0 text-rose-600" />
          <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>Logout</span>
        </button>
      </div>
    </aside>
  );
};
