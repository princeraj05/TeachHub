import { useEffect, useState, useMemo } from "react";
import axios from "axios";
import {
  FaBookOpen,
  FaClipboardCheck,
  FaChartPie,
  FaStar,
  FaSearch,
  FaChevronRight,
  FaGraduationCap,
  FaUser,
  FaCalculator,
  FaFlask,
  FaGlobe,
  FaTimes,
  FaCalendarAlt,
  FaRegFileAlt,
  FaBook,
  FaFilePdf,
  FaFileImage,
  FaFileAlt,
  FaExternalLinkAlt,
  FaDownload,
  FaCheck
} from "react-icons/fa";
import { downloadFileMobile } from "../../../../utils/permissionAndDownloadUtils";
import API_URL from "../../../../config/api";
import { SORA, CARD, INPUT, TONES } from "../components/studentTheme";
import { PageHeader, ProgressBar, Pill, EmptyState, Skeleton, Segmented, Sheet } from "../components/StudentUI";


const downloadFile = (fileUrl, fileName = "note") => {
  downloadFileMobile(fileUrl, fileName);
};

function StudentSubjects() {
  const API = API_URL;

  const [dbSubjects, setDbSubjects] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("All"); // "All", "Active", "Completed"

  // Student Notes Modal State
  const [notesModalSubject, setNotesModalSubject] = useState(null);
  const [studentNotes, setStudentNotes] = useState([]);
  const [loadingStudentNotes, setLoadingStudentNotes] = useState(false);

  const openStudentNotes = (sub) => {
    setNotesModalSubject(sub);
    setLoadingStudentNotes(true);
    const token = localStorage.getItem("token");
    axios.get(`${API}/api/notes/subject/${sub._id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => setStudentNotes(res.data || []))
      .catch(err => console.error("Error loading notes:", err))
      .finally(() => setLoadingStudentNotes(false));
  };

  // Student Chapters Modal State
  const [chaptersModalSubject, setChaptersModalSubject] = useState(null);
  const [studentChapters, setStudentChapters] = useState([]);
  const [loadingStudentChapters, setLoadingStudentChapters] = useState(false);

  const openStudentChapters = (sub) => {
    setChaptersModalSubject(sub);
    if (sub.chaptersList && sub.chaptersList.length > 0) {
      setStudentChapters(sub.chaptersList);
    } else {
      setLoadingStudentChapters(true);
      const token = localStorage.getItem("token");
      axios.get(`${API}/api/student/subjects`, {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          const matchingSub = (res.data || []).find(s => s._id === sub._id);
          setStudentChapters(matchingSub?.chaptersList || []);
        })
        .catch(err => console.error("Error loading chapters:", err))
        .finally(() => setLoadingStudentChapters(false));
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    
    Promise.all([
      axios.get(`${API}/api/student/subjects`, { headers: { Authorization: `Bearer ${token}` } }),
      axios.get(`${API}/api/auth/profile`, { headers: { Authorization: `Bearer ${token}` } })
    ])
      .then(([subjRes, profileRes]) => {
        setDbSubjects(subjRes.data || []);
        setProfile(profileRes.data);
      })
      .catch((err) => console.log("Error loading subjects data:", err))
      .finally(() => setLoading(false));
  }, [API]);

  // Helper: Decorate database subjects with performance data
  const decoratedSubjects = useMemo(() => {
    if (dbSubjects.length === 0) {
      return [];
    }

    return dbSubjects.map((s) => {
      const progress = typeof s.progress === "number" ? s.progress : 0;
      
      const chaptersCount = Array.isArray(s.chaptersList) 
        ? s.chaptersList.length 
        : (typeof s.chapters === "number" ? s.chapters : (Array.isArray(s.chapters) ? s.chapters.length : 0));
      const notesCount = typeof s.notesCount === "number" ? s.notesCount : 0;
      
      return {
        ...s,
        teacher: s.teacher || { name: "No Teacher Assigned" },
        progress,
        chaptersCount,
        notesCount,
        status: progress === 100 ? "Completed" : "Active"
      };
    });
  }, [dbSubjects]);

  // Helper: Resolve subject icon and colour tone
  const getSubjectVisuals = (name) => {
    const clean = (name || "").toLowerCase();
    if (clean.includes("math")) return { icon: <FaCalculator />, tone: "purple" };
    if (clean.includes("science") || clean.includes("physics") || clean.includes("chem") || clean.includes("biology")) {
      return { icon: <FaFlask />, tone: "emerald" };
    }
    if (clean.includes("social") || clean.includes("history") || clean.includes("geography") || clean.includes("civics")) {
      return { icon: <FaGlobe />, tone: "amber" };
    }
    return { icon: <FaBookOpen />, tone: "blue" };
  };

  // Filtered List based on Search & Status Pill
  const filteredSubjects = useMemo(() => {
    return decoratedSubjects.filter((s) => {
      const searchMatch = searchQuery.trim() === "" ||
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.teacher?.name && s.teacher.name.toLowerCase().includes(searchQuery.toLowerCase()));

      const filterMatch = activeFilter === "All" || s.status === activeFilter;

      return searchMatch && filterMatch;
    });
  }, [decoratedSubjects, searchQuery, activeFilter]);

  // Aggregate Metrics calculation
  const metrics = useMemo(() => {
    const total = decoratedSubjects.length;
    const active = decoratedSubjects.filter(s => s.status === "Active").length;
    
    let avgProgress = 0;
    if (total > 0) {
      const sum = decoratedSubjects.reduce((acc, curr) => acc + curr.progress, 0);
      avgProgress = Math.round(sum / total);
    }

    let performance = "Good";
    if (avgProgress >= 80) performance = "Excellent";
    else if (avgProgress >= 70) performance = "Good";
    else if (avgProgress >= 50) performance = "Average";
    else performance = "Need Work";

    return { total, active, avgProgress, performance };
  }, [decoratedSubjects]);

  if (loading) {
    return (
      <div style={{ fontFamily: SORA }} className="w-full max-w-4xl mx-auto space-y-4 pb-10">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    );
  }

  const chapterStatusTone = (status) => (status === "Completed" ? "emerald" : status === "In Progress" ? "amber" : "slate");

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-4xl mx-auto space-y-5 text-left pb-10">
      <PageHeader icon={<FaBook />} title="My Subjects" subtitle="Chapters, notes and progress for each subject" />

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: "Subjects", value: metrics.total, tone: "purple", icon: <FaBookOpen /> },
          { label: "Active", value: metrics.active, tone: "emerald", icon: <FaClipboardCheck /> },
          { label: "Progress", value: `${metrics.avgProgress}%`, tone: "blue", icon: <FaChartPie /> }
        ].map((m) => (
          <div key={m.label} className={`${CARD} p-3.5 sm:p-4`}>
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm ${TONES[m.tone].soft}`}>{m.icon}</span>
            <p className="mt-2.5 text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-none">{m.value}</p>
            <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="search"
            placeholder="Search subject or teacher"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${INPUT} pl-10 pr-10`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center cursor-pointer"
            >
              <FaTimes className="text-xs" />
            </button>
          )}
        </div>
        <Segmented
          value={activeFilter}
          onChange={setActiveFilter}
          options={["All", "Active", "Completed"].map((f) => ({ value: f, label: f }))}
        />
      </div>

      {/* Subject cards */}
      {filteredSubjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredSubjects.map((sub) => {
            const visuals = getSubjectVisuals(sub.name);
            const tone = TONES[visuals.tone];
            const chapters = sub.chaptersCount || sub.chaptersList?.length || 0;
            return (
              <article key={sub._id} className={`${CARD} p-4 sm:p-5`}>
                <div className="flex items-start gap-3">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center text-base shrink-0 ${tone.soft}`}>
                    {visuals.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-base font-bold text-slate-900 dark:text-white truncate">{sub.name}</p>
                      <Pill tone={sub.status === "Completed" ? "emerald" : "purple"}>{sub.status}</Pill>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                      <FaUser className="text-[10px] shrink-0" /> {sub.teacher?.name || "No teacher assigned"}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Syllabus progress</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{sub.progress}%</span>
                  </div>
                  <ProgressBar value={sub.progress} tone={visuals.tone} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openStudentChapters(sub)}
                    className="h-11 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-500/40 text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <FaBook className={`text-xs ${tone.text}`} /> {chapters} {chapters === 1 ? "chapter" : "chapters"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openStudentNotes(sub)}
                    className="h-11 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 hover:border-purple-300 dark:hover:border-purple-500/40 text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <FaRegFileAlt className={`text-xs ${tone.text}`} /> {sub.notesCount} {sub.notesCount === 1 ? "note" : "notes"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<FaBookOpen />}
          title={decoratedSubjects.length === 0 ? "No subjects yet" : "No subjects match"}
          subtitle={
            decoratedSubjects.length === 0
              ? "Subjects will appear here once your school assigns them to your class."
              : "Try a different search or filter."
          }
          action={
            decoratedSubjects.length > 0 && (
              <button
                type="button"
                onClick={() => { setSearchQuery(""); setActiveFilter("All"); }}
                className="h-11 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-purple-600/25 cursor-pointer"
              >
                Clear filters
              </button>
            )
          }
        />
      )}

      {/* Notes sheet */}
      <Sheet
        open={!!notesModalSubject}
        onClose={() => setNotesModalSubject(null)}
        title={`${notesModalSubject?.name || ""} notes`}
        subtitle="Uploaded by your teacher"
      >
        {loadingStudentNotes ? (
          <div className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : studentNotes.length === 0 ? (
          <div className="py-10 text-center">
            <FaBookOpen className="text-3xl text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">No notes yet</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Your teacher will upload PDFs and photos here.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {studentNotes.map((note) => {
              const kind = note.fileType === "pdf" ? { icon: <FaFilePdf />, tone: "rose" } : note.fileType === "image" ? { icon: <FaFileImage />, tone: "emerald" } : { icon: <FaFileAlt />, tone: "blue" };
              return (
                <div key={note._id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[kind.tone].soft}`}>{kind.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{note.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {[note.className, note.section && `Section ${note.section}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {note.fileUrl && (
                      <button
                        type="button"
                        onClick={() => downloadFile(note.fileUrl, note.fileName || note.title)}
                        aria-label={`Download ${note.title}`}
                        className="h-10 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                      >
                        <FaDownload className="text-[10px]" /> Save
                      </button>
                    )}
                  </div>
                  {note.description && (
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{note.description}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Sheet>

      {/* Chapters sheet */}
      <Sheet
        open={!!chaptersModalSubject}
        onClose={() => setChaptersModalSubject(null)}
        title={`${chaptersModalSubject?.name || ""} syllabus`}
        subtitle={`${studentChapters.length} ${studentChapters.length === 1 ? "chapter" : "chapters"}`}
      >
        {loadingStudentChapters ? (
          <div className="space-y-2">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : studentChapters.length === 0 ? (
          <div className="py-10 text-center">
            <FaBook className="text-3xl text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">No chapters added yet</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Your teacher will add the syllabus here.</p>
          </div>
        ) : (
          <ol className="space-y-2">
            {studentChapters.map((ch, idx) => {
              const chNo = ch.chapterNo || idx + 1;
              const title = ch.title || ch.name || `Chapter ${chNo}`;
              const status = ch.status || "Not Started";
              const done = status === "Completed";
              return (
                <li key={ch._id || idx} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5">
                  <div className="flex items-start gap-3">
                    <span className={`w-9 h-9 rounded-xl text-sm font-black flex items-center justify-center shrink-0 ${done ? "bg-emerald-500 text-white" : "bg-purple-500/10 text-purple-600 dark:text-purple-300"}`}>
                      {done ? <FaCheck className="text-xs" /> : chNo}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
                        <Pill tone={chapterStatusTone(status)} className="shrink-0">{status}</Pill>
                      </div>
                      {ch.description && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{ch.description}</p>
                      )}
                      {ch.topics && ch.topics.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {ch.topics.map((tp, tIdx) => (
                            <span
                              key={tIdx}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                                tp.completed
                                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : "bg-white dark:bg-white/5 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
                              }`}
                            >
                              {tp.completed ? "✓ " : ""}{tp.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Sheet>
    </div>
  );
}

export default StudentSubjects;
