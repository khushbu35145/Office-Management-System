import Notification from '../models/Notification';

/**
 * Creates notifications for one or more recipients, optionally skipping recent duplicates.
 */
export const createNotification = async ({
  userIds,
  message,
  type = 'GENERAL',
  relatedProject = null,
  relatedTask = null,
  preventDuplicate = false,
}) => {
  try {
    const recipients = Array.isArray(userIds) ? userIds : [userIds];
    const notificationsToInsert = [];

    for (const uid of recipients) {
      if (!uid) continue;

      if (preventDuplicate && relatedTask) {
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const existing = await Notification.findOne({
          userId: uid,
          type,
          relatedTask,
          createdAt: { $gte: twentyFourHoursAgo },
        });
        if (existing) {
          continue;
        }
      }

      notificationsToInsert.push({
        userId: uid,
        message,
        type,
        relatedProject,
        relatedTask,
        isRead: false,
        createdAt: new Date(),
      });
    }

    if (notificationsToInsert.length > 0) {
      await Notification.insertMany(notificationsToInsert);
    }
  } catch (err) {
    console.error('Error creating notifications:', err.message);
  }
};
