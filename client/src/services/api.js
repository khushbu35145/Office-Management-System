import { ApiError } from './apiHelpers';
import * as authService from './authService';
import * as employeeService from './employeeService';
import * as projectService from './projectService';
import * as taskService from './taskService';
import * as notificationService from './notificationService';
import * as dashboardService from './dashboardService';

const normalizePath = (url) => (url.startsWith('/') ? url : `/${url}`).split('?')[0];

const dispatch = async (method, url, body) => {
  const path = normalizePath(url);

  if (method === 'POST' && path === '/auth/login') {
    return authService.login(body);
  }

  const currentUser = await authService.requireAuth();

  if (method === 'GET' && path === '/auth/me') {
    return authService.getCurrentUser(currentUser);
  }

  if (method === 'GET' && path === '/dashboard') {
    return dashboardService.getDashboardData(currentUser);
  }

  // Employees
  if (method === 'GET' && path === '/employees') {
    return employeeService.getAllEmployees();
  }
  if (method === 'POST' && path === '/employees') {
    return employeeService.addEmployee(currentUser, body);
  }
  const empStatusMatch = method === 'PATCH' && path.match(/^\/employees\/([^/]+)\/status$/);
  if (empStatusMatch) {
    return employeeService.toggleEmployeeStatus(currentUser, empStatusMatch[1], body);
  }
  const empUpdateMatch = method === 'PUT' && path.match(/^\/employees\/([^/]+)$/);
  if (empUpdateMatch) {
    return employeeService.updateEmployee(currentUser, empUpdateMatch[1], body);
  }

  // Projects
  if (method === 'GET' && path === '/projects/all') {
    return projectService.getAllProjects();
  }
  if (method === 'GET' && path === '/projects/my') {
    return projectService.getMyProjects(currentUser);
  }
  if (method === 'POST' && path === '/projects') {
    return projectService.createProject(currentUser, body);
  }
  const projMembersMatch = method === 'POST' && path.match(/^\/projects\/([^/]+)\/members$/);
  if (projMembersMatch) {
    return projectService.addProjectMembers(currentUser, projMembersMatch[1], body);
  }
  const projDetailMatch = path.match(/^\/projects\/([^/]+)$/);
  if (projDetailMatch) {
    if (method === 'GET') return projectService.getProjectDetails(currentUser, projDetailMatch[1]);
    if (method === 'PUT') return projectService.updateProject(currentUser, projDetailMatch[1], body);
  }

  // Tasks
  if (method === 'POST' && path === '/tasks/bulk') {
    return taskService.addMultipleTasks(currentUser, body);
  }
  const projTasksMatch = method === 'GET' && path.match(/^\/tasks\/project\/([^/]+)$/);
  if (projTasksMatch) {
    return taskService.getProjectTasks(projTasksMatch[1]);
  }
  if (method === 'GET' && path === '/tasks/my') {
    return taskService.getMyTasks(currentUser);
  }
  if (method === 'POST' && path === '/tasks/move-to-pending') {
    return taskService.moveTasksToPending(currentUser, body);
  }
  if (method === 'POST' && path === '/tasks/start-work') {
    return taskService.startTasks(currentUser, body);
  }
  if (method === 'POST' && path === '/tasks/finish') {
    return taskService.finishTasks(currentUser, body);
  }
  if (method === 'POST' && path === '/tasks/approve') {
    return taskService.approveTasks(currentUser, body);
  }
  if (method === 'POST' && path === '/tasks/reject') {
    return taskService.rejectTasks(currentUser, body);
  }
  if (method === 'POST' && path === '/tasks/complete') {
    return taskService.completeTasks(currentUser, body);
  }
  if (method === 'GET' && path === '/tasks/time-exceeded') {
    return taskService.getTimeExceededTasks();
  }
  const taskHistoryMatch = method === 'GET' && path.match(/^\/tasks\/([^/]+)\/history$/);
  if (taskHistoryMatch) {
    return taskService.getTaskHistory(taskHistoryMatch[1]);
  }

  // Notifications
  if (method === 'GET' && path === '/notifications') {
    return notificationService.getNotifications(currentUser);
  }
  if (method === 'PATCH' && path === '/notifications/mark-all-read') {
    return notificationService.markAllAsRead(currentUser);
  }
  const notifReadMatch = method === 'PATCH' && path.match(/^\/notifications\/([^/]+)\/read$/);
  if (notifReadMatch) {
    return notificationService.markAsRead(currentUser, notifReadMatch[1]);
  }

  throw new ApiError(404, `Unknown API route: ${method} ${path}`);
};

const request = async (method, url, body) => {
  try {
    return await dispatch(method, url, body);
  } catch (err) {
    if (err?.response?.status === 401) {
      localStorage.removeItem('office_mgmt_token');
      localStorage.removeItem('office_mgmt_user');
    }
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(500, err?.message || 'Firestore request failed');
  }
};

const api = {
  get: (url) => request('GET', url),
  post: (url, body) => request('POST', url, body),
  put: (url, body) => request('PUT', url, body),
  patch: (url, body) => request('PATCH', url, body),
};

export default api;
