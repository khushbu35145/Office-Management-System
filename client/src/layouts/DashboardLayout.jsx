import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';

export const DashboardLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();

  // Automatically close mobile drawer when navigating between pages
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  // Determine current page title based on route
  const getPageTitle = (pathname) => {
    if (pathname.includes('/dashboard')) return 'Dashboard Overview';
    if (pathname.includes('/all-projects')) return 'All Company Projects';
    if (pathname.includes('/my-projects')) return 'My Assigned Projects';
    if (pathname.includes('/projects/')) return 'Project Workspace';
    if (pathname.includes('/my-tasks')) return 'View All Tasks';
    if (pathname.includes('/time-exceeded')) return 'View Time Overdue';
    if (pathname.includes('/employees')) return 'Office Employee List';
    if (pathname.includes('/notifications')) return 'Notification Center';
    return 'Office Task Management';
  };

  const toggleSidebar = () => {
    setIsCollapsed((prev) => !prev);
  };

  const toggleMobileSidebar = () => {
    setIsMobileOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex relative overflow-x-hidden">
      {/* Mobile Drawer Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 bg-slate-900/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar: Slides in on mobile (<lg), pinned with w-64 or w-16 on desktop (lg+) */}
      <Sidebar
        isCollapsed={isCollapsed}
        toggleCollapse={toggleSidebar}
        isMobileOpen={isMobileOpen}
        closeMobile={() => setIsMobileOpen(false)}
      />

      {/* Main Content Area: Full-width ml-0 on mobile/tablet, lg:ml-64 or lg:ml-16 on desktop */}
      <div
        className={`flex-1 flex flex-col min-h-screen w-full transition-all duration-300 ease-in-out ml-0 ${
          isCollapsed ? 'lg:ml-16' : 'lg:ml-64'
        }`}
      >
        <Header
          onToggleSidebar={toggleSidebar}
          onToggleMobileSidebar={toggleMobileSidebar}
          isCollapsed={isCollapsed}
          pageTitle={getPageTitle(location.pathname)}
        />
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-7xl w-full mx-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
