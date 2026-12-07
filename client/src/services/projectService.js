import Project from '../models/Project';
import Task from '../models/Task';
import { createNotification } from '../utils/notificationHelper';
import { ApiError, ok, toPlain } from './apiHelpers';

const getProjectTaskStats = async (projectId, tasksByProject = null) => {
  const tasks = tasksByProject ? tasksByProject.get(projectId) || [] : await Task.find({ projectId });
  const totalTasks = tasks.length;
  const newTasks = tasks.filter((t) => t.status === 'New').length;
  const pendingTasks = tasks.filter((t) => t.status === 'Pending').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'Work in Progress').length;
  const finishTasks = tasks.filter((t) => t.status === 'Finish').length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    newTasks,
    pendingTasks,
    inProgressTasks,
    finishTasks,
    completedTasks,
    progressPercent,
  };
};

const attachStatsToProjects = async (projects) => {
  const allTasks = await Task.find({});
  const tasksByProject = new Map();
  for (const t of allTasks) {
    const pid = t.projectId ? t.projectId.toString() : '';
    if (!tasksByProject.has(pid)) tasksByProject.set(pid, []);
    tasksByProject.get(pid).push(t);
  }

  return Promise.all(
    projects.map(async (p) => {
      const obj = toPlain(p);
      const stats = await getProjectTaskStats(obj._id, tasksByProject);
      return { ...obj, stats };
    })
  );
};

export const createProject = async (currentUser, body = {}) => {
  const { projectName, endDate, projectClient = null, members = [] } = body;

  if (!projectName || !projectName.trim()) {
    throw new ApiError(400, 'Project name is required');
  }

  const currentUserId = currentUser._id.toString();
  const membersSet = new Set(members.map((m) => m.toString()));
  membersSet.add(currentUserId);
  if (projectClient) {
    membersSet.add(projectClient.toString());
  }
  const finalMembers = Array.from(membersSet);

  const project = await Project.create({
    projectName: projectName.trim(),
    startDate: new Date(),
    endDate: endDate ? new Date(endDate) : null,
    projectOwner: currentUser._id,
    projectClient: projectClient || null,
    members: finalMembers,
  });

  const populatedProject = await Project.findById(project._id)
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role');

  const otherMembers = finalMembers.filter((m) => m !== currentUserId);
  if (otherMembers.length > 0) {
    await createNotification({
      userIds: otherMembers,
      message: `You were added to the project "${project.projectName}" by ${currentUser.name}.`,
      type: 'PROJECT_ASSIGNED',
      relatedProject: project._id,
    });
  }

  return ok({
    message: 'Project created successfully',
    project: toPlain(populatedProject),
  });
};

export const getAllProjects = async () => {
  const projects = await Project.find({})
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role')
    .sort({ createdAt: -1 });

  const projectsWithStats = await attachStatsToProjects(projects);
  return ok({ count: projectsWithStats.length, projects: projectsWithStats });
};

export const getMyProjects = async (currentUser) => {
  const userId = currentUser._id;
  const projects = await Project.find({
    $or: [{ projectOwner: userId }, { projectClient: userId }, { members: userId }],
  })
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role')
    .sort({ createdAt: -1 });

  const projectsWithStats = await attachStatsToProjects(projects);
  return ok({ count: projectsWithStats.length, projects: projectsWithStats });
};

export const getProjectDetails = async (currentUser, id) => {
  const project = await Project.findById(id)
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role')
    .populate('deadlineHistory.extendedBy', 'name email designation role');

  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const stats = await getProjectTaskStats(project._id);
  const projectObj = toPlain(project);

  const ownerId = projectObj.projectOwner?._id?.toString() || projectObj.projectOwner?.toString();
  const isOwner = ownerId === currentUser._id.toString();
  const isMember = projectObj.members.some(
    (m) => (m?._id || m)?.toString() === currentUser._id.toString()
  );
  const isAdmin = currentUser.role === 'Admin';

  return ok({
    project: projectObj,
    stats,
    permissions: {
      isOwner,
      isMember,
      isAdmin,
      canModify: isOwner || isMember || isAdmin,
    },
  });
};

export const updateProject = async (currentUser, id, body = {}) => {
  const { projectName, endDate, reason } = body;

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const isOwner = project.projectOwner.toString() === currentUser._id.toString();
  const isMember = project.members.some((m) => m.toString() === currentUser._id.toString());
  const isAdmin = currentUser.role === 'Admin';

  if (!isOwner && !isMember && !isAdmin) {
    throw new ApiError(403, 'Not authorized to update this project');
  }

  if (projectName && projectName.trim()) {
    project.projectName = projectName.trim();
  }

  let isExtended = false;
  if (endDate !== undefined) {
    const newEndDate = endDate ? new Date(endDate) : null;
    const oldEndDate = project.endDate;

    if (newEndDate && oldEndDate) {
      const now = new Date();
      const oldEndObj = new Date(oldEndDate);
      oldEndObj.setHours(23, 59, 59, 999);
      const wasOverdue = now.getTime() > oldEndObj.getTime();

      if (newEndDate.getTime() !== new Date(oldEndDate).getTime()) {
        project.deadlineExtensionCount = (project.deadlineExtensionCount || 0) + 1;
        isExtended = true;

        project.deadlineHistory = Array.isArray(project.deadlineHistory) ? project.deadlineHistory : [];
        project.deadlineHistory.push({
          oldEndDate,
          newEndDate: newEndDate.toISOString(),
          extendedAt: new Date().toISOString(),
          extendedBy: currentUser._id,
          wasOverdue,
          reason: reason || (wasOverdue ? 'Deadline extended after time exceeded' : 'Project deadline extended'),
        });

        const otherMembers = project.members.filter((m) => m.toString() !== currentUser._id.toString());
        if (otherMembers.length > 0) {
          await createNotification({
            userIds: otherMembers,
            message: `Project "${project.projectName}" deadline was extended to ${newEndDate.toLocaleDateString('en-IN')} by ${currentUser.name} (${project.deadlineExtensionCount} time(s) extended).`,
            type: 'DEADLINE_EXTENDED',
            relatedProject: project._id,
          });
        }
      }
    } else if (newEndDate && !oldEndDate) {
      project.deadlineHistory = Array.isArray(project.deadlineHistory) ? project.deadlineHistory : [];
      project.deadlineHistory.push({
        oldEndDate: null,
        newEndDate: newEndDate.toISOString(),
        extendedAt: new Date().toISOString(),
        extendedBy: currentUser._id,
        wasOverdue: false,
        reason: 'Initial deadline established',
      });
    }

    project.endDate = newEndDate ? newEndDate.toISOString() : null;
  }

  await project.save();

  const updated = await Project.findById(project._id)
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role')
    .populate('deadlineHistory.extendedBy', 'name email designation role');

  const updatedObj = toPlain(updated);

  return ok({
    message: isExtended
      ? `Project deadline extended successfully (Total extensions: ${updatedObj.deadlineExtensionCount})`
      : 'Project updated successfully',
    project: updatedObj,
    deadlineExtensionCount: updatedObj.deadlineExtensionCount,
  });
};

export const addProjectMembers = async (currentUser, id, body = {}) => {
  const { newMembers = [] } = body;

  const project = await Project.findById(id);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const isOwner = project.projectOwner.toString() === currentUser._id.toString();
  const isAdmin = currentUser.role === 'Admin';

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Only project owner or admin can add team members');
  }

  const existingMemberIds = new Set(project.members.map((m) => m.toString()));
  const addedUserIds = [];

  for (const memId of newMembers) {
    const sId = memId.toString();
    if (!existingMemberIds.has(sId)) {
      project.members.push(sId);
      existingMemberIds.add(sId);
      addedUserIds.push(sId);
    }
  }

  await project.save();

  if (addedUserIds.length > 0) {
    await createNotification({
      userIds: addedUserIds,
      message: `You were added to the project "${project.projectName}" by ${currentUser.name}.`,
      type: 'PROJECT_ASSIGNED',
      relatedProject: project._id,
    });
  }

  const updated = await Project.findById(project._id)
    .populate('projectOwner', 'name email phone designation role')
    .populate('projectClient', 'name email phone designation role')
    .populate('members', 'name email phone designation role');

  return ok({
    message: 'Project members updated successfully',
    project: toPlain(updated),
  });
};
