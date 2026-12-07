import * as XLSX from 'xlsx';
import { formatIndianDate, formatRemainingTime, getOverdueDays } from './dateUtils';

const STAGE_LABEL_MAP = {
  New: 'New',
  Pending: 'Pending',
  'Work in Progress': 'In Progress',
  Finish: 'Completed (Pending Approval)',
  Completed: 'Finish (Delivered)',
};

const computeColumnWidths = (rows) => {
  if (!rows || rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxLen = rows.reduce((max, row) => {
      const val = row[key] !== undefined && row[key] !== null ? String(row[key]) : '';
      return Math.max(max, val.length);
    }, key.length);
    return { wch: Math.min(Math.max(maxLen + 3, 12), 45) };
  });
};

const sanitizeFileName = (name) =>
  (name || 'Project')
    .trim()
    .replace(/[<>:"/\\|?*]+/g, '')
    .replace(/\s+/g, '_');

/**
 * Exports all tasks of a project into a formatted .xlsx workbook with Summary and All Tasks sheets.
 */
export const exportProjectTasksToExcel = ({ project, tasks }) => {
  const sortedTasks = [...(tasks || [])].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );

  const taskRows = sortedTasks.map((task, idx) => {
    const overdueDays = task.overdueDays || getOverdueDays(task.deadline, task.status);
    const remaining = formatRemainingTime(task.deadline, task.status, project?.endDate);

    return {
      'S.No': idx + 1,
      'Task Code': task.taskCode || 'TSK',
      'Task Name': task.taskName || '',
      Stage: STAGE_LABEL_MAP[task.status] || task.status || '',
      'Created By': task.createdBy?.name || '-',
      'Created Date': formatIndianDate(task.createdAt),
      'Planned Start Date': formatIndianDate(task.plannedStartDate),
      'Actual Start Date': formatIndianDate(task.actualStartDate),
      Deadline: task.deadline ? formatIndianDate(task.deadline) : 'No Deadline',
      'Remaining / Status': remaining.formatted,
      'Overdue Days': overdueDays > 0 ? overdueDays : 0,
      'Submitted For Approval': formatIndianDate(task.finishedAt),
      'Submitted By': task.finishedBy?.name || '-',
      'Completed Date': formatIndianDate(task.completedAt),
      'Approved / Completed By': task.completedBy?.name || '-',
      'Rejection Reason': task.rejectionReason || '-',
    };
  });

  const summaryRows = [
    { Field: 'Project Name', Value: project?.projectName || '-' },
    { Field: 'Project Client', Value: project?.projectClient?.name || project?.projectOwner?.name || 'Unassigned' },
    { Field: 'Start Date', Value: formatIndianDate(project?.startDate) },
    { Field: 'End Date', Value: project?.endDate ? formatIndianDate(project.endDate) : 'Not set' },
    {
      Field: 'Team Members',
      Value: project?.members?.length ? project.members.map((m) => m.name).join(', ') : '-',
    },
    { Field: 'Total Tasks', Value: sortedTasks.length },
    { Field: 'New Tasks', Value: sortedTasks.filter((t) => t.status === 'New').length },
    { Field: 'Pending Tasks', Value: sortedTasks.filter((t) => t.status === 'Pending').length },
    {
      Field: 'In Progress Tasks',
      Value: sortedTasks.filter((t) => t.status === 'Work in Progress').length,
    },
    {
      Field: 'Pending Approval Tasks',
      Value: sortedTasks.filter((t) => t.status === 'Finish').length,
    },
    {
      Field: 'Finish (Delivered) Tasks',
      Value: sortedTasks.filter((t) => t.status === 'Completed').length,
    },
    { Field: 'Exported On', Value: formatIndianDate(new Date()) },
  ];

  const workbook = XLSX.utils.book_new();

  const tasksSheet = XLSX.utils.json_to_sheet(
    taskRows.length > 0
      ? taskRows
      : [{ Info: 'No tasks available in this project.' }]
  );
  tasksSheet['!cols'] = computeColumnWidths(taskRows.length > 0 ? taskRows : [{ Info: 'No tasks available in this project.' }]);
  XLSX.utils.book_append_sheet(workbook, tasksSheet, 'All Tasks');

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  summarySheet['!cols'] = computeColumnWidths(summaryRows);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Project Summary');

  const dateStamp = new Date().toISOString().split('T')[0];
  const fileName = `${sanitizeFileName(project?.projectName)}_Tasks_${dateStamp}.xlsx`;
  XLSX.writeFile(workbook, fileName);
};
