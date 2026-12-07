import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Calendar,
  ArrowRight,
  Activity,
  ListTodo,
  Layers,
  Users,
  Sparkles,
  PlayCircle,
  CheckSquare,
  AlertCircle,
} from 'lucide-react';
import { StatusBadge } from './Badge';
import { EmptyState } from './Table';
import { formatIndianDate, formatIndianTimeOnly, getOverdueDays } from '../utils/dateUtils';

/**
 * Dedicated Portal Dashboard rendered when the logged-in user has role === 'New Client'.
 */
export const ClientDashboard = ({ data, user }) => {
  const navigate = useNavigate();

  const stats = data?.stats || {};
  const clientProjects = data?.recentProjects || [];
  const clientTasks = data?.recentlyAddedTasks || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentActivities = data?.recentActivities || [];

  const totalTasks = stats.totalTasks || 0;
  const completedTasks = stats.completedTasks || 0;
  const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const activeWorkCount =
    (stats.newTasks || 0) + (stats.pendingTasks || 0) + (stats.workInProgress || 0);

  return (
    <div className="space-y-6 pb-8">
      {/* 1. CLIENT PORTAL HERO BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-sky-900 text-white p-6 shadow-md border border-indigo-800/40 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div className="absolute -top-12 -right-12 w-52 h-52 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-52 h-52 rounded-full bg-indigo-400/15 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white">
              Welcome, {user?.name || 'Client'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-400/20 text-sky-100 border border-sky-300/30 tracking-wider uppercase">
              CLIENT PORTAL
            </span>
          </div>
          <p className="text-xs text-sky-100/85 mt-1.5 font-medium max-w-xl leading-relaxed">
            Live status of your projects, deliverable milestones, and task completion progress.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <Link
            to="/my-projects"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-sky-50 text-xs font-bold shadow-sm transition-all shrink-0"
          >
            <Briefcase className="w-4 h-4 text-indigo-700" />
            <span>My Projects</span>
          </Link>
          <Link
            to="/my-tasks"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/25 backdrop-blur-xs transition-all shrink-0"
          >
            <ListTodo className="w-4 h-4 text-sky-200" />
            <span>View Project Tasks</span>
          </Link>
        </div>
      </div>

      {/* 2. CLIENT KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/my-projects')}
          className="bg-white rounded-2xl border border-indigo-200/80 p-5 shadow-2xs hover:shadow-md hover:border-indigo-400 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Your Projects
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-3">{stats.myProjects || 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">Active projects in your portfolio</p>
        </div>

        <div className="bg-white rounded-2xl border border-sky-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Overall Progress
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-sky-900 mt-3">{overallProgress}%</p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-gradient-to-r from-sky-500 to-indigo-600 h-1.5 rounded-full transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        <div
          onClick={() => navigate('/my-tasks')}
          className="bg-white rounded-2xl border border-amber-200/80 p-5 shadow-2xs hover:shadow-md hover:border-amber-400 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Work Underway
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <PlayCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-slate-900 mt-3">{activeWorkCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats.finishTasks || 0} task(s) in final review
          </p>
        </div>

        <div
          onClick={() => navigate('/my-tasks')}
          className="bg-white rounded-2xl border border-emerald-200/80 p-5 shadow-2xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Delivered Tasks
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-black text-emerald-800 mt-3">{completedTasks}</p>
          <p className="text-[11px] text-slate-500 mt-1">Out of {totalTasks} total deliverables</p>
        </div>
      </div>

      {/* 3. YOUR PROJECTS PROGRESS CARDS */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-black text-slate-900">Your Project Progress</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any project to inspect task stages, timelines, or export reports
            </p>
          </div>
          <Link
            to="/my-projects"
            className="text-xs font-bold text-indigo-700 hover:underline flex items-center gap-1"
          >
            <span>All Your Projects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {clientProjects.length === 0 ? (
          <EmptyState
            title="No Projects Assigned Yet"
            description="Your projects will appear here once assigned to your client account."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clientProjects.map((p) => (
              <div
                key={p._id}
                onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/dashboard' } })}
                className="p-4 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50/70 to-white hover:border-indigo-300 hover:shadow-sm transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{p.projectName}</h4>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        Start: {formatIndianDate(p.startDate)}
                      </span>
                      <span>
                        Target: {p.endDate ? formatIndianDate(p.endDate) : 'Not set'}
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-indigo-50 text-indigo-800 border border-indigo-200 shrink-0">
                    {p.progress || 0}% Done
                  </span>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-indigo-600 to-sky-500 h-2 rounded-full transition-all"
                    style={{ width: `${p.progress || 0}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{p.membersCount || 0} Team Member(s)</span>
                  </span>
                  <span className="font-bold text-slate-700">
                    <span className="text-emerald-700">{p.completedTasks || 0}</span> /{' '}
                    {p.totalTasks || 0} Completed
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. DELIVERABLE SNAPSHOT & UPDATES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Deliverables */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center">
                <CheckSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Recent Deliverables</h3>
                <p className="text-xs text-slate-500">Latest tasks in your projects</p>
              </div>
            </div>
            <Link
              to="/my-tasks"
              className="text-xs font-bold text-indigo-700 hover:underline flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {clientTasks.length === 0 ? (
            <EmptyState
              title="No Tasks Yet"
              description="Deliverables for your projects will show up here."
            />
          ) : (
            <div className="space-y-2.5">
              {clientTasks.map((t) => {
                const overdue = getOverdueDays(t.deadline, t.status) > 0;
                return (
                  <div
                    key={t._id}
                    onClick={() =>
                      t.projectId?._id &&
                      navigate(`/projects/${t.projectId._id}`, { state: { from: '/dashboard' } })
                    }
                    className="p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 bg-slate-50/50 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 truncate">{t.taskName}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {t.projectId?.projectName || 'Project'}
                        {t.deadline ? ` • Due ${formatIndianDate(t.deadline)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {overdue && <AlertCircle className="w-3.5 h-3.5 text-rose-600" />}
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Milestones & Project Activity */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Recent Project Updates</h3>
                  <p className="text-xs text-slate-500">Latest progress on your projects</p>
                </div>
              </div>
              {upcomingDeadlines.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  <Clock className="w-3 h-3" />
                  {upcomingDeadlines.length} Upcoming Due
                </span>
              )}
            </div>

            {recentActivities.length === 0 ? (
              <EmptyState
                title="No Updates Yet"
                description="Progress updates will appear as the team works on your tasks."
              />
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1 divide-y divide-slate-100">
                {recentActivities.map((act, idx) => (
                  <div key={idx} className="pt-2.5 first:pt-0 text-xs">
                    <p className="text-slate-800">
                      <span className="font-bold text-slate-900">
                        {act.changedBy?.name || 'Team'}
                      </span>{' '}
                      <span className="text-slate-500">{act.action?.toLowerCase()}:</span>{' '}
                      <span className="font-semibold text-slate-900">
                        {act.taskId?.taskName || 'Task'}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatIndianDate(act.date)} at {formatIndianTimeOnly(act.date)}
                      {act.taskId?.projectId?.projectName
                        ? ` • ${act.taskId.projectId.projectName}`
                        : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
