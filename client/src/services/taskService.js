import Task from '../models/Task';
import Project from '../models/Project';
import TaskHistory from '../models/TaskHistory';
import { createNotification } from '../utils/notificationHelper';
import { getOverdueDays } from '../utils/dateUtils';
import { ApiError, ok, toPlain } from './apiHelpers';

const checkProjectPermission = async (projectId, user) => {
  const project = await Project.findById(projectId);
  if (!project) return { allowed: false, error: 'Project not found' };
  if (user.role === 'Admin') return { allowed: true, project };

  const isOwner = project.projectOwner?.toString() === user._id.toString();
  const isClient = project.projectClient?.toString() === user._id.toString();
  const isMember = project.members.some((m) => m.toString() === user._id.toString());

  if (isOwner || isClient || isMember) return { allowed: true, project };
  return { allowed: false, error: 'You are not a member of this project' };
};

const attachOverdueFlags = (tasks) =>
  tasks.map((t) => {
    const obj = toPlain(t);
    const overdueDays = getOverdueDays(obj.deadline, obj.status);
    return {
      ...obj,
      isOverdue: overdueDays > 0,
      overdueDays,
    };
  });

const processTaskTransition = async ({
  taskIds,
  currentUser,
  requireOwnerOrAdmin = false,
  permissionErrorMsg = 'Not authorized to update task',
  applyUpdate,
  buildHistory,
  buildNotification,
}) => {
  if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
    throw new ApiError(400, 'Please select at least one task');
  }

  const now = new Date();
  const updatedTasks = [];

  for (const id of taskIds) {
    const task = await Task.findById(id);
    if (!task) continue;

    const projectId = task.projectId?._id || task.projectId;
    let project;

    if (requireOwnerOrAdmin) {
      project = await Project.findById(projectId);
      if (!project) continue;
      const isOwner = project.projectOwner.toString() === currentUser._id.toString();
      const isAdmin = currentUser.role === 'Admin';
      if (!isOwner && !isAdmin) {
        throw new ApiError(403, permissionErrorMsg);
      }
    } else {
      const perm = await checkProjectPermission(projectId, currentUser);
      if (!perm.allowed) continue;
      project = perm.project;
    }

    applyUpdate(task, now);
    await task.save();

    const historyData = buildHistory(task, now);
    await TaskHistory.create({
      taskId: task._id,
      changedBy: currentUser._id,
      date: now,
      ...historyData,
    });

    if (project && buildNotification) {
      const notifConfig = buildNotification(task, project);
      if (notifConfig && notifConfig.userIds.length > 0) {
        await createNotification({
          ...notifConfig,
          relatedProject: project._id,
          relatedTask: task._id,
        });
      }
    }

    updatedTasks.push(toPlain(task));
  }

  return updatedTasks;
};

export const addMultipleTasks = async (currentUser, body = {}) => {
  const { projectId, tasks } = body;

  if (!projectId) {
    throw new ApiError(400, 'Project ID is required');
  }
  if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
    throw new ApiError(400, 'Please provide at least one task');
  }

  const { allowed, project, error } = await checkProjectPermission(projectId, currentUser);
  if (!allowed) {
    throw new ApiError(403, error);
  }

  const validTaskItems = tasks
    .filter((t) => t && t.taskName && t.taskName.trim())
    .map((t) => ({
      taskName: t.taskName.trim(),
      deadline: t.deadline ? new Date(t.deadline).toISOString() : null,
    }));

  if (validTaskItems.length === 0) {
    throw new ApiError(400, 'All task names cannot be empty');
  }

  const now = new Date();
  const createdTasks = [];

  for (const item of validTaskItems) {
    const randomCode = 'TSK-' + Math.floor(100000 + Math.random() * 900000);
    const task = await Task.create({
      projectId,
      taskCode: randomCode,
      taskName: item.taskName,
      deadline: item.deadline,
      createdBy: currentUser._id,
      status: 'New',
      createdAt: now,
    });

    await TaskHistory.create({
      taskId: task._id,
      action: 'Task Created',
      changedBy: currentUser._id,
      date: now,
      details: `Task "${item.taskName}" created with code ${task.taskCode}${
        item.deadline ? ` (Last Date: ${new Date(item.deadline).toLocaleDateString('en-GB')})` : ''
      }`,
    });

    createdTasks.push(toPlain(task));
  }

  const memberIds = project.members
    .map((m) => m.toString())
    .filter((m) => m !== currentUser._id.toString());

  if (memberIds.length > 0) {
    await createNotification({
      userIds: memberIds,
      message: `${currentUser.name} added ${createdTasks.length} new task(s) to "${project.projectName}".`,
      type: 'TASK_CREATED',
      relatedProject: project._id,
    });
  }

  return ok({
    message: `Successfully added ${createdTasks.length} task(s)`,
    tasks: createdTasks,
  });
};

export const getProjectTasks = async (projectId) => {
  const tasks = await Task.find({ projectId })
    .populate('createdBy', 'name email designation role')
    .populate('finishedBy', 'name email designation role')
    .populate('completedBy', 'name email designation role')
    .populate('rejectedBy', 'name email designation role')
    .sort({ createdAt: 1 });

  const tasksWithOverdue = attachOverdueFlags(tasks);
  return ok({ count: tasksWithOverdue.length, tasks: tasksWithOverdue });
};

export const getMyTasks = async (currentUser) => {
  const userId = currentUser._id;
  const userProjects = await Project.find({
    $or: [{ projectOwner: userId }, { projectClient: userId }, { members: userId }],
  }).select('_id');

  const projectIds = userProjects.map((p) => p._id);

  const tasks = await Task.find({
    $or: [{ projectId: { $in: projectIds } }, { createdBy: userId }],
  })
    .populate('projectId', 'projectName startDate endDate')
    .populate('createdBy', 'name email designation')
    .populate('completedBy', 'name email designation')
    .sort({ createdAt: 1 });

  const tasksWithOverdue = attachOverdueFlags(tasks);
  return ok({ count: tasksWithOverdue.length, tasks: tasksWithOverdue });
};

export const moveTasksToPending = async (currentUser, body = {}) => {
  const { taskIds, plannedStartDate, deadline } = body;

  if (!plannedStartDate) throw new ApiError(400, 'Planned start date is required');
  if (!deadline) throw new ApiError(400, 'Deadline date is required');

  const pStart = new Date(plannedStartDate);
  const dLine = new Date(deadline);
  const pStartDay = new Date(pStart.getFullYear(), pStart.getMonth(), pStart.getDate());
  const dLineDay = new Date(dLine.getFullYear(), dLine.getMonth(), dLine.getDate());

  if (dLineDay < pStartDay) {
    throw new ApiError(400, 'Deadline must not be earlier than the planned start date');
  }

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    applyUpdate: (task) => {
      task.status = 'Pending';
      task.plannedStartDate = pStart.toISOString();
      task.deadline = dLine.toISOString();
    },
    buildHistory: () => ({
      action: 'Task Moved to Pending',
      details: `Planned Start: ${pStart.toLocaleDateString()}, Deadline: ${dLine.toLocaleDateString()}`,
    }),
    buildNotification: (task, project) => ({
      userIds: project.members.map((m) => m.toString()).filter((m) => m !== currentUser._id.toString()),
      message: `Task "${task.taskName}" was moved to Pending with deadline ${dLine.toLocaleDateString('en-GB')}.`,
      type: 'TASK_PENDING',
    }),
  });

  return ok({ message: `${updatedTasks.length} task(s) moved to Pending`, tasks: updatedTasks });
};

export const startTasks = async (currentUser, body = {}) => {
  const { taskIds, actualStartDate } = body;
  const startDate = actualStartDate ? new Date(actualStartDate) : new Date();

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    applyUpdate: (task) => {
      task.status = 'Work in Progress';
      task.actualStartDate = startDate.toISOString();
    },
    buildHistory: () => ({
      action: 'Work Started',
      details: `Work started on ${startDate.toLocaleDateString('en-GB')}`,
    }),
    buildNotification: (task, project) => ({
      userIds: project.members.map((m) => m.toString()).filter((m) => m !== currentUser._id.toString()),
      message: `${currentUser.name} started work on task "${task.taskName}".`,
      type: 'WORK_STARTED',
    }),
  });

  return ok({
    message: `${updatedTasks.length} task(s) moved to Work in Progress`,
    tasks: updatedTasks,
  });
};

export const completeTasks = async (currentUser, body = {}) => {
  const { taskIds, completionDate } = body;
  const compDate = completionDate ? new Date(completionDate) : new Date();

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    applyUpdate: (task) => {
      task.status = 'Completed';
      task.completedAt = compDate.toISOString();
      task.completedBy = currentUser._id;
    },
    buildHistory: () => ({
      action: 'Task Completed',
      details: `Task completed on ${compDate.toLocaleDateString('en-GB')} by ${currentUser.name}`,
    }),
    buildNotification: (task, project) => ({
      userIds: project.members.map((m) => m.toString()).filter((m) => m !== currentUser._id.toString()),
      message: `Task "${task.taskName}" was completed by ${currentUser.name}.`,
      type: 'TASK_COMPLETED',
    }),
  });

  return ok({ message: `${updatedTasks.length} task(s) marked as Completed`, tasks: updatedTasks });
};

export const finishTasks = async (currentUser, body = {}) => {
  const { taskIds } = body;

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    applyUpdate: (task, now) => {
      task.status = 'Finish';
      task.finishedAt = now.toISOString();
      task.finishedBy = currentUser._id;
    },
    buildHistory: () => ({
      action: 'Task Finished',
      details: `Task finished and submitted for Office Head approval by ${currentUser.name}`,
    }),
    buildNotification: (task, project) => ({
      userIds:
        project.projectOwner && project.projectOwner.toString() !== currentUser._id.toString()
          ? [project.projectOwner.toString()]
          : [],
      message: `${currentUser.name} marked task "${task.taskName}" as Finished. Pending Office Head approval.`,
      type: 'TASK_FINISHED',
    }),
  });

  return ok({
    message: `${updatedTasks.length} task(s) submitted to Finish (Awaiting Approval)`,
    tasks: updatedTasks,
  });
};

export const approveTasks = async (currentUser, body = {}) => {
  const { taskIds } = body;

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    requireOwnerOrAdmin: true,
    permissionErrorMsg: 'Only Project Owner or Office Head can approve tasks',
    applyUpdate: (task, now) => {
      task.status = 'Completed';
      task.completedAt = now.toISOString();
      task.completedBy = currentUser._id;
    },
    buildHistory: () => ({
      action: 'Task Approved',
      details: `Task approved by Office Head (${currentUser.name}) and marked Completed`,
    }),
    buildNotification: (task, project) => ({
      userIds: project.members.map((m) => m.toString()).filter((m) => m !== currentUser._id.toString()),
      message: `Task "${task.taskName}" was approved by Office Head ${currentUser.name} and completed.`,
      type: 'TASK_APPROVED',
    }),
  });

  return ok({
    message: `${updatedTasks.length} task(s) approved and marked Completed`,
    tasks: updatedTasks,
  });
};

export const rejectTasks = async (currentUser, body = {}) => {
  const { taskIds, reason } = body;

  const updatedTasks = await processTaskTransition({
    taskIds,
    currentUser,
    requireOwnerOrAdmin: true,
    permissionErrorMsg: 'Only Project Owner or Office Head can reject tasks',
    applyUpdate: (task, now) => {
      task.status = 'Pending';
      task.rejectionReason = reason || 'Changes requested by Office Head';
      task.rejectedAt = now.toISOString();
      task.rejectedBy = currentUser._id;
    },
    buildHistory: () => ({
      action: 'Task Rejected',
      details: reason
        ? `Task rejected by Office Head (${currentUser.name}): "${reason}". Moved back to Pending.`
        : `Task rejected by Office Head (${currentUser.name}). Moved back to Pending.`,
    }),
    buildNotification: (task, project) => ({
      userIds: project.members.map((m) => m.toString()).filter((m) => m !== currentUser._id.toString()),
      message: `Task "${task.taskName}" was rejected by ${currentUser.name} and moved back to Pending.${reason ? ` Reason: ${reason}` : ''}`,
      type: 'TASK_REJECTED',
    }),
  });

  return ok({
    message: `${updatedTasks.length} task(s) rejected and returned to Pending`,
    tasks: updatedTasks,
  });
};

export const getTaskHistory = async (id) => {
  const [historyDocs, task] = await Promise.all([
    TaskHistory.find({ taskId: id })
      .populate('changedBy', 'name email designation role')
      .sort({ date: -1 }),
    Task.findById(id)
      .populate({
        path: 'projectId',
        select: 'projectName startDate endDate deadlineExtensionCount deadlineHistory projectOwner',
        populate: [
          { path: 'deadlineHistory.extendedBy', select: 'name email designation role' },
          { path: 'projectOwner', select: 'name email designation role' },
        ],
      })
      .populate('createdBy', 'name email designation role')
      .populate('completedBy', 'name email designation role'),
  ]);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  const taskObj = toPlain(task);
  const overdueDays = getOverdueDays(taskObj.deadline, taskObj.status);

  return ok({
    task: {
      ...taskObj,
      isOverdue: overdueDays > 0,
      overdueDays,
    },
    history: historyDocs.map(toPlain),
  });
};

export const getTimeExceededTasks = async () => {
  const now = new Date();

  const [overdueTasks, allHistory] = await Promise.all([
    Task.find({
      status: { $ne: 'Completed' },
      deadline: { $ne: null, $lt: now },
    })
      .populate('projectId', 'projectName')
      .populate('createdBy', 'name email designation')
      .sort({ deadline: 1 }),
    TaskHistory.find({}).sort({ date: -1 }),
  ]);

  const STATUS_HISTORY_ACTION = {
    Pending: 'Task Moved to Pending',
    'Work in Progress': 'Work Started',
    Finish: 'Task Finished',
  };

  const formattedTasks = overdueTasks.map((t) => {
    const overdueDays = getOverdueDays(t.deadline, t.status);
    const historyAction = STATUS_HISTORY_ACTION[t.status];

    let statusSince = null;
    if (historyAction) {
      const hist = allHistory.find(
        (h) => h.taskId?.toString() === t._id.toString() && h.action === historyAction
      );
      if (hist?.date) statusSince = hist.date;
    }

    if (!statusSince) {
      if (t.status === 'Pending') {
        statusSince = t.plannedStartDate || t.createdAt;
      } else if (t.status === 'Work in Progress') {
        statusSince = t.actualStartDate || t.plannedStartDate || t.createdAt;
      } else if (t.status === 'Finish') {
        statusSince = t.finishedAt || t.actualStartDate || t.createdAt;
      } else {
        statusSince = t.createdAt;
      }
    }

    return {
      _id: t._id,
      taskCode: t.taskCode,
      taskName: t.taskName,
      projectName: t.projectId ? t.projectId.projectName : 'Unknown Project',
      projectId: t.projectId ? t.projectId._id : null,
      assignedEmployee: t.createdBy ? t.createdBy.name : 'Unassigned',
      createdBy: t.createdBy,
      deadline: t.deadline,
      status: t.status,
      createdAt: t.createdAt,
      plannedStartDate: t.plannedStartDate,
      actualStartDate: t.actualStartDate,
      statusSince,
      overdueDays: overdueDays || 1,
    };
  });

  return ok({ count: formattedTasks.length, tasks: formattedTasks });
};
