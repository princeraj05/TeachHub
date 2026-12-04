import { useNavigate, useLocation, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import { performLogout } from "../../utils/logout";
import { usePlatform } from "../../context/PlatformContext";
import {
  FaGraduationCap,
  FaClock,
  FaSignOutAlt,
  FaSun,
  FaMoon,
  FaSchool,
  FaUserCircle,
  FaCamera,
  FaDesktop,
  FaExclamationTriangle,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaLock,
  FaBookOpen,
  FaCalendarAlt,
  FaInfoCircle,
  FaThLarge,
  FaTimes,
  FaBell,
  FaShieldAlt,
  FaMapMarkerAlt,
  FaFileAlt,
  FaHeadphones,
  FaArrowRight,
  FaChalkboardTeacher,
  FaComments,
  FaBars,
  FaSearch
} from "react-icons/fa";
import UserProfile from "../../components/UserProfile";
import GlobalEvents from "../modules/student/pages/GlobalEvents";
import SchoolDirectory from "../modules/student/pages/SchoolDirectory";
import SchoolDetails from "../modules/student/pages/SchoolDetails";
import RegisterExam from "../modules/student/pages/RegisterExam";
import AboutAppPage from "../modules/student/pages/AboutAppPage";
import AboutYourSchool from "../modules/admin/pages/AboutYourSchool";
import PaymentCenter from "../../components/PaymentCenter";
import PendingSupportTeam from "./PendingSupportTeam";
import RequesterSupportTicketDetail from "../../components/RequesterSupportTicketDetail";
import { useTheme } from "../../context/ThemeContext";
import { FaVideo } from "react-icons/fa";
import { useCall } from "../../context/CallContext";
import { useLanguage } from "../../context/LanguageContext";
import API_URL from "../../config/api";

const SORA = "'Sora', sans-serif";

// ── Shared presentational pieces for the status screens ──
const CARD = "bg-white dark:bg-[#0B132A] rounded-3xl border border-slate-200/70 dark:border-white/10 shadow-sm";
const PRIMARY_BTN =
  "w-full h-12 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";
const SECONDARY_BTN =
  "w-full h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer";

const HERO_TONES = {
  emerald: {
    wrap: "from-emerald-50 border-emerald-200/80 dark:from-emerald-500/15 dark:border-emerald-500/25",
    icon: "bg-emerald-500 shadow-emerald-500/30",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  amber: {
    wrap: "from-amber-50 border-amber-200/80 dark:from-amber-500/15 dark:border-amber-500/25",
    icon: "bg-amber-500 shadow-amber-500/30",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  violet: {
    wrap: "from-violet-50 border-violet-200/80 dark:from-violet-500/15 dark:border-violet-500/25",
    icon: "bg-gradient-to-br from-purple-600 to-indigo-600 shadow-purple-600/30",
    badge: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  rose: {
    wrap: "from-rose-50 border-rose-200/80 dark:from-rose-500/15 dark:border-rose-500/25",
    icon: "bg-rose-500 shadow-rose-500/30",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  },
};

const StatusHero = ({ tone = "violet", icon, badge, title, children }) => {
  const t = HERO_TONES[tone];
  return (
    <section className={`relative overflow-hidden rounded-3xl border bg-white dark:bg-[#0B132A] bg-gradient-to-br ${t.wrap} via-white to-white dark:via-[#0B132A] dark:to-[#0B132A] p-6 sm:p-8 text-center shadow-sm animate-fadeIn`}>
      <div className={`mx-auto w-16 h-16 rounded-2xl text-white text-2xl flex items-center justify-center shadow-lg ${t.icon}`}>
        {icon}
      </div>
      {badge && (
        <span className={`inline-flex mt-4 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${t.badge}`}>
          {badge}
        </span>
      )}
      <h2 className="mt-3 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h2>
      <div className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">{children}</div>
    </section>
  );
};

const PageHeader = ({ title, subtitle }) => (
  <header className="px-1 text-left">
    <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h1>
    {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>}
  </header>
);

const SectionTitle = ({ children }) => (
  <h3 className="px-1 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 text-left">{children}</h3>
);

// steps: [{ title, subtitle, state: "done" | "current" | "pending", icon }]
const Timeline = ({ title, steps }) => (
  <section className={`${CARD} p-5 sm:p-6 text-left`}>
    {title && <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-5">{title}</h3>}
    <ol>
      {steps.filter(Boolean).map((s, i, arr) => {
        const last = i === arr.length - 1;
        const dot =
          s.state === "done"
            ? "bg-emerald-500 text-white"
            : s.state === "current"
              ? "bg-amber-500 text-white ring-4 ring-amber-500/15"
              : "bg-white dark:bg-[#0B132A] border-2 border-dashed border-slate-300 dark:border-white/20";
        return (
          <li key={s.title} className={`relative flex gap-4 ${last ? "" : "pb-6"}`}>
            {!last && (
              <span
                aria-hidden="true"
                className={`absolute left-[15px] top-9 bottom-1 w-0.5 rounded-full ${s.state === "done" ? "bg-emerald-500" : "bg-slate-200 dark:bg-white/10"}`}
              />
            )}
            <span className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs ${dot}`}>
              {s.state === "done" ? (
                s.icon || <FaCheckCircle />
              ) : s.state === "current" ? (
                s.icon || <FaClock />
              ) : (
                <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-white/25" />
              )}
            </span>
            <div className="min-w-0 pt-1">
              <p className={`text-sm font-bold ${s.state === "pending" ? "text-slate-400 dark:text-slate-500" : "text-slate-900 dark:text-white"}`}>
                {s.title}
              </p>
              {s.subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{s.subtitle}</p>}
              {s.state === "current" && (
                <span className="inline-flex items-center gap-1.5 mt-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" /> In progress
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  </section>
);

// rows: [{ label, value, icon, valueClass }]
const InfoRows = ({ rows }) => (
  <dl className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 px-4 divide-y divide-slate-100 dark:divide-white/5">
    {rows.filter(Boolean).map((r) => (
      <div key={r.label} className="flex items-start justify-between gap-4 py-3">
        <dt className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0 pt-0.5">
          {r.icon}
          {r.label}
        </dt>
        <dd className={`text-sm font-bold text-right break-words min-w-0 ${r.valueClass || "text-slate-900 dark:text-white"}`}>{r.value}</dd>
      </div>
    ))}
  </dl>
);

const ACTION_TONES = {
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

const ActionLink = ({ to, icon, tone = "purple", title, subtitle }) => (
  <Link
    to={to}
    className="group flex items-center gap-3.5 p-4 bg-white dark:bg-[#0B132A] rounded-2xl border border-slate-200/70 dark:border-white/10 shadow-sm hover:border-purple-300 dark:hover:border-purple-500/40 hover:shadow-md transition-all text-left"
  >
    <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-lg ${ACTION_TONES[tone]}`}>{icon}</span>
    <span className="flex-1 min-w-0">
      <span className="block text-sm font-bold text-slate-900 dark:text-white">{title}</span>
      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</span>
    </span>
    <FaChevronRight className="text-slate-300 dark:text-slate-600 text-xs shrink-0 group-hover:text-purple-500 group-hover:translate-x-0.5 transition" />
  </Link>
);

const CountdownRing = ({ value, total }) => {
  const r = 34;
  const c = 2 * Math.PI * r;
  const pct = total ? Math.max(0, Math.min(1, value / total)) : 0;
  return (
    <div className="relative w-20 h-20">
      <svg viewBox="0 0 80 80" className="w-20 h-20 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="6" className="stroke-emerald-500/15" />
        <circle
          cx="40" cy="40" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
          className="stroke-emerald-500 transition-all duration-1000"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-xl font-black text-slate-900 dark:text-white">{value}s</span>
    </div>
  );
};


function PendingApproval() {
  const navigate = useNavigate();
  const location = useLocation();
  const API = API_URL;
  const token = localStorage.getItem("token");

  const { theme, toggleTheme } = useTheme();
  const { platformName, logoUrl, confirmLogout } = usePlatform();
  const { t } = useLanguage();
  const { startCall } = useCall() || {};
  const [user, setUser] = useState({ name: "Loading...", email: "", role: "", avatar: "" });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);
  const [requestedSchoolData, setRequestedSchoolData] = useState(null);
  const [schoolAdmin, setSchoolAdmin] = useState(null);

  // Onboarding status state
  const [onboardingStatus, setOnboardingStatus] = useState({
    profileCompleted: false,
    schoolCompleted: false,
    paymentCompleted: false,
    allStepsCompleted: false,
    isSubmittedToSuperAdmin: false,
    approvalRedirectDelay: 5
  });
  const [submittingOnboarding, setSubmittingOnboarding] = useState(false);
  const [approvalCountdown, setApprovalCountdown] = useState(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Live 1-second ticker for real-time countdown
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOnboardingStatus = () => {
    if (!token) return;
    axios.get(`${API}/api/auth/onboarding-status`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then((res) => {
      if (res.data) {
        setOnboardingStatus(res.data);
        const isApproved = res.data.requestStatus === "approved" || res.data.role === "admin";
        if (isApproved && !showApprovalModal && approvalCountdown === null) {
          const delay = res.data.approvalRedirectDelay || 5;
          setApprovalCountdown(delay);
          setShowApprovalModal(true);
        }
      }
    }).catch(err => console.error("Onboarding status fetch error:", err));
  };

  useEffect(() => {
    fetchOnboardingStatus();
    const interval = setInterval(fetchOnboardingStatus, 2500);
    return () => clearInterval(interval);
  }, [token, API]);

  useEffect(() => {
    if ((showApprovalModal || onboardingStatus.requestStatus === "approved" || user.requestStatus === "approved") && approvalCountdown !== null) {
      if (approvalCountdown <= 0) {
        navigate("/admin/dashboard");
        return;
      }
      const timer = setTimeout(() => {
        setApprovalCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [showApprovalModal, onboardingStatus.requestStatus, user.requestStatus, approvalCountdown, navigate]);

  const handleSubmitAdminOnboarding = async () => {
    try {
      setSubmittingOnboarding(true);
      const res = await axios.post(`${API}/api/auth/submit-onboarding`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data) {
        setOnboardingStatus(prev => ({
          ...prev,
          isSubmittedToSuperAdmin: true,
          requestStatus: "pending"
        }));
        alert("School onboarding request submitted successfully to Super Admin! 🚀");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to submit request to Super Admin");
    } finally {
      setSubmittingOnboarding(false);
    }
  };

  const getMeetingTimeStatus = (targetDate, targetTime) => {
    if (!targetDate) return { isReady: false, label: "Not Scheduled", secondsLeft: Infinity };

    let meetingDateObj = new Date(targetDate);
    if (targetTime && typeof targetTime === "string") {
      const timeMatch = targetTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      if (timeMatch) {
        let hours = parseInt(timeMatch[1], 10);
        const minutes = parseInt(timeMatch[2], 10);
        const ampm = timeMatch[3];
        if (ampm) {
          if (ampm.toUpperCase() === "PM" && hours < 12) hours += 12;
          if (ampm.toUpperCase() === "AM" && hours === 12) hours = 0;
        }
        meetingDateObj.setHours(hours, minutes, 0, 0);
      }
    }

    const currentNow = new Date();
    const diffMs = meetingDateObj.getTime() - currentNow.getTime();
    const diffSec = Math.floor(diffMs / 1000);

    if (diffSec <= 900) {
      if (diffMs < -24 * 60 * 60 * 1000) {
        return { isReady: true, isEnded: true, label: "Meeting Finished", secondsLeft: 0 };
      }
      return { isReady: true, isLive: true, label: "Meeting Live Now", secondsLeft: 0 };
    }

    if (diffSec > 86400) {
      const days = Math.floor(diffSec / 86400);
      return { isReady: true, label: `${days} Day${days > 1 ? "s" : ""} Left`, secondsLeft: diffSec };
    }

    if (diffSec > 3600) {
      const hours = Math.floor(diffSec / 3600);
      const mins = Math.floor((diffSec % 3600) / 60);
      return { isReady: true, label: `Starts in ${hours}h ${mins}m`, secondsLeft: diffSec };
    }

    if (diffSec > 60) {
      const mins = Math.floor(diffSec / 60);
      const secs = diffSec % 60;
      return { isReady: true, label: `Starts in ${mins} min ${secs} sec`, secondsLeft: diffSec };
    }

    return { isReady: true, isLive: true, label: `Starting in ${diffSec}s`, secondsLeft: diffSec };
  };

  // Derive active tab from URL path
  const getActiveTab = () => {
    const path = location.pathname;
    if (path.startsWith("/pending/support-team") || path.startsWith("/pending/support")) return "support-team";
    if (path.startsWith("/pending/events")) return "events";
    if (path.startsWith("/pending/schools") || path.startsWith("/pending/school")) return "schools";
    if (path.startsWith("/pending/about-school")) return "about-school";
    if (path.startsWith("/pending/payments")) return "payments";
    if (path.startsWith("/pending/exams")) return "exams";
    if (path.startsWith("/pending/profile")) return "profile";
    if (path.startsWith("/pending/about")) return "about";
    if (path.startsWith("/pending/notifications")) return "notifications";
    return "status"; // default
  };

  const activeTab = getActiveTab();

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const options = { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true };
    return new Date(dateStr).toLocaleString("en-US", options);
  };

  const formatShortDate = (dateStr) =>
    dateStr ? new Date(dateStr).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "";

  const getDayOfWeek = (dateStr) => {
    if (!dateStr) return "";
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[new Date(dateStr).getDay()];
  };

  const formatExamDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const day = d.getDate().toString().padStart(2, '0');
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const dayName = getDayOfWeek(dateStr);
    return `${day} ${month} ${year} (${dayName})`;
  };

  const getSchoolLocation = (schoolName) => {
    if (requestedSchoolData && requestedSchoolData.address && requestedSchoolData.address.trim()) {
      return requestedSchoolData.address;
    }
    if (!schoolName) return "Siwan, Bihar";
    const name = schoolName.toLowerCase();
    if (name.includes("prince")) return "Noida, U.P.";
    if (name.includes("bright")) return "Patna, Bihar";
    return "Siwan, Bihar";
  };

  const getSchoolBanner = (schoolName) => {
    if (!schoolName) return "https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1000&auto=format&fit=crop&q=80";
    const name = schoolName.toLowerCase();
    if (name.includes("prince")) {
      return "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=1000&auto=format&fit=crop&q=80";
    }
    if (name.includes("bright") || name.includes("future")) {
      return "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=1000&auto=format&fit=crop&q=80";
    }
    return "https://images.unsplash.com/photo-1577896851231-70ef18881754?w=1000&auto=format&fit=crop&q=80";
  };

  // Poll for role assignment updates
  useEffect(() => {
    if (!token) {
      performLogout(navigate);
      return;
    }

    let isMounted = true;
    let intervalId = null;

    const checkRoleStatus = () => {
      axios
        .get(`${API}/api/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
          if (!isMounted) return;
          if (res.data) {
            setUser(res.data);
            if (res.data.role && res.data.role !== "unassigned") {
              // Update token and role in localStorage
              localStorage.setItem("token", res.data.token);
              localStorage.setItem("role", res.data.role);
              localStorage.setItem("name", res.data.name);
              localStorage.setItem("avatar", res.data.avatar || "");

              // Redirect automatically without requiring reload/logout
              if (res.data.role === "superadmin") {
                navigate("/superadmin/dashboard");
              } else if (res.data.role === "admin" && (res.data.requestStatus === "approved" || (res.data.schoolName && res.data.schoolName.trim() !== ""))) {
                if (!showApprovalModal && approvalCountdown === null) {
                  const delay = res.data.approvalRedirectDelay || 5;
                  setApprovalCountdown(delay);
                  setShowApprovalModal(true);
                }
              } else if (res.data.role === "teacher" && res.data.requestStatus === "approved") {
                navigate("/teacher/dashboard");
              } else if (res.data.role === "student" && res.data.requestStatus === "approved") {
                navigate("/student/dashboard");
              }
            }
          }
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error("Polling profile status error:", err);
          if (err.response && err.response.status === 401) {
            if (intervalId) clearInterval(intervalId);
            performLogout(navigate);
          }
        });
    };

    checkRoleStatus(); // Run once immediately
    intervalId = setInterval(checkRoleStatus, 3000);
    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [navigate, API, token]);

  useEffect(() => {
    if (user.requestedSchool && token) {
      axios
        .get(`${API}/api/schools/${encodeURIComponent(user.requestedSchool)}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
          setRequestedSchoolData(res.data);
          if (res.data?.adminUser) setSchoolAdmin(res.data.adminUser);
        })
        .catch((err) => {
          if (err.response?.status !== 404) {
            console.error("Error fetching requested school data:", err);
          }
        });

      axios
        .get(`${API}/api/support/users`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        .then((res) => {
          if (Array.isArray(res.data)) {
            const admin = res.data.find(c => c.role === "admin" || c.role === "superadmin");
            if (admin) setSchoolAdmin(admin);
          }
        })
        .catch((err) => console.error("Error fetching school admin contacts:", err));
    }
  }, [user.requestedSchool, token, API]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleProfileUpdate = () => {
      setUser((prev) => ({
        ...prev,
        name: localStorage.getItem("name") || prev.name,
        avatar: localStorage.getItem("avatar") || prev.avatar
      }));
    };
    window.addEventListener("profileUpdate", handleProfileUpdate);
    return () => window.removeEventListener("profileUpdate", handleProfileUpdate);
  }, []);

  const handleLogout = () => {
    confirmLogout(navigate);
  };

  const initials = user.name
    ? user.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "U";

  const schoolLabel = user.requestedSchool || user.schoolName || "your school";
  const adminStepsDone = (onboardingStatus.profileCompleted ? 1 : 0) + (onboardingStatus.schoolCompleted ? 1 : 0);
  const firstName = user.name && user.name !== "Loading..." ? user.name.split(" ")[0] : "";
  const joinVideoCall = () => {
    const recipient = schoolAdmin || requestedSchoolData?.adminUser || {
      _id: "admin_support_fallback",
      name: `${user.requestedSchool || "School"} Admin`,
      role: "admin"
    };
    if (startCall) startCall(recipient, "video");
  };

  // Sidebar link highlight helper
  const isLinkActive = (tabName) => activeTab === tabName;

  const loginSource = localStorage.getItem("loginSource");
  const isTeacher = loginSource === "teacher" || import.meta.env.MODE === "teacher" || user.requestedRole === "teacher" || user.role === "teacher";
  const isAdminApplicant = loginSource === "admin" || import.meta.env.MODE === "admin" || user.requestedRole === "admin" || user.role === "admin";

  const getNotificationsList = () => {
    const list = [];
    
    if (isAdminApplicant) {
      list.push({
        id: "not-admin-welcome",
        title: `${platformName || "TeachHub"} Admin Portal`,
        message: `Your school registration request for ${user.requestedSchool || user.schoolName || "your school"} is under Super Admin review. You can configure your school profile and payment settings while waiting.`,
        date: user.createdAt || new Date(),
        category: "application"
      });

      if (user.requestStatus === "approved" || user.role === "admin") {
        list.push({
          id: "not-admin-approved",
          title: "School Registration Approved!",
          message: `Congratulations! Super Admin has approved ${user.requestedSchool || "your school"}. Click here to launch your Admin Dashboard.`,
          date: user.updatedAt || new Date(),
          category: "acceptance"
        });
      }

      return list.reverse();
    }

    list.push({
      id: "not-welcome",
      title: `${platformName || "TeachHub"} Portal`,
      message: isTeacher
        ? `Explore registered school centers and submit your application for a teaching position.`
        : `Explore available school centers in your area and submit a request to join.`,
      date: user.createdAt || new Date(),
      category: "system"
    });

    if (user.requestedSchool) {
      list.push({
        id: "not-apply",
        title: isTeacher ? "Faculty Application Submitted" : "School Application Submitted",
        message: isTeacher
          ? `Your application to teach at ${user.requestedSchool} has been submitted successfully and is under faculty review.`
          : `Your application to join ${user.requestedSchool} has been submitted successfully and is under review.`,
        date: user.updatedAt || new Date(),
        category: "application"
      });
    }

    if (user.requestStatus === "scheduled" || user.requestStatus === "exam_completed" || user.requestStatus === "approved") {
      if (isTeacher && (user.interviewDate || user.interviewMode)) {
        list.push({
          id: "not-interview",
          title: user.interviewMode === "Offline" ? "In-Person / Offline Interview Scheduled" : "Online Video Meeting Scheduled",
          message: `School Admin scheduled a ${user.interviewMode || 'Online'} meeting on ${formatDate(user.interviewDate)} ${user.interviewTime ? `at ${user.interviewTime}` : ''}. ${user.interviewVenue ? `Venue: ${user.interviewVenue}` : ''}`,
          date: user.interviewDate || user.updatedAt || new Date(),
          category: "acceptance"
        });
      }

      list.push({
        id: "not-accept",
        title: isTeacher ? "Faculty Application Approved" : "School Application Accepted",
        message: isTeacher
          ? `Congratulations! ${user.requestedSchool} has approved your teacher application. Your teaching workspace is being initialized.`
          : `Congratulations! ${user.requestedSchool} has accepted your application request.`,
        date: user.updatedAt || new Date(),
        category: "acceptance"
      });

      if (!isTeacher && (user.requestStatus === "scheduled" || user.requestStatus === "exam_completed")) {
        list.push({
          id: "not-exam",
          title: "Admission Exam Scheduled",
          message: `Your admission entrance exam has been scheduled for ${formatExamDate(user.admissionExamDate)} at 10:00 AM.`,
          date: user.updatedAt || new Date(),
          category: "exam"
        });
      }
    }

    if (!isTeacher && user.requestStatus === "exam_completed") {
      list.push({
        id: "not-completed",
        title: "Entrance Exam Completed",
        message: `Your entrance exam has been submitted. Your score: ${user.admissionExamScore}/${user.admissionExamTotal}. Please wait for class registration.`,
        date: user.updatedAt || new Date(),
        category: "result"
      });
    }

    if (user.requestStatus === "rejected") {
      list.push({
        id: "not-rejected",
        title: "Application Unsuccessful",
        message: `Your request to join ${user.requestedSchool} was not approved by the administrator.`,
        date: user.updatedAt || new Date(),
        category: "rejection"
      });
    }

    return list.reverse(); // Newest first
  };

  // Renders the specific subroute/tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case "support-team": {
        const ticketMatch = location.pathname.match(/\/pending\/support-team\/requests\/(.+)/);
        if (ticketMatch) {
          return <RequesterSupportTicketDetail />;
        }
        return <PendingSupportTeam />;
      }
      case "events":
        return <GlobalEvents />;
      case "schools":
        // Check if viewing details of a specific school
        const match = location.pathname.match(/\/pending\/schools\/(.+)/);
        if (match) {
          return <SchoolDetails />;
        }
        return <SchoolDirectory />;
      case "exams":
        if (isTeacher) {
          return (
            <div className="max-w-md mx-auto py-12 px-6 bg-white dark:bg-[#0B132A] border border-slate-200/60 dark:border-white/10 rounded-3xl text-center shadow-xl">
              <FaChalkboardTeacher className="text-5xl text-[#7C3AED] mx-auto mb-4" />
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Teacher Application Portal</h3>
              <p className="text-xs text-slate-400 mt-2 font-semibold leading-relaxed">
                Entrance exams are required for student applicants only. As a teacher applicant, your profile and teaching qualifications are evaluated directly by the school administration.
              </p>
              <Link
                to="/pending"
                className="mt-6 inline-flex items-center gap-2 bg-[#7C3AED] hover:bg-[#6D28D9] text-white px-5 py-2.5 rounded-2xl text-xs font-bold transition shadow-md shadow-[#7C3AED]/20 cursor-pointer"
              >
                View Application Status
              </Link>
            </div>
          );
        }
        return <RegisterExam />;
      case "about-school":
        return <AboutYourSchool />;
      case "payments":
        return <PaymentCenter />;
      case "profile":
        return <UserProfile />;
      case "about":
        return <AboutAppPage />;
      case "notifications":
        const notList = getNotificationsList();
        return (
          <div className="w-full flex flex-col gap-6 max-w-xl mx-auto py-2 select-none" style={{ fontFamily: SORA }}>

            <div className="flex flex-col gap-4">
              {notList.map((not) => {
                let iconColor = "bg-purple-500/10 text-purple-500 border-purple-500/20";
                let icon = <FaBell className="text-sm" />;

                if (not.category === "acceptance") {
                  iconColor = "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
                  icon = <FaCheckCircle className="text-sm" />;
                } else if (not.category === "exam" || not.category === "result") {
                  iconColor = "bg-amber-500/10 text-amber-500 border-amber-500/20";
                  icon = <FaBookOpen className="text-sm" />;
                } else if (not.category === "rejection") {
                  iconColor = "bg-rose-500/10 text-rose-500 border-rose-500/20";
                  icon = <FaExclamationTriangle className="text-sm" />;
                } else if (not.category === "application") {
                  iconColor = "bg-blue-500/10 text-blue-500 border-blue-500/20";
                  icon = <FaSchool className="text-sm" />;
                }

                return (
                  <div key={not.id} className="w-full bg-white dark:bg-[#0B132A] rounded-2.5xl border border-slate-200/60 dark:border-white/10 shadow-sm p-5 flex items-start gap-4 text-left hover:scale-[1.01] transition-all duration-200">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${iconColor}`}>
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{not.title}</h3>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold whitespace-nowrap shrink-0">{formatDate(not.date)}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 font-semibold leading-relaxed">{not.message}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      case "status":
      default:
        return (
          <div className="w-full flex flex-col gap-5 max-w-xl md:max-w-2xl lg:max-w-3xl mx-auto py-2">
            {isAdminApplicant ? (
              /* ── ADMIN: school registration ── */
              <>
                <PageHeader title="School Registration" subtitle="Track your school onboarding and Super Admin approval" />

                {(showApprovalModal || user.requestStatus === "approved" || onboardingStatus.requestStatus === "approved") ? (
                  <StatusHero tone="emerald" icon={<FaCheckCircle />} badge="Approved by Super Admin" title={`Welcome to ${schoolLabel}`}>
                    <p>Your school registration has been approved. Taking you to your Admin Dashboard…</p>
                    <div className="mt-6 flex flex-col items-center gap-4">
                      <CountdownRing
                        value={approvalCountdown !== null ? approvalCountdown : 5}
                        total={onboardingStatus.approvalRedirectDelay || 5}
                      />
                      <button
                        type="button"
                        onClick={() => navigate("/admin/dashboard")}
                        className="h-12 px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition flex items-center gap-2 cursor-pointer"
                      >
                        Open Admin Dashboard <FaArrowRight className="text-xs" />
                      </button>
                    </div>
                  </StatusHero>
                ) : !onboardingStatus.isSubmittedToSuperAdmin ? (
                  <section className={`${CARD} p-5 sm:p-6 text-left`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-black text-slate-900 dark:text-white">Finish setting up your school</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Complete both steps, then send your request to Super Admin.</p>
                      </div>
                      <span className="shrink-0 px-3 py-1 rounded-full text-xs font-extrabold bg-purple-500/10 text-purple-600 dark:text-purple-300">
                        {adminStepsDone}/2
                      </span>
                    </div>
                    <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden" aria-hidden="true">
                      <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-500" style={{ width: `${(adminStepsDone / 2) * 100}%` }} />
                    </div>

                    <div className="mt-5 space-y-3">
                      {[
                        { n: 1, done: onboardingStatus.profileCompleted, title: "Admin profile", todo: "Add your name, phone and address", to: "/pending/profile" },
                        { n: 2, done: onboardingStatus.schoolCompleted, title: "About your school", todo: "Add school code, year, board and contact", to: "/pending/about-school" },
                      ].map((s) => (
                        <div
                          key={s.n}
                          className={`flex items-center gap-3.5 p-4 rounded-2xl border transition ${
                            s.done ? "bg-emerald-50/70 border-emerald-200 dark:bg-emerald-500/5 dark:border-emerald-500/20" : "bg-slate-50 border-slate-200/70 dark:bg-white/[0.02] dark:border-white/10"
                          }`}
                        >
                          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm font-black ${s.done ? "bg-emerald-500 text-white" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}`}>
                            {s.done ? <FaCheckCircle /> : s.n}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</p>
                            <p className={`text-xs mt-0.5 ${s.done ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-slate-500 dark:text-slate-400"}`}>
                              {s.done ? "Completed" : s.todo}
                            </p>
                          </div>
                          <Link
                            to={s.to}
                            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                              s.done
                                ? "text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10"
                                : "bg-purple-600 text-white hover:bg-purple-500 shadow-sm shadow-purple-600/20"
                            }`}
                          >
                            {s.done ? "Edit" : "Open"}
                          </Link>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 pt-5 border-t border-slate-100 dark:border-white/5">
                      <button type="button" onClick={handleSubmitAdminOnboarding} disabled={submittingOnboarding} className={PRIMARY_BTN}>
                        {submittingOnboarding ? (
                          <>
                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Submitting…
                          </>
                        ) : (
                          <>
                            Submit for Super Admin approval <FaArrowRight className="text-xs" />
                          </>
                        )}
                      </button>
                    </div>
                  </section>
                ) : (
                  <>
                    <StatusHero tone="amber" icon={<FaSchool />} badge="Under Super Admin review" title="Registration submitted">
                      <p>
                        Your request for <strong className="text-slate-900 dark:text-white">{schoolLabel}</strong> is being verified.
                        This page updates automatically once it is approved.
                      </p>
                    </StatusHero>
                    <Timeline
                      title="Onboarding progress"
                      steps={[
                        { title: "Admin profile", subtitle: "Details added", state: "done" },
                        { title: "About your school", subtitle: "Details added", state: "done" },
                        { title: "Super Admin review", subtitle: "Verifying your school credentials", state: "current" },
                        { title: "Admin Dashboard access", subtitle: "Unlocked after approval", state: "pending" },
                      ]}
                    />
                  </>
                )}

                <SectionTitle>Quick setup</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ActionLink to="/pending/about-school" icon={<FaSchool />} tone="purple" title="About your school" subtitle="School info, photos & principal details" />
                  <ActionLink to="/pending/profile" icon={<FaUserCircle />} tone="amber" title="Admin profile" subtitle="Your contact & personal details" />
                  <ActionLink to="/pending/support-team" icon={<FaHeadphones />} tone="emerald" title="Need help?" subtitle="Contact the support team" />
                </div>
              </>
            ) : user.requestStatus === "rejected" ? (
              /* ── REJECTED ── */
              <>
                <StatusHero tone="rose" icon={<FaExclamationTriangle />} badge="Not approved" title="Application unsuccessful">
                  <p>
                    Your request to join <strong className="text-slate-900 dark:text-white">{user.requestedSchool || "the school"}</strong>
                    {isTeacher ? " as a teacher" : ""} was not approved by the administrator.
                  </p>
                  <p className="mt-2">You can browse other schools and apply again.</p>
                  <Link to="/pending/schools" className={`${PRIMARY_BTN} mt-6`}>
                    Browse schools <FaArrowRight className="text-xs" />
                  </Link>
                </StatusHero>
                <SectionTitle>Quick actions</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ActionLink to="/pending/profile" icon={<FaUserCircle />} tone="purple" title="Update profile" subtitle="Keep your details current" />
                  <ActionLink to="/pending/support" icon={<FaHeadphones />} tone="emerald" title="Help & support" subtitle="Ask why or get assistance" />
                </div>
              </>
            ) : isTeacher && (user.requestStatus === "scheduled" || user.requestStatus === "exam_completed" || user.requestStatus === "approved") ? (
              /* ── TEACHER: approved / onboarding ── */
              <>
                <PageHeader title="Faculty Application" subtitle={user.requestedSchool} />

                <StatusHero tone="emerald" icon={<FaCheckCircle />} badge="Approved" title="Your application is approved!">
                  <p>
                    <strong className="text-slate-900 dark:text-white">{user.requestedSchool}</strong> has approved you as a teacher.
                    Your dashboard opens automatically once your classes are assigned.
                  </p>
                </StatusHero>

                {user.interviewDate || user.interviewMode ? (() => {
                  const meetingStatus = user.interviewDate ? getMeetingTimeStatus(user.interviewDate, user.interviewTime) : null;
                  const offline = user.interviewMode === "Offline";
                  return (
                    <section className={`${CARD} p-5 sm:p-6 text-left space-y-4`}>
                      <div className="flex items-start gap-3.5">
                        <span className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 text-lg">
                          {offline ? <FaMapMarkerAlt /> : <FaVideo />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{offline ? "In-person interview" : "Video interview"}</h3>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-300">
                              {user.interviewMode || "Online"}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {offline ? "Scheduled by the school admin at the campus." : "Scheduled by the school admin as an online video call."}
                          </p>
                        </div>
                      </div>

                      <InfoRows
                        rows={[
                          { label: "Date & time", value: `${user.interviewDate ? (user.interviewTime ? formatShortDate(user.interviewDate) : formatDate(user.interviewDate)) : "Scheduled"}${user.interviewTime ? ` · ${user.interviewTime}` : ""}`, icon: <FaCalendarAlt /> },
                          user.interviewVenue && { label: offline ? "Venue" : "Meeting link", value: user.interviewVenue, icon: <FaMapMarkerAlt /> },
                          user.interviewNotes && { label: "Notes", value: user.interviewNotes, icon: <FaInfoCircle />, valueClass: "text-slate-700 dark:text-slate-300 font-medium text-xs leading-relaxed" },
                        ]}
                      />

                      {!offline && (
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ${
                            meetingStatus?.isLive ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"
                          }`}>
                            <FaClock className="text-[11px]" />
                            {meetingStatus?.label || "Meeting ready"}
                          </span>
                          <button
                            type="button"
                            onClick={joinVideoCall}
                            className={`h-11 px-5 rounded-xl text-sm font-bold text-white shadow-lg transition active:scale-[0.98] flex items-center gap-2 cursor-pointer ${
                              meetingStatus?.isLive
                                ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/25"
                                : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-600/25"
                            }`}
                          >
                            <FaVideo className="text-xs" /> {meetingStatus?.isLive ? "Join now" : "Join call room"}
                          </button>
                        </div>
                      )}
                    </section>
                  );
                })() : null}

                <section className={`${CARD} p-5 sm:p-6 text-left space-y-4`}>
                  <div className="flex items-start gap-3.5">
                    <span className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 text-lg">
                      <FaChalkboardTeacher />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Setting up your dashboard</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        The school admin is assigning your classes and subjects. You'll be redirected automatically when it's ready.
                      </p>
                    </div>
                  </div>
                  <InfoRows
                    rows={[
                      { label: "Position", value: "Teacher" },
                      { label: "School", value: user.requestedSchool },
                      { label: "Selection", value: user.interviewDate ? `${user.interviewMode || "Online"} interview` : "Direct approval", valueClass: "text-purple-600 dark:text-purple-400" },
                      { label: "Status", value: "Approved", valueClass: "text-emerald-600 dark:text-emerald-400" },
                    ]}
                  />
                </section>

                <Timeline
                  title="Application timeline"
                  steps={[
                    { title: "Application submitted", subtitle: formatDate(user.createdAt), state: "done" },
                    user.interviewDate && {
                      title: `${user.interviewMode || "Online"} interview`,
                      subtitle: `${user.interviewTime ? formatShortDate(user.interviewDate) : formatDate(user.interviewDate)}${user.interviewTime ? ` · ${user.interviewTime}` : ""}`,
                      state: "done",
                      icon: user.interviewMode === "Offline" ? <FaMapMarkerAlt /> : <FaVideo />,
                    },
                    { title: user.interviewDate ? "Application approved" : "Direct approval", subtitle: formatDate(user.updatedAt), state: "done" },
                    { title: "Class & subject assignment", subtitle: "Being set up by the school admin", state: "current" },
                  ]}
                />
              </>
            ) : user.requestStatus === "scheduled" ? (
              /* ── STUDENT: accepted, exam scheduled ── */
              <>
                <PageHeader title="Application Status" subtitle={user.requestedSchool} />

                <StatusHero tone="violet" icon={<FaCheckCircle />} badge="Accepted" title="Application accepted!">
                  <p>
                    <strong className="text-slate-900 dark:text-white">{user.requestedSchool}</strong> accepted your application.
                    Your admission exam is scheduled below.
                  </p>
                </StatusHero>

                <section className={`${CARD} p-5 sm:p-6 text-left space-y-4`}>
                  <div className="flex items-start gap-3.5">
                    <span className="w-11 h-11 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 text-lg">
                      <FaBookOpen />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Admission exam</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Check the details and be on time.</p>
                    </div>
                  </div>
                  <InfoRows
                    rows={[
                      { label: "Exam", value: "Admission Test 2025", icon: <FaFileAlt /> },
                      { label: "Date", value: formatExamDate(user.admissionExamDate), icon: <FaCalendarAlt /> },
                      { label: "Time", value: "10:00 AM – 12:00 PM", icon: <FaClock /> },
                      { label: "Reporting", value: "09:30 AM", icon: <FaClock /> },
                      { label: "Mode", value: user.admissionExamMode === "Online" ? "Online (proctored)" : "Offline (campus)", icon: <FaDesktop /> },
                      { label: "Location", value: getSchoolLocation(user.requestedSchool), icon: <FaMapMarkerAlt /> },
                    ]}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Link to="/pending/exams" className={PRIMARY_BTN}>
                      Go to exam <FaArrowRight className="text-xs" />
                    </Link>
                    <button type="button" onClick={() => setShowInstructionsModal(true)} className={SECONDARY_BTN}>
                      <FaFileAlt className="text-xs text-slate-400" /> Instructions
                    </button>
                  </div>
                </section>

                <Timeline
                  title="Application timeline"
                  steps={[
                    { title: "Application submitted", subtitle: formatDate(user.createdAt), state: "done" },
                    { title: "Application accepted", subtitle: formatDate(user.updatedAt), state: "done" },
                    { title: "Admission exam", subtitle: formatExamDate(user.admissionExamDate), state: "current" },
                    { title: "Class allotment", subtitle: "After your exam is evaluated", state: "pending" },
                  ]}
                />
              </>
            ) : user.requestStatus === "exam_completed" ? (
              /* ── STUDENT: exam done, waiting for class ── */
              <>
                <StatusHero tone="emerald" icon={<FaCheckCircle />} badge="Exam submitted" title="Entrance exam completed">
                  <p>Please wait while the school assigns your class and section. This page updates automatically.</p>
                </StatusHero>

                <section className={`${CARD} p-5 sm:p-6 text-left`}>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Your result</h3>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-purple-500/10 p-4">
                      <p className="text-2xl font-black text-purple-600 dark:text-purple-300">
                        {user.admissionExamScore}<span className="text-sm text-slate-400">/{user.admissionExamTotal}</span>
                      </p>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">Score</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-500/10 p-4">
                      <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{user.admissionExamCorrect}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">Correct</p>
                    </div>
                    <div className="rounded-2xl bg-rose-500/10 p-4">
                      <p className="text-2xl font-black text-rose-600 dark:text-rose-400">{user.admissionExamWrong}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1">Wrong</p>
                    </div>
                  </div>
                </section>

                <Timeline
                  steps={[
                    { title: "Application accepted", state: "done" },
                    { title: "Entrance exam completed", state: "done" },
                    { title: "Class & section allotment", subtitle: "The school admin is registering your class", state: "current" },
                  ]}
                />
              </>
            ) : user.requestedSchool ? (
              /* ── APPLIED, UNDER REVIEW ── */
              <>
                <PageHeader
                  title={isTeacher ? "Faculty Application" : "Application Status"}
                  subtitle={isTeacher ? "Track your teaching application" : "Track your school application"}
                />

                <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 dark:border-white/10 shadow-lg min-h-[11rem] flex flex-col justify-end p-5 bg-slate-900">
                  <img
                    src={requestedSchoolData?.coverImage || (requestedSchoolData?.schoolPhotos && requestedSchoolData.schoolPhotos.length > 0 ? requestedSchoolData.schoolPhotos[0] : getSchoolBanner(user.requestedSchool))}
                    alt=""
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    className="absolute inset-0 w-full h-full object-cover opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/10" />
                  <span className="absolute top-4 right-4 w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md text-white border border-white/20 flex items-center justify-center">
                    {isTeacher ? <FaChalkboardTeacher className="text-lg" /> : <FaSchool className="text-lg" />}
                  </span>
                  <div className="relative text-left">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider bg-amber-500 text-white shadow">
                      <FaClock className="text-[10px]" /> Under review
                    </span>
                    <h2 className="mt-2.5 text-xl font-black text-white leading-tight">{user.requestedSchool}</h2>
                    <p className="mt-1 text-sm text-slate-200 flex items-center gap-1.5">
                      <FaMapMarkerAlt className="text-xs text-sky-300 shrink-0" />
                      {getSchoolLocation(user.requestedSchool)}
                    </p>
                  </div>
                </section>

                <Timeline
                  title="Application progress"
                  steps={
                    isTeacher
                      ? [
                          { title: "Application submitted", subtitle: formatDate(user.createdAt), state: "done" },
                          { title: "Under review", subtitle: "The school is evaluating your profile & qualifications", state: "current" },
                          { title: "Interview & verification", subtitle: "If the school asks for one", state: "pending" },
                          { title: "Appointment & class allocation", state: "pending" },
                        ]
                      : [
                          { title: "Application submitted", subtitle: formatDate(user.createdAt), state: "done" },
                          { title: "Under review", subtitle: "The school is reviewing your application", state: "current" },
                          { title: "Accepted", state: "pending" },
                          { title: "Admission exam", state: "pending" },
                          { title: "Class allotment", state: "pending" },
                        ]
                  }
                />

                <section className="flex items-start gap-3.5 p-5 rounded-3xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-left">
                  <span className="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                    <FaInfoCircle />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">What happens next?</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {isTeacher
                        ? "The school will contact you for an interview or verification. You'll get a notification and this page will update."
                        : "Once the school accepts your application, your admission exam will be scheduled and you'll be notified instantly."}
                    </p>
                  </div>
                </section>

                <SectionTitle>Quick actions</SectionTitle>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <ActionLink to="/pending/schools" icon={<FaSchool />} tone="blue" title="Browse schools" subtitle={isTeacher ? "Schools & positions" : "Explore & apply"} />
                  <ActionLink to="/pending/profile" icon={<FaUserCircle />} tone="purple" title="Update profile" subtitle="Keep your info current" />
                  <ActionLink to="/pending/support" icon={<FaHeadphones />} tone="emerald" title="Help & support" subtitle="Get assistance" />
                </div>
              </>
            ) : (
              /* ── NOT APPLIED YET (welcome) ── */
              <>
                <StatusHero
                  tone="violet"
                  icon={isTeacher ? <FaChalkboardTeacher /> : <FaGraduationCap />}
                  badge="Account ready"
                  title={isTeacher ? `Welcome${firstName ? `, ${firstName}` : ""}!` : `Welcome${firstName ? `, ${firstName}` : ""}!`}
                >
                  <p>
                    {isTeacher
                      ? "Find your school in the directory and apply for a teaching position to get started."
                      : "Find your school in the directory and send a request to join."}
                  </p>
                  <Link to="/pending/schools" className={`${PRIMARY_BTN} mt-6`}>
                    Browse schools <FaArrowRight className="text-xs" />
                  </Link>
                </StatusHero>

                <section className={`${CARD} p-5 sm:p-6 text-left`}>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-4">How it works</h3>
                  <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { icon: <FaSearch />, title: "Find your school", text: "Search the school directory" },
                      { icon: <FaFileAlt />, title: "Apply", text: isTeacher ? "Send your teaching application" : "Send a request to join" },
                      { icon: <FaCheckCircle />, title: "Get approved", text: isTeacher ? "Start teaching from your dashboard" : "Take the exam & join your class" },
                    ].map((s, i) => (
                      <li key={s.title} className="flex sm:flex-col items-start gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                        <span className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">{s.icon}</span>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            <span className="text-purple-500 mr-1">{i + 1}.</span>
                            {s.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.text}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ActionLink to="/pending/profile" icon={<FaUserCircle />} tone="purple" title="Complete your profile" subtitle="Schools see this when you apply" />
                  <ActionLink to="/pending/support" icon={<FaHeadphones />} tone="emerald" title="Help & support" subtitle="Get assistance" />
                </div>
              </>
            )}

            {/* Live status indicator */}
            {user.requestStatus !== "scheduled" && user.requestStatus !== "rejected" && (
              <div className="mx-auto mt-1 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold select-none">
                <span className="relative flex w-2 h-2">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-500 opacity-75 animate-ping" />
                  <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
                </span>
                Live — updates automatically
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div style={{ fontFamily: SORA }} className="h-screen overflow-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#090F1C] text-slate-800 dark:text-white transition-colors duration-200">
      
      {/* Sidebar Navigation */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 h-screen w-20 lg:w-64 bg-white dark:bg-[#0B132A] border-r border-slate-200/60 dark:border-white/10 flex flex-col justify-between py-6 px-3 z-40 transition-all duration-200">
        <div className="space-y-8">
          {/* Logo */}
          <div className="flex items-center justify-center lg:justify-start lg:px-4 gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt={platformName} className="w-10 h-10 object-contain rounded-xl shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#38BDF8] flex items-center justify-center text-white font-black shadow-md shadow-[#7C3AED]/20 shrink-0">
                <FaGraduationCap className="text-xl" />
              </div>
            )}
            <span className="hidden lg:block text-lg font-black tracking-tight text-slate-900 dark:text-white truncate max-w-[140px]">
              {platformName || "TeachHub"}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {/* 1. Status */}
            <Link
              to="/pending"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("status")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaClock className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("status", "Status")}</span>
            </Link>

            {/* Notifications */}
            <Link
              to="/pending/notifications"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("notifications")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaBell className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("notifications", "Notifications")}</span>
            </Link>

            {/* 2. School (Directory) */}
            <Link
              to="/pending/schools"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("schools")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaSchool className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("school", "School")}</span>
            </Link>

            {/* About Your School (Admin Applicants Only) */}
            {isAdminApplicant && (
              <Link
                to="/pending/about-school"
                className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                  isLinkActive("about-school")
                    ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                    : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
                }`}
              >
                <FaSchool className="text-xl shrink-0 text-amber-500" />
                <span className="hidden lg:block">About Your School</span>
              </Link>
            )}


            {/* 3. Event */}
            <Link
              to="/pending/events"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("events")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaCalendarAlt className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("event", "Event")}</span>
            </Link>

            {/* 4. Exam (Student Applicants Only) */}
            {!isTeacher && !isAdminApplicant && (
              <Link
                to="/pending/exams"
                className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                  isLinkActive("exams")
                    ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                    : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
                }`}
              >
                <FaBookOpen className="text-xl shrink-0" />
                <span className="hidden lg:block">{t("exams", "Exam")}</span>
              </Link>
            )}

            {/* 5. Profile */}
            <Link
              to="/pending/profile"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("profile")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaUserCircle className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("profile", "Profile")}</span>
            </Link>

            {/* Support Team */}
            <Link
              to="/pending/support-team"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("support-team")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaHeadphones className="text-xl shrink-0 text-purple-500" />
              <span className="hidden lg:block">{t("support_team", "Support Team")}</span>
            </Link>

            {/* 6. About App */}
            <Link
              to="/pending/about"
              className={`w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold transition duration-200 ${
                isLinkActive("about")
                  ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                  : "text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-white/5"
              }`}
            >
              <FaInfoCircle className="text-xl shrink-0" />
              <span className="hidden lg:block">{t("about_app", "About App")}</span>
            </Link>
          </nav>
        </div>

        {/* Footer controls inside Sidebar */}
        <div className="space-y-4">
          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center lg:justify-start gap-4 px-4 py-3.5 rounded-2xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition duration-200 cursor-pointer"
          >
            <FaSignOutAlt className="text-xl shrink-0" />
            <span className="hidden lg:block">{t("logout", "Logout")}</span>
          </button>

          {/* Profile Badge Footer */}
          <div className="border-t border-slate-100 dark:border-white/5 pt-4 flex items-center justify-center lg:justify-start gap-3 px-2.5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#38BDF8] p-[1.5px] shrink-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt="Avatar"
                  className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#0B132A]"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-xs font-extrabold text-white">
                  {initials}
                </div>
              )}
            </div>
            <div className="hidden lg:block min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-white truncate">{user.name || "User"}</p>
              <p className="text-[9px] font-extrabold text-[#7C3AED] dark:text-[#38BDF8] tracking-wider uppercase mt-0.5">
                {isAdminApplicant ? "Admin (Pending)" : isTeacher ? "Teacher (Pending)" : "Student (Pending)"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE: Fixed Bottom Navigation Bar (Flat style with text labels) */}
      <nav className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-[#0B132A] border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-around z-[60] px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] select-none">
        {/* Wait Karo / Status */}
        <Link
          to="/pending"
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 ${
            isLinkActive("status") ? "text-[#7C3AED] dark:text-[#38BDF8]" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <FaClock className="text-lg" />
          <span className="text-[9px] font-bold tracking-tight">Status</span>
        </Link>

        {/* Event */}
        <Link
          to="/pending/events"
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 ${
            isLinkActive("events") ? "text-[#7C3AED] dark:text-[#38BDF8]" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <FaCalendarAlt className="text-lg" />
          <span className="text-[9px] font-bold tracking-tight">Event</span>
        </Link>

        {/* School */}
        <Link
          to="/pending/schools"
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 ${
            isLinkActive("schools") ? "text-[#7C3AED] dark:text-[#38BDF8]" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <FaSchool className="text-lg" />
          <span className="text-[9px] font-bold tracking-tight">School</span>
        </Link>

        {/* Exam (Student Applicants Only) */}
        {!isTeacher && (
          <Link
            to="/pending/exams"
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 ${
              isLinkActive("exams") ? "text-[#7C3AED] dark:text-[#38BDF8]" : "text-slate-400 dark:text-slate-500"
            }`}
          >
            <FaBookOpen className="text-lg" />
            <span className="text-[9px] font-bold tracking-tight">Exam</span>
          </Link>
        )}

        {/* More */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 transition-all duration-200 cursor-pointer ${
            mobileMenuOpen ? "text-[#7C3AED] dark:text-[#38BDF8]" : "text-slate-400 dark:text-slate-500"
          }`}
        >
          <FaThLarge className="text-lg" />
          <span className="text-[9px] font-bold tracking-tight">More</span>
        </button>
      </nav>

      {/* MOBILE / DRAWER: Left Sliding Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] flex text-left select-none">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm animate-fadeIn"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative w-[300px] sm:w-[340px] max-w-[85vw] h-full bg-white dark:bg-[#0B132A] shadow-2xl flex flex-col z-10 overflow-hidden text-slate-800 dark:text-slate-100 animate-slideRight">
            
            {/* Top Profile Header Card (TeachHub Purple & Blue Gradient) */}
            <div
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/pending/profile");
              }}
              className="relative bg-gradient-to-br from-[#7C3AED] via-[#6366F1] to-[#38BDF8] p-5 text-white flex flex-col items-center text-center cursor-pointer group shrink-0 shadow-md"
            >
              {/* Close Drawer Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMobileMenuOpen(false);
                }}
                className="absolute top-3 right-3 text-white/80 hover:text-white bg-black/20 hover:bg-black/30 w-7 h-7 rounded-full flex items-center justify-center text-xs transition cursor-pointer"
              >
                <FaTimes />
              </button>

              {/* User Photo Circle */}
              <div className="w-20 h-20 rounded-full border-4 border-white/40 shadow-xl overflow-hidden mb-3 bg-white/20 shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-black text-2xl text-white">
                    {initials}
                  </div>
                )}
              </div>

              {/* User Name */}
              <h3 className="text-base font-black tracking-tight text-white group-hover:underline">
                {user?.name || "Applicant User"}
              </h3>
              
              {/* Applicant ID */}
              <p className="text-[11px] font-bold text-white/90 mt-0.5">
                #{user?._id ? user._id.slice(-6).toUpperCase() : "D86A8B"}
              </p>

              {/* Role & School */}
              <p className="text-[10px] font-semibold text-white/80 mt-0.5 truncate max-w-[240px]">
                {isAdminApplicant ? "SCHOOL ADMIN APPLICANT" : isTeacher ? "TEACHER APPLICANT" : "STUDENT APPLICANT"}{(user?.requestedSchool || user?.schoolName || localStorage.getItem("schoolName") || localStorage.getItem("requestedSchool")) ? ` • ${user?.requestedSchool || user?.schoolName || localStorage.getItem("schoolName") || localStorage.getItem("requestedSchool")}` : ""}
              </p>
            </div>

            {/* Live Search Filter Box */}
            <div className="p-3 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
              <div className="relative">
                <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
                <input
                  type="text"
                  placeholder="Search menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                />
              </div>
            </div>

            {/* Nav Items List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {(isAdminApplicant ? [
                { to: "/pending", icon: <FaClock className="text-amber-500" />, label: "Status" },
                { to: "/pending/notifications", icon: <FaBell className="text-[#7C3AED]" />, label: "Notifications" },
                { to: "/pending/schools", icon: <FaSchool className="text-purple-500" />, label: "School" },
                { to: "/pending/about-school", icon: <FaSchool className="text-amber-500" />, label: "About Your School" },
                { to: "/pending/events", icon: <FaCalendarAlt className="text-cyan-500" />, label: "Event" },
                { to: "/pending/support-team", icon: <FaHeadphones className="text-purple-500" />, label: "Support Team" },
                { to: "/pending/profile", icon: <FaUserCircle className="text-[#7C3AED] dark:text-[#38BDF8]" />, label: "Profile" },
                { to: "/pending/about", icon: <FaInfoCircle className="text-slate-400" />, label: "About App" }
              ] : [
                { to: "/pending", icon: <FaClock className="text-amber-500" />, label: "Status" },
                { to: "/pending/notifications", icon: <FaBell className="text-[#7C3AED]" />, label: "Notifications" },
                { to: "/pending/schools", icon: <FaSchool className="text-purple-500" />, label: "School Directory" },
                { to: "/pending/events", icon: <FaCalendarAlt className="text-cyan-500" />, label: "Event" },
                ...(!isTeacher ? [{ to: "/pending/exams", icon: <FaBookOpen className="text-blue-500" />, label: "Exam" }] : []),
                { to: "/pending/support-team", icon: <FaHeadphones className="text-purple-500" />, label: "Support Team" },
                { to: "/pending/profile", icon: <FaUserCircle className="text-[#7C3AED] dark:text-[#38BDF8]" />, label: "Profile" },
                { to: "/pending/about", icon: <FaInfoCircle className="text-slate-400" />, label: "About App" }
              ])
                .filter(link => link.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((link) => {
                  const active = location.pathname === link.to;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition text-xs font-bold ${
                        active
                          ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#38BDF8] font-black border border-[#7C3AED]/20"
                          : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <span className="text-base shrink-0">{link.icon}</span>
                      <span className="truncate">{link.label}</span>
                    </Link>
                  );
                })}
            </div>

            {/* Drawer Footer Logout Button */}
            <div className="p-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-extrabold text-xs py-3 px-5 rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider transition active:scale-95"
              >
                <span>LOGOUT</span>
                <FaSignOutAlt className="text-sm" />
              </button>
            </div>

          </div>
        </div>
      )}

      {/* CANVAS: Main Container */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto min-w-0 pl-0 md:pl-20 lg:pl-64 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6 relative z-10">
        
        {/* Top Header */}
        <header className="flex items-center justify-between bg-white/80 dark:bg-[#0B132A]/80 backdrop-blur-xl px-4 py-2.5 sm:px-6 sm:py-3 mx-3 md:mx-6 mt-2 md:mt-3 border border-slate-200/80 dark:border-white/15 rounded-2xl shadow-sm z-30 select-none">
          <div className="flex items-center gap-3 min-w-0">
            {/* 3-Bar Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer transition text-base flex items-center justify-center border border-slate-200/60 dark:border-white/10"
              title="Open Navigation Menu"
            >
              <FaBars />
            </button>

            <div className="min-w-0 text-left">
              <h1 className="text-sm sm:text-base md:text-lg font-black text-slate-800 dark:text-white tracking-tight truncate max-w-[200px] sm:max-w-md md:max-w-xl" style={{ fontFamily: SORA }}>
                {user.requestedSchool ? `${user.requestedSchool} Application` : `${platformName || "TeachHub"} Portal`}
              </h1>
              <p className="text-[9px] sm:text-[10px] text-[#7C3AED] dark:text-[#38BDF8] font-extrabold uppercase tracking-widest mt-0.5">
                {isAdminApplicant ? "Admin Onboarding Console" : isTeacher ? "Teacher Applicant Console" : "Student Applicant Console"}
              </p>
            </div>
          </div>

          {/* User profile & actions section */}
          <div className="relative flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Quick theme switch in header */}
            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 cursor-pointer transition text-xs sm:text-sm"
              title="Toggle Theme"
            >
              {theme === "dark" ? <FaSun className="text-amber-500" /> : <FaMoon />}
            </button>

            {/* Notification Bell Button in Header */}
            <Link 
              to="/pending/notifications" 
              className="relative p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 cursor-pointer transition text-xs sm:text-sm flex items-center justify-center"
              title="Notifications"
            >
              <FaBell />
              {getNotificationsList().length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#7C3AED] text-white text-[9px] font-black rounded-full flex items-center justify-center border border-white dark:border-[#090F1C]">
                  {getNotificationsList().length}
                </span>
              )}
            </Link>

            {/* User profile avatar clickable */}
            <div
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group"
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            >
              <div className="hidden sm:flex flex-col items-end">
                <p className="text-xs font-bold text-[#0F172A] dark:text-slate-250 group-hover:text-[#7C3AED] dark:group-hover:text-[#38BDF8] transition duration-200 truncate max-w-[130px]">
                  {user.name}
                </p>
                <p className="text-[8px] sm:text-[9px] text-slate-455 font-extrabold uppercase tracking-wider">
                  {isAdminApplicant ? "Admin (Pending)" : isTeacher ? "Teacher (Pending)" : "Student (Pending)"}
                </p>
              </div>

              {/* Circular Avatar */}
              <div className="relative">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#38BDF8] flex items-center justify-center text-white font-black text-xs sm:text-sm shadow-sm border border-white/20 overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <span className="absolute bottom-0 right-0 w-2 h-2 sm:w-2.5 sm:h-2.5 bg-amber-450 rounded-full border-2 border-white dark:border-[#0B132A] shadow-sm" />
              </div>
            </div>

            {/* Profile Dropdown Menu */}
            {profileDropdownOpen && (
              <>
                <div className="fixed inset-0 z-[45]" onClick={() => setProfileDropdownOpen(false)} />
                <div className="absolute right-0 top-12 w-52 bg-white dark:bg-[#0F172A] border border-slate-200/90 dark:border-white/10 rounded-2xl p-2.5 shadow-xl dark:shadow-2xl z-50 animate-fadeIn text-slate-700 dark:text-slate-350">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-white/[0.08] mb-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{user.name}</p>
                    <span className="inline-flex items-center gap-1 text-[8px] font-extrabold text-[#7C3AED] dark:text-[#38BDF8] uppercase tracking-widest mt-1 bg-purple-50 dark:bg-white/5 border border-purple-200/60 dark:border-white/[0.06] px-1.5 py-0.5 rounded">
                      {isAdminApplicant ? "School Admin Account" : isTeacher ? "Teacher Account" : "Student Account"}
                    </span>
                  </div>
                  <Link
                    to="/pending/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition"
                  >
                    <FaUserCircle className="text-sm text-slate-400 dark:text-slate-400" /> My Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2 w-full text-left px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-400 rounded-xl transition cursor-pointer"
                  >
                    <FaSignOutAlt className="text-sm" /> Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto flex items-start justify-center p-4 sm:p-8 transition-all duration-200 select-none">
          {renderTabContent()}
        </main>
      </div>

      {/* Instructions Modal */}
      {showInstructionsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white dark:bg-[#0B132A] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl w-full max-w-md animate-scaleUp text-slate-700 dark:text-slate-350 relative text-left">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <FaFileAlt className="text-purple-500 text-lg" /> Admission Exam Instructions
            </h3>
            
            <ul className="text-xs font-semibold space-y-3 mt-4 list-disc pl-5 leading-relaxed text-slate-550 dark:text-slate-400">
              <li>Ensure you are in a quiet, well-lit room for the exam.</li>
              <li>A stable internet connection of at least 2 Mbps is required.</li>
              <li>You must grant camera and screen sharing permissions for proctoring.</li>
              <li>Do not refresh or close the tab, and avoid switching tabs or windows. Doing so may submit the test automatically.</li>
              <li>Ensure your face remains fully visible to the camera at all times.</li>
            </ul>

            <div className="mt-6">
              <button
                onClick={() => setShowInstructionsModal(false)}
                className="w-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white py-3.5 rounded-2xl text-xs font-bold transition shadow-md shadow-[#7C3AED]/20 cursor-pointer"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PendingApproval;
