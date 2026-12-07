import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  FolderKanban,
  Calendar,
  Users,
  Plus,
  ArrowLeft,
  Clock,
  ClockAlert,
  PlayCircle,
  CheckCircle2,
  CheckSquare,
  Sparkles,
  History,
  Trash2,
  Edit2,
  UserPlus,
  AlertCircle,
  Check,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import api from '../services/api';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { Modal } from '../components/Modal';
import { StatusBadge, OverdueBadge } from '../components/Badge';
import { TaskHistoryModal } from '../components/TaskHistoryModal';
import { ProjectHistoryModal } from '../components/ProjectHistoryModal';
import {
  formatIndianDate,
  formatIndianTimeOnly,
  getTodayInputFormat,
  getOverdueDays,
  formatRemainingTime,
} from '../utils/dateUtils';
import { exportProjectTasksToExcel } from '../utils/exportExcel';
import { useAuth } from '../context/AuthContext';

export const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({});
  const [permissions, setPermissions] = useState({});
  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('New'); // 'New' | 'Pending' | 'Work in Progress' | 'Completed'

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setSelectedTaskIds([]);
    const section = document.getElementById('task-workflow-table-section');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Selected Tasks state for workflow batch actions
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);

  // Modals state
  const [isAddTasksModalOpen, setIsAddTasksModalOpen] = useState(false);
  const [isMovePendingModalOpen, setIsMovePendingModalOpen] = useState(false);
  const [isStartWorkModalOpen, setIsStartWorkModalOpen] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [submittingFinish, setSubmittingFinish] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectTargetTaskIds, setRejectTargetTaskIds] = useState([]);
  const [submittingReject, setSubmittingReject] = useState(false);
  const [submittingApprove, setSubmittingApprove] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
  const [isAddMemberModalOpen, setIsAddMemberModalOpen] = useState(false);
  const [isProjectHistoryModalOpen, setIsProjectHistoryModalOpen] = useState(false);
  const [historyTaskId, setHistoryTaskId] = useState(null);

  // Form states for Add Multiple Tasks
  const [newTaskList, setNewTaskList] = useState([{ id: 1, taskName: '', deadline: '' }]);
  const [addTaskError, setAddTaskError] = useState('');
  const [submittingTasks, setSubmittingTasks] = useState(false);

  // Form states for Move to Pending
  const [plannedStartDate, setPlannedStartDate] = useState(getTodayInputFormat());
  const [deadlineDate, setDeadlineDate] = useState('');
  const [pendingError, setPendingError] = useState('');
  const [submittingPending, setSubmittingPending] = useState(false);

  // Form states for Start Work
  const [actualStartDate, setActualStartDate] = useState(getTodayInputFormat());
  const [submittingStart, setSubmittingStart] = useState(false);

  // Form states for Complete Work
  const [completionDate, setCompletionDate] = useState(getTodayInputFormat());
  const [submittingComplete, setSubmittingComplete] = useState(false);

  // Form states for Update Project End Date
  const [editEndDate, setEditEndDate] = useState('');
  const [editProjectName, setEditProjectName] = useState('');
  const [editReason, setEditReason] = useState('');

  // Form states for Add Member
  const [selectedNewMembers, setSelectedNewMembers] = useState([]);

  const fetchProjectData = async () => {
    try {
      const [projRes, tasksRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks/project/${id}`),
      ]);

      if (projRes.data.success) {
        setProject(projRes.data.project);
        setStats(projRes.data.stats);
        setPermissions(projRes.data.permissions);
        setEditEndDate(
          projRes.data.project.endDate
            ? new Date(projRes.data.project.endDate).toISOString().split('T')[0]
            : ''
        );
        setEditProjectName(projRes.data.project.projectName);
      }

      if (tasksRes.data.success) {
        setTasks(tasksRes.data.tasks);
      }
    } catch (err) {
      console.error('Error loading project details:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      if (res.data.success) {
        setAllEmployees(res.data.employees.filter((e) => e.isActive));
      }
    } catch (err) {
      console.error('Error fetching employees:', err);
    }
  };

  useEffect(() => {
    fetchProjectData();
    fetchEmployees();
  }, [id]);

  // Auto-refresh remaining time countdown every 60 seconds
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  // Reset task selection when changing tabs
  useEffect(() => {
    setSelectedTaskIds([]);
  }, [activeTab]);

  // Task filtering by tab (Newest tasks first; S.No counts down from total to 1)
  const tabTasks = tasks
    .filter((t) => t.status === activeTab)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Checkbox helpers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedTaskIds(tabTasks.map((t) => t._id));
    } else {
      setSelectedTaskIds([]);
    }
  };

  const toggleTaskSelection = (taskId) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((i) => i !== taskId) : [...prev, taskId]
    );
  };

  // Add multiple task fields
  const handleAddTaskField = () => {
    setNewTaskList((prev) => [...prev, { id: Date.now(), taskName: '', deadline: '' }]);
  };

  const handleRemoveTaskField = (fieldId) => {
    if (newTaskList.length === 1) return;
    setNewTaskList((prev) => prev.filter((item) => item.id !== fieldId));
  };

  const handleTaskFieldChange = (fieldId, field, value) => {
    setNewTaskList((prev) =>
      prev.map((item) => (item.id === fieldId ? { ...item, [field]: value } : item))
    );
  };

  // Submit Multiple Tasks
  const handleSaveMultipleTasks = async (e) => {
    e.preventDefault();
    const valid = newTaskList.filter((t) => t.taskName.trim().length > 0);
    if (valid.length === 0) {
      setAddTaskError('Please enter at least one task name');
      return;
    }
    if (valid.some((t) => !t.deadline)) {
      setAddTaskError('Please select a last date to complete each task');
      return;
    }
    setAddTaskError('');
    setSubmittingTasks(true);

    try {
      const res = await api.post('/tasks/bulk', {
        projectId: id,
        tasks: valid,
      });

      if (res.data.success) {
        setIsAddTasksModalOpen(false);
        setNewTaskList([{ id: Date.now(), taskName: '', deadline: '' }]);
        fetchProjectData();
        setActiveTab('New');
      }
    } catch (err) {
      setAddTaskError(err.response?.data?.message || 'Error saving tasks');
    } finally {
      setSubmittingTasks(false);
    }
  };

  // Move Tasks to Pending
  const handleMoveToPending = async (e) => {
    e.preventDefault();
    if (!plannedStartDate) {
      setPendingError('Please select a planned start date');
      return;
    }
    if (!deadlineDate) {
      setPendingError('Please select a deadline date');
      return;
    }

    const pStart = new Date(plannedStartDate);
    const dLine = new Date(deadlineDate);

    // Normalize to dates
    pStart.setHours(0, 0, 0, 0);
    dLine.setHours(0, 0, 0, 0);

    if (dLine < pStart) {
      setPendingError('Deadline must not be earlier than the planned start date');
      return;
    }

    setPendingError('');
    setSubmittingPending(true);

    try {
      const res = await api.post('/tasks/move-to-pending', {
        taskIds: selectedTaskIds,
        plannedStartDate,
        deadline: deadlineDate,
      });

      if (res.data.success) {
        setIsMovePendingModalOpen(false);
        setSelectedTaskIds([]);
        fetchProjectData();
        setActiveTab('Pending');
      }
    } catch (err) {
      setPendingError(err.response?.data?.message || 'Error moving tasks');
    } finally {
      setSubmittingPending(false);
    }
  };

  // Start Work (Move to Work in Progress)
  const handleStartWork = async (e) => {
    e.preventDefault();
    setSubmittingStart(true);

    try {
      const res = await api.post('/tasks/start-work', {
        taskIds: selectedTaskIds,
        actualStartDate,
      });

      if (res.data.success) {
        setIsStartWorkModalOpen(false);
        setSelectedTaskIds([]);
        fetchProjectData();
        setActiveTab('Work in Progress');
      }
    } catch (err) {
      console.error('Error starting tasks:', err);
    } finally {
      setSubmittingStart(false);
    }
  };

  // Complete Tasks (Move to Completed)
  const handleCompleteTasks = async (e) => {
    e.preventDefault();
    setSubmittingComplete(true);

    try {
      const res = await api.post('/tasks/complete', {
        taskIds: selectedTaskIds,
        completionDate,
      });

      if (res.data.success) {
        setIsCompleteModalOpen(false);
        setSelectedTaskIds([]);
        fetchProjectData();
        setActiveTab('Completed');
      }
    } catch (err) {
      console.error('Error completing tasks:', err);
    } finally {
      setSubmittingComplete(false);
    }
  };

  // Finish Work (Move from In Progress to Finish / Pending Office Head Approval)
  const handleFinishTasks = async (taskIdsToFinish = null) => {
    const ids = taskIdsToFinish || selectedTaskIds;
    if (!ids || ids.length === 0) return;

    setSubmittingFinish(true);
    try {
      const res = await api.post('/tasks/finish', { taskIds: ids });
      if (res.data.success) {
        setIsFinishModalOpen(false);
        setSelectedTaskIds([]);
        fetchProjectData();
        setActiveTab('Finish');
      }
    } catch (err) {
      console.error('Error finishing tasks:', err);
    } finally {
      setSubmittingFinish(false);
    }
  };

  // Approve Tasks (Office Head approves Finish task -> Completed)
  const handleApproveTasks = async (taskIdsToApprove = null) => {
    const ids = taskIdsToApprove || selectedTaskIds;
    if (!ids || ids.length === 0) return;

    setSubmittingApprove(true);
    try {
      const res = await api.post('/tasks/approve', { taskIds: ids });
      if (res.data.success) {
        setSelectedTaskIds([]);
        fetchProjectData();
      }
    } catch (err) {
      console.error('Error approving tasks:', err);
    } finally {
      setSubmittingApprove(false);
    }
  };

  // Open Reject Modal
  const openRejectModal = (taskIdsToReject) => {
    const ids = taskIdsToReject || selectedTaskIds;
    setRejectTargetTaskIds(ids);
    setRejectReason('');
    setIsRejectModalOpen(true);
  };

  // Confirm Reject (Office Head rejects Finish task -> Moved back to Pending)
  const handleConfirmReject = async (e) => {
    if (e) e.preventDefault();
    if (!rejectTargetTaskIds || rejectTargetTaskIds.length === 0) return;

    setSubmittingReject(true);
    try {
      const res = await api.post('/tasks/reject', {
        taskIds: rejectTargetTaskIds,
        reason: rejectReason,
      });
      if (res.data.success) {
        setIsRejectModalOpen(false);
        setSelectedTaskIds([]);
        setRejectReason('');
        setRejectTargetTaskIds([]);
        fetchProjectData();
        setActiveTab('Pending');
      }
    } catch (err) {
      console.error('Error rejecting tasks:', err);
    } finally {
      setSubmittingReject(false);
    }
  };

  // Update Project Info / End Date
  const handleUpdateProject = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/projects/${id}`, {
        projectName: editProjectName,
        endDate: editEndDate ? editEndDate : null,
        reason: editReason,
      });
      if (res.data.success) {
        setIsEditProjectModalOpen(false);
        setEditReason('');
        fetchProjectData();
      }
    } catch (err) {
      console.error('Error updating project:', err);
    }
  };

  // Add Members
  const handleAddMembers = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/projects/${id}/members`, {
        newMembers: selectedNewMembers,
      });
      if (res.data.success) {
        setIsAddMemberModalOpen(false);
        setSelectedNewMembers([]);
        fetchProjectData();
      }
    } catch (err) {
      console.error('Error adding members:', err);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-xs text-slate-400">
        Loading project workspace...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-slate-600">Project not found or unavailable.</p>
        <button
          onClick={() => navigate('/all-projects')}
          className="mt-3 text-xs text-blue-600 font-semibold hover:underline"
        >
          Return to All Projects
        </button>
      </div>
    );
  }

  const selectedTasksList = tasks.filter((t) => selectedTaskIds.includes(t._id));
  const canModify = permissions.canModify;

  return (
    <div className="space-y-4">
      {/* Sleek, Compact Project Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
        {/* Top bar: Back link, Title, Badge & Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => {
                const returnRoute =
                  location.state?.from ||
                  sessionStorage.getItem('lastProjectSection') ||
                  '/my-projects';
                navigate(returnRoute);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#063832] transition-colors"
              title="Go back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <span className="text-slate-300">/</span>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              {project.projectName}
            </h1>
            {permissions.isOwner ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                Project Owner
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                Team Member
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => exportProjectTasksToExcel({ project, tasks })}
              disabled={tasks.length === 0}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              title={tasks.length === 0 ? 'No tasks to export' : 'Export all project tasks to Excel (.xlsx)'}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Export Excel</span>
            </button>

            {canModify && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditProjectModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Edit</span>
                </button>

                {(permissions.isOwner || permissions.isAdmin) && (
                  <button
                    type="button"
                    onClick={() => setIsAddMemberModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-slate-500" />
                    <span>Add Member</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsAddTasksModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#063832] hover:bg-[#0a4a42] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tasks</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Info Row: Owner, Dates, Time Remaining & Team */}
        <div className="pt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <div>
            <span className="text-slate-400">Client:</span>{' '}
            <strong className="text-slate-800">
              {project.projectClient?.name || project.projectOwner?.name || 'Unassigned'}
            </strong>
          </div>
          <span className="text-slate-300 hidden sm:inline">&bull;</span>
          <div>
            <span className="text-slate-400">Duration:</span>{' '}
            <strong className="text-slate-700">{formatIndianDate(project.startDate)}</strong>
            {' '}&rarr;{' '}
            <strong className="text-slate-700">{project.endDate ? formatIndianDate(project.endDate) : 'Not set'}</strong>
          </div>
          {/* Quick Action Button if Project is Overdue */}
          {project.endDate && formatRemainingTime(project.endDate, null).isOverdue && canModify && (
            <>
              <span className="text-slate-300 hidden sm:inline">&bull;</span>
              <button
                type="button"
                onClick={() => setIsEditProjectModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-2xs transition-colors cursor-pointer"
                title="Project deadline has been exceeded. Click to set a new deadline date."
              >
                <ClockAlert className="w-3 h-3" />
                <span>Time Exceeded &bull; Set New Deadline</span>
              </button>
            </>
          )}
          {project.members && project.members.length > 0 && (
            <>
              <span className="text-slate-300 hidden sm:inline">&bull;</span>
              <div className="flex items-center gap-1 text-[11px]">
                <span className="text-slate-400">Team ({project.members.length}):</span>
                <span className="font-medium text-slate-700" title={project.members.map(m => m.name).join(', ')}>
                  {project.members.slice(0, 3).map(m => m.name).join(', ')}
                  {project.members.length > 3 ? ` +${project.members.length - 3}` : ''}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 5 Colorful Interactive Stage Cards: New, Pending, In Progress, Finish, Completed */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Card 1: New Tasks (Vibrant Sky Blue) */}
        <button
          type="button"
          onClick={() => handleTabChange('New')}
          className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
            activeTab === 'New'
              ? 'border-2 border-sky-600 bg-sky-100 ring-2 ring-sky-400/70 shadow-sm scale-[1.01]'
              : 'border-sky-300/80 bg-gradient-to-br from-sky-50/70 to-blue-50/40 hover:border-sky-400 hover:from-sky-50 hover:to-sky-100/60 shadow-2xs hover:scale-[1.01]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-sky-800 uppercase flex items-center gap-1.5">
              <span>New Tasks</span>
              {activeTab === 'New' && (
                <span className="w-1.5 h-1.5 rounded-full bg-sky-600 animate-pulse"></span>
              )}
            </span>
            <div className="w-7 h-7 rounded-lg bg-sky-200/80 text-sky-800 flex items-center justify-center shadow-2xs shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <p className="text-2xl font-black text-sky-950">
              {tasks.filter((t) => t.status === 'New').length}
            </p>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-100/90 px-2 py-0.5 rounded-full border border-sky-200">
              Unplanned
            </span>
          </div>
        </button>

        {/* Card 2: Pending Tasks (Warm Amber Gold) */}
        <button
          type="button"
          onClick={() => handleTabChange('Pending')}
          className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
            activeTab === 'Pending'
              ? 'border-2 border-amber-600 bg-amber-100 ring-2 ring-amber-400/70 shadow-sm scale-[1.01]'
              : 'border-amber-300/80 bg-gradient-to-br from-amber-50/70 to-orange-50/40 hover:border-amber-400 hover:from-amber-50 hover:to-amber-100/60 shadow-2xs hover:scale-[1.01]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-amber-800 uppercase flex items-center gap-1.5">
              <span>Pending Tasks</span>
              {activeTab === 'Pending' && (
                <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
              )}
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-200/80 text-amber-800 flex items-center justify-center shadow-2xs shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <p className="text-2xl font-black text-amber-950">
              {tasks.filter((t) => t.status === 'Pending').length}
            </p>
            <span className="text-[10px] font-bold text-amber-700 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-200">
              Ready to start
            </span>
          </div>
        </button>

        {/* Card 3: Work in Progress / Process (Royal Indigo Purple) */}
        <button
          type="button"
          onClick={() => handleTabChange('Work in Progress')}
          className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
            activeTab === 'Work in Progress'
              ? 'border-2 border-indigo-600 bg-indigo-100 ring-2 ring-indigo-400/70 shadow-sm scale-[1.01]'
              : 'border-indigo-300/80 bg-gradient-to-br from-indigo-50/70 to-violet-50/40 hover:border-indigo-400 hover:from-indigo-50 hover:to-indigo-100/60 shadow-2xs hover:scale-[1.01]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-indigo-800 uppercase flex items-center gap-1.5">
              <span>In Progress</span>
              {activeTab === 'Work in Progress' && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
              )}
            </span>
            <div className="w-7 h-7 rounded-lg bg-indigo-200/80 text-indigo-800 flex items-center justify-center shadow-2xs shrink-0">
              <PlayCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <p className="text-2xl font-black text-indigo-950">
              {tasks.filter((t) => t.status === 'Work in Progress').length}
            </p>
            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100/90 px-2 py-0.5 rounded-full border border-indigo-200">
              Active Work
            </span>
          </div>
        </button>

        {/* Card 4: Completed Tasks (Pending Approval - Vibrant Orchid / Purple) */}
        <button
          type="button"
          onClick={() => handleTabChange('Finish')}
          className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
            activeTab === 'Finish'
              ? 'border-2 border-purple-600 bg-purple-100 ring-2 ring-purple-400/70 shadow-sm scale-[1.01]'
              : 'border-purple-300/80 bg-gradient-to-br from-purple-50/70 to-fuchsia-50/40 hover:border-purple-400 hover:from-purple-50 hover:to-purple-100/60 shadow-2xs hover:scale-[1.01]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-purple-800 uppercase flex items-center gap-1.5">
              <span>Completed Tasks</span>
              {activeTab === 'Finish' && (
                <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse"></span>
              )}
            </span>
            <div className="w-7 h-7 rounded-lg bg-purple-200/80 text-purple-800 flex items-center justify-center shadow-2xs shrink-0">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <p className="text-2xl font-black text-purple-950">
              {tasks.filter((t) => t.status === 'Finish').length}
            </p>
            <span className="text-[10px] font-bold text-purple-700 bg-purple-100/90 px-2 py-0.5 rounded-full border border-purple-200">
              Pending Approval
            </span>
          </div>
        </button>

        {/* Card 5: Finish Tasks (Delivered - Fresh Mint Emerald) */}
        <button
          type="button"
          onClick={() => handleTabChange('Completed')}
          className={`w-full text-left rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
            activeTab === 'Completed'
              ? 'border-2 border-emerald-600 bg-emerald-100 ring-2 ring-emerald-400/70 shadow-sm scale-[1.01]'
              : 'border-emerald-300/80 bg-gradient-to-br from-emerald-50/70 to-teal-50/40 hover:border-emerald-400 hover:from-emerald-50 hover:to-emerald-100/60 shadow-2xs hover:scale-[1.01]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold tracking-wider text-emerald-800 uppercase flex items-center gap-1.5">
              <span>Finish Tasks</span>
              {activeTab === 'Completed' && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
              )}
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-200/80 text-emerald-800 flex items-center justify-center shadow-2xs shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <p className="text-2xl font-black text-emerald-950">
              {tasks.filter((t) => t.status === 'Completed').length}
            </p>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded-full border border-emerald-200">
              Delivered
            </span>
          </div>
        </button>
      </div>

      {/* Task Workflow Table Section */}
      <div id="task-workflow-table-section" className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Tab Action Bar */}
        <div className="p-4 border-b border-slate-100 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="text-xs text-slate-500">
            {tabTasks.length > 0 ? (
              <span>
                Showing <strong>{tabTasks.length}</strong> {activeTab === 'Finish' ? 'Completed (Pending Approval)' : activeTab === 'Completed' ? 'Finish' : activeTab} task(s).
                {selectedTaskIds.length > 0 && (
                  <span className="ml-2 font-semibold text-[#15803d]">
                    ({selectedTaskIds.length} selected)
                  </span>
                )}
              </span>
            ) : (
              <span>No {(activeTab === 'Finish' ? 'completed' : activeTab === 'Completed' ? 'finish' : activeTab).toLowerCase()} tasks in this project.</span>
            )}
          </div>

          {/* Workflow Action Buttons */}
          {canModify && selectedTaskIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'New' && (
                <button
                  type="button"
                  onClick={() => {
                    const firstSelected = tasks.find(
                      (t) => selectedTaskIds.includes(t._id) && t.deadline
                    );
                    if (firstSelected?.deadline) {
                      setDeadlineDate(new Date(firstSelected.deadline).toISOString().split('T')[0]);
                    }
                    setIsMovePendingModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Move to Pending ({selectedTaskIds.length})</span>
                </button>
              )}

              {activeTab === 'Pending' && (
                <button
                  type="button"
                  onClick={() => setIsStartWorkModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Start Work ({selectedTaskIds.length})</span>
                </button>
              )}

              {activeTab === 'Work in Progress' && (
                <button
                  type="button"
                  onClick={() => setIsFinishModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Complete Selected ({selectedTaskIds.length})</span>
                </button>
              )}

              {activeTab === 'Finish' && (
                permissions.isOwner || permissions.isAdmin ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApproveTasks(selectedTaskIds)}
                      disabled={submittingApprove}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#15803d] hover:bg-[#166534] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{submittingApprove ? 'Approving...' : `Approve Selected (${selectedTaskIds.length})`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openRejectModal(selectedTaskIds)}
                      disabled={submittingReject}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject & Send to Pending ({selectedTaskIds.length})</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-purple-800 font-semibold bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                    Awaiting Office Head Approval
                  </span>
                )
              )}
            </div>
          )}
        </div>

        {/* Task Table (Tender / Yessoftware style with #C6EBC5 & #f8d7da dual headers & solid black borders) */}
        <div>
          {tabTasks.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 bg-[#FAF4E2] border-2 border-black rounded-lg m-4">
              No tasks currently in the "{activeTab}" stage.
            </div>
          ) : (
            <Table
              headers={
                activeTab === 'New'
                  ? ['Task Name & Code', 'Created Date & Time', 'Remaining Time', 'History']
                  : activeTab === 'Pending'
                  ? ['Task Name & Code', 'Start & Deadline Date', 'Remaining Time', 'Status / Overdue', 'History']
                  : activeTab === 'Work in Progress'
                  ? ['Task Name & Code', 'Start & Deadline Date', 'Remaining Time', 'Status / Overdue', 'Action', 'History']
                  : activeTab === 'Finish'
                  ? ['Task Name & Code', 'Start & Deadline Date', 'Remaining Time', 'Status', 'Office Head Action', 'History']
                  : ['Task Name & Code', 'Created Date', 'Start & Deadline Date', 'Remaining Time', 'Finish Date', 'History']
              }
              hasCheckbox={canModify && activeTab !== 'Completed'}
              checkboxHeader={
                canModify && activeTab !== 'Completed' ? (
                  <input
                    type="checkbox"
                    checked={tabTasks.length > 0 && selectedTaskIds.length === tabTasks.length}
                    onChange={handleSelectAll}
                    className="rounded text-[#15803d] focus:ring-emerald-500 h-4 w-4"
                  />
                ) : null
              }
            >
              {tabTasks.map((task, index) => {
                const isChecked = selectedTaskIds.includes(task._id);
                const isOverdue = task.isOverdue || getOverdueDays(task.deadline, task.status) > 0;
                const overdueDays = task.overdueDays || getOverdueDays(task.deadline, task.status);
                const remaining = formatRemainingTime(task.deadline, task.status, project?.endDate);

                return (
                  <TableRow
                    key={task._id}
                    index={index}
                    isSelected={isChecked}
                  >
                    {canModify && activeTab !== 'Completed' && (
                      <TableCell align="center" className="w-10">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleTaskSelection(task._id)}
                          className="rounded text-[#15803d] focus:ring-emerald-500 h-4 w-4"
                        />
                      </TableCell>
                    )}

                    <TableCell align="center" isBold className="w-14">
                      {tabTasks.length - index}
                    </TableCell>

                    <TableCell align="left" isBold>
                      <div className="font-semibold text-black">{task.taskName}</div>
                      <div className="text-[10px] text-slate-600 font-mono mt-0.5">{task.taskCode || 'TSK'}</div>
                    </TableCell>

                    {/* Tab 1: New Tasks (Created By now in Timeline Modal; Date & Time merged) */}
                    {activeTab === 'New' && (
                      <>
                        <TableCell align="center" nowrap>
                          <div className="font-semibold text-black">{formatIndianDate(task.createdAt)}</div>
                          <div className="text-[11px] text-slate-600 font-mono mt-0.5">{formatIndianTimeOnly(task.createdAt)}</div>
                        </TableCell>
                        <TableCell
                          align="center"
                          nowrap
                          isDanger={remaining.isOverdue || remaining.isMissing}
                          className={remaining.isCompleted ? 'text-[#15803d] font-bold' : ''}
                        >
                          <div>{remaining.formatted}</div>
                          {task.deadline && (
                            <div className="text-[10px] text-slate-600 font-medium mt-0.5">
                              Last Date: {formatIndianDate(task.deadline)}
                            </div>
                          )}
                        </TableCell>
                      </>
                    )}

                    {/* Tab 2: Pending Tasks */}
                    {activeTab === 'Pending' && (
                      <>
                        <TableCell align="center" nowrap>
                          <div className="font-semibold text-black">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                            {formatIndianDate(task.plannedStartDate)}
                          </div>
                          <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                            {task.deadline ? (
                              <span className="font-semibold text-black">{formatIndianDate(task.deadline)}</span>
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
                          <div>{remaining.formatted}</div>
                          {task.deadline && (
                            <div className="text-[10px] text-slate-600 font-medium mt-0.5">
                              Last Date: {formatIndianDate(task.deadline)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell align="center" nowrap>
                          {isOverdue ? (
                            <OverdueBadge days={overdueDays} />
                          ) : (
                            <StatusBadge status="Pending" />
                          )}
                        </TableCell>
                      </>
                    )}

                    {/* Tab 3: Work in Progress */}
                    {activeTab === 'Work in Progress' && (
                      <>
                        <TableCell align="center" nowrap>
                          <div className="font-semibold text-black">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                            {formatIndianDate(task.actualStartDate)}
                          </div>
                          <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                            {task.deadline ? (
                              <span className="font-semibold text-black">{formatIndianDate(task.deadline)}</span>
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
                          <div>{remaining.formatted}</div>
                          {task.deadline && (
                            <div className="text-[10px] text-slate-600 font-medium mt-0.5">
                              Last Date: {formatIndianDate(task.deadline)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell align="center" nowrap>
                          {isOverdue ? (
                            <OverdueBadge days={overdueDays} />
                          ) : (
                            <StatusBadge status="Work in Progress" />
                          )}
                        </TableCell>
                        <TableCell align="center" nowrap className="w-24">
                          <button
                            type="button"
                            onClick={() => handleFinishTasks([task._id])}
                            disabled={submittingFinish}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-purple-700 hover:bg-purple-800 rounded transition-colors flex items-center gap-1 shadow-2xs mx-auto cursor-pointer"
                            title="Complete work and submit for Office Head approval"
                          >
                            <CheckSquare className="w-3 h-3" />
                            <span>Complete</span>
                          </button>
                        </TableCell>
                      </>
                    )}

                    {/* Tab 4: Finish (Pending Office Head Approval) */}
                    {activeTab === 'Finish' && (
                      <>
                        <TableCell align="center" nowrap>
                          <div className="font-semibold text-black">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                            {formatIndianDate(task.actualStartDate)}
                          </div>
                          <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                            {task.deadline ? (
                              <span className="font-semibold text-black">{formatIndianDate(task.deadline)}</span>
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
                          <div>{remaining.formatted}</div>
                          {task.deadline && (
                            <div className="text-[10px] text-slate-600 font-medium mt-0.5">
                              Last Date: {formatIndianDate(task.deadline)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell align="center" nowrap>
                          <StatusBadge status="Finish" />
                        </TableCell>
                        <TableCell align="center" nowrap className="w-40">
                          {permissions.isOwner || permissions.isAdmin ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleApproveTasks([task._id])}
                                disabled={submittingApprove}
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                                title="Approve task & mark as Finish"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openRejectModal([task._id])}
                                disabled={submittingReject}
                                className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                                title="Reject task & send back to Pending"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                              Awaiting Approval
                            </span>
                          )}
                        </TableCell>
                      </>
                    )}

                    {/* Tab 5: Completed Tasks */}
                    {activeTab === 'Completed' && (
                      <>
                        <TableCell align="center" nowrap>{formatIndianDate(task.createdAt)}</TableCell>
                        <TableCell align="center" nowrap>
                          <div className="font-semibold text-black">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                            {formatIndianDate(task.actualStartDate)}
                          </div>
                          <div className="text-[11px] text-slate-800 font-medium mt-0.5">
                            <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                            {task.deadline ? (
                              <span className="font-semibold text-black">{formatIndianDate(task.deadline)}</span>
                            ) : (
                              <span className="text-rose-600 font-bold">No Deadline</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell
                          align="center"
                          nowrap
                          className="text-[#15803d] font-bold"
                        >
                          Finish
                        </TableCell>
                        <TableCell align="center" nowrap className="text-[#15803d] font-bold">
                          {formatIndianDate(task.completedAt)}
                        </TableCell>
                      </>
                    )}

                    {/* History column */}
                    <TableCell align="center" nowrap className="w-24">
                      <button
                        type="button"
                        onClick={() => setHistoryTaskId(task._id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-black bg-white hover:bg-slate-100 border border-black px-2 py-1 rounded transition-colors shadow-2xs"
                        title="View Task History Timeline"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Timeline</span>
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </Table>
          )}
        </div>
      </div>

      {/* MODAL 1: Add Tasks (Clean & Minimalist) */}
      <Modal
        isOpen={isAddTasksModalOpen}
        onClose={() => setIsAddTasksModalOpen(false)}
        title="Add Tasks"
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAddTasksModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveMultipleTasks}
              disabled={submittingTasks}
              className="px-5 py-2 text-xs font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{submittingTasks ? 'Saving...' : 'Save Tasks'}</span>
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveMultipleTasks} className="space-y-3.5">
          {addTaskError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {addTaskError}
            </div>
          )}

          {/* Column Labels */}
          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-1">
            <span className="w-6 shrink-0"></span>
            <span className="flex-1">
              Task Name <span className="text-rose-500">*</span>
            </span>
            <span className="w-40 shrink-0">
              Last Date <span className="text-rose-500">*</span>
            </span>
            {newTaskList.length > 1 && <span className="w-8 shrink-0"></span>}
          </div>

          {/* Dynamic Task Rows */}
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {newTaskList.map((item, index) => (
              <div key={item.id} className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#063832] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                  {index + 1}
                </span>
                <input
                  type="text"
                  required
                  autoFocus={index === 0}
                  placeholder={`Task ${index + 1} name (e.g. ${
                    index === 0 ? 'Create Homepage' : index === 1 ? 'Design About Page' : 'Setup Database'
                  })`}
                  value={item.taskName}
                  onChange={(e) => handleTaskFieldChange(item.id, 'taskName', e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 focus:ring-1 focus:ring-[#063832] focus:border-[#063832] text-xs font-medium text-slate-900 placeholder:text-slate-400"
                />
                <input
                  type="date"
                  required
                  min={getTodayInputFormat()}
                  value={item.deadline}
                  onChange={(e) => handleTaskFieldChange(item.id, 'deadline', e.target.value)}
                  title="Last date to complete task"
                  className="w-40 shrink-0 px-2.5 py-2 rounded-lg border border-slate-300 focus:ring-1 focus:ring-[#063832] focus:border-[#063832] text-xs font-medium text-slate-900"
                />
                {newTaskList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveTaskField(item.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                    title="Remove task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddTaskField}
            className="w-full py-2.5 border-2 border-dashed border-slate-200 hover:border-[#15803d] text-slate-700 hover:text-[#15803d] hover:bg-emerald-50/50 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all mt-2"
          >
            <Plus className="w-4 h-4 text-[#15803d]" />
            <span>+ Add Another Task</span>
          </button>
        </form>
      </Modal>

      {/* MODAL 2: Move to Pending */}
      <Modal
        isOpen={isMovePendingModalOpen}
        onClose={() => setIsMovePendingModalOpen(false)}
        title="Move Selected Tasks to Pending"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsMovePendingModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleMoveToPending}
              disabled={submittingPending}
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {submittingPending ? 'Updating...' : 'Save / Move to Pending'}
            </button>
          </>
        }
      >
        <form onSubmit={handleMoveToPending} className="space-y-4 text-xs">
          {pendingError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
              {pendingError}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Selected Tasks ({selectedTasksList.length}):
            </label>
            <div className="max-h-32 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
              {selectedTasksList.map((t) => (
                <div key={t._id} className="text-slate-800 font-medium truncate flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                  <span className="truncate">{t.taskName}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Planned Start Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              value={plannedStartDate}
              onChange={(e) => setPlannedStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Deadline Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              required
              min={plannedStartDate}
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              * Deadline must not be earlier than the planned start date.
            </p>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: Start Work */}
      <Modal
        isOpen={isStartWorkModalOpen}
        onClose={() => setIsStartWorkModalOpen(false)}
        title="Start Work on Tasks"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsStartWorkModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleStartWork}
              disabled={submittingStart}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {submittingStart ? 'Starting...' : 'Confirm Start Work'}
            </button>
          </>
        }
      >
        <form onSubmit={handleStartWork} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Selected Tasks ({selectedTasksList.length}):
            </label>
            <div className="max-h-32 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
              {selectedTasksList.map((t) => (
                <div key={t._id} className="text-slate-800 font-medium truncate flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                  <span className="truncate">{t.taskName}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Actual Work Start Date
            </label>
            <input
              type="date"
              required
              value={actualStartDate}
              onChange={(e) => setActualStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Defaulted to current date.
            </p>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: Mark as Completed */}
      <Modal
        isOpen={isCompleteModalOpen}
        onClose={() => setIsCompleteModalOpen(false)}
        title="Mark Tasks as Completed"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsCompleteModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCompleteTasks}
              disabled={submittingComplete}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {submittingComplete ? 'Completing...' : 'Confirm Completion'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCompleteTasks} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Selected Tasks ({selectedTasksList.length}):
            </label>
            <div className="max-h-32 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
              {selectedTasksList.map((t) => (
                <div key={t._id} className="text-slate-800 font-medium truncate flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <span className="truncate">{t.taskName}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Completion Date
            </label>
            <input
              type="date"
              required
              value={completionDate}
              onChange={(e) => setCompletionDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Defaulted to current date.
            </p>
          </div>
        </form>
      </Modal>

      {/* MODAL 4B: Complete Tasks (Submit for Office Head Approval) */}
      <Modal
        isOpen={isFinishModalOpen}
        onClose={() => setIsFinishModalOpen(false)}
        title="Submit Tasks as Completed (Pending Office Head Approval)"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsFinishModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleFinishTasks()}
              disabled={submittingFinish}
              className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>{submittingFinish ? 'Submitting...' : 'Confirm Complete Work'}</span>
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Selected Tasks ({selectedTasksList.length}):
            </label>
            <div className="max-h-32 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
              {selectedTasksList.map((t) => (
                <div key={t._id} className="text-slate-800 font-medium truncate flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-600 shrink-0"></span>
                  <span className="truncate">{t.taskName}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-200 text-purple-900 leading-relaxed">
            Yeh task <strong>"Completed Tasks"</strong> stage me bhej diye jayenge. Office Head (Project Owner ya Admin) ise review karke <strong>Approve (Finish)</strong> karenge ya <strong>Reject (wapas Pending)</strong> karenge.
          </div>
        </div>
      </Modal>

      {/* MODAL 4C: Office Head Reject Task (Return to Pending) */}
      <Modal
        isOpen={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Reject Task & Return to Pending"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsRejectModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReject}
              disabled={submittingReject}
              className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{submittingReject ? 'Rejecting...' : 'Confirm Reject (Send to Pending)'}</span>
            </button>
          </>
        }
      >
        <form onSubmit={handleConfirmReject} className="space-y-4 text-xs">
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 leading-relaxed">
            Office Head Action: Yeh task reject hokar <strong>wapas "Pending" stage</strong> me move ho jayega taaki team members ispe dobara work kar sakein.
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Tasks Being Rejected ({rejectTargetTaskIds.length}):
            </label>
            <div className="max-h-28 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2 space-y-1">
              {tasks
                .filter((t) => rejectTargetTaskIds.includes(t._id))
                .map((t) => (
                  <div key={t._id} className="text-slate-800 font-medium truncate flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600 shrink-0"></span>
                    <span className="truncate">{t.taskName}</span>
                  </div>
                ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Rejection Reason / Feedback (Optional):
            </label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Please revise the implementation and fix styling issues before resubmitting..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* MODAL 5: Update Project End Date / Set New Deadline */}
      <Modal
        isOpen={isEditProjectModalOpen}
        onClose={() => setIsEditProjectModalOpen(false)}
        title={
          project.endDate && formatRemainingTime(project.endDate, null).isOverdue
            ? 'Set New Project Deadline (Time Exceeded)'
            : 'Update Project Details'
        }
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsEditProjectModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleUpdateProject}
              className="px-4 py-2 text-xs font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded-lg shadow-xs transition-colors"
            >
              {project.endDate && formatRemainingTime(project.endDate, null).isOverdue
                ? 'Confirm New Deadline'
                : 'Save Changes'}
            </button>
          </>
        }
      >
        <form onSubmit={handleUpdateProject} className="space-y-4 text-xs">
          {project.endDate && formatRemainingTime(project.endDate, null).isOverdue && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-xs text-rose-900">
                <ClockAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Project Deadline Has Been Exceeded!</span>
              </div>
              <p className="text-[11px] text-rose-700">
                Previous deadline was: <strong>{formatIndianDate(project.endDate)}</strong>. Please set a new deadline date below.
              </p>
              {project.deadlineExtensionCount > 0 && (
                <p className="text-[11px] font-bold text-amber-800 pt-0.5">
                  ⚠️ This project deadline has already been extended {project.deadlineExtensionCount} time{project.deadlineExtensionCount > 1 ? 's' : ''}.
                </p>
              )}
            </div>
          )}

          {!formatRemainingTime(project.endDate, null).isOverdue && project.deadlineExtensionCount > 0 && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold flex items-center gap-1.5">
              <ClockAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                Note: This project's deadline has been extended {project.deadlineExtensionCount} time(s).
              </span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Project Name</label>
            <input
              type="text"
              required
              value={editProjectName}
              onChange={(e) => setEditProjectName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-[#063832]"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Project Deadline / End Date
            </label>
            <input
              type="date"
              required
              value={editEndDate}
              onChange={(e) => setEditEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-[#063832]"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Setting a new future date will update the project's live remaining time counter.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Reason for Deadline Change (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Scope expansion, client request, additional tasks"
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-[#063832]"
            />
          </div>
        </form>
      </Modal>

      {/* MODAL 6: Add Team Members */}
      <Modal
        isOpen={isAddMemberModalOpen}
        onClose={() => setIsAddMemberModalOpen(false)}
        title="Add Employees to Project"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsAddMemberModalOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddMembers}
              disabled={selectedNewMembers.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              Add Members ({selectedNewMembers.length})
            </button>
          </>
        }
      >
        <form onSubmit={handleAddMembers} className="space-y-3 text-xs">
          <p className="text-slate-500">
            Select employees to add to <strong>"{project.projectName}"</strong>:
          </p>

          <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
            {allEmployees
              .filter((emp) => !project.members?.some((m) => m._id === emp._id))
              .map((emp) => {
                const isSelected = selectedNewMembers.includes(emp._id);
                return (
                  <div
                    key={emp._id}
                    onClick={() =>
                      setSelectedNewMembers((prev) =>
                        prev.includes(emp._id) ? prev.filter((i) => i !== emp._id) : [...prev, emp._id]
                      )
                    }
                    className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50 border border-blue-200 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div>
                      <p className="font-semibold text-xs">{emp.name}</p>
                      <p className="text-[10px] text-slate-400">{emp.designation || emp.role}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-blue-600 h-4 w-4"
                    />
                  </div>
                );
              })}
          </div>
        </form>
      </Modal>

      {/* Task History Modal */}
      {historyTaskId && (
        <TaskHistoryModal
          taskId={historyTaskId}
          isOpen={!!historyTaskId}
          onClose={() => setHistoryTaskId(null)}
        />
      )}

      {/* Project History & Deadline Timeline Modal */}
      {isProjectHistoryModalOpen && (
        <ProjectHistoryModal
          isOpen={isProjectHistoryModalOpen}
          onClose={() => setIsProjectHistoryModalOpen(false)}
          project={project}
        />
      )}
    </div>
  );
};
