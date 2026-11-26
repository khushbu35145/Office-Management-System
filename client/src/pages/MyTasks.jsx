import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ListTodo,
  Filter,
  Calendar,
  ClockAlert,
  ArrowRight,
  History,
  FolderKanban,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { StatusBadge, OverdueBadge } from '../components/Badge';
import { TaskHistoryModal } from '../components/TaskHistoryModal';
import {
  formatIndianDate,
  formatIndianTimeOnly,
  getOverdueDays,
  formatRemainingTime,
} from '../utils/dateUtils';

export const MyTasks = () => {
  const [tasks, setTasks] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [historyTaskId, setHistoryTaskId] = useState(null);

  const navigate = useNavigate();

  const fetchTasksAndProjects = async () => {
    try {
      setLoading(true);
      const [tasksRes, projectsRes] = await Promise.all([
        api.get('/tasks/my'),
        api.get('/projects/my'),
      ]);

      let allTasks = [];
      if (tasksRes.data.success) {
        allTasks = tasksRes.data.tasks;
        setTasks(allTasks);
      }

      let projects = [];
      if (projectsRes.data.success && projectsRes.data.projects) {
        projects = [...projectsRes.data.projects];
      }

      // Merge any projects from tasks that might not be in my-projects
      const existingIds = new Set(projects.map((p) => p._id));
      allTasks.forEach((t) => {
        if (t.projectId && t.projectId._id && !existingIds.has(t.projectId._id)) {
          projects.push(t.projectId);
          existingIds.add(t.projectId._id);
        }
      });

      setProjectsList(projects);
    } catch (err) {
      console.error('Error fetching tasks and projects:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    sessionStorage.setItem('lastProjectSection', '/my-tasks');
    fetchTasksAndProjects();
  }, []);

  // Filter tasks: project-wise and status-wise
  const filteredTasks = tasks
    .filter((t) => {
      // Must match selected project
      if (selectedProjectId && selectedProjectId !== 'ALL') {
        const tProjId = t.projectId?._id || t.projectId;
        if (tProjId !== selectedProjectId) return false;
      } else if (!selectedProjectId) {
        // If no project is selected, do not show tasks all together
        return false;
      }

      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      return matchesStatus;
    })
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const selectedProject = projectsList.find((p) => p._id === selectedProjectId);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">View All Tasks</h2>
            <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#15803d] text-white">
              {selectedProjectId && selectedProjectId !== 'ALL'
                ? `${filteredTasks.length} in Project`
                : selectedProjectId === 'ALL'
                ? `${filteredTasks.length} Total`
                : 'Project Filter'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a project from the dropdown below to view its tasks.
          </p>
        </div>

        {/* Project Selector Dropdown & Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Project Dropdown */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <FolderKanban className="w-4 h-4 text-[#15803d] shrink-0" />
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full sm:w-64 px-3 py-1.5 rounded-lg border-2 border-[#15803d] text-xs font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs cursor-pointer"
            >
              <option value="">-- Select Project (Filter) --</option>
              {projectsList.map((p) => {
                const count = tasks.filter((t) => (t.projectId?._id || t.projectId) === p._id).length;
                return (
                  <option key={p._id} value={p._id}>
                    {p.projectName} ({count} tasks)
                  </option>
                );
              })}
              <option value="ALL">Show All Projects (Combined)</option>
            </select>
          </div>

          {/* Status Filter Buttons (visible when a project is chosen) */}
          {selectedProjectId && (
            <div className="flex flex-wrap items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs w-full sm:w-auto">
              {[
                { key: 'ALL', label: 'All' },
                { key: 'New', label: 'New' },
                { key: 'Pending', label: 'Pending' },
                { key: 'Work in Progress', label: 'In Progress' },
                { key: 'Finish', label: 'Completed (Pending)' },
                { key: 'Completed', label: 'Finish' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors cursor-pointer ${
                    statusFilter === key
                      ? 'bg-[#15803d] text-white shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Selected Project Highlight Banner */}
      {selectedProject && selectedProjectId !== 'ALL' && (
        <div className="bg-emerald-50/90 border-2 border-emerald-300 p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-6 h-6 rounded bg-[#15803d] text-white flex items-center justify-center shrink-0">
              <FolderKanban className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-slate-500 font-medium">Selected Project: </span>
              <strong className="text-slate-900 font-bold text-sm">{selectedProject.projectName}</strong>
            </div>
            {selectedProject.projectOwner?.name && (
              <span className="text-slate-500">
                &bull; Owner: <strong className="text-slate-700">{selectedProject.projectOwner.name}</strong>
              </span>
            )}
            {selectedProject.endDate && (
              <span className="text-slate-500">
                &bull; Deadline: <strong className="text-slate-700">{formatIndianDate(selectedProject.endDate)}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-md font-bold bg-white text-[#15803d] border border-emerald-300 shadow-2xs">
              {filteredTasks.length} Task(s) in this project
            </span>
            <button
              type="button"
              onClick={() => navigate(`/projects/${selectedProject._id}`, { state: { from: '/my-tasks' } })}
              className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#15803d] hover:bg-[#166534] text-white text-xs font-bold transition-colors shadow-2xs"
            >
              <span>Open Project Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400 bg-white rounded-xl border border-slate-200">
          Loading tasks and projects...
        </div>
      ) : !selectedProjectId ? (
        /* Prompt Card when no project is selected */
        <div className="py-16 text-center bg-white rounded-xl border border-slate-200 p-8 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#15803d] flex items-center justify-center mx-auto mb-3.5 border-2 border-emerald-200 shadow-2xs">
            <FolderKanban className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-800">Select a Project to View Tasks</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Aap upar diye gaye dropdown se apna project select karein. Select kiye gaye project ke sabhi tasks yaha filter hokar display honge.
          </p>
          {projectsList.length > 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2 max-w-xl mx-auto">
              {projectsList.map((p) => {
                const count = tasks.filter((t) => (t.projectId?._id || t.projectId) === p._id).length;
                return (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => setSelectedProjectId(p._id)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-50/90 hover:bg-emerald-100 text-[#063832] border border-emerald-300 text-xs font-bold transition-all shadow-2xs hover:scale-[1.02] flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderKanban className="w-3.5 h-3.5 text-[#15803d]" />
                    <span>{p.projectName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-200 text-[#063832] text-[10px]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          title="No Tasks Found in Selected Project"
          description={
            statusFilter !== 'ALL'
              ? 'Is status filter ke anusar is project me koi task nahi mila.'
              : 'Is project ke andar abhi koi task assign nahi hai.'
          }
        />
      ) : (
        /* EXACT TENDER ERP FORMAT TABLE */
        <Table
          headers={[
            'Task Code',
            'Task Name',
            'Project Name',
            'Status',
            'Start & Deadline Date',
            'Remaining Time',
            'Actions',
          ]}
          totalRow={
            <>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                TOTAL
              </td>
              <td colSpan={6} className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]">
                {filteredTasks.length} Assigned Tasks |{' '}
                {filteredTasks.filter((t) => t.isOverdue || getOverdueDays(t.deadline, t.status) > 0).length} Overdue |{' '}
                {filteredTasks.filter((t) => t.status === 'Completed').length} Completed
              </td>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
            </>
          }
        >
          {filteredTasks.map((t, index) => {
            const isOverdue = t.isOverdue || getOverdueDays(t.deadline, t.status) > 0;
            const overdueDays = t.overdueDays || getOverdueDays(t.deadline, t.status);
            const remaining = formatRemainingTime(t.deadline, t.status, t.projectId?.endDate);

            return (
              <TableRow key={t._id} index={index}>
                <TableCell align="center" isBold className="w-14">
                  {index + 1}
                </TableCell>

                <TableCell align="center" nowrap className="text-black font-mono font-bold text-[11px] w-24">
                  {t.taskCode || 'TSK'}
                </TableCell>

                <TableCell align="left" isBold>
                  <span className="text-black">{t.taskName}</span>
                </TableCell>

                <TableCell align="left">
                  {t.projectId ? (
                    <Link
                      to={`/projects/${t.projectId._id}`}
                      state={{ from: '/my-tasks' }}
                      className="text-[#15803d] hover:underline font-semibold flex items-center gap-1"
                    >
                      <span className="truncate max-w-[160px]">{t.projectId.projectName}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </Link>
                  ) : (
                    <span className="text-slate-400">-</span>
                  )}
                </TableCell>

                <TableCell align="center" nowrap>
                  {isOverdue ? (
                    <OverdueBadge days={overdueDays} />
                  ) : (
                    <StatusBadge status={t.status} />
                  )}
                </TableCell>

                <TableCell align="center" nowrap>
                  <div className="font-semibold text-black">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                    {t.actualStartDate || t.plannedStartDate
                      ? formatIndianDate(t.actualStartDate || t.plannedStartDate)
                      : '-'}
                  </div>
                  <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                    {t.deadline ? (
                      <span className="font-semibold text-black">{formatIndianDate(t.deadline)}</span>
                    ) : (
                      <span className="text-rose-600 font-bold">No Deadline</span>
                    )}
                  </div>
                </TableCell>

                <TableCell
                  align="center"
                  nowrap
                  isDanger={remaining.isOverdue || remaining.isMissing}
                  className={remaining.isCompleted ? 'text-[#15803d] font-bold' : ''}
                >
                  {remaining.formatted}
                </TableCell>

                <TableCell align="center" nowrap className="w-32">
                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHistoryTaskId(t._id)}
                      className="px-2 py-1 rounded text-black bg-white hover:bg-slate-100 flex items-center gap-1 border border-black shadow-2xs text-[11px] font-semibold"
                      title="View History Timeline"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Timeline</span>
                    </button>
                    {t.projectId && (
                      <button
                        type="button"
                        onClick={() => navigate(`/projects/${t.projectId._id}`, { state: { from: '/my-tasks' } })}
                        className="px-2.5 py-1 rounded bg-[#15803d] hover:bg-[#166534] text-white font-semibold shadow-2xs text-[11px] whitespace-nowrap"
                      >
                        Task Manage
                      </button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </Table>
      )}

      {/* Task History Modal */}
      {historyTaskId && (
        <TaskHistoryModal
          taskId={historyTaskId}
          isOpen={!!historyTaskId}
          onClose={() => setHistoryTaskId(null)}
        />
      )}
    </div>
  );
};
