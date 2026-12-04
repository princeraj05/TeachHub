import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { FaCalendarAlt, FaClock, FaImage, FaSearch, FaMapMarkerAlt, FaCheckCircle, FaImages } from "react-icons/fa";
import EventGallery from "../../../../components/EventGallery";
import API_URL from "../../../../config/api";
import { SORA, CARD, INPUT } from "../components/studentTheme";
import { PageHeader, EmptyState, Skeleton, Segmented, Sheet, Pill } from "../components/StudentUI";

const FALLBACK_COVER = "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80";

function StudentEvents() {
  const API = API_URL;
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("upcoming"); // upcoming, completed
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const endpoint = activeTab === "upcoming" ? "/api/events/upcoming" : "/api/events/completed";
    axios
      .get(`${API}${endpoint}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => { if (!cancelled) setEvents(Array.isArray(res.data) ? res.data : []); })
      .catch((err) => console.error("Error loading events:", err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [API, token, activeTab]);

  const switchTab = (tab) => {
    if (tab === activeTab) return;
    setLoading(true);
    setEvents([]);
    setActiveTab(tab);
  };

  const getMediaUrl = (url) => {
    if (!url) return "";
    const fullUrl = url.startsWith("http") || url.startsWith("data:") || url.startsWith("blob:")
      ? url
      : `${API}${url.startsWith("/") ? "" : "/"}${url}`;
    return fullUrl.startsWith("http") ? encodeURI(fullUrl) : fullUrl;
  };

  const getFormattedDate = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

  const getDaysLeft = (eventDateStr, staticBackup) => {
    const eventDate = new Date(eventDateStr);
    const today = new Date();
    eventDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((eventDate.getTime() - today.getTime()) / 86400000);
    if (days >= 0) return days;
    return staticBackup || 0;
  };

  const displayEvents = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return events.filter((ev) => (ev.title || "").toLowerCase().includes(q) || (ev.description || "").toLowerCase().includes(q));
  }, [events, searchQuery]);

  const coverOf = (ev) => ev.coverPhoto || (ev.photos && ev.photos.length > 0 ? getMediaUrl(ev.photos[0].url) : null);

  return (
    <div style={{ fontFamily: SORA }} className="max-w-5xl mx-auto space-y-5 pb-10 text-left">
      <PageHeader icon={<FaCalendarAlt />} title="Events" subtitle="Celebrations and activities at your school" />

      <div className="space-y-2.5">
        <Segmented
          value={activeTab}
          onChange={switchTab}
          options={[
            { value: "upcoming", label: "Upcoming", icon: <FaCalendarAlt className="text-[11px]" /> },
            { value: "completed", label: "Past events", icon: <FaImages className="text-[11px]" /> }
          ]}
        />
        <div className="relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="search"
            placeholder="Search events"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${INPUT} pl-10`}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : displayEvents.length === 0 ? (
        <EmptyState
          icon={<FaCalendarAlt />}
          title={events.length === 0 ? (activeTab === "upcoming" ? "No upcoming events" : "No past events yet") : "No events match"}
          subtitle={events.length === 0 ? "Events your school announces will show up here." : "Try a different search."}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayEvents.map((ev) => {
            const upcoming = activeTab === "upcoming";
            const daysLeft = upcoming ? getDaysLeft(ev.eventDate, ev.daysLeftStatic) : null;
            const cover = coverOf(ev);
            const Wrapper = upcoming ? "article" : "button";
            return (
              <Wrapper
                key={ev._id}
                {...(upcoming ? {} : { type: "button", onClick: () => setSelectedEvent(ev) })}
                className={`${CARD} group overflow-hidden flex flex-col text-left w-full ${upcoming ? "" : "cursor-pointer hover:border-purple-300 dark:hover:border-purple-500/40 hover:shadow-md transition"}`}
              >
                <div className="relative h-44 w-full bg-slate-100 dark:bg-white/5 overflow-hidden">
                  {cover ? (
                    <img
                      src={cover}
                      alt=""
                      loading="lazy"
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_COVER; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-purple-600/25 via-indigo-600/15 to-sky-500/20 flex items-center justify-center">
                      <FaImage className="text-4xl text-purple-500/50" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                  {upcoming ? (
                    <span className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 text-xs font-black shadow-md keep-white">
                      {daysLeft === 0 ? "Today" : daysLeft === 1 ? "Tomorrow" : `In ${daysLeft} days`}
                    </span>
                  ) : (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 shadow">
                      <FaCheckCircle className="text-[10px]" /> Completed
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-white line-clamp-1">{ev.title}</p>
                    {ev.description && (
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">{ev.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-auto">
                    <Pill tone="purple"><FaCalendarAlt className="text-[10px]" /> {getFormattedDate(ev.eventDate)}</Pill>
                    {ev.eventTime && <Pill tone="slate"><FaClock className="text-[10px]" /> {ev.eventTime}</Pill>}
                    {upcoming && <Pill tone="slate"><FaMapMarkerAlt className="text-[10px]" /> {ev.location || "School ground"}</Pill>}
                  </div>
                  {!upcoming && (
                    <span className="text-sm font-bold text-purple-600 dark:text-purple-300 flex items-center gap-1.5">
                      <FaImages className="text-xs" /> View photos & videos
                    </span>
                  )}
                </div>
              </Wrapper>
            );
          })}
        </div>
      )}

      <Sheet
        open={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title}
        subtitle={selectedEvent ? `Held on ${getFormattedDate(selectedEvent.eventDate)}` : ""}
        maxWidth="sm:max-w-4xl"
      >
        {selectedEvent && (
          <div className="space-y-5">
            {(selectedEvent.subtitle || selectedEvent.description) && (
              <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-4">
                {selectedEvent.subtitle && (
                  <p className="text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-300">{selectedEvent.subtitle}</p>
                )}
                {selectedEvent.description && (
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{selectedEvent.description}</p>
                )}
              </div>
            )}
            <EventGallery event={selectedEvent} api={API} userRole="student" />
          </div>
        )}
      </Sheet>
    </div>
  );
}

export default StudentEvents;
