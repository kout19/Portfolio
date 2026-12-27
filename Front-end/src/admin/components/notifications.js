import React, { useState, useEffect } from "react";
import api from "../../services/api";

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const response = await api.get('/notifications/count');
        setUnreadCount(response.data.unreadCount);
      } catch (error) {
        console.error('Error fetching unread count:', error.message);
      }
    };
    fetchUnreadCount();
  }, []);
  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
      setShowNotifications(true);
    } catch (error) {
      console.error('Error fetching notifications:', error.message);
    }
  };
  const readNotifications = async (id) => {
    try {
      const response = await api.patch(`/notifications/messages/${id}/read`);
      setSelectedNotification(response.data.data);
      fetchNotifications();
    } catch (error) {
      console.error('Error updating notification status:', error.message);
    }
  }

  return (
    <div>
      <button onClick={fetchNotifications}>
        Notifications({unreadCount})
      </button>
      {showNotifications && (
        <div className="notifications-list">
          <h3>Notificactions</h3>
          {notifications.length > 0 ? (
            notifications.map((notification) => (
              <div key={notification._id} className="notification-item">
                <p>{notification.message}</p>
                <p>{notification.type}</p>
                <p>{notification.status}</p>
                <span>{new Date(notification.createdAt).toLocaleString()}</span>
              </div>
                ))
          ) : (
              <p> Notificactions not Found</p>
          )}
        </div>
        
      )}

    </div>
  );
};
export default Notifications;