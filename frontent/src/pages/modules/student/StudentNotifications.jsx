import { useState, useEffect } from "react";
import axios from "axios";
import { FaBell, FaCheckDouble, FaTrashAlt, FaSearch, FaChevronRight, FaClipboardCheck, FaFileAlt, FaCalendarAlt, FaHeadset, FaCog } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import API_URL from "../../../config/api";
import { SORA, CARD, INPUT, TONES } from "./components/studentTheme";
import { PageHeader, SectionTitle, EmptyState, Skeleton, Segmented } from "./components/StudentUI";

export default function StudentNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    const API = API_URL;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/app-notifications?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) {
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.error("Error loading notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAllRead = async () => {
    const API = API_URL;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      await axios.put(`${API}/api/app-notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Error marking all read:", err);
    }
  };

  const handleMarkSingleRead = async (id) => {
    const API = API_URL;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      await axios.put(`${API}/api/app-notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error("Error marking read:", err);
    }
  };

  const handleDelete = async (id) => {
    const API = API_URL;
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      await axios.delete(`${API}/api/app-notifications/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      console.error("Error deleting notification:", err);
    }
  };

  const categories = ["All", "Attendance", "Exams", "Events", "System", "Support"];

  const filtered = notifications.filter(n => {
    const matchesCategory = categoryFilter === "All" || n.category === categoryFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = (n.title || "").toLowerCase().includes(q) || (n.message || "").toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const CATEGORY_STYLE = {
    Attendance: { icon: <FaClipboardCheck />, tone: "emerald" },
    Exams: { icon: <FaFileAlt />, tone: "amber" },
    Events: { icon: <FaCalendarAlt />, tone: "sky" },
    Support: { icon: <FaHeadset />, tone: "blue" },
    System: { icon: <FaCog />, tone: "slate" }
  };

  const timeAgo = (d) => {
    const diff = (Date.now() - new Date(d).getTime()) / 1000;
    if (!Number.isFinite(diff)) return "";
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
    if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} d ago`;
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
  const groups = [
    { label: "Today", items: filtered.filter((n) => isToday(n.createdAt)) },
    { label: "Earlier", items: filtered.filter((n) => !isToday(n.createdAt)) }
  ].filter((g) => g.items.length > 0);

  return (
    <div style={{ fontFamily: SORA }} className="max-w-3xl mx-auto space-y-5 pb-10 text-left">
      <PageHeader
        icon={<FaBell />}
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
      />

      <div className="flex items-center justify-between gap-3 md:hidden px-1">
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
        </p>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
            <input
              type="search"
              placeholder="Search notifications"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`${INPUT} pl-10`}
            />
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="h-11 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              <FaCheckDouble /> <span className="hidden sm:inline">Mark all read</span><span className="sm:hidden">Read all</span>
            </button>
          )}
        </div>
        <Segmented
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={categories.map((c) => ({ value: c, label: c }))}
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FaBell />}
          title={notifications.length === 0 ? "No notifications yet" : "Nothing matches"}
          subtitle={notifications.length === 0 ? "School updates about attendance, exams and events will show up here." : "Try another category or search."}
        />
      ) : (
        groups.map((g) => (
          <section key={g.label} className="space-y-2">
            <SectionTitle>{g.label}</SectionTitle>
            <div className={`${CARD} overflow-hidden divide-y divide-slate-100 dark:divide-white/5`}>
              {g.items.map((n) => {
                const cat = CATEGORY_STYLE[n.category] || { icon: <FaBell />, tone: "purple" };
                return (
                  <div
                    key={n._id}
                    className={`p-4 flex items-start gap-3 ${!n.isRead ? "bg-purple-500/[0.04] dark:bg-purple-500/[0.07]" : ""}`}
                  >
                    <span className={`relative w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[cat.tone].soft}`}>
                      {cat.icon}
                      {!n.isRead && (
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-purple-600 dark:bg-sky-400 ring-2 ring-white dark:ring-[#0B132A]" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${!n.isRead ? "font-bold text-slate-900 dark:text-white" : "font-semibold text-slate-700 dark:text-slate-300"}`}>
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{n.message}</p>
                      <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>{timeAgo(n.createdAt)}</span>
                        {n.category && <span className="font-semibold">{n.category}</span>}
                        {n.link && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.isRead) handleMarkSingleRead(n._id);
                              navigate(n.link);
                            }}
                            className="font-bold text-purple-600 dark:text-purple-300 flex items-center gap-1 cursor-pointer"
                          >
                            Open <FaChevronRight className="text-[11px]" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 shrink-0 -mr-1">
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkSingleRead(n._id)}
                          className="w-9 h-9 rounded-lg text-slate-400 hover:text-purple-600 hover:bg-purple-500/10 flex items-center justify-center cursor-pointer transition"
                          title="Mark as read"
                          aria-label="Mark as read"
                        >
                          <FaCheckDouble className="text-xs" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(n._id)}
                        className="w-9 h-9 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer transition"
                        title="Delete"
                        aria-label="Delete notification"
                      >
                        <FaTrashAlt className="text-xs" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
