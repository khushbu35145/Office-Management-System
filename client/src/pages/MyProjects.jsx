import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderCheck,
  Plus,
  Calendar,
  Users,
  ArrowRight,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-react';
import api from '../services/api';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { formatIndianDate } from '../utils/dateUtils';
import { useAuth } from '../context/AuthContext';

export const MyProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchMyProjects = async () => {
    try {
      const res = await api.get('/projects/my');
      if (res.data.success) {
        setProjects(res.data.projects);
      }
    } catch (err) {
      console.error('Error fetching my projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sessionStorage.setItem('lastProjectSection', '/my-projects');
    fetchMyProjects();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">My Projects</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#15803d] text-white">
              {projects.length} Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Projects where you are the project owner or an assigned team member.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
                viewMode === 'table' ? 'bg-white shadow-2xs text-[#15803d] font-bold' : 'text-slate-500'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
              <span className="text-[11px]">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded flex items-center gap-1 transition-colors ${
                viewMode === 'cards' ? 'bg-white shadow-2xs text-[#15803d] font-bold' : 'text-slate-500'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="text-[11px]">Cards</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/all-projects')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading your projects...</div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="No Projects Assigned"
          description="You are not assigned as owner or team member on any projects yet."
          action={
            <button
              onClick={() => navigate('/all-projects')}
              className="px-3.5 py-2 bg-[#15803d] text-white text-xs font-semibold rounded-lg hover:bg-[#166534]"
            >
              Browse All Projects
            </button>
          }
        />
      ) : viewMode === 'table' ? (
        /* EXACT TENDER ERP FORMAT TABLE */
        <Table
          headers={[
            'Project Name',
            'Project Client',
            'Start & End Date',
            'Team Members',
            'Task Progress',
            'Action',
          ]}
          totalRow={
            <>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                TOTAL
              </td>
              <td colSpan={4} className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]">
                {projects.length} Assigned Projects |{' '}
                {projects.reduce((acc, p) => acc + (p.stats?.totalTasks || 0), 0)} Total Tasks ({' '}
                {projects.reduce((acc, p) => acc + (p.stats?.completedTasks || 0), 0)} Completed)
              </td>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
              <td className="border border-black px-3 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
            </>
          }
        >
          {projects.map((p, index) => {
            const stats = p.stats || {
              totalTasks: 0,
              completedTasks: 0,
              progressPercent: 0,
            };
            const isOwner = p.projectOwner?._id === user?._id;

            return (
              <TableRow key={p._id} index={index}>
                <TableCell align="center" isBold className="w-14">
                  {index + 1}
                </TableCell>

                <TableCell align="left" isBold>
                  <div className="flex items-center gap-2">
                    <span
                      onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/my-projects' } })}
                      className="cursor-pointer hover:text-[#15803d] hover:underline text-black"
                    >
                      {p.projectName}
                    </span>
                    {isOwner ? (
                      <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900 border border-emerald-400">
                        Owner
                      </span>
                    ) : (
                      <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-200 text-slate-800 border border-slate-300">
                        Member
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell align="left">
                  <span className="font-semibold text-black">
                    {p.projectClient?.name || p.projectOwner?.name || 'Unassigned'}
                  </span>
                  {(p.projectClient?.role || p.projectOwner?.designation || p.projectOwner?.role) && (
                    <span className="block text-[11px] text-slate-600 font-normal">
                      {p.projectClient?.name
                        ? p.projectClient?.role || 'Client'
                        : p.projectOwner?.designation || p.projectOwner?.role}
                    </span>
                  )}
                </TableCell>

                {/* Start & End Date */}
                <TableCell align="center" nowrap>
                  <div className="font-semibold text-black">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                    {formatIndianDate(p.startDate)}
                  </div>
                  <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">End:</span>
                    {p.endDate ? (
                      <span className="font-semibold text-black">{formatIndianDate(p.endDate)}</span>
                    ) : (
                      <span className="text-rose-600 font-bold">No Deadline</span>
                    )}
                  </div>
                  {p.deadlineExtensionCount > 0 && (
                    <span
                      className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300"
                      title={`Deadline extended ${p.deadlineExtensionCount} time(s)`}
                    >
                      Ext: {p.deadlineExtensionCount}x
                    </span>
                  )}
                </TableCell>

                <TableCell align="center">
                  <div className="flex items-center justify-center gap-1.5">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {p.members?.slice(0, 4).map((m) => (
                        <div
                          key={m._id}
                          className="w-6 h-6 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-[10px] font-bold border border-black"
                          title={`${m.name} (${m.designation})`}
                        >
                          {m.name[0]}
                        </div>
                      ))}
                    </div>
                    {p.members?.length > 4 && (
                      <span className="text-[11px] text-black font-bold">
                        +{p.members.length - 4}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell align="center" className="w-44">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-black font-medium">
                        {stats.completedTasks}/{stats.totalTasks} Done
                      </span>
                      <span className="font-bold text-[#15803d]">{stats.progressPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden border border-black/20">
                      <div
                        className="bg-[#15803d] h-1.5 rounded-full transition-all"
                        style={{ width: `${stats.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </TableCell>

                <TableCell align="center" nowrap className="w-32">
                  <button
                    type="button"
                    onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/my-projects' } })}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#15803d] hover:bg-[#166534] text-white text-xs font-semibold transition-colors shadow-2xs whitespace-nowrap"
                  >
                    <span>Task Manage</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      ) : (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => {
            const stats = p.stats || {
              totalTasks: 0,
              completedTasks: 0,
              progressPercent: 0,
            };

            const isOwner = p.projectOwner?._id === user?._id;

            return (
              <div
                key={p._id}
                onClick={() => navigate(`/projects/${p._id}`, { state: { from: '/my-projects' } })}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-1">
                      {p.projectName}
                    </h3>
                    {isOwner ? (
                      <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        Owner
                      </span>
                    ) : (
                      <span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        Member
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    Client:{' '}
                    <span className="font-medium text-slate-700">
                      {p.projectClient?.name || p.projectOwner?.name || 'Unassigned'}
                    </span>
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Start: {formatIndianDate(p.startDate)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span>End: {formatIndianDate(p.endDate)}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {p.members?.slice(0, 4).map((m) => (
                        <div
                          key={m._id}
                          className="w-6 h-6 rounded-full bg-[#0a332d] text-white flex items-center justify-center text-[10px] font-bold border-2 border-white shadow-2xs"
                          title={`${m.name} (${m.designation})`}
                        >
                          {m.name[0]}
                        </div>
                      ))}
                    </div>
                    {p.members?.length > 4 && (
                      <span className="text-[11px] text-slate-400 font-medium">
                        +{p.members.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-500 font-medium">Task Progress</span>
                    <span className="font-bold text-[#15803d]">{stats.progressPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[#15803d] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${stats.progressPercent}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{stats.completedTasks} of {stats.totalTasks} completed</span>
                    <span className="text-[#15803d] font-semibold flex items-center gap-0.5">
                      Manage Tasks <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
