import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  FileText,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import DashboardHeader from "./dashboardHeader";
import SideBar from "./blogSideBar";
import PostBlog from "./postBlog";
import FetchBlogs from "./renderBlogs";
import Notifications from "./notifications";
import ResumeManagement from "./resumeManagement";
import api from "../../services/api";

const formatDate = (date) => {
  if (!date) return "No messages yet";
  return new Date(date).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const getErrorMessage = (error) =>
  error.response?.data?.error || error.message || "Unable to load dashboard data.";

const getResumeStatus = (stats) => {
  if (!stats) return "—";
  return stats.hasResume ? "Uploaded" : "Not uploaded";
};

const Overview = ({ data, isLoading, error, onRetry, onSelect }) => {
  const stats = data?.stats;
  const latestMessageLabel = isLoading
    ? "…"
    : stats
      ? formatDate(stats.latestMessageAt)
      : "—";
  const cards = [
    {
      label: "Total contact messages",
      value: isLoading ? "…" : stats?.totalMessages ?? "—",
      detail: "All submitted contact forms",
      icon: MessageSquare,
    },
    {
      label: "Unread notifications",
      value: isLoading ? "…" : stats?.unreadNotifications ?? "—",
      detail: "Messages awaiting review",
      icon: Bell,
    },
    {
      label: "Current resume",
      value: isLoading ? "…" : getResumeStatus(stats),
      detail: "Public download availability",
      icon: FileText,
    },
    {
      label: "Latest message",
      value: latestMessageLabel,
      detail: "Most recent contact submission",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet">
          Admin overview
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Welcome back, {data?.admin?.username || "Administrator"}
        </h1>
        <p className="mt-2 text-sm text-mute sm:text-base">
          Manage your portfolio, resume, and incoming messages from one place.
        </p>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 font-medium hover:underline"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      <section
        aria-label="Portfolio overview"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map(({ label, value, detail, icon: Icon }) => (
          <article
            key={label}
            className="rounded-2xl border border-line bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-mute">{label}</p>
              <span className="rounded-xl bg-paper p-2 text-violet">
                <Icon size={18} />
              </span>
            </div>
            <p className="mt-4 break-words text-xl font-semibold text-ink">
              {value}
            </p>
            <p className="mt-1 text-xs text-mute">{detail}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.8fr)]">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">Recent contact messages</h2>
              <p className="mt-1 text-sm text-mute">
                The latest submissions from your portfolio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelect("messages")}
              className="shrink-0 text-sm font-medium text-violet hover:underline"
            >
              View messages
            </button>
          </div>
          {isLoading ? (
            <p className="py-8 text-center text-sm text-mute" role="status">
              Loading recent messages…
            </p>
          ) : error && !data ? null : !data?.recentMessages?.length ? (
            <p className="mt-5 rounded-xl bg-paper px-4 py-5 text-sm text-mute">
              No contact messages have been submitted yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {data.recentMessages.slice(0, 3).map((message) => (
                <li key={message.id} className="py-4 first:pt-1">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {message.name}
                      </p>
                      <p className="truncate text-xs text-mute">{message.email}</p>
                    </div>
                    <span
                      className={`w-fit rounded-full px-2.5 py-1 text-xs ${
                        message.status === "unread"
                          ? "bg-violet/10 font-medium text-violet"
                          : "bg-paper text-mute"
                      }`}
                    >
                      {message.status === "unread" ? "Unread" : "Read"}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#5F5A55]">
                    {message.message.length > 130
                      ? `${message.message.slice(0, 130)}…`
                      : message.message}
                  </p>
                  <p className="mt-2 text-xs text-mute">
                    {formatDate(message.submittedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Quick actions</h2>
          <p className="mt-1 text-sm text-mute">Go directly to common tasks.</p>
          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => onSelect("resume")}
              className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-left text-sm font-medium text-ink transition hover:bg-paper"
            >
              Manage Resume <FileText size={17} className="text-violet" />
            </button>
            <button
              type="button"
              onClick={() => onSelect("messages")}
              className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-left text-sm font-medium text-ink transition hover:bg-paper"
            >
              View Messages <MessageSquare size={17} className="text-violet" />
            </button>
            <button
              type="button"
              onClick={() => onSelect("notifications")}
              className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-left text-sm font-medium text-ink transition hover:bg-paper"
            >
              View Notifications <Bell size={17} className="text-violet" />
            </button>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition hover:bg-paper"
            >
              Visit Public Portfolio <ArrowUpRight size={17} className="text-violet" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

const Messages = ({ data, isLoading, error, onRetry, onMarkRead }) => (
  <section className="mx-auto max-w-5xl space-y-5">
    <header>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet">
        Inbox
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-ink">Recent messages</h1>
      <p className="mt-1 text-sm text-mute">
        Contact form submissions. Message details stay in this summary list.
      </p>
    </header>
    {error && (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        {error}{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">
          Retry
        </button>
      </div>
    )}
    {isLoading ? (
      <p className="rounded-2xl border border-line bg-white px-5 py-8 text-center text-sm text-mute" role="status">
        Loading messages…
      </p>
    ) : error && !data ? null : !data?.recentMessages?.length ? (
      <p className="rounded-2xl border border-line bg-white px-5 py-8 text-center text-sm text-mute">
        No contact messages have been submitted yet.
      </p>
    ) : (
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white px-5 shadow-sm sm:px-6">
        {data.recentMessages.map((message) => (
          <li key={message.id} className="py-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{message.name}</p>
                <a
                  href={`mailto:${message.email}`}
                  className="mt-0.5 block truncate text-sm text-violet hover:underline"
                >
                  {message.email}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs ${
                    message.status === "unread"
                      ? "bg-violet/10 font-medium text-violet"
                      : "bg-paper text-mute"
                  }`}
                >
                  {message.status === "unread" ? "Unread" : "Read"}
                </span>
                {message.status === "unread" && message.notificationId && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(message.notificationId)}
                    className="text-xs font-medium text-violet hover:underline"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm text-[#5F5A55]">
              {message.message.length > 180
                ? `${message.message.slice(0, 180)}…`
                : message.message}
            </p>
            <p className="mt-3 text-xs text-mute">{formatDate(message.submittedAt)}</p>
          </li>
        ))}
      </ul>
    )}
  </section>
);

const AdminDashboard = () => {
  const [selectedComponent, setSelectedComponent] = useState("overview");
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setDashboardError("");
    try {
      const response = await api.get("/api/admin/dashboard");
      setDashboardData(response.data);
    } catch (error) {
      setDashboardError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const markMessageRead = async (notificationId) => {
    setDashboardError("");
    try {
      await api.patch(`/notifications/messages/${notificationId}/read`);
      await loadDashboard();
    } catch (error) {
      setDashboardError(getErrorMessage(error));
    }
  };

  let selectedPanel;
  switch (selectedComponent) {
    case "resume":
      selectedPanel = <ResumeManagement />;
      break;
    case "messages":
      selectedPanel = (
        <Messages
          data={dashboardData}
          isLoading={isLoading}
          error={dashboardError}
          onRetry={loadDashboard}
          onMarkRead={markMessageRead}
        />
      );
      break;
    case "notifications":
      selectedPanel = <Notifications />;
      break;
    case "postBlog":
      selectedPanel = <PostBlog />;
      break;
    case "fetchBlogs":
      selectedPanel = <FetchBlogs />;
      break;
    default:
      selectedPanel = (
        <Overview
          data={dashboardData}
          isLoading={isLoading}
          error={dashboardError}
          onRetry={loadDashboard}
          onSelect={setSelectedComponent}
        />
      );
  }

  return (
    <div className="min-h-screen bg-paper">
      <DashboardHeader />
      <div className="flex min-h-[calc(100vh-4rem)]">
        <SideBar setSelectedComponenet={setSelectedComponent} />
        <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
          {selectedPanel}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
