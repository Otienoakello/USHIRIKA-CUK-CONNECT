import React, { useState, useEffect, useRef, useCallback } from 'react';
import apiClient from '../api/client';
import { API_ENDPOINTS, NOTIFICATION_TYPES, buildUrl } from '../shared/contracts';
import { Bell, Check, CheckCheck, MessageSquare, Award, Lock, Edit3, AlertCircle } from 'lucide-react';

const ICON_MAP = {
  [NOTIFICATION_TYPES.NEW_QUESTION]: <MessageSquare size={14} />,
  [NOTIFICATION_TYPES.NEW_ANSWER]: <MessageSquare size={14} />,
  [NOTIFICATION_TYPES.ANSWER_ENDORSED]: <Award size={14} />,
  [NOTIFICATION_TYPES.ANSWER_UPVOTED]: <Lock size={14} />,
  [NOTIFICATION_TYPES.ANSWER_EDITED]: <Edit3 size={14} />,
  [NOTIFICATION_TYPES.MENTION]: <AlertCircle size={14} />,
  [NOTIFICATION_TYPES.SYSTEM]: <AlertCircle size={14} />,
};

/**
 * NotificationCenter — Bell icon with dropdown panel.
 *
 * Backend notification schema:
 *   - userId, type, title, body, metadata, isRead, createdAt
 * Backend endpoints:
 *   - GET  /api/notifications          → { notifications }
 *   - PATCH /api/notifications/:id/read
 *   - PATCH /api/notifications/read-all
 */
export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get(API_ENDPOINTS.LIST_NOTIFICATIONS);
      if (res.status === 'success') {
        // Backend response: success(res, 200, 'Notifications retrieved.', result)
        // result shape from service: { notifications: [...], total, page, ... } or just array
        const items = res.data?.notifications || res.data || [];
        setNotifications(Array.isArray(items) ? items : []);
        setUnreadCount(
          (Array.isArray(items) ? items : []).filter(n => !n.isRead).length
        );
      }
    } catch (err) {
      // Silently fail — notifications are non-critical
      console.error('Failed to fetch notifications', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount and every 30 seconds
  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Close panel on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleMarkRead = async (notificationId) => {
    try {
      const url = buildUrl(API_ENDPOINTS.MARK_READ, { notificationId });
      await apiClient.patch(url);
      setNotifications(prev =>
        prev.map(n => n._id === notificationId ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark as read', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.patch(API_ENDPOINTS.MARK_ALL_READ);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read', err);
    }
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="notification-center" ref={panelRef}>
      <button
        className="notification-bell"
        onClick={() => { setOpen(!open); if (!open) fetchNotifications(); }}
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge-count">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-panel">
          <div className="notification-panel-header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button className="notification-mark-all" onClick={handleMarkAllRead}>
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-list">
            {loading && notifications.length === 0 ? (
              <div className="notification-empty">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">No notifications yet.</div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={`notification-item ${!n.isRead ? 'notification-unread' : ''}`}
                  onClick={() => !n.isRead && handleMarkRead(n._id)}
                >
                  <div className="notification-icon">
                    {ICON_MAP[n.type] || <Bell size={14} />}
                  </div>
                  <div className="notification-content">
                    <p className="notification-title">{n.title}</p>
                    {n.body && <p className="notification-message">{n.body}</p>}
                    <span className="notification-time">{formatTime(n.createdAt)}</span>
                  </div>
                  {!n.isRead && (
                    <div className="notification-dot" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
