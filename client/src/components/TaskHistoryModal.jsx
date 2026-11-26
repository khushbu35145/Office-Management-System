import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import api from '../services/api';
import { formatIndianDate, formatIndianTimeOnly, formatRemainingTime } from '../utils/dateUtils';
import {
  History,
  User,
  CheckCircle2,
  PlayCircle,
  Clock,
  PlusCircle,
  ClockAlert,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

export const TaskHistoryModal = ({ taskId, isOpen, onClose }) => {
  const [history, setHistory] = useState([]);
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeHistoryTab, setActiveHistoryTab] = useState('task'); // 'task' | 'deadline'

  useEffect(() => {
    if (taskId && isOpen) {
      const fetchHistory = async () => {
        setLoading(true);
        try {
          const res = await api.get(`/tasks/${taskId}/history`);
          if (res.data.success) {
            setHistory(res.data.history);
            setTask(res.data.task);
          }
        } catch (err) {
          console.error('Error fetching task history:', err);
        } finally {
          setLoading(false);
        }
      };
      fetchHistory();
      setActiveHistoryTab('task');
    }
  }, [taskId, isOpen]);

  const getActionIcon = (action) => {
    switch (action) {
      case 'Task Created':
        return <PlusCircle className="w-4 h-4 text-blue-500" />;
      case 'Task Moved to Pending':
        return <Clock className="w-4 h-4 text-amber-500" />;
      case 'Work Started':
        return <PlayCircle className="w-4 h-4 text-indigo-500" />;
      case 'Task Completed':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      default:
        return <History className="w-4 h-4 text-slate-500" />;
    }
  };

  const remaining = task
    ? formatRemainingTime(task.deadline, task.status, task.projectId?.endDate)
    : { formatted: '-', isOverdue: false, isCompleted: false };

  const deadlineHistoryList = task?.projectId?.deadlineHistory || [];
  const projectExtensionCount = task?.projectId?.deadlineExtensionCount || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? `Task Timeline: ${task.taskName}` : 'Task Timeline'}
      maxWidth="max-w-2xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          Close
        </button>
      }
    >
      {loading ? (
        <div className="py-12 text-center text-slate-400">Loading timeline...</div>
      ) : (
        <div>
          {task && (
            <div className="mb-5 p-4 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50/50 to-slate-50 border-2 border-emerald-400 shadow-2xs">
              {/* Header: Task code & Name + Created By */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#063832] text-white font-mono">
                      {task.taskCode || 'TSK'}
                    </span>
                    <h4 className="text-base font-bold text-slate-900">{task.taskName}</h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Project: <strong className="text-slate-800">{task.projectId?.projectName || '-'}</strong>
                  </p>
                </div>

                {/* Highlighted Created By Banner */}
                <div className="bg-white border-2 border-[#15803d] px-3.5 py-1.5 rounded-lg shadow-xs shrink-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#15803d] flex items-center gap-1">
                    <User className="w-3 h-3 text-[#15803d]" />
                    <span>Created By</span>
                  </div>
                  <div className="text-xs font-black text-slate-900 mt-0.5">
                    {task.createdBy?.name || 'Unassigned'}
                    {task.createdBy?.designation && (
                      <span className="ml-1 text-[11px] font-medium text-slate-500">
                        ({task.createdBy.designation})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status, Deadline & Remaining Time Row */}
              <div className="mt-3 pt-3 border-t border-emerald-200 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-xs text-slate-600">
                {/* 1. Status & Created */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Created On</span>
                  <strong className="text-slate-900 font-medium">
                    {formatIndianDate(task.createdAt)} at {formatIndianTimeOnly(task.createdAt)}
                  </strong>
                </div>

                {/* 2. Task Deadline */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Task Deadline</span>
                  {task.deadline ? (
                    <strong className={`font-mono ${task.isOverdue ? 'text-rose-700 font-bold' : 'text-slate-900'}`}>
                      {formatIndianDate(task.deadline)}
                    </strong>
                  ) : (
                    <span className="text-slate-500 font-medium">
                      Project End: {formatIndianDate(task.projectId?.endDate)}
                    </span>
                  )}
                </div>

                {/* 3. Remaining Time (Prominently Highlighted) */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Remaining Time</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border mt-0.5 ${
                      remaining.isOverdue
                        ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                        : remaining.isCompleted
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    {remaining.isOverdue ? (
                      <ClockAlert className="w-3.5 h-3.5 text-rose-600" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                    <span>{remaining.formatted}</span>
                  </span>
                </div>
              </div>

              {/* Deadline Exceeded & Extension Badges Bar */}
              {(projectExtensionCount > 0 || task.isOverdue) && (
                <div className="mt-3 pt-2.5 border-t border-emerald-200 flex flex-wrap items-center gap-2">
                  {projectExtensionCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
                      <ClockAlert className="w-3.5 h-3.5 text-amber-700" />
                      <span>Project Deadline Extended:</span>
                      <strong className="underline decoration-amber-500">
                        {projectExtensionCount} time{projectExtensionCount > 1 ? 's' : ''}
                      </strong>
                    </span>
                  )}

                  {task.isOverdue && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Task Deadline Exceeded ({task.overdueDays} days overdue)</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Timeline View Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 mb-4 pb-1">
            <button
              type="button"
              onClick={() => setActiveHistoryTab('task')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeHistoryTab === 'task'
                  ? 'bg-[#15803d] text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Task Activity Timeline ({history.length})</span>
            </button>

            {deadlineHistoryList.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveHistoryTab('deadline')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  activeHistoryTab === 'deadline'
                    ? 'bg-amber-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <ClockAlert className="w-3.5 h-3.5" />
                <span>Deadline Extension History ({deadlineHistoryList.length})</span>
              </button>
            )}
          </div>

          {/* TAB 1: Task Activity Timeline */}
          {activeHistoryTab === 'task' && (
            <div>
              {history.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-500">No recorded history for this task.</p>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-3.5 space-y-6 py-2">
                  {history.map((item, idx) => (
                    <div key={idx} className="relative pl-6">
                      {/* Timeline bullet */}
                      <span className="absolute -left-2.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white border border-slate-200 shadow-xs">
                        {getActionIcon(item.action)}
                      </span>

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-900">{item.action}</span>
                          <span className="text-[11px] text-slate-400">
                            {formatIndianDate(item.date)} at {formatIndianTimeOnly(item.date)}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.changedBy?.name || 'System'}</span>
                          {item.changedBy?.designation && (
                            <span className="text-[11px] text-slate-400">({item.changedBy.designation})</span>
                          )}
                        </div>

                        {item.details && (
                          <p className="mt-1.5 text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                            {item.details}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Project Deadline Extension History */}
          {activeHistoryTab === 'deadline' && (
            <div>
              {deadlineHistoryList.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-500">No deadline extensions recorded.</p>
              ) : (
                <div className="relative border-l-2 border-amber-300 ml-3.5 space-y-4 py-2">
                  {[...deadlineHistoryList].reverse().map((item, idx) => {
                    const stepNum = deadlineHistoryList.length - idx;
                    return (
                      <div key={idx} className="relative pl-6">
                        <span
                          className={`absolute -left-2.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white border-2 shadow-xs ${
                            item.wasOverdue ? 'border-rose-500 text-rose-600' : 'border-amber-500 text-amber-600'
                          }`}
                        >
                          <ClockAlert className="w-3 h-3" />
                        </span>

                        <div className="bg-slate-50 rounded-lg border border-slate-200 p-3 text-xs">
                          <div className="flex items-center justify-between pb-1.5 border-b border-slate-200">
                            <span className="font-bold text-slate-900">
                              Extension #{stepNum}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              {formatIndianDate(item.extendedAt)} at {formatIndianTimeOnly(item.extendedAt)}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-slate-600">
                              By: <strong>{item.extendedBy?.name || 'Authorized Lead'}</strong>
                            </span>
                            {item.wasOverdue && (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                                Overdue before extension
                              </span>
                            )}
                          </div>

                          <div className="mt-2 p-2 bg-white rounded border border-slate-200 flex items-center justify-between font-mono text-[11px]">
                            <span className="text-slate-600">
                              Old: {item.oldEndDate ? formatIndianDate(item.oldEndDate) : 'Initial'}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                            <span className="font-bold text-[#15803d]">
                              New: {formatIndianDate(item.newEndDate)}
                            </span>
                          </div>

                          {item.reason && (
                            <p className="mt-1.5 text-[11px] text-slate-600 italic">
                              "{item.reason}"
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
