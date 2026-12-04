import { Outlet, useNavigate, Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import axios from "axios";
import { useTheme } from "../../../context/ThemeContext";
import { performLogout } from "../../../utils/logout";
import NotificationBell from "../../../components/NotificationBell";
import { FaBell } from "react-icons/fa";
import {
  FaTachometerAlt,
  FaBook,
  FaBookOpen,
  FaClipboardCheck,
  FaFileAlt,
  FaSignOutAlt,
  FaGraduationCap,
  FaUserCircle,
  FaComments,
  FaHeadset,
  FaSun,
  FaMoon,
  FaCalendarAlt,
  FaSchool,
  FaInfoCircle,
  FaCreditCard,
  FaBars,
  FaTimes,
  FaSearch,
  FaChevronDown
} from "react-icons/fa";

import { usePlatform } from "../../../context/PlatformContext";
import { useLanguage } from "../../../context/LanguageContext";
import API_URL from "../../../config/api";

const SORA = "'Sora', sans-serif";
const HEADER_BTN =
  "w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer transition active:scale-95";

function StudentLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [userProfile, setUserProfile] = useState(null);

  const { theme, toggleTheme } = useTheme();
  const { platformName, logoUrl, confirmLogout } = usePlatform();
  const { t } = useLanguage();

  const [name, setName] = useState(localStorage.getItem("name") || "Student");
  const [avatar, setAvatar] = useState(localStorage.getItem("avatar") || "");

  useEffect(() => {
    const handleProfileUpdate = () => {
      setName(localStorage.getItem("name") || "Student");
      setAvatar(localStorage.getItem("avatar") || "");
    };
    window.addEventListener("profileUpdate", handleProfileUpdate);
    return () => window.removeEventListener("profileUpdate", handleProfileUpdate);
  }, []);

  useEffect(() => {
    const API = API_URL;
    const token = localStorage.getItem("token");
    if (!token) return;

    axios
      .get(`${API}/api/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then((res) => {
        const user = res.data;
        if (user) {
          setUserProfile(user);
          if (user.name) {
            try { localStorage.setItem("name", user.name); } catch(e) {}
            setName(user.name);
          }
          const userAvatar = user.avatar || user.photo || user.profilePhoto || "";
          if (userAvatar) {
            try {
              localStorage.setItem("avatar", userAvatar);
            } catch (e) {
              console.warn("Avatar localStorage quota exceeded:", e);
            }
            setAvatar(userAvatar);
          }
        }
      })
      .catch((err) => {
        console.log("Student profile sync error:", err);
        if (err.response && err.response.status === 401) {
          performLogout(navigate);
        }
      });
  }, []);

  const handleLogout = () => {
    confirmLogout(navigate);
  };

  useEffect(() => {
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path) => location.pathname === path;

  // Drawer Nav Items with TeachHub Brand Styling (Profile is #1)
  const navLinks = [
    { to: "/student/profile", icon: <FaUserCircle className="text-[#7C3AED] dark:text-[#38BDF8]" />, label: t("profile", "Profile") },
    { to: "/student/dashboard", icon: <FaTachometerAlt className="text-purple-500" />, label: t("dashboard", "Dashboard") },
    { to: "/student/attendance", icon: <FaClipboardCheck className="text-teal-500" />, label: t("attendance", "Attendance") },
    { to: "/student/mydiary", icon: <FaBookOpen className="text-indigo-500" />, label: t("my_diary", "My Diary") },
    { to: "/student/subjects", icon: <FaBook className="text-blue-500" />, label: t("my_subjects", "My Subjects") },
    { to: "/student/results", icon: <FaGraduationCap className="text-[#7C3AED] dark:text-[#38BDF8]" />, label: t("academic_results", "Academic Results") },
    { to: "/student/exams", icon: <FaFileAlt className="text-amber-500" />, label: t("exams", "Online Exams") },
    { to: "/student/showtimetable", icon: <FaCalendarAlt className="text-rose-500" />, label: t("show_timetable", "Show Timetable") },
    { to: "/student/payments", icon: <FaCreditCard className="text-emerald-500" />, label: t("payments", "Fee Statement / Pay") },
    { to: "/student/events", icon: <FaCalendarAlt className="text-cyan-500" />, label: t("events", "Events") },
    { to: "/student/teacher-on-leave", icon: <FaUserCircle className="text-orange-500" />, label: t("teacher_on_leave", "Teacher On Leave") },
    { to: "/student/schools", icon: <FaSchool className="text-purple-500" />, label: t("school_directory", "School Directory") },
    { to: "/student/support", icon: <FaComments className="text-[#38BDF8]" />, label: t("help_support", "Help & Support") },
    { to: "/student/support-team", icon: <FaHeadset className="text-[#7C3AED]" />, label: t("support_team", "Support Team") },
    { to: "/student/notifications", icon: <FaBell className="text-[#7C3AED]" />, label: t("notifications", "Notifications") },
    { to: "/student/about", icon: <FaInfoCircle className="text-slate-400" />, label: t("about_app", "About App") }
  ];

  const bottomNav = [
    { to: "/student/mydiary", Icon: FaBookOpen, label: "Diary" },
    { to: "/student/attendance", Icon: FaClipboardCheck, label: "Attendance" },
    { to: "/student/dashboard", Icon: FaTachometerAlt, label: "Home" },
    { to: "/student/showtimetable", Icon: FaCalendarAlt, label: "Timetable" },
    { to: "/student/exams", Icon: FaFileAlt, label: "Exams" }
  ];

  const initials = name.split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "S";
  const classLine = [
    userProfile?.className ? `Class ${userProfile.className}` : null,
    userProfile?.section ? `Sec ${userProfile.section}` : null
  ].filter(Boolean).join(" · ");
  const schoolLine = userProfile?.schoolName || platformName || "Student";

  const pageTitle =
    (navLinks.find((l) => isActive(l.to)) || navLinks.find((l) => location.pathname.startsWith(`${l.to}/`)))?.label ||
    "Student";

  return (
    <div className="h-screen overflow-hidden bg-[#F8FAFC] dark:bg-[#090F1C] transition-colors duration-200 relative flex" style={{ fontFamily: SORA }}>
      {/* Ambient Background Glow Blobs */}
      <div className="fixed -top-40 -left-40 w-96 h-96 rounded-full bg-[#7C3AED]/10 dark:bg-[#7C3AED]/5 blur-[120px] pointer-events-none z-0" />
      <div className="fixed top-1/2 -right-40 w-96 h-96 rounded-full bg-[#312E81]/15 dark:bg-[#312E81]/5 blur-[120px] pointer-events-none z-0" />
      <div className="fixed -bottom-40 left-1/3 w-96 h-96 rounded-full bg-[#38BDF8]/10 dark:bg-[#38BDF8]/5 blur-[120px] pointer-events-none z-0" />

      {/* DESKTOP: Left Compact Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 h-screen w-20 lg:w-64 border-r border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0B132A] flex flex-col py-5 px-4 z-40 select-none overflow-y-auto overscroll-contain transition-all duration-200">
        <div className="flex flex-col gap-8">
          {/* Logo / Branding */}
          <div className="flex items-center gap-3 px-2.5">
            {logoUrl ? (
              <img src={logoUrl} alt={platformName} className="w-10 h-10 object-contain rounded-xl shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#38BDF8] flex items-center justify-center shadow-lg shadow-[#7C3AED]/20 transform hover:rotate-6 transition-all duration-300 shrink-0">
                <FaGraduationCap className="text-xl text-white" />
              </div>
            )}
            <span className="hidden lg:block text-lg font-black bg-gradient-to-r from-[#7C3AED] to-[#38BDF8] bg-clip-text text-transparent tracking-tight truncate max-w-[140px]">
              {platformName}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`flex items-center gap-4 px-3.5 py-2.5 rounded-xl transition-all duration-200 ${
                  isActive(link.to)
                    ? "bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#38BDF8] dark:bg-[#38BDF8]/10 font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex-shrink-0 text-lg">{link.icon}</div>
                <span className="hidden lg:block text-[13px] font-bold">{link.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 dark:border-white/[0.08] pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-4 px-3.5 py-3 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-all duration-200 cursor-pointer text-left w-full"
          >
            <div className="flex-shrink-0">
              <FaSignOutAlt className="text-xl" />
            </div>
            <span className="hidden lg:block text-xs font-bold">Logout</span>
          </button>
        </div>
      </aside>

      {/* MOBILE: Fixed Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav md:hidden fixed bottom-0 left-0 right-0 bg-white/95 dark:bg-[#0B132A]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/[0.08] flex items-stretch justify-around z-[60] px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] select-none">
        {bottomNav.map((item) => {
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 flex-1 h-16 transition-colors duration-200 ${
                active ? "text-purple-600 dark:text-sky-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <span className={`flex items-center justify-center w-12 h-7 rounded-full transition-all duration-200 ${active ? "bg-purple-500/12 dark:bg-sky-400/15" : ""}`}>
                <item.Icon className="text-[17px]" />
              </span>
              <span className={`text-[11px] tracking-tight truncate max-w-[70px] ${active ? "font-extrabold" : "font-semibold"}`}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* LEFT SLIDING NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[99999] flex select-none">
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity duration-250"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative w-[300px] sm:w-[340px] max-w-[85vw] h-full bg-white dark:bg-[#0B132A] shadow-2xl flex flex-col z-10 overflow-hidden text-slate-800 dark:text-slate-100 animate-slideRight">
            
            {/* Top Student Header Card (TeachHub Purple & Blue Gradient) */}
            <div
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/student/profile");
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

              {/* Student Photo Circle */}
              <div className="w-20 h-20 rounded-full border-4 border-white/40 shadow-xl overflow-hidden mb-3 bg-white/20 shrink-0">
                {avatar ? (
                  <img src={avatar} alt="Student Avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-black text-2xl text-white">
                    {name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Student Name */}
              <h3 className="text-base font-black tracking-tight text-white group-hover:underline">
                {name}
              </h3>
              
              {/* Roll / Student ID */}
              <p className="text-xs font-bold text-white/90 mt-0.5">
                {userProfile?.rollNo || userProfile?._id?.slice(-8).toUpperCase() || "12324633"}
              </p>

              {/* Program & Class */}
              <p className="text-xs font-semibold text-white/80 mt-0.5 truncate max-w-[240px]">
                {userProfile?.className ? `Class ${userProfile.className}` : "Class 10-A"} {userProfile?.section ? `(${userProfile.section})` : ""} {userProfile?.schoolName ? `- ${userProfile.schoolName}` : ""}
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
                  className="w-full pl-9 pr-3.5 py-2 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/10 rounded-xl text-sm font-semibold text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                />
              </div>
            </div>

            {/* Nav Items List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {navLinks
                .filter(link => link.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((link) => {
                  const active = location.pathname === link.to;
                  return (
                    <Link
                      key={link.to}
                      to={link.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3.5 px-4 py-3 rounded-xl transition text-sm font-bold ${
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
        
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 select-none px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 md:px-6 md:pt-3 bg-[#F8FAFC]/85 dark:bg-[#090F1C]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 h-14 px-2 sm:px-3 rounded-2xl bg-white dark:bg-[#0B132A] border border-slate-200/70 dark:border-white/10 shadow-sm">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={HEADER_BTN}
              aria-label="Open menu"
              title="Open menu"
            >
              <FaBars className="text-sm" />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate leading-tight" style={{ fontFamily: SORA }}>
                {pageTitle}
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
                {schoolLine}
              </p>
            </div>

            <div className="relative flex items-center gap-1.5 sm:gap-2 shrink-0">
              <NotificationBell fullViewPath="/student/notifications" />

              <button
                type="button"
                onClick={toggleTheme}
                className={`${HEADER_BTN} hidden sm:flex`}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                aria-label="Toggle Theme"
              >
                {theme === "dark" ? <FaSun className="text-amber-400 text-sm" /> : <FaMoon className="text-purple-600 text-sm" />}
              </button>

              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                aria-haspopup="menu"
                aria-expanded={profileDropdownOpen}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-xl sm:pl-1 sm:pr-2 sm:py-1 sm:hover:bg-slate-100 sm:dark:hover:bg-white/5 transition cursor-pointer"
              >
                <span className="relative">
                  <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-600 to-sky-500 ring-2 ring-white dark:ring-[#0B132A] shadow-sm flex items-center justify-center text-white font-black text-sm overflow-hidden">
                    {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : initials}
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white dark:border-[#0B132A]" />
                </span>
                <span className="hidden sm:flex flex-col items-start min-w-0">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[140px] leading-tight">{name}</span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">{classLine || "Student"}</span>
                </span>
                <FaChevronDown className={`hidden sm:block text-[10px] text-slate-400 transition-transform ${profileDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {profileDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-[45]" onClick={() => setProfileDropdownOpen(false)} />
                  <div role="menu" className="absolute right-0 top-12 w-64 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/10 rounded-2xl p-2 shadow-xl z-50 animate-fadeIn">
                    <div className="flex items-center gap-3 p-2.5 mb-1 rounded-xl bg-slate-50 dark:bg-white/[0.04]">
                      <span className="w-11 h-11 rounded-full bg-gradient-to-tr from-purple-600 to-sky-500 flex items-center justify-center text-white font-black overflow-hidden shrink-0">
                        {avatar ? <img src={avatar} alt="" className="w-full h-full object-cover" /> : initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-bold text-slate-900 dark:text-white truncate">{name}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">{classLine || "Student account"}</span>
                      </span>
                    </div>
                    {[
                      { to: "/student/profile", icon: <FaUserCircle />, label: "My profile" },
                      { to: "/student/notifications", icon: <FaBell />, label: "Notifications" },
                      { to: "/student/support", icon: <FaComments />, label: "Help & support" }
                    ].map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setProfileDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 h-11 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition"
                      >
                        <span className="text-slate-400 w-4 flex justify-center">{item.icon}</span> {item.label}
                      </Link>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={toggleTheme}
                      className="flex items-center gap-3 w-full px-3 h-11 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition cursor-pointer"
                    >
                      <span className="text-slate-400 w-4 flex justify-center">{theme === "dark" ? <FaSun /> : <FaMoon />}</span>
                      {theme === "dark" ? "Light mode" : "Dark mode"}
                    </button>
                    <div className="my-1 h-px bg-slate-100 dark:bg-white/5" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="flex items-center gap-3 w-full px-3 h-11 text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition cursor-pointer"
                    >
                      <span className="w-4 flex justify-center"><FaSignOutAlt /></span> Log out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page contents */}
        <main className="p-4 md:p-6 flex-1 overflow-x-auto relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;
