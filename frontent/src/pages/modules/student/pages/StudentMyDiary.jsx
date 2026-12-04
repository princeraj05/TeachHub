import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import {
  FaBook,
  FaCalendarAlt,
  FaCheckCircle,
  FaClock,
  FaExclamationCircle,
  FaFileAlt,
  FaFileUpload,
  FaFilter,
  FaFlask,
  FaGlobe,
  FaGraduationCap,
  FaInfoCircle,
  FaLightbulb,
  FaPaperclip,
  FaPencilAlt,
  FaQuestionCircle,
  FaSchool,
  FaSearch,
  FaSpinner,
  FaTimes,
  FaUserTie,
  FaChevronRight,
  FaCheck,
  FaExternalLinkAlt,
  FaPenNib,
  FaChevronLeft
} from "react-icons/fa";
import API_URL from "../../../../config/api";
import { SORA, CARD, INPUT, TONES } from "../components/studentTheme";
import { PageHeader, ProgressBar, Pill, EmptyState, Skeleton, Segmented, Sheet } from "../components/StudentUI";


// Helper: Get subject icon and colour tone
const getSubjectIcon = (subjectName) => {
  const clean = (subjectName || "").toLowerCase();
  if (clean.includes("hindi") || clean.includes("sanskrit")) return { icon: <FaBook />, tone: "rose" };
  if (clean.includes("english") || clean.includes("lit")) return { icon: <FaPencilAlt />, tone: "blue" };
  if (clean.includes("math") || clean.includes("stat")) return { icon: <FaLightbulb />, tone: "purple" };
  if (clean.includes("evs") || clean.includes("science") || clean.includes("chem") || clean.includes("physics") || clean.includes("bio")) {
    return { icon: <FaFlask />, tone: "emerald" };
  }
  if (clean.includes("social") || clean.includes("history") || clean.includes("geography")) return { icon: <FaGlobe />, tone: "amber" };
  return { icon: <FaGraduationCap />, tone: "indigo" };
};

// Helper: Get type badge icon and styling
const getTypeBadge = (typeStr) => {
  const clean = (typeStr || "").toLowerCase();
  if (clean.includes("question") || clean.includes("exercise")) {
    return { label: typeStr || "Questions", icon: "❓", style: "bg-purple-500/10 text-purple-600 dark:text-purple-300 border-purple-500/20" };
  }
  if (clean.includes("writing") || clean.includes("write")) {
    return { label: typeStr || "Writing", icon: "📝", style: "bg-blue-500/10 text-blue-600 dark:text-blue-300 border-blue-500/20" };
  }
  if (clean.includes("reading") || clean.includes("read")) {
    return { label: typeStr || "Reading", icon: "📖", style: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20" };
  }
  if (clean.includes("learn") || clean.includes("memorize")) {
    return { label: typeStr || "Learn", icon: "🧠", style: "bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20" };
  }
  if (clean.includes("project") || clean.includes("draw")) {
    return { label: typeStr || "Project", icon: "🎨", style: "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20" };
  }
  if (clean.includes("practice")) {
    return { label: typeStr || "Practice", icon: "📚", style: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/20" };
  }
  if (clean.includes("worksheet")) {
    return { label: typeStr || "Worksheet", icon: "📄", style: "bg-teal-500/10 text-teal-600 dark:text-teal-300 border-teal-500/20" };
  }
  return { label: typeStr || "Homework", icon: "📌", style: "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20" };
};

// Helper: Format date string
const formatDateLabel = (dateStr) => {
  if (!dateStr) return "Today";
  const today = new Date().toISOString().split("T")[0];
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = y.toISOString().split("T")[0];

  if (dateStr === today) return "Today";
  if (dateStr === yesterday) return "Yesterday";

  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dateStr;
  }
};

export default function StudentMyDiary() {
  const API = API_URL;

  // State
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [diaryData, setDiaryData] = useState({
    schoolName: "",
    className: "",
    section: "",
    date: "",
    summary: { totalHomework: 0, completed: 0, pending: 0, subjectsCount: 0 },
    homeworks: []
  });

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Signature Inputs per homework ID
  const [parentNameInputs, setParentNameInputs] = useState({});

  // Modal State
  const [selectedHomework, setSelectedHomework] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Fetch Diary Data
  const fetchDiary = (dateStr, subjectFilter = "All") => {
    setLoading(true);
    const token = localStorage.getItem("token");

    let url = `${API}/api/student/mydiary?date=${dateStr}`;
    if (subjectFilter !== "All") {
      url += `&subject=${encodeURIComponent(subjectFilter)}`;
    }

    axios
      .get(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then((res) => {
        setDiaryData(res.data || {});
      })
      .catch((err) => {
        console.error("Error loading student diary:", err);
        showToast("Failed to load diary entries.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDiary(selectedDate, selectedSubject);
  }, [selectedDate, selectedSubject]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

  // Quick Date Selectors
  const handleQuickDateChange = (type) => {
    const today = new Date();
    if (type === "today") {
      setSelectedDate(today.toISOString().split("T")[0]);
    } else if (type === "yesterday") {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      setSelectedDate(yesterday.toISOString().split("T")[0]);
    }
  };

  // Filtered Homeworks
  const filteredHomeworks = useMemo(() => {
    return (diaryData.homeworks || []).filter((hw) => {
      const matchSearch =
        searchQuery.trim() === "" ||
        (hw.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (hw.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (hw.subjectName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (hw.teacherName || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchSubject = selectedSubject === "All" || hw.subjectName === selectedSubject;
      
      let matchStatus = true;
      if (statusFilter === "Completed") {
        matchStatus = hw.status === "Completed" || hw.status === "Submitted" || hw.status === "Reviewed";
      } else if (statusFilter === "Pending") {
        matchStatus = hw.status !== "Completed" && hw.status !== "Submitted" && hw.status !== "Reviewed";
      }

      return matchSearch && matchSubject && matchStatus;
    });
  }, [diaryData.homeworks, searchQuery, selectedSubject, statusFilter]);

  // Unique subject list for filter dropdown
  const uniqueSubjects = useMemo(() => {
    const set = new Set((diaryData.homeworks || []).map((h) => h.subjectName));
    return Array.from(set);
  }, [diaryData.homeworks]);

  // Submit Parent Signature & Mark as Completed
  const handleMarkCompletedWithSignature = (hwId) => {
    const parentName = (parentNameInputs[hwId] || "").trim();
    if (!parentName) {
      alert("Please enter the Parent/Guardian name to sign the diary.");
      return;
    }

    setActionLoading(true);
    const token = localStorage.getItem("token");
    axios
      .post(
        `${API}/api/student/mydiary/${hwId}/complete`,
        { parentSignatureName: parentName, parentName: parentName },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => {
        showToast("✒️ Signed by Parent & Homework Marked Completed!");
        // Update local state
        setDiaryData((prev) => {
          const updated = prev.homeworks.map((item) =>
            item._id === hwId
              ? {
                  ...item,
                  status: "Completed",
                  parentSignatureName: parentName,
                  parentSignedAt: new Date().toISOString()
                }
              : item
          );
          const completedCount = updated.filter((i) => i.status === "Completed" || i.status === "Submitted" || i.status === "Reviewed").length;
          const pendingCount = updated.length - completedCount;
          return {
            ...prev,
            summary: { ...prev.summary, completed: completedCount, pending: pendingCount },
            homeworks: updated
          };
        });
        if (selectedHomework && selectedHomework._id === hwId) {
          setSelectedHomework((prev) => ({
            ...prev,
            status: "Completed",
            parentSignatureName: parentName,
            parentSignedAt: new Date().toISOString()
          }));
        }
      })
      .catch((err) => {
        console.error("Error signing diary:", err);
        showToast("⚠️ Could not submit signature. Try again.");
      })
      .finally(() => setActionLoading(false));
  };

  const todayIso = new Date().toISOString().split("T")[0];
  const shiftDate = (days) => {
    const d = new Date(`${selectedDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    setSelectedDate(d.toISOString().split("T")[0]);
  };
  const isDone = (hw) => hw.status === "Completed" || hw.status === "Submitted" || hw.status === "Reviewed";
  const total = diaryData.summary?.totalHomework || 0;
  const completed = diaryData.summary?.completed || 0;
  const pending = diaryData.summary?.pending || 0;
  const donePct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const classLine = [diaryData.className && `Class ${diaryData.className}`, diaryData.section && `Section ${diaryData.section}`]
    .filter(Boolean)
    .join(" · ");

  const signatureForm = (hw, compact) => (
    <div className="rounded-2xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/15 p-3.5 space-y-2.5">
      <p className="text-sm font-bold text-purple-700 dark:text-purple-300 flex items-center gap-2">
        <FaPenNib className="text-xs" /> Parent signature needed
      </p>
      {!compact && (
        <p className="text-xs text-slate-500 dark:text-slate-400">A parent or guardian types their full name to sign off this homework.</p>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          placeholder="Parent's full name"
          aria-label="Parent's full name"
          autoComplete="name"
          value={parentNameInputs[hw._id] || ""}
          onChange={(e) => setParentNameInputs({ ...parentNameInputs, [hw._id]: e.target.value })}
          className={`${INPUT} sm:flex-1`}
        />
        <button
          type="button"
          onClick={() => handleMarkCompletedWithSignature(hw._id)}
          disabled={actionLoading}
          className="h-11 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition"
        >
          {actionLoading ? <FaSpinner className="animate-spin text-xs" /> : <FaCheck className="text-xs" />} Sign
        </button>
      </div>
    </div>
  );

  const signedBox = (hw) => (
    <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 flex items-center gap-3">
      <span className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
        <FaPenNib className="text-xs" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Signed by parent</p>
        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{hw.parentSignatureName || "Parent / Guardian"}</p>
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-5xl mx-auto space-y-5 text-left pb-10">
      {toastMessage && (
        <div role="status" className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-3 rounded-2xl shadow-2xl text-sm font-bold max-w-[90vw] animate-fadeIn">
          {toastMessage}
        </div>
      )}

      <PageHeader
        icon={<FaBook />}
        title="My Diary"
        subtitle={[diaryData.schoolName, classLine].filter(Boolean).join(" · ") || "Your daily homework in one place"}
      />

      {/* Date bar */}
      <section className={`${CARD} p-3 flex items-center gap-2`}>
        <button
          type="button"
          onClick={() => shiftDate(-1)}
          aria-label="Previous day"
          className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <FaChevronLeft className="text-xs" />
        </button>
        <label className="relative flex-1 min-w-0 h-11 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-white/[0.03]">
          <span className="text-base font-black text-slate-900 dark:text-white leading-none flex items-center gap-2">
            <FaCalendarAlt className="text-xs text-purple-600 dark:text-purple-300" /> {formatDateLabel(selectedDate)}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">Tap to pick a date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Diary date"
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
        <button
          type="button"
          onClick={() => shiftDate(1)}
          aria-label="Next day"
          className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <FaChevronRight className="text-xs" />
        </button>
        {selectedDate !== todayIso && (
          <button
            type="button"
            onClick={() => handleQuickDateChange("today")}
            className="h-11 px-3.5 rounded-xl bg-purple-600 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Today
          </button>
        )}
      </section>

      {/* Summary */}
      <section className={`${CARD} p-4 sm:p-5`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-base font-black text-slate-900 dark:text-white">
              {total === 0 ? "No homework" : `${completed} of ${total} done`}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {diaryData.summary?.subjectsCount || 0} subjects · {pending} pending
            </p>
          </div>
          <span className={`text-2xl font-black ${donePct === 100 && total > 0 ? TONES.emerald.text : "text-slate-900 dark:text-white"}`}>{donePct}%</span>
        </div>
        <ProgressBar value={donePct} tone={donePct === 100 ? "emerald" : "purple"} className="mt-3" />
      </section>

      {/* Search & filters */}
      <div className="space-y-2.5">
        <div className="relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="search"
            placeholder="Search subject, topic or teacher"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${INPUT} pl-10`}
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
          <Segmented
            value={statusFilter}
            onChange={setStatusFilter}
            options={["All", "Pending", "Completed"].map((f) => ({ value: f, label: f }))}
          />
          {uniqueSubjects.length > 1 && (
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Subject"
              className={`${INPUT} sm:w-52 cursor-pointer`}
            >
              <option value="All">All subjects</option>
              {uniqueSubjects.map((subj) => (
                <option key={subj} value={subj}>{subj}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Homework list */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      ) : filteredHomeworks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredHomeworks.map((hw) => {
            const visual = getSubjectIcon(hw.subjectName);
            const done = isDone(hw);
            return (
              <article key={hw._id} className={`${CARD} p-4 sm:p-5 flex flex-col gap-3.5`}>
                <div className="flex items-start gap-3">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center text-base shrink-0 ${TONES[visual.tone].soft}`}>
                    {visual.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">{hw.subjectName}</p>
                      <Pill tone={done ? "emerald" : "amber"} className="shrink-0">
                        {done ? <FaCheckCircle /> : <FaClock />} {done ? "Done" : "Pending"}
                      </Pill>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1.5">
                      <FaUserTie className="text-[10px] shrink-0" /> {hw.teacherName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => { setSelectedHomework(hw); setShowDetailModal(true); }}
                  className="text-left rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3.5 hover:border-purple-300 dark:hover:border-purple-500/40 transition cursor-pointer"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{hw.title}</p>
                  {hw.description && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line line-clamp-3">{hw.description}</p>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-300">
                    Read more <FaChevronRight className="text-[11px]" />
                  </span>
                </button>

                {hw.types && hw.types.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {hw.types.map((typeStr, idx) => {
                      const badge = getTypeBadge(typeStr);
                      return (
                        <span key={idx} className={`text-xs font-semibold px-2.5 py-1 rounded-lg border flex items-center gap-1 ${badge.style}`}>
                          <span aria-hidden="true">{badge.icon}</span> {badge.label}
                        </span>
                      );
                    })}
                  </div>
                )}

                {done ? signedBox(hw) : signatureForm(hw, true)}

                {(hw.dueDate || hw.homeworkDate) && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FaClock className="text-[10px]" /> Due {hw.dueDate || hw.homeworkDate}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<FaBook />}
          title="No homework"
          subtitle={`Nothing assigned for ${formatDateLabel(selectedDate).toLowerCase() === "today" ? "today" : formatDateLabel(selectedDate)}${searchQuery || statusFilter !== "All" || selectedSubject !== "All" ? " with these filters" : ""}.`}
        />
      )}

      {/* Detail sheet */}
      <Sheet
        open={showDetailModal && !!selectedHomework}
        onClose={() => setShowDetailModal(false)}
        title={`${selectedHomework?.subjectName || ""} homework`}
        subtitle={selectedHomework?.teacherName}
      >
        {selectedHomework && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Topic</p>
              <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">{selectedHomework.title}</p>
            </div>
            {selectedHomework.description && (
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">Details</p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3.5">
                  {selectedHomework.description}
                </p>
              </div>
            )}
            {isDone(selectedHomework) ? signedBox(selectedHomework) : signatureForm(selectedHomework, false)}
          </div>
        )}
      </Sheet>
    </div>
  );
}
