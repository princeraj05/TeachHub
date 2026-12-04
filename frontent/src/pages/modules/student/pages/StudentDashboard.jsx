import { useEffect, useState } from "react";
import axiosInstance from "axios";
import { Link } from "react-router-dom";
import {
  FaBookOpen,
  FaClipboardCheck,
  FaFileAlt,
  FaGraduationCap,
  FaTrophy,
  FaChevronRight,
  FaCalendarAlt,
  FaClock,
  FaSchool,
  FaVolumeUp,
  FaExclamationTriangle,
  FaUserCircle,
  FaTachometerAlt,
  FaBook,
  FaCreditCard,
  FaComments,
  FaInfoCircle,
  FaThLarge,
  FaExternalLinkAlt
} from "react-icons/fa";
import TodayTimetableWidget from "../../../../components/TodayTimetableWidget";
import API_URL from "../../../../config/api";
import { SORA, CARD } from "../components/studentTheme";
import { StatTile, NavTile, Pill } from "../components/StudentUI";


const STUDENT_NAV_ITEMS = [
  { to: "/student/profile", label: "My Profile", desc: "View & edit info", icon: <FaUserCircle />, tone: "purple" },
  { to: "/student/mydiary", label: "My Diary", desc: "Homework & notes", icon: <FaBookOpen />, tone: "blue" },
  { to: "/student/attendance", label: "Attendance", desc: "Daily log", icon: <FaClipboardCheck />, tone: "emerald" },
  { to: "/student/showtimetable", label: "Timetable", desc: "Weekly schedule", icon: <FaCalendarAlt />, tone: "rose" },
  { to: "/student/results", label: "Results", desc: "Report cards & grades", icon: <FaGraduationCap />, tone: "indigo" },
  { to: "/student/exams", label: "Online Exams", desc: "MCQ tests", icon: <FaFileAlt />, tone: "amber" },
  { to: "/student/subjects", label: "My Subjects", desc: "Courses & syllabus", icon: <FaBook />, tone: "sky" },
  { to: "/student/payments", label: "Fees", desc: "Statement & receipts", icon: <FaCreditCard />, tone: "emerald" },
  { to: "/student/events", label: "Events", desc: "School activities", icon: <FaCalendarAlt />, tone: "sky" },
  { to: "/student/teacher-on-leave", label: "Teacher On Leave", desc: "Teacher absence", icon: <FaUserCircle />, tone: "amber" },
  { to: "/student/schools", label: "School Directory", desc: "Explore schools", icon: <FaSchool />, tone: "purple" },
  { to: "/student/support", label: "Support Chat", desc: "Help & queries", icon: <FaComments />, tone: "blue" },
  { to: "/student/about", label: "About App", desc: "App details", icon: <FaInfoCircle />, tone: "slate" }
];

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

function StudentDashboard() {
  const API = API_URL;

  const [data, setData] = useState(() => {
    try {
      const cached = localStorage.getItem("teachhub_cache_student_dashboard");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.data) return parsed.data;
      }
    } catch { /* ignore bad cache */ }
    return { subjects: 4, attendance: 92, exams: 2, achievements: 5 };
  });

  const [profile, setProfile] = useState(() => {
    try {
      const cached = localStorage.getItem("teachhub_cache_student_profile");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.data) return parsed.data;
      }
    } catch { /* ignore bad cache */ }
    return { name: "Student User" };
  });

  useEffect(() => {
    const token = localStorage.getItem("token");
    axiosInstance
      .get(`${API}/api/student/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data) {
          setData(res.data);
          localStorage.setItem("teachhub_cache_student_dashboard", JSON.stringify({ timestamp: Date.now(), data: res.data }));
        }
      })
      .catch((err) => console.log("Student Dashboard Error:", err));

    axiosInstance
      .get(`${API}/api/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data) {
          setProfile(res.data);
          localStorage.setItem("teachhub_cache_student_profile", JSON.stringify({ timestamp: Date.now(), data: res.data }));
        }
      })
      .catch((err) => console.log("Student Profile Error:", err));

  }, [API]);

  const firstName = (profile?.name || localStorage.getItem("name") || "Student").split(" ")[0];
  const attendancePct = Math.max(0, Math.min(100, Number(data?.attendance) || 0));
  const attendanceTone = attendancePct >= 75 ? "emerald" : attendancePct >= 60 ? "amber" : "rose";
  const attendanceHint = attendancePct >= 75 ? "On track" : attendancePct >= 60 ? "Needs attention" : "Below 60%";
  const classLabel = [
    profile?.className ? `Class ${profile.className}` : null,
    profile?.section ? `Section ${profile.section}` : null
  ].filter(Boolean).join(" · ");
  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-4xl mx-auto space-y-5 text-left pb-10">

      {/* Greeting hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-600 via-indigo-600 to-sky-500 p-5 sm:p-7 text-white shadow-lg shadow-purple-600/20">
        <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-10 w-48 h-48 rounded-full bg-sky-300/20 blur-2xl pointer-events-none" />
        <div className="relative">
          <p className="text-xs font-semibold text-white/80">{todayLabel}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">
            {greeting()}, {firstName} 👋
          </h1>
          {(profile?.schoolName || classLabel) && (
            <p className="mt-1.5 text-sm text-white/85 flex items-center gap-2 flex-wrap">
              {profile?.schoolName && (
                <span className="inline-flex items-center gap-1.5"><FaSchool className="text-xs" /> {profile.schoolName}</span>
              )}
              {classLabel && <span className="px-2 py-0.5 rounded-full bg-white/15 text-xs font-bold">{classLabel}</span>}
            </p>
          )}

          <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-3.5">
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-bold text-white/80">Overall attendance</p>
                <p className="text-lg font-black">{attendancePct}%</p>
              </div>
              <div className="mt-2 h-2 rounded-full bg-white/20 overflow-hidden">
                <div className="keep-white h-full rounded-full bg-white transition-all duration-700" style={{ width: `${attendancePct}%` }} />
              </div>
            </div>
            <Link
              to="/student/attendance"
              className="keep-white shrink-0 h-10 px-3.5 rounded-xl bg-white text-purple-700 text-xs font-bold flex items-center gap-1.5 hover:bg-white/90 transition"
            >
              Details <FaChevronRight className="text-[10px]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Admission Exam Scheduling Alert */}
      {profile && profile.admissionExamDate && profile.requestStatus === "scheduled" && !profile.admissionExamTaken && (
        <section className={`${CARD} p-5 flex items-start gap-4 border-teal-200/80 dark:border-teal-500/25`}>
          <span className="w-12 h-12 rounded-2xl bg-teal-500 text-white flex items-center justify-center shadow-lg shadow-teal-500/25 shrink-0 text-lg">
            <FaFileAlt />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold text-teal-600 dark:text-teal-400 uppercase tracking-wider">Admission update</p>
            <h3 className="mt-0.5 text-base font-black text-slate-900 dark:text-white tracking-tight">
              Your admission test is scheduled
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              You have been accepted to <strong className="font-bold text-slate-900 dark:text-white">{profile.schoolName}</strong>.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Pill tone="purple">
                <FaCalendarAlt /> {new Date(profile.admissionExamDate).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </Pill>
              {profile.admissionExamMode && <Pill tone="emerald">Mode: {profile.admissionExamMode}</Pill>}
            </div>
          </div>
        </section>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile icon={<FaClipboardCheck />} label="Attendance" value={`${attendancePct}%`} hint={attendanceHint} tone={attendanceTone} />
        <StatTile icon={<FaBook />} label="Subjects" value={data?.subjects ?? 0} tone="sky" />
        <StatTile icon={<FaFileAlt />} label="Exams" value={data?.exams ?? 0} tone="amber" />
        <StatTile icon={<FaTrophy />} label="Achievements" value={data?.achievements ?? 0} tone="purple" />
      </div>

      {/* Today's Timetable Widget */}
      <TodayTimetableWidget />

      {/* Quick Navigation */}
      <section className={`${CARD} p-4 sm:p-6 space-y-4`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              <FaThLarge className="text-purple-600 dark:text-purple-300" /> Quick access
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Jump to any section</p>
          </div>
          <Pill tone="purple">{STUDENT_NAV_ITEMS.length} modules</Pill>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {STUDENT_NAV_ITEMS.map((nav) => (
            <NavTile key={nav.to} {...nav} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default StudentDashboard;
