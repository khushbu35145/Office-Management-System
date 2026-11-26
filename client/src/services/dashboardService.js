import Project from '../models/Project';
import Task from '../models/Task';
import User from '../models/User';
import TaskHistory from '../models/TaskHistory';
import { ok, toPlain } from './apiHelpers';

export const getDashboardData = async (currentUser) => {
  const userId = currentUser._id;
  const now = new Date();
  const sevenDaysLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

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
    Project.countDocuments({ $or: [{ projectOwner: userId }, { members: userId }] }),
    User.countDocuments({ isActive: true }),
    Task.find({}),
    Project.find()
      .populate('projectOwner', 'name email designation')
      .populate('members', 'name email designation')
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

  const totalTasks = allTasks.length;
  const newTasks = allTasks.filter((t) => t.status === 'New').length;
  const pendingTasks = allTasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = allTasks.filter((t) => t.status === 'Work in Progress').length;
  const finishTasks = allTasks.filter((t) => t.status === 'Finish').length;
  const completedTasks = allTasks.filter((t) => t.status === 'Completed').length;
  const timeExceededCount = allTasks.filter(
    (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline) < now
  ).length;

  const recentProjects = recentProjectsRaw.map((p) => {
    const tasks = allTasks.filter((t) => t.projectId?.toString() === p._id.toString());
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {
      _id: p._id,
      projectName: p.projectName,
      startDate: p.startDate,
      endDate: p.endDate,
      projectOwner: p.projectOwner,
      membersCount: p.members.length,
      totalTasks: total,
      completedTasks: completed,
      progress,
    };
  });

  return ok({
    stats: {
      totalProjects,
      myProjects: myProjectsCount,
      totalEmployees,
      totalTasks,
      newTasks,
      pendingTasks,
      workInProgress: inProgressTasks,
      finishTasks,
      completedTasks,
      timeExceeded: timeExceededCount,
    },
    recentProjects,
    recentActivities: recentActivities.map(toPlain),
    upcomingDeadlines: upcomingDeadlines.map(toPlain),
    recentlyAddedTasks: recentlyAddedTasks.map(toPlain),
  });
};
