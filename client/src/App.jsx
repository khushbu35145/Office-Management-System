import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';

import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { AllProjects } from './pages/AllProjects';
import { MyProjects } from './pages/MyProjects';
import { ProjectDetails } from './pages/ProjectDetails';
import { MyTasks } from './pages/MyTasks';
import { TimeExceeded } from './pages/TimeExceeded';
import { Employees } from './pages/Employees';
import { Notifications } from './pages/Notifications';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-2 text-slate-500 text-xs">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Authenticating workspace session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Application Workspace */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="all-projects" element={<AllProjects />} />
            <Route path="my-projects" element={<MyProjects />} />
            <Route path="projects/:id" element={<ProjectDetails />} />
            <Route path="my-tasks" element={<MyTasks />} />
            <Route path="time-exceeded" element={<TimeExceeded />} />
            <Route path="employees" element={<Employees />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
