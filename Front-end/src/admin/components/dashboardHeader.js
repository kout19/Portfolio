import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api, { logoutAdmin } from "../../services/api";

const DashboardHeader = () => {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [isNotificationsVisible, setIsNotificationsVisible] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  // const [deleteNotification, setDeleteNotification] = useState(null);
  //Fetch notifications
    const fetchNotifications = async () => {
      try {
        const response = await api.get("/notifications");
        setNotifications(response.data);
      } catch (error) {
        console.error('Error fetching notifications:', error.message);
      }
  };
  //Count new notificaitons
  const fetchUnreadCount = async () => {
    try {
      const response = await api.get("/notifications/count");
      setUnreadCount(response.data.unreadCount);
    } catch (error) {
      console.error("Error fetching unread count:", error.message);
    }
  };
  //Mark all notifications s Read
  const markAsRead = async (messageId) => {
    try {
      await api.patch(`/notifications/messages/${messageId}/read`);
      setNotifications((prev) =>
        prev.map((notification) =>
          notification._id === messageId
            ? { ...notification, status: "read" }
            : notification
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error.message);
    }
  };
  //Toggle notificationss dropdown
    const toggleNotifications = () => {
    setIsNotificationsVisible((prevState) => {
      const newState = !prevState;
      return newState;
   });
  }
// Read each notification details
const handleNotificationClick = async (notificationId) => {
  try {
    const response = await api.get(`/notifications/${notificationId}`);
    setSelectedNotification(response.data);
  } catch (error) {
    console.error("Error fetching notification details:", error.message);
  }
};
//Delete notification
const handleDeleteNotification = async (notificationId, event) => {
  event.stopPropagation();
  try {
    await api.delete(`/notifications/${notificationId}`);
    const deletedNotification = notifications.find(
      (notification) => notification._id === notificationId
    );
    setNotifications((prev) =>
      prev.filter((notification) => notification._id !== notificationId)
    );
    if (deletedNotification?.status === "unread") {
      setUnreadCount((count) => Math.max(0, count - 1));
    }
    setSelectedNotification((selected) =>
      selected?._id === notificationId ? null : selected
    );
  }
  catch (error) {
    console.error("Error deleting notification:", error.message);
  }
};
  //Navigate to the notification related entity
  

  //Lgining out
  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch (error) {
      console.error("Logout request failed:", error.message);
    } finally {
      navigate("/admin/login", { replace: true });
    }
  };
  // //Toggling user  profile
  //  const hanldeDropdown = () => {
  //   setShowDropdown(!showDropdown);
  // }
  useEffect(() => {
    fetchUnreadCount();
  },[]);
  useEffect(() => {
    if (isNotificationsVisible) fetchNotifications();
  }, [isNotificationsVisible]);
  

 return (
    <header className="flex items-center justify-between bg-blue-300 p-4 shadow-md">
      {/* Logo or Dashboard Title */}
      <div className="text-white text-xl font-bold">Admin Dashboard</div>

      {/* Actions */}
      <div className="flex items-center space-x-4">
       {/* Notifications Button */}
        <button
          onClick={toggleNotifications}
          className="text-white relative p-2 py-4 px-4 rounded-full bg-gray-100 hover:bg-gray-400 focus:outline-none"
          aria-label={`Notifications: ${unreadCount} unread`}
        >
          <i className="fas fa-bell"></i>
          <span className="absolute top-4 right-1 bg-red-500 text-xs text-black rounded-full h-4 w-6 flex items-center justify-center">
            {unreadCount}
          </span>
        </button>
        {/* Notifications Dropdown */}
        {isNotificationsVisible && (
          <div className="absolute right-0 top-16 mt-2  bg-white rounded-md shadow-lg z-10 overflow-y-auto max-h-96 " style={{width: '40rem'}}>
            <div className="px-4 py-2 border-b border-gray-300 flex justify-between items-center">
             <span className="font-bold text-gray-700">Notifications</span>
             
              <button
               onClick={() => {
                 notifications.filter((notification) => notification.status ==='unread').forEach((message) =>markAsRead(message._id))}}
                className="text-sm text-blue-500 hover:underline"
              >
                Mark All as Read
               </button>
            </div>
            <ul className="">
              {notifications.length > 0 ? (
                notifications.map((notification) => (
                  <li
                    key={notification._id}
                    onClick={() => {
                      handleNotificationClick(notification._id);
                      if (notification.status === "unread") {
                        markAsRead(notification._id);
                      }
                    }}
                    
                    className={`px-4 py-2 text-sm  ${
                      notification.status === "read"
                        ? "text-gray-500"
                        : "text-blue-800 font-bold "
                    } hover:bg-gray-100 cursor-pointer`}
                  >
                    {notification.message}
                    <button
                      onClick={(event) => handleDeleteNotification(notification._id, event)}
                      className=" ml-4 text-sm text-red-500 hover:underline">
                      Delete
                      </button>
                  </li>
                ))
              ) : (
                <li className="px-4 py-2 text-sm text-gray-500">
                  No Notifications
                </li>
              )}
            </ul>
            {selectedNotification && (
              <div className="p-4 border-t border-gray-300">
                <h3 className="text-lg font-bold text-gray-700">
                  Notification Details
                </h3>
                <p className="text-sm text-gray-500">
                  {selectedNotification.message}
                </p>
                <p className="text-sm text-gray-500">
                  Submitted:{" "}
                  {new Date(
                    selectedNotification.relatedEntity?.submitedAt ||
                      selectedNotification.createdAt
                  ).toLocaleString()}
                </p>
                <p className="text-sm text-gray-500">
                  Name: {selectedNotification.relatedEntity?.name}
                </p>
                <p className="text-sm text-gray-500">
                  Email: {selectedNotification.relatedEntity?.email}
                </p>
                <p className="text-sm text-gray-500">
                  Message: {selectedNotification.relatedEntity?.message}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Profile Dropdown */}
        <div className="relative group">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="text-white flex items-center space-x-2"
          >
            <img
              src="https://via.placeholder.com/32"
              alt="Profile"
              className="w-8 h-8 rounded-full"
            />
            <span>Admin</span>
          </button>
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-md shadow-lg">
              <a
                href="/profile"
                className="block px-4 py-2 text-white hover:text-gray-400"
              >
                Profile
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full px-4 py-2 text-left text-white hover:text-gray-400"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;