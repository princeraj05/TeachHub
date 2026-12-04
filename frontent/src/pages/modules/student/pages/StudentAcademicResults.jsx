import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FaGraduationCap,
  FaCalendarAlt,
  FaAward,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaSpinner,
  FaBookOpen,
  FaChevronRight,
  FaHourglassHalf
} from "react-icons/fa";
import API_URL from "../../../../config/api";
import { SORA, CARD, INPUT, TONES } from "../components/studentTheme";
import { PageHeader, ProgressRing, Pill, EmptyState, Skeleton, Segmented } from "../components/StudentUI";

const TERM_LABELS = {
  THREE_MONTH: "3-Month",
  SIX_MONTH: "6-Month",
  NINE_MONTH: "9-Month",
  FINAL_YEAR: "Final Year"
};
const termLabel = (t) => TERM_LABELS[t] || t || "Exam";

function StudentAcademicResults() {
  const navigate = useNavigate();
  const API = API_URL;
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState("ALL");

  const fetchStudentResults = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API}/api/student/results`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setResults(data);
    } catch (err) {
      console.error("Error fetching student academic results:", err);
      setError(err.response?.data?.message || "Failed to load academic results. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentResults();
  }, []);

  // Filter options
  const availableYears = Array.from(new Set(results.map(r => r.academicYear))).filter(Boolean);

  const filteredResults = results.filter(r => {
    const matchesTerm = selectedTerm === "ALL" || r.examTerm === selectedTerm;
    const matchesYear = selectedYear === "ALL" || r.academicYear === selectedYear;
    return matchesTerm && matchesYear;
  });

  const termOptions = ["ALL", "THREE_MONTH", "SIX_MONTH", "NINE_MONTH", "FINAL_YEAR"].map((t) => ({
    value: t,
    label: t === "ALL" ? "All terms" : termLabel(t)
  }));

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-5xl mx-auto space-y-5 text-left pb-10">
      <PageHeader icon={<FaGraduationCap />} title="Results" subtitle="Your published report cards" />

      {/* Filters */}
      {results.length > 0 && (
        <div className="space-y-3">
          <Segmented options={termOptions} value={selectedTerm} onChange={setSelectedTerm} />
          {availableYears.length > 1 && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              aria-label="Academic year"
              className={`${INPUT} sm:w-60 cursor-pointer`}
            >
              <option value="ALL">All academic years</option>
              {availableYears.map(yr => (
                <option key={yr} value={yr}>{yr}</option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <EmptyState
          icon={<FaExclamationTriangle className="text-rose-500" />}
          title="Couldn't load results"
          subtitle={error}
          action={
            <button
              type="button"
              onClick={fetchStudentResults}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-purple-600/25 cursor-pointer"
            >
              Try again
            </button>
          }
        />
      )}

      {/* Empty */}
      {!loading && !error && filteredResults.length === 0 && (
        <EmptyState
          icon={<FaBookOpen />}
          title={results.length === 0 ? "No results yet" : "Nothing matches this filter"}
          subtitle={
            results.length === 0
              ? "Your school hasn't published any exam results for your class yet."
              : "Try a different term or academic year."
          }
        />
      )}

      {/* Result cards */}
      {!loading && !error && filteredResults.length > 0 && (
        <div className="space-y-4">
          {filteredResults.map((result) => {
            const key = result.resultId || `${result.academicYear}-${result.examTerm}`;

            if (result.status === "PENDING") {
              return (
                <div key={key} className={`${CARD} p-5 flex items-center gap-4`}>
                  <span className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg shrink-0 ${TONES.amber.soft}`}>
                    <FaHourglassHalf />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-bold text-slate-900 dark:text-white">{termLabel(result.examTerm)} exam</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {result.academicYear} · Class {result.className}{result.section ? `-${result.section}` : ""}
                    </p>
                  </div>
                  <Pill tone="amber">Under review</Pill>
                </div>
              );
            }

            const isPass = (result.overallResult || "PASS").toUpperCase() === "PASS";
            const pct = typeof result.percentage === "number" ? result.percentage : parseFloat(result.percentage) || 0;
            const subjectCount = Array.isArray(result.subjects) ? result.subjects.length : 0;

            return (
              <article key={key} className={`${CARD} overflow-hidden`}>
                <div className="p-5 flex items-start gap-4">
                  <ProgressRing value={pct} tone={isPass ? (pct >= 75 ? "emerald" : "amber") : "rose"} size={84} stroke={8} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Pill tone={isPass ? "emerald" : "rose"}>
                        {isPass ? <FaCheckCircle /> : <FaTimesCircle />} {isPass ? "Pass" : "Fail"}
                      </Pill>
                      <Pill tone="purple">Grade {result.overallGrade || "N/A"}</Pill>
                    </div>
                    <p className="mt-2 text-lg font-black tracking-tight text-slate-900 dark:text-white">
                      {termLabel(result.examTerm)} exam
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {result.academicYear} · Class {result.className}{result.section ? `-${result.section}` : ""}
                    </p>
                  </div>
                </div>

                <div className="px-5 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Marks</p>
                    <p className="mt-1 text-lg font-black text-slate-900 dark:text-white leading-none">
                      {result.totalMarksObtained}
                      <span className="text-sm font-bold text-slate-400"> / {result.totalMaxMarks}</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Subjects</p>
                    <p className="mt-1 text-lg font-black text-slate-900 dark:text-white leading-none">{subjectCount}</p>
                  </div>
                </div>

                {result.teacherRemarks && (
                  <p className="mx-5 mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed rounded-2xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/10 p-3">
                    <span className="font-bold text-slate-800 dark:text-white">Remarks: </span>
                    {result.teacherRemarks}
                  </p>
                )}

                <div className="p-5 pt-4 flex items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    {result.publishedAt && (
                      <>
                        <FaCalendarAlt />
                        {new Date(result.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate(`/student/results/${result.resultId}`)}
                    className="h-11 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 flex items-center gap-2 cursor-pointer shrink-0 active:scale-[0.98] transition"
                  >
                    View marks <FaChevronRight className="text-xs" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default StudentAcademicResults;
