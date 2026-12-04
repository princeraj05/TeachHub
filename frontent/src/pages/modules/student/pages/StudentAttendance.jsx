import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { createPortal } from "react-dom";
import {
  FaBookOpen,
  FaClipboardCheck,
  FaChartPie,
  FaCalendarAlt,
  FaInfoCircle,
  FaSearch,
  FaChevronRight,
  FaTimes,
  FaFilter,
  FaCheckCircle,
  FaTimesCircle,
  FaArrowLeft,
  FaUserGraduate,
  FaGraduationCap,
  FaChalkboardTeacher,
  FaClock,
  FaHistory,
  FaExclamationTriangle
} from "react-icons/fa";
import API_URL from "../../../../config/api";
import { SORA, CARD, TONES } from "../components/studentTheme";
import { PageHeader, SectionTitle, ProgressRing, ProgressBar, Pill, EmptyState, Skeleton, Segmented } from "../components/StudentUI";


function StudentAttendance() {
  const API = API_URL;

  const [dbAttendance, setDbAttendance] = useState([]);
  const [profile, setProfile] = useState(null);
  const [studentSubjects, setStudentSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state for Subject Details
  const [selectedSubjectModal, setSelectedSubjectModal] = useState(null);
  const [modalFilter, setModalFilter] = useState("All"); // "All", "Present", "Absent"

  useEffect(() => {
    const token = localStorage.getItem("token");

    Promise.all([
      axios.get(`${API}/api/student/attendance`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API}/api/student/subjects`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] }))
    ])
      .then(([attRes, profileRes, subjRes]) => {
        setDbAttendance(attRes.data || []);
        setProfile(profileRes.data);
        setStudentSubjects(subjRes.data || []);
      })
      .catch((err) => console.log("Error loading attendance records:", err))
      .finally(() => setLoading(false));
  }, [API]);

  // Build a map of assigned subject teachers from backend
  const assignedTeacherMap = useMemo(() => {
    const map = {};
    if (Array.isArray(studentSubjects)) {
      studentSubjects.forEach(s => {
        if (s.name) {
          const tName = s.teacher?.name || s.teacherName;
          if (tName) {
            map[s.name.trim()] = `Faculty: ${tName}`;
          }
        }
      });
    }
    return map;
  }, [studentSubjects]);

  // Resolve real assigned teacher for subject
  const getTeacherForSubject = (subjName, itemTeacher) => {
    if (itemTeacher?.name) return `Faculty: ${itemTeacher.name}`;
    if (assignedTeacherMap[subjName]) return assignedTeacherMap[subjName];
    return "Faculty: Assigned Teacher";
  };

  // Helper: Get weekday short name
  const getWeekdayShort = (dateStr) => {
    try {
      const d = new Date(dateStr);
      const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      return days[d.getDay()] || "Day";
    } catch {
      return "Day";
    }
  };

  // Helper: Format Date string (e.g. "16 Sep 2026")
  const formatDateString = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    } catch {
      return dateStr;
    }
  };

  // Decorate database attendance records with subjects & real teachers
  const decoratedAttendance = useMemo(() => {
    if (!dbAttendance || dbAttendance.length === 0) {
      return [];
    }

    return dbAttendance.map((item) => {
      const subjectName = item.subject?.name || item.subjectName || "General";
      const teacherName = getTeacherForSubject(subjectName, item.teacher);

      return {
        ...item,
        subject: subjectName,
        teacherName,
        dayShort: getWeekdayShort(item.date),
        formattedDate: formatDateString(item.date)
      };
    });
  }, [dbAttendance, assignedTeacherMap]);

  // Calculations for overall KPI
  const stats = useMemo(() => {
    const total = decoratedAttendance.length;
    const present = decoratedAttendance.filter(a => a.status === "Present").length;
    const absent = decoratedAttendance.filter(a => a.status === "Absent").length;

    const presentRate = total > 0 ? ((present / total) * 100).toFixed(1) : "0.0";
    const absentRate = total > 0 ? ((absent / total) * 100).toFixed(1) : "0.0";

    return {
      total,
      present,
      absent,
      presentRate,
      absentRate
    };
  }, [decoratedAttendance]);

  // Subject-wise Breakdown stats calculation
  const subjectBreakdown = useMemo(() => {
    const map = {};

    // Initialize from real student assigned subjects first if available
    if (Array.isArray(studentSubjects) && studentSubjects.length > 0) {
      studentSubjects.forEach((s) => {
        const sName = s.name || s.subjectName;
        if (sName) {
          const tName = s.teacher?.name ? `Faculty: ${s.teacher.name}` : assignedTeacherMap[sName] || "Faculty: Assigned Teacher";
          map[sName] = {
            subject: sName,
            faculty: tName,
            total: 0,
            present: 0,
            absent: 0,
            lastAttended: "No Sessions",
            records: []
          };
        }
      });
    }

    // Populate from real decoratedAttendance
    decoratedAttendance.forEach((item) => {
      const subj = item.subject || "General";
      if (!map[subj]) {
        map[subj] = {
          subject: subj,
          faculty: getTeacherForSubject(subj, item.teacher),
          total: 0,
          present: 0,
          absent: 0,
          lastAttended: item.formattedDate || "No Sessions",
          records: []
        };
      }

      map[subj].records.push(item);
      map[subj].total += 1;
      if (item.status === "Present") {
        map[subj].present += 1;
      } else {
        map[subj].absent += 1;
      }
      if (item.formattedDate) {
        map[subj].lastAttended = item.formattedDate;
      }
      map[subj].faculty = getTeacherForSubject(subj, item.teacher);
    });

    // Calculate percentages
    return Object.values(map).map((item) => {
      const rate = item.total > 0 ? ((item.present / item.total) * 100).toFixed(1) : "0.0";
      return {
        ...item,
        rate: parseFloat(rate),
        rateFormatted: `${rate}%`
      };
    });
  }, [decoratedAttendance, studentSubjects, assignedTeacherMap]);

  // Open Subject Detailed View Modal
  const handleOpenSubjectModal = (subjData) => {
    setSelectedSubjectModal(subjData);
    setModalFilter("All");
  };

  if (loading) {
    return (
      <div style={{ fontFamily: SORA }} className="w-full max-w-5xl mx-auto space-y-4 pb-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-44" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  const numericPresentRate = parseFloat(stats.presentRate);
  const isOverallGood = numericPresentRate >= 75;
  const isOverallZero = stats.total === 0;
  const overallTone = isOverallZero ? "purple" : isOverallGood ? "emerald" : numericPresentRate >= 60 ? "amber" : "rose";

  // How many classes are needed to reach 75%, or how many can be missed while staying above it
  const classesNeeded = !isOverallGood && stats.total > 0 ? Math.ceil((0.75 * stats.total - stats.present) / 0.25) : 0;
  const canMiss = isOverallGood && stats.total > 0 ? Math.floor(stats.present / 0.75 - stats.total) : 0;

  const rateTone = (s) => (s.total === 0 ? "slate" : s.rate >= 75 ? "emerald" : s.rate >= 50 ? "amber" : "rose");
  const modalRecords = selectedSubjectModal
    ? selectedSubjectModal.records.filter((r) => modalFilter === "All" || r.status === modalFilter)
    : [];

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-5xl mx-auto space-y-5 text-left pb-10">
      <PageHeader icon={<FaClipboardCheck />} title="Attendance" subtitle="Your class-wise presence record" />

      {/* Overview */}
      <section className={`${CARD} p-5 sm:p-6`}>
        <div className="flex items-center gap-5">
          <ProgressRing value={numericPresentRate} tone={overallTone} size={104} stroke={9} label="overall" />
          <div className="min-w-0 flex-1">
            <Pill tone={overallTone}>
              {isOverallZero ? "No sessions yet" : isOverallGood ? "On track" : "Needs attention"}
            </Pill>
            <p className="mt-2 text-base font-black text-slate-900 dark:text-white leading-snug">
              {stats.present} of {stats.total} classes attended
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {isOverallZero
                ? "Your attendance will appear here once teachers mark it."
                : isOverallGood
                  ? canMiss > 0
                    ? `You can miss ${canMiss} more class${canMiss === 1 ? "" : "es"} and stay above 75%.`
                    : "You are right at the 75% target. Don't miss the next class."
                  : `Attend the next ${classesNeeded} class${classesNeeded === 1 ? "" : "es"} to reach 75%.`}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            { label: "Present", value: stats.present, tone: "emerald", icon: <FaCheckCircle /> },
            { label: "Absent", value: stats.absent, tone: "rose", icon: <FaTimesCircle /> },
            { label: "Total", value: stats.total, tone: "purple", icon: <FaCalendarAlt /> }
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
              <span className={`text-sm ${TONES[k.tone].text}`}>{k.icon}</span>
              <p className="mt-1.5 text-xl font-black text-slate-900 dark:text-white leading-none">{k.value}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{k.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Subject-wise */}
      <SectionTitle action={<Pill tone="purple">{subjectBreakdown.length} subjects</Pill>}>
        Subject-wise
      </SectionTitle>

      {subjectBreakdown.length === 0 ? (
        <EmptyState
          icon={<FaBookOpen />}
          title="No subjects yet"
          subtitle="Subjects will show here once your school assigns them to your class."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {subjectBreakdown.map((subj) => {
            const tone = rateTone(subj);
            return (
              <button
                type="button"
                key={subj.subject}
                onClick={() => handleOpenSubjectModal(subj)}
                className={`${CARD} group p-4 text-left hover:border-purple-300 dark:hover:border-purple-500/40 hover:shadow-md transition-all cursor-pointer w-full`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-bold text-slate-900 dark:text-white truncate">{subj.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 min-w-0">
                      <FaChalkboardTeacher className="shrink-0" />
                      <span className="truncate">{subj.faculty.replace(/^Faculty:\s*/, "")}</span>
                    </p>
                  </div>
                  <span className={`text-lg font-black shrink-0 ${subj.total === 0 ? "text-slate-400 dark:text-slate-500" : TONES[tone].text}`}>
                    {subj.total === 0 ? "—" : `${Math.round(subj.rate)}%`}
                  </span>
                </div>
                <ProgressBar value={subj.rate} tone={tone} className="mt-3" />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    <strong className="font-bold text-slate-800 dark:text-slate-200">{subj.present}/{subj.total}</strong> attended
                  </span>
                  <span className="flex items-center gap-1.5">
                    <FaHistory className="text-[10px]" /> {subj.lastAttended}
                    <FaChevronRight className="text-[10px] text-slate-300 dark:text-slate-600 group-hover:text-purple-500 transition" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Info notice */}
      <div className="flex items-start gap-3 rounded-2xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/15 p-4 text-sm text-slate-600 dark:text-slate-300">
        <FaInfoCircle className="text-purple-600 dark:text-purple-300 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          Teachers mark attendance after each class. Keep your overall score above <strong className="font-bold">75%</strong> to stay eligible for exams.
        </p>
      </div>

      {/* Subject detail sheet */}
      {selectedSubjectModal && createPortal(
        <div
          style={{ fontFamily: SORA }}
          className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setSelectedSubjectModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedSubjectModal.subject} attendance`}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0B132A] border border-slate-200 dark:border-white/10 rounded-t-3xl sm:rounded-3xl w-full sm:max-w-xl shadow-2xl max-h-[88vh] flex flex-col text-left animate-fadeIn pb-[env(safe-area-inset-bottom)]"
          >
            <div className="sm:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-white/15" />
            <div className="p-5 pb-4 flex items-start justify-between gap-3 border-b border-slate-100 dark:border-white/5">
              <div className="min-w-0">
                <p className="text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">{selectedSubjectModal.subject}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <FaChalkboardTeacher /> {selectedSubjectModal.faculty.replace(/^Faculty:\s*/, "")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubjectModal(null)}
                aria-label="Close"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <FaTimes className="text-xs" />
              </button>
            </div>

            <div className="p-5 pb-3 space-y-4">
              <div className="flex items-center gap-4">
                <ProgressRing value={selectedSubjectModal.rate} tone={rateTone(selectedSubjectModal) === "slate" ? "purple" : rateTone(selectedSubjectModal)} size={72} stroke={7} />
                <div className="text-sm text-slate-600 dark:text-slate-300">
                  <p><strong className="font-bold text-slate-900 dark:text-white">{selectedSubjectModal.present}</strong> present of {selectedSubjectModal.total} classes</p>
                  <p className="mt-0.5"><strong className="font-bold text-rose-600 dark:text-rose-400">{selectedSubjectModal.absent}</strong> absent</p>
                </div>
              </div>
              <Segmented
                value={modalFilter}
                onChange={setModalFilter}
                options={[
                  { value: "All", label: `All (${selectedSubjectModal.total})` },
                  { value: "Present", label: `Present (${selectedSubjectModal.present})` },
                  { value: "Absent", label: `Absent (${selectedSubjectModal.absent})` }
                ]}
              />
            </div>

            <div className="px-5 pb-5 overflow-y-auto space-y-2">
              {modalRecords.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
                  <FaCalendarAlt className="text-2xl text-slate-300 dark:text-slate-600" />
                  {selectedSubjectModal.total === 0 ? "No classes recorded yet." : `No ${modalFilter.toLowerCase()} records.`}
                </div>
              ) : (
                modalRecords.map((session, sIdx) => {
                  const isPresent = session.status === "Present";
                  return (
                    <div
                      key={session._id || sIdx}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5"
                    >
                      <span className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 ${isPresent ? TONES.emerald.soft : TONES.rose.soft}`}>
                        <span className="text-[10px] font-bold leading-none">{session.dayShort}</span>
                        <span className="text-sm font-black leading-none mt-0.5">{new Date(session.date).getDate() || "—"}</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{session.formattedDate || session.date}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {(session.teacherName || selectedSubjectModal.faculty).replace(/^Faculty:\s*/, "")}
                        </p>
                      </div>
                      <Pill tone={isPresent ? "emerald" : "rose"}>{session.status}</Pill>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default StudentAttendance;
