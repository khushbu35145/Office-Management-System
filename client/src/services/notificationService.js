import Notification from '../models/Notification';
import Task from '../models/Task';
import Project from '../models/Project';
import { createNotification } from '../utils/notificationHelper';
import { ApiError, ok, toPlain } from './apiHelpers';

const checkDeadlineAlerts = async (userId) => {
  try {
    const now = new Date();
    const twoDaysLater = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

    const userProjects = await Project.find({
      $or: [{ projectOwner: userId }, { projectClient: userId }, { members: userId }],
    }).select('_id projectName members projectOwner');

    const projectMap = new Map();
    userProjects.forEach((p) => projectMap.set(p._id.toString(), p));
    const projectIds = Array.from(projectMap.keys());

    if (projectIds.length === 0) return;

    const activeTasks = await Task.find({
      projectId: { $in: projectIds },
      status: { $ne: 'Completed' },
      deadline: { $ne: null },
    });

    for (const task of activeTasks) {
      const deadline = new Date(task.deadline);
      const project = projectMap.get(task.projectId.toString());
      if (!project) continue;

      const teamMembers = project.members.map((m) => m.toString());

      if (deadline < now) {
        await createNotification({
          userIds: teamMembers,
          message: `URGENT: Task "${task.taskName}" in "${project.projectName}" has exceeded its deadline!`,
          type: 'DEADLINE_EXCEEDED',
          relatedProject: project._id,
          relatedTask: task._id,
          preventDuplicate: true,
        });
      } else if (deadline <= twoDaysLater) {
        await createNotification({
          userIds: teamMembers,
          message: `Notice: Task "${task.taskName}" in "${project.projectName}" is due soon on ${deadline.toLocaleDateString('en-GB')}.`,
          type: 'DEADLINE_APPROACHING',
          relatedProject: project._id,
          relatedTask: task._id,
          preventDuplicate: true,
        });
      }
    }
  } catch (err) {
    console.error('Error running deadline alerts check:', err.message);
  }
};

export const getNotifications = async (currentUser) => {
  await checkDeadlineAlerts(currentUser._id);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId: currentUser._id })
      .populate('relatedProject', 'projectName')
      .populate('relatedTask', 'taskName taskCode status')
      .sort({ createdAt: -1 })
      .limit(50),
    Notification.countDocuments({ userId: currentUser._id, isRead: false }),
  ]);

  const list = notifications.map(toPlain);
  return ok({ unreadCount, count: list.length, notifications: list });
};

export const markAsRead = async (currentUser, id) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, userId: currentUser._id },
    { isRead: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found');
  }

  return ok({ message: 'Notification marked as read', notification: toPlain(notification) });
};

export const markAllAsRead = async (currentUser) => {
  await Notification.updateMany({ userId: currentUser._id, isRead: false }, { isRead: true });
  return ok({ message: 'All notifications marked as read' });
};
