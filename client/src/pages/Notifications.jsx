import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  Calendar,
  AlertTriangle,
  FolderKanban,
  ExternalLink,
  Filter,
} from 'lucide-react';
import api from '../services/api';
import { EmptyState } from '../components/Table';
import { formatIndianDate, formatIndianTimeOnly } from '../utils/dateUtils';

export const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // 'ALL' | 'UNREAD'

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unreadCount);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/notifications/mark-all-read');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === 'UNREAD') return !n.isRead;
    return true;
  });

  const getTypeStyle = (type) => {
    switch (type) {
      case 'DEADLINE_EXCEEDED':
        return 'border-l-4 border-l-rose-500 bg-rose-50/20';
      case 'DEADLINE_APPROACHING':
        return 'border-l-4 border-l-amber-500 bg-amber-50/20';
      case 'TASK_COMPLETED':
        return 'border-l-4 border-l-emerald-500 bg-emerald-50/20';
      case 'PROJECT_ASSIGNED':
      case 'TASK_CREATED':
      default:
        return 'border-l-4 border-l-blue-500 bg-blue-50/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Notifications Center</h2>
          <p className="text-xs text-slate-500">
            Real-time updates on projects, task handovers, and deadline notifications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Unread / All Filter */}
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                filter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('UNREAD')}
              className={`px-3 py-1 rounded font-medium transition-colors ${
                filter === 'UNREAD'
                  ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <CheckCheck className="w-4 h-4 text-blue-600" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="py-12 text-center text-xs text-slate-400">Loading notifications...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No Notifications"
          description={
            filter === 'UNREAD'
              ? 'You have caught up with all your notifications!'
              : 'You have no notifications at the moment.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item._id}
              className={`bg-white rounded-xl border border-slate-200 p-4 shadow-xs transition-all flex items-start justify-between gap-4 ${
                !item.isRead ? 'ring-1 ring-blue-500/20' : ''
              } ${getTypeStyle(item.type)}`}
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block w-2 h-2 rounded-full ${
                      item.isRead ? 'bg-slate-300' : 'bg-blue-600'
                    }`}
                  />
                  <p className={`text-xs text-slate-900 leading-snug ${!item.isRead ? 'font-bold' : 'font-medium'}`}>
                    {item.message}
                  </p>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-400 pl-4">
                  <span>{formatIndianDate(item.createdAt)} at {formatIndianTimeOnly(item.createdAt)}</span>
                  {item.relatedProject && (
                    <>
                      <span>&bull;</span>
                      <Link
                        to={`/projects/${item.relatedProject._id}`}
                        className="text-blue-600 hover:underline flex items-center gap-0.5"
                      >
                        <span>{item.relatedProject.projectName}</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {!item.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkAsRead(item._id)}
                  className="px-2.5 py-1 text-xs text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-lg shrink-0 flex items-center gap-1 transition-colors"
                  title="Mark as read"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark read</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
