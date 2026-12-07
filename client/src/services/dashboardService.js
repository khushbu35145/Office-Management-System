import Project from '../models/Project';
import Task from '../models/Task';
import User from '../models/User';
import TaskHistory from '../models/TaskHistory';
import { ok, toPlain } from './apiHelpers';

const buildProjectSummary = (p, tasksList) => {
  const tasks = tasksList.filter((t) => t.projectId?.toString() === p._id.toString());
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    _id: p._id,
    projectName: p.projectName,
    startDate: p.startDate,
    endDate: p.endDate,
    projectOwner: p.projectOwner,
    projectClient: p.projectClient,
    membersCount: p.members.length,
    totalTasks: total,
    completedTasks: completed,
    progress,
  };
};

const computeTaskStats = (tasksList, now) => ({
  totalTasks: tasksList.length,
  newTasks: tasksList.filter((t) => t.status === 'New').length,
  pendingTasks: tasksList.filter((t) => t.status === 'Pending').length,
  workInProgress: tasksList.filter((t) => t.status === 'Work in Progress').length,
  finishTasks: tasksList.filter((t) => t.status === 'Finish').length,
  completedTasks: tasksList.filter((t) => t.status === 'Completed').length,
  timeExceeded: tasksList.filter(
    (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline) < now
  ).length,
});

export const getDashboardData = async (currentUser) => {
  const userId = currentUser._id;
  const now = new Date();
  const sevenDaysLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const isClient = currentUser.role === 'New Client';

  if (isClient) {
    const clientProjects = await Project.find({
      $or: [{ projectClient: userId }, { members: userId }, { projectOwner: userId }],
    })
      .populate('projectOwner', 'name email designation role')
      .populate('projectClient', 'name email phone designation role')
      .populate('members', 'name email designation role')
      .sort({ createdAt: -1 });

    const clientProjectIds = clientProjects.map((p) => p._id.toString());
    const clientTasks =
      clientProjectIds.length > 0
        ? await Task.find({ projectId: { $in: clientProjectIds } })
            .populate('projectId', 'projectName')
            .populate('createdBy', 'name designation')
            .sort({ createdAt: -1 })
        : [];

    const clientTaskIds = new Set(clientTasks.map((t) => t._id.toString()));
    const allActivities =
      clientTaskIds.size > 0
        ? await TaskHistory.find()
            .populate({
              path: 'taskId',
              select: 'taskName taskCode projectId',
              populate: { path: 'projectId', select: 'projectName' },
            })
            .populate('changedBy', 'name email designation role')
            .sort({ date: -1 })
        : [];

    const recentActivities = allActivities
      .filter((a) => clientTaskIds.has((a.taskId?._id || a.taskId || '').toString()))
      .slice(0, 10);

    const upcomingDeadlines = clientTasks
      .filter(
        (t) =>
          t.status !== 'Completed' &&
          t.deadline &&
          new Date(t.deadline) >= now &&
          new Date(t.deadline) <= sevenDaysLater
      )
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 6);

    const taskStats = computeTaskStats(clientTasks, now);

    return ok({
      isClientView: true,
      stats: {
        totalProjects: clientProjects.length,
        myProjects: clientProjects.length,
        totalEmployees: 0,
        ...taskStats,
      },
      recentProjects: clientProjects.map((p) => buildProjectSummary(p, clientTasks)),
      recentActivities: recentActivities.map(toPlain),
      upcomingDeadlines: upcomingDeadlines.map(toPlain),
      recentlyAddedTasks: clientTasks.slice(0, 8).map(toPlain),
    });
  }

  const [
    totalProjects,
    myProjectsCount,
    totalEmployees,
    allTasks,
    recentProjectsRaw,
    recentActivities,
    upcomingDeadlines,
    recentlyAddedTasks,
  ] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ $or: [{ projectOwner: userId }, { projectClient: userId }, { members: userId }] }),
    User.countDocuments({ isActive: true }),
    Task.find({}),
    Project.find()
      .populate('projectOwner', 'name email designation role')
      .populate('projectClient', 'name email phone designation role')
      .populate('members', 'name email designation role')
      .sort({ createdAt: -1 })
      .limit(5),
    TaskHistory.find()
      .populate({
        path: 'taskId',
        select: 'taskName taskCode projectId',
        populate: { path: 'projectId', select: 'projectName' },
      })
      .populate('changedBy', 'name email designation role')
      .sort({ date: -1 })
      .limit(10),
    Task.find({
      status: { $ne: 'Completed' },
      deadline: { $ne: null, $gte: now, $lte: sevenDaysLater },
    })
      .populate('projectId', 'projectName')
      .populate('createdBy', 'name')
      .sort({ deadline: 1 })
      .limit(6),
    Task.find()
      .populate('projectId', 'projectName')
      .populate('createdBy', 'name designation')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const taskStats = computeTaskStats(allTasks, now);

  return ok({
    isClientView: false,
    stats: {
      totalProjects,
      myProjects: myProjectsCount,
      totalEmployees,
      ...taskStats,
    },
    recentProjects: recentProjectsRaw.map((p) => buildProjectSummary(p, allTasks)),
    recentActivities: recentActivities.map(toPlain),
    upcomingDeadlines: upcomingDeadlines.map(toPlain),
    recentlyAddedTasks: recentlyAddedTasks.map(toPlain),
  });
};
