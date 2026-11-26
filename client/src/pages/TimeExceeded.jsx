import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ClockAlert, Calendar, User, ArrowRight, History, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { Table, TableRow, TableCell, EmptyState } from '../components/Table';
import { OverdueBadge, StatusBadge } from '../components/Badge';
import { TaskHistoryModal } from '../components/TaskHistoryModal';
import { formatIndianDate, formatRemainingTime, formatTimeInStatus } from '../utils/dateUtils';

export const TimeExceeded = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyTaskId, setHistoryTaskId] = useState(null);

  const fetchOverdueTasks = async () => {
    try {
      const res = await api.get('/tasks/time-exceeded');
      if (res.data.success) {
        setTasks(res.data.tasks);
      }
    } catch (err) {
      console.error('Error fetching overdue tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverdueTasks();
  }, []);

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-rose-50/60 rounded-xl border border-rose-200 p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ClockAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-rose-950">View Time Overdue</h2>
              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-600 text-white">
                {tasks.length} Overdue
              </span>
            </div>
            <p className="text-xs text-rose-700/80 mt-0.5">
              Tasks where <strong>Current Date &gt; Task Deadline</strong> and status is not Completed.
              Calculated dynamically in real-time.
            </p>
          </div>
        </div>

        <div className="shrink-0 bg-white border border-rose-200 px-4 py-2 rounded-lg text-center shadow-2xs">
          <span className="text-[11px] font-semibold text-rose-500 uppercase tracking-wider">
            Total Overdue
          </span>
          <p className="text-xl font-bold text-rose-600">{tasks.length}</p>
        </div>
      </div>

      {/* Overdue Tasks Table */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">
          Calculating dynamic overdue status...
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No Overdue Tasks"
          description="Great job! All active tasks are currently within their planned schedules."
        />
      ) : (
        /* EXACT TENDER ERP FORMAT TABLE */
        <Table
          headers={[
            'Task Code & Name',
            'Project Name',
            'Start & Deadline Date',
            'Current Status',
            'Pending / Process Duration',
            'Days Overdue',
            'Action',
          ]}
          totalRow={
            <>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                TOTAL
              </td>
              <td colSpan={5} className="border border-black px-3 py-2 font-bold text-black text-left bg-[#fee8c8]">
                {tasks.length} Overdue Tasks Exceeding Planned Deadlines
              </td>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
              <td className="border border-black px-2.5 py-2 text-center font-bold text-black bg-[#fee8c8]">
                -
              </td>
            </>
          }
        >
          {tasks.map((t, index) => {
            const remaining = formatRemainingTime(t.deadline, t.status);
            const statusDuration = formatTimeInStatus(t);

            return (
              <TableRow key={t._id} index={index}>
                <TableCell align="center" isBold className="w-14">
                  {index + 1}
                </TableCell>

                <TableCell align="left" isBold>
                  <div className="font-semibold text-black">{t.taskName}</div>
                  <div className="text-[10px] text-slate-600 font-mono mt-0.5">{t.taskCode || 'TSK'}</div>
                </TableCell>

                <TableCell align="left">
                  {t.projectId ? (
                    <Link
                      to={`/projects/${t.projectId}`}
                      className="font-semibold text-[#15803d] hover:underline flex items-center gap-1"
                    >
                      <span>{t.projectName}</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  ) : (
                    <span className="text-black">{t.projectName}</span>
                  )}
                </TableCell>

                <TableCell align="center" nowrap>
                  <div className="font-semibold text-black">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Start:</span>
                    {t.actualStartDate || t.plannedStartDate
                      ? formatIndianDate(t.actualStartDate || t.plannedStartDate)
                      : '-'}
                  </div>
                  <div className="text-[11px] text-rose-800 font-bold mt-0.5">
                    <span className="text-[10px] text-slate-500 font-semibold uppercase mr-1">Deadline:</span>
                    {formatIndianDate(t.deadline)}
                  </div>
                </TableCell>

                <TableCell align="center" nowrap>
                  <StatusBadge status={t.status} />
                </TableCell>

                <TableCell align="center" nowrap>
                  <div
                    className={`font-bold ${
                      t.status === 'Pending'
                        ? 'text-amber-800'
                        : t.status === 'Work in Progress'
                        ? 'text-indigo-800'
                        : 'text-rose-800'
                    }`}
                  >
                    {statusDuration.formatted}
                  </div>
                  <div
                    className={`text-[10px] font-semibold mt-0.5 ${
                      t.status === 'Pending'
                        ? 'text-amber-700'
                        : t.status === 'Work in Progress'
                        ? 'text-indigo-700'
                        : 'text-slate-600'
                    }`}
                  >
                    {statusDuration.stageText}
                  </div>
                </TableCell>

                <TableCell align="center" nowrap>
                  <OverdueBadge days={t.overdueDays} />
                  <div className="text-[10px] text-rose-700 font-semibold font-mono mt-0.5">
                    {remaining.formatted}
                  </div>
                </TableCell>

                <TableCell align="center" nowrap className="w-32">
                <div className="flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHistoryTaskId(t._id)}
                    className="px-2 py-1 text-[11px] font-semibold text-black bg-white hover:bg-slate-100 rounded transition-colors flex items-center gap-1 border border-black shadow-2xs"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Timeline</span>
                  </button>
                  {t.projectId && (
                    <Link
                      to={`/projects/${t.projectId}`}
                      className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#15803d] hover:bg-[#166534] rounded transition-colors shadow-2xs"
                    >
                      Update
                    </Link>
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
