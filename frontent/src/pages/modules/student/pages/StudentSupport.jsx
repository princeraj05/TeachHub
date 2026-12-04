import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { 
  FaBroadcastTower, 
  FaComments, 
  FaPhone, 
  FaSearch, 
  FaUsers,
  FaVideo,
  FaTicketAlt
} from "react-icons/fa";
import { Link, useLocation } from "react-router-dom";
import { useCall } from "../../../../context/CallContext";
import SupportChatEngine from "../../../../components/SupportChatEngine";
import CreateSupportTicketModal from "../../../../components/CreateSupportTicketModal";
import API_URL from "../../../../config/api";

const SORA = "'Sora', sans-serif";

export default function StudentSupport() {
  const API = API_URL;
  const token = localStorage.getItem("token");
  const currentUserId = localStorage.getItem("userId");

  const location = useLocation();
  const isPendingPortal = location.pathname.startsWith("/pending");

  const [activeTab, setActiveTab] = useState("admin"); // admin, teachers
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [subTab, setSubTab] = useState("personal"); // personal, broadcast, calls
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  
  const [broadcastMessages, setBroadcastMessages] = useState([]);
  const [callsHistory, setCallsHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const callCtx = useCall() || {};
  const socket = callCtx.socket;

  const DEFAULT_SUPER_ADMIN = {
    _id: "superadmin_support_fallback",
    name: "TeachHub Super Admin Support",
    email: "superadmin@teachhub.com",
    role: "superadmin",
    schoolName: "TeachHub Platform HQ",
    isOnline: true,
    avatar: ""
  };

  const DEFAULT_SCHOOL_ADMIN = {
    _id: "admin_support_fallback",
    name: "School Administration Support",
    email: "admin@school.com",
    role: "admin",
    schoolName: "Campus HQ",
    isOnline: true,
    avatar: ""
  };

  const adminContacts = useMemo(() => {
    const list = contacts
      .filter(c => c.role?.toLowerCase() === "admin")
      .map(c => ({
        ...c,
        avatar: c.avatar || c.photo || c.profilePhoto || c.image || ""
      }));
    return list.length > 0 ? list : [DEFAULT_SCHOOL_ADMIN];
  }, [contacts]);

  useEffect(() => {
    fetchContacts();

    const handleCallHistoryUpdate = () => {
      fetchCallsHistory();
    };
    window.addEventListener("call:history-updated", handleCallHistoryUpdate);
    return () => {
      window.removeEventListener("call:history-updated", handleCallHistoryUpdate);
    };
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleUserStatusChange = ({ userId, isOnline, lastSeen }) => {
      setContacts(prev =>
        prev.map(contact =>
          contact._id === userId
            ? { ...contact, isOnline, lastSeen }
            : contact
        )
      );

      setActiveContact(prev => {
        if (!prev || prev._id !== userId) return prev;
        return { ...prev, isOnline, lastSeen };
      });
    };

    socket.on("user:status-change", handleUserStatusChange);

    return () => {
      socket.off("user:status-change", handleUserStatusChange);
    };
  }, [socket]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/support/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setContacts(res.data);
      
      const foundAdmin = res.data.find(c => c.role?.toLowerCase() === "admin") || res.data.find(c => c.role?.toLowerCase() === "superadmin");
      const schoolAdmin = foundAdmin ? {
        ...foundAdmin,
        avatar: foundAdmin.avatar || foundAdmin.photo || foundAdmin.profilePhoto || foundAdmin.image || ""
      } : DEFAULT_SCHOOL_ADMIN;

      if (activeTab === "admin") {
        setActiveContact(schoolAdmin);
        fetchBroadcastHistory();
      }
    } catch (err) {
      console.error("Error fetching contacts:", err);
      if (activeTab === "admin") {
        setActiveContact(DEFAULT_SCHOOL_ADMIN);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchBroadcastHistory = async () => {
    try {
      const res = await axios.get(`${API}/api/support/history?broadcasts=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBroadcastMessages(res.data);
    } catch (err) {
      console.error("Error fetching broadcasts:", err);
    }
  };

  const fetchCallsHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API}/api/support/calls`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCallsHistory(res.data);
    } catch (err) {
      console.error("Error fetching calls:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setActiveContact(null);
    setBroadcastMessages([]);
    setSubTab("personal");

    if (tab === "admin") {
      const schoolAdmin = adminContacts[0] || DEFAULT_SCHOOL_ADMIN;
      setActiveContact(schoolAdmin);
      fetchBroadcastHistory();
    }
  };

  const handleSubTabChange = (sub) => {
    setSubTab(sub);
    if (sub === "calls") {
      fetchCallsHistory();
    }
  };

  const teacherContacts = useMemo(() => {
    return contacts
      .filter(c => c.role?.toLowerCase() === "teacher")
      .filter(c => 
        searchQuery ? c.name?.toLowerCase().includes(searchQuery.toLowerCase()) : true
      );
  }, [contacts, searchQuery]);

  return (
    <div style={{ fontFamily: SORA }} className="flex flex-col h-[calc(100dvh-13rem)] md:h-[calc(100dvh-8.5rem)] min-h-[460px] bg-white dark:bg-[#0B132A] border border-slate-200/70 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-white/5 p-2.5 select-none shrink-0">
        <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/10">
          {[
            { value: "admin", label: "School office" },
            { value: "teachers", label: "Teachers" }
          ].map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => handleTabChange(t.value)}
              className={`px-3.5 h-9 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === t.value
                  ? "bg-white dark:bg-[#1E293B] text-purple-700 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsTicketModalOpen(true)}
          className="h-10 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-3.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-purple-600/20 hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <FaTicketAlt className="text-xs" />
          <span>New ticket</span>
        </button>
      </div>

      <CreateSupportTicketModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
      />

      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* If Active Tab is Admin Support */}
        {activeTab === "admin" && (
          <div className="flex-1 flex flex-col md:flex-row md:divide-x divide-slate-100 dark:divide-white/[0.05] overflow-hidden min-h-0">
            {/* Mobile Sub-tabs for Admin Announcements vs Personal Chat */}
            <div className="md:hidden flex border-b border-slate-100 dark:border-white/[0.05] bg-white dark:bg-[#0B132A] p-1.5 gap-1 select-none shrink-0">
              <button
                type="button"
                onClick={() => setSubTab("broadcast")}
                className={`flex-1 h-9 rounded-xl text-xs font-bold transition cursor-pointer ${
                  subTab === "broadcast"
                    ? "bg-[#7C3AED] text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.05]"
                }`}
              >
                📢 Announcements
              </button>
              <button
                type="button"
                onClick={() => setSubTab("personal")}
                className={`flex-1 h-9 rounded-xl text-xs font-bold transition cursor-pointer ${
                  subTab === "personal"
                    ? "bg-[#7C3AED] text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.05]"
                }`}
              >
                💬 Admin Chat
              </button>
            </div>

            {/* Broadcast lists (Left on desktop, toggled on mobile) */}
            <div className={`w-full md:w-5/12 flex-col h-full bg-slate-50/20 dark:bg-[#0B132A]/40 select-none min-h-0 ${
              subTab === "broadcast" ? "flex" : "hidden md:flex"
            }`}>
              <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-white/[0.05] bg-white dark:bg-[#0B132A] shrink-0">
                <h3 className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-2">
                  <FaBroadcastTower className="text-[#7C3AED]" />
                  School Announcements
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 sm:space-y-4">
                {broadcastMessages.length === 0 ? (
                  <div className="py-12 md:py-20 text-center text-slate-400 text-xs font-semibold">
                    No announcements from Admin.
                  </div>
                ) : (
                  broadcastMessages.map((msg) => (
                    <div key={msg._id} className="bg-white dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/[0.05] rounded-2xl p-4 shadow-sm relative overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-50 dark:border-white/[0.03] pb-2 mb-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 dark:text-teal-300 uppercase bg-teal-50 dark:bg-teal-500/15 px-1.5 py-0.5 rounded">
                          Announcement
                        </span>
                        <span className="text-[11px] text-slate-400 font-bold">
                          {new Date(msg.createdAt).toLocaleDateString()} {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{msg.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Personal Support Chat */}
            <div className={`w-full md:w-7/12 flex-col h-full bg-white dark:bg-[#0B132A] relative min-h-0 ${
              subTab === "personal" ? "flex" : "hidden md:flex"
            }`}>
              {/* Admin Support Header Bar */}
              <div className="p-2.5 sm:p-3 border-b border-slate-100 dark:border-white/[0.05] bg-slate-50/70 dark:bg-[#0B132A] flex items-center justify-between select-none shrink-0">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                  <span className="text-xs font-black text-slate-800 dark:text-white">
                    {activeContact?.name || (isPendingPortal ? DEFAULT_SUPER_ADMIN.name : DEFAULT_SCHOOL_ADMIN.name)}
                  </span>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded text-white shadow-sm ${
                    activeContact?.role?.toLowerCase() === "superadmin"
                      ? "bg-gradient-to-r from-amber-500 to-orange-600"
                      : "bg-gradient-to-r from-blue-500 to-indigo-600"
                  }`}>
                    {activeContact?.role?.toLowerCase() === "superadmin" ? "Super Admin" : "School Admin"}
                  </span>
                </div>
                {adminContacts.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {adminContacts.map((adm) => (
                      <button
                        key={adm._id}
                        onClick={() => setActiveContact(adm)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                          activeContact?._id === adm._id
                            ? "bg-amber-500 text-white shadow-sm"
                            : "bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {adm.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <SupportChatEngine 
                activeContact={activeContact || adminContacts[0] || DEFAULT_SUPER_ADMIN} 
                onBack={() => setActiveContact(null)} 
                userRole="student" 
              />
            </div>
          </div>
        )}

        {/* If Active Tab is Teachers Chat */}
        {activeTab === "teachers" && (
          <div className="flex-1 flex">
            {/* Teacher list sidebar */}
            <div className={`w-full md:w-1/3 border-r border-slate-100 dark:border-white/[0.05] flex flex-col h-full bg-slate-50/50 dark:bg-[#0B132A] ${
              activeContact ? "hidden md:flex" : "flex"
            }`}>
              <div className="p-3 border-b border-slate-100 dark:border-white/[0.05] bg-white dark:bg-[#0B132A] flex flex-col gap-2 select-none">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSubTabChange("personal")}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold text-center border cursor-pointer ${
                      subTab === "personal"
                        ? "bg-slate-800 dark:bg-purple-600 text-white border-slate-800 dark:border-purple-600"
                        : "bg-slate-50 dark:bg-white/[0.02] text-slate-500 dark:text-slate-500 border-slate-200 dark:border-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    Teachers Directory
                  </button>
                  <button
                    onClick={() => handleSubTabChange("calls")}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold text-center border cursor-pointer ${
                      subTab === "calls"
                        ? "bg-slate-800 dark:bg-purple-600 text-white border-slate-800 dark:border-purple-600"
                        : "bg-slate-50 dark:bg-white/[0.02] text-slate-500 dark:text-slate-500 border-slate-200 dark:border-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/[0.04]"
                    }`}
                  >
                    Calls Log
                  </button>
                </div>

                {subTab === "personal" && (
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search teachers..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
                    />
                    <FaSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none" />
                  </div>
                )}
              </div>

              {subTab === "personal" && (
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100/50 dark:divide-white/[0.03]">
                  {teacherContacts.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-semibold select-none">
                      {loading ? "Loading teachers..." : "No teachers found."}
                    </div>
                  ) : (
                    teacherContacts.map((contact) => (
                      <div
                        key={contact._id}
                        onClick={() => setActiveContact(contact)}
                        className={`p-3 flex items-center justify-between cursor-pointer transition ${
                          activeContact?._id === contact._id 
                            ? "bg-purple-50 dark:bg-purple-900/20" 
                            : "hover:bg-slate-100/60 dark:hover:bg-white/[0.02]"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold overflow-hidden shadow-sm">
                              {contact.avatar ? (
                                <img src={contact.avatar} alt={contact.name} className="w-full h-full object-cover" />
                              ) : (
                                contact.name ? contact.name.charAt(0).toUpperCase() : "T"
                              )}
                            </div>
                            {contact.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#111827]" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{contact.name}</p>
                            <p className="text-[10px] text-slate-400 capitalize">{contact.subject || contact.department || "Teacher"}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {subTab === "calls" && (
                <div className="flex-1 overflow-y-auto divide-y divide-slate-100/50 dark:divide-white/[0.03]">
                  {callsHistory.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs font-semibold select-none">
                      {loading ? "Loading call logs..." : "No past call logs."}
                    </div>
                  ) : (
                    callsHistory.map((call) => {
                      const isCaller = call.caller?._id === currentUserId;
                      const partner = isCaller ? call.receiver : call.caller;
                      const isCompleted = call.status === "completed";
                      return (
                        <div key={call._id} className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-900/20 text-[#7C3AED] flex items-center justify-center text-xs font-bold">
                              {partner?.name ? partner.name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{partner?.name || "User"}</p>
                              <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                                {isCaller ? "Outgoing" : "Incoming"} • {new Date(call.createdAt).toLocaleDateString()} {new Date(call.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </p>
                              {isCompleted && call.duration > 0 && (
                                <p className="text-[11px] text-slate-400 font-semibold font-mono mt-0.5">
                                  Duration: {Math.floor(call.duration / 60)}m {call.duration % 60}s
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-slate-400 text-xs">
                            {call.type === "video" ? <FaVideo className="text-purple-500" /> : <FaPhone className="text-[#7C3AED]" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Chat Area / Chat Engine */}
            <div className={`flex-1 flex-col h-full bg-white dark:bg-[#0B132A] relative ${
              activeContact ? "flex" : "hidden md:flex"
            }`}>
              {subTab === "personal" ? (
                activeContact ? (
                  <SupportChatEngine 
                    activeContact={activeContact} 
                    onBack={() => setActiveContact(null)} 
                    userRole="student" 
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/10 dark:bg-white/[0.01] select-none">
                    <div className="w-16 h-16 rounded-3xl bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center text-2xl mb-4">
                      <FaComments />
                    </div>
                    <h3 className="text-sm font-bold text-slate-700 dark:text-white uppercase tracking-wider">No Teacher Selected</h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-xs leading-relaxed">
                      Select a teacher from the directory on the left to start real-time messaging and voice/video calling.
                    </p>
                  </div>
                )
              ) : (
                /* Calls tab default Display placeholder */
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-slate-50/10 dark:bg-white/[0.01] select-none">
                  <div className="w-16 h-16 rounded-3xl bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center text-2xl mb-4 shadow-sm">
                    <FaPhone />
                  </div>
                  <h3 className="text-sm font-bold text-slate-700 dark:text-white uppercase tracking-wider">Calls History Log</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs leading-relaxed">
                    View call history in the sidebar on the left. Dial voice or video calls inside active conversation windows.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
