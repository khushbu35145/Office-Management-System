import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  FolderCheck,
  Users,
  ListTodo,
  Sparkles,
  Clock,
  PlayCircle,
  CheckCircle2,
  CheckSquare,
  ClockAlert,
  Calendar,
  ArrowRight,
  TrendingUp,
  Activity,
  Plus,
  Check,
  X,
  FileEdit,
} from 'lucide-react';
import api from '../services/api';
import { StatCard } from '../components/StatCard';
import { StatusBadge, OverdueBadge } from '../components/Badge';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { formatIndianDate, formatIndianTimeOnly, getOverdueDays } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';
import { ClientDashboard } from '../components/ClientDashboard';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/dashboard');
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3 text-slate-500 text-xs font-medium">
          <div className="w-9 h-9 border-3 border-[#15803d] border-t-transparent rounded-full animate-spin"></div>
          <span className="font-semibold text-slate-600">Loading dynamic dashboard metrics...</span>
        </div>
      </div>
    );
  }

  if (user?.role === 'New Client') {
    return <ClientDashboard data={data} user={user} />;
  }

  const stats = data?.stats || {};
  const recentProjects = data?.recentProjects || [];
  const recentActivities = data?.recentActivities || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentlyAddedTasks = data?.recentlyAddedTasks || [];

  // Helper for activity timeline icon badges
  const getActivityIcon = (action = '') => {
    const act = action.toLowerCase();
    if (act.includes('created') || act.includes('added')) {
      return { icon: Plus, bg: 'bg-sky-500 text-white' };
    }
    if (act.includes('start') || act.includes('progress')) {
      return { icon: PlayCircle, bg: 'bg-indigo-600 text-white' };
    }
    if (act.includes('finish') || act.includes('complete')) {
      return { icon: CheckSquare, bg: 'bg-purple-600 text-white' };
    }
    if (act.includes('approve')) {
      return { icon: Check, bg: 'bg-[#15803d] text-white' };
    }
    if (act.includes('reject')) {
      return { icon: X, bg: 'bg-rose-600 text-white' };
    }
    return { icon: FileEdit, bg: 'bg-slate-700 text-white' };
  };

  return (
    <div className="space-y-6 pb-8">
      {/* 1. EXECUTIVE WELCOME HERO BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#063832] via-[#094c44] to-[#15803d] text-white p-6 shadow-md border border-emerald-900/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        {/* Subtle decorative background glows */}
        <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none"></div>
        <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-teal-400/10 blur-2xl pointer-events-none"></div>

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>Welcome, {user?.name || 'Employee'}</span>
              <span className="text-xl">👋</span>
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-white/20 text-emerald-100 border border-white/25 backdrop-blur-xs tracking-wider uppercase">
              OFFICE OVERVIEW
            </span>
          </div>
          <p className="text-xs text-emerald-100/90 mt-1.5 font-medium max-w-xl leading-relaxed">
            High-level overview of company projects, task lifecycle pipeline, and deadline tracking.
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <Link
            to="/all-projects"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#063832] hover:bg-emerald-50 text-xs font-bold shadow-sm transition-all duration-150 transform hover:-translate-y-0.5 shrink-0 cursor-pointer"
          >
            <FolderKanban className="w-4 h-4 text-[#15803d]" />
            <span>All Projects</span>
          </Link>
          <Link
            to="/my-projects"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 backdrop-blur-xs transition-all duration-150 transform hover:-translate-y-0.5 shrink-0 cursor-pointer"
          >
            <FolderCheck className="w-4 h-4 text-emerald-200" />
            <span>My Projects</span>
          </Link>
          <Link
            to="/my-tasks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 backdrop-blur-xs transition-all duration-150 transform hover:-translate-y-0.5 shrink-0 cursor-pointer"
          >
            <ListTodo className="w-4 h-4 text-sky-200" />
            <span>View All Tasks</span>
          </Link>
        </div>
      </div>

      {/* 2. PRIMARY EXECUTIVE KPI CARDS (4 Distinctive Colorful Cards) */}
      <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Projects (Vibrant Blue/Sky) */}
          <StatCard
            title="Total Projects"
            value={stats.totalProjects}
            icon={FolderKanban}
            color="navy"
            subtitle="All active company projects"
            onClick={() => navigate('/all-projects')}
          />

          {/* Card 2: My Projects (Fresh Emerald) */}
          <StatCard
            title="My Projects"
            value={stats.myProjects}
            icon={FolderCheck}
            color="emerald"
            subtitle="Projects assigned to you"
            onClick={() => navigate('/my-projects')}
          />

          {/* Card 3: Total Employees (Purple/Indigo) */}
          <StatCard
            title="Total Employees"
            value={stats.totalEmployees}
            icon={Users}
            color="purple"
            subtitle="Active directory staff members"
            onClick={() => navigate('/employees')}
          />

          {/* Card 4: Time Exceeded (Deadline Alert - Rose/Red) */}
          <StatCard
            title="Time Exceeded"
            value={stats.timeExceeded}
            icon={ClockAlert}
            color="rose"
            subtitle={
              stats.timeExceeded > 0
                ? `${stats.timeExceeded} overdue task(s) require action`
                : 'All tasks within scheduled deadline'
            }
            badge={
              stats.timeExceeded > 0 ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-xs animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                  Action Needed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                  On Track
                </span>
              )
            }
            onClick={() => navigate('/time-exceeded')}
          />
        </div>
      </div>

      {/* 3. TASK LIFECYCLE WORKFLOW PIPELINE (6 Colorful Interactive Stage Cards) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>Task Workflow Pipeline</span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-[#15803d] border border-emerald-200">
                {stats.totalTasks || 0} Total Workload
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              Sequential stages of task execution from creation to final finish delivery.
            </p>
          </div>
          <Link
            to="/my-tasks"
            className="text-xs font-bold text-[#15803d] hover:text-[#166534] hover:underline flex items-center gap-1 transition-colors"
          >
            <span>View All Tasks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* 6-Step Pipeline Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* Stage 0: Total Tasks */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-slate-300/80 bg-gradient-to-br from-slate-100/90 via-slate-50 to-white hover:border-slate-400 hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">Total Tasks</span>
              <div className="w-6 h-6 rounded-lg bg-slate-800 text-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                <ListTodo className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 mt-2">{stats.totalTasks || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-full">
                100% Volume
              </span>
            </div>
          </div>

          {/* Stage 1: New Tasks */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-sky-300 bg-gradient-to-br from-sky-50 via-blue-50/50 to-white hover:border-sky-400 hover:shadow-md hover:shadow-sky-500/10 transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-sky-900 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">1. New Tasks</span>
              <div className="w-6 h-6 rounded-lg bg-sky-500 text-white flex items-center justify-center shadow-xs shadow-sky-500/30 group-hover:scale-105 transition-transform">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-sky-950 mt-2">{stats.newTasks || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-sky-700 bg-sky-100/90 px-2 py-0.5 rounded-full border border-sky-200">
                Fresh / Unplanned
              </span>
            </div>
          </div>

          {/* Stage 2: Pending Tasks */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/50 to-white hover:border-amber-400 hover:shadow-md hover:shadow-amber-500/10 transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-amber-900 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">2. Pending</span>
              <div className="w-6 h-6 rounded-lg bg-amber-500 text-white flex items-center justify-center shadow-xs shadow-amber-500/30 group-hover:scale-105 transition-transform">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-amber-950 mt-2">{stats.pendingTasks || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-200">
                Ready to start
              </span>
            </div>
          </div>

          {/* Stage 3: Work in Progress */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-indigo-300 bg-gradient-to-br from-indigo-50 via-violet-50/50 to-white hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/10 transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-indigo-900 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">3. In Progress</span>
              <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs shadow-indigo-500/30 group-hover:scale-105 transition-transform">
                <PlayCircle className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-indigo-950 mt-2">{stats.workInProgress || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/90 px-2 py-0.5 rounded-full border border-indigo-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
                Active Work
              </span>
            </div>
          </div>

          {/* Stage 4: Completed Tasks (Pending Approval) */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-purple-300 bg-gradient-to-br from-purple-50 via-fuchsia-50/50 to-white hover:border-purple-400 hover:shadow-md hover:shadow-purple-500/10 transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-purple-900 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">4. Completed</span>
              <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center shadow-xs shadow-purple-500/30 group-hover:scale-105 transition-transform">
                <CheckSquare className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-purple-950 mt-2">{stats.finishTasks || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-purple-700 bg-purple-100/90 px-2 py-0.5 rounded-full border border-purple-200">
                Pending Approval
              </span>
            </div>
          </div>

          {/* Stage 5: Finish Tasks (Delivered) */}
          <div
            onClick={() => navigate('/my-tasks')}
            className="group p-3.5 rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white hover:border-emerald-400 hover:shadow-md hover:shadow-emerald-500/10 transform hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs text-emerald-900 font-bold mb-1">
              <span className="truncate uppercase text-[10px] tracking-wider">5. Finish</span>
              <div className="w-6 h-6 rounded-lg bg-[#15803d] text-white flex items-center justify-center shadow-xs shadow-emerald-500/30 group-hover:scale-105 transition-transform">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-2xl font-black text-emerald-950 mt-2">{stats.completedTasks || 0}</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full border border-emerald-200">
                Delivered
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. RECENT PROJECTS & UPCOMING DEADLINES (2 Clean Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* RECENT PROJECTS */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Recent Projects</h3>
                  <p className="text-xs text-slate-500">Ongoing company project portfolios</p>
                </div>
              </div>
              <Link
                to="/all-projects"
                className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentProjects.length === 0 ? (
              <EmptyState title="No Projects" description="Create a new project to start tracking tasks." />
            ) : (
              <div className="space-y-3">
                {recentProjects.map((p) => (
                  <div
                    key={p._id}
                    onClick={() => navigate(`/projects/${p._id}`)}
                    className="p-3.5 rounded-xl border border-slate-200/90 bg-gradient-to-r from-slate-50/80 to-white hover:bg-emerald-50/40 hover:border-emerald-300 hover:shadow-xs cursor-pointer transition-all duration-150"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        {p.projectName}
                      </span>
                      <span className="text-xs font-black text-[#15803d] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {p.progress || 0}%
                      </span>
                    </div>

                    {/* Gradient Progress Bar */}
                    <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2.5 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${p.progress || 0}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Client:{' '}
                        <strong className="text-slate-800">
                          {p.projectClient?.name || p.projectOwner?.name || 'Unassigned'}
                        </strong>
                      </span>
                      <span>
                        <strong className="text-[#15803d] font-bold">{p.completedTasks || 0}</strong>/{p.totalTasks || 0} Tasks Done
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* UPCOMING DEADLINES */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                  <ClockAlert className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Upcoming Deadlines</h3>
                  <p className="text-xs text-slate-500">Tasks approaching deadline within 7 days</p>
                </div>
              </div>
              <Link
                to="/my-tasks"
                className="text-xs font-bold text-[#15803d] hover:underline flex items-center gap-1"
              >
                <span>Task queue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <EmptyState
                title="No Approaching Deadlines"
                description="Great! All active tasks are currently well within schedule."
              />
            ) : (
              <div className="space-y-2.5">
                {upcomingDeadlines.map((t) => {
                  const isOverdue = t.isOverdue || getOverdueDays(t.deadline, t.status) > 0;
                  const daysLeft = Math.abs(getOverdueDays(t.deadline, t.status));

                  return (
                    <div
                      key={t._id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all ${
                        isOverdue
                          ? 'border-rose-200 bg-rose-50/60'
                          : 'border-amber-200/90 bg-amber-50/40'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 truncate">{t.taskName}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          Project: <strong className="text-slate-700">{t.projectId?.projectName || 'General'}</strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-100/90 border border-rose-300 px-2 py-0.5 rounded-full text-[11px]">
                            <ClockAlert className="w-3 h-3 text-rose-600" />
                            <span>Overdue ({daysLeft}d)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-100/90 border border-amber-300 px-2 py-0.5 rounded-full text-[11px]">
                            <Calendar className="w-3 h-3 text-amber-600" />
                            <span>{formatIndianDate(t.deadline)}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. RECENTLY ADDED TASKS & RECENT ACTIVITY (2 Responsive Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* RECENTLY ADDED TASKS (Tender Table) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center">
                <ListTodo className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Recently Added Tasks</h3>
                <p className="text-xs text-slate-500">Fresh tasks recorded across projects</p>
              </div>
            </div>
            <Link
              to="/my-tasks"
              className="text-xs font-bold text-[#15803d] hover:underline"
            >
              All Tasks &rarr;
            </Link>
          </div>

          {recentlyAddedTasks.length === 0 ? (
            <EmptyState title="No Tasks" description="Add tasks inside any project." />
          ) : (
            <div className="overflow-x-auto">
              <Table
                headers={['Task Name', 'Project', 'Status', 'Date']}
                totalRow={
                  <>
                    <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                      TOTAL
                    </td>
                    <td colSpan={4} className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]">
                      {recentlyAddedTasks.length} Recently Added Tasks
                    </td>
                  </>
                }
              >
                {recentlyAddedTasks.map((t, idx) => (
                  <TableRow key={t._id} index={idx}>
                    <TableCell align="center" isBold className="w-12">
                      {idx + 1}
                    </TableCell>
                    <TableCell align="left" isBold className="truncate max-w-[150px]">
                      <span className="text-black">{t.taskName}</span>
                    </TableCell>
                    <TableCell align="left" className="truncate max-w-[110px]">
                      {t.projectId ? (
                        <Link
                          to={`/projects/${t.projectId._id}`}
                          className="text-[#15803d] hover:underline font-semibold"
                        >
                          {t.projectId.projectName}
                        </Link>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </TableCell>
                    <TableCell align="center" nowrap>
                      <StatusBadge status={t.status} />
                    </TableCell>
                    <TableCell align="center" nowrap className="text-black text-xs">
                      {formatIndianDate(t.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </Table>
            </div>
          )}
        </div>

        {/* RECENT ACTIVITIES TIMELINE */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-800 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Recent Activities</h3>
                <p className="text-xs text-slate-500">Live timeline of user actions</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Feed
            </span>
          </div>

          {recentActivities.length === 0 ? (
            <EmptyState title="No Activity" description="Activities will appear as tasks move forward." />
          ) : (
            <div className="space-y-3 max-h-88 overflow-y-auto pr-1 divide-y divide-slate-100">
              {recentActivities.map((act, idx) => {
                const actBadge = getActivityIcon(act.action);
                const IconComponent = actBadge.icon;
                return (
                  <div key={idx} className="flex items-start gap-3 text-xs pt-3 first:pt-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold shrink-0 shadow-2xs ${actBadge.bg}`}>
                      <IconComponent className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 leading-snug">
                        <span className="font-bold text-slate-900">{act.changedBy?.name || 'Someone'}</span>{' '}
                        <span className="text-slate-500 font-normal">{act.action?.toLowerCase() || 'updated'}:</span>{' '}
                        <span className="font-semibold text-black">
                          {act.taskId?.taskName || 'Task'}
                        </span>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span>{formatIndianDate(act.date)} at {formatIndianTimeOnly(act.date)}</span>
                        {act.taskId?.projectId?.projectName && (
                          <>
                            <span>&bull;</span>
                            <span className="truncate text-slate-600 font-medium">{act.taskId.projectId.projectName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
