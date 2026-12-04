import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FaGraduationCap,
  FaArrowLeft,
  FaCalendarAlt,
  FaAward,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaSpinner,
  FaBookOpen
} from "react-icons/fa";
import API_URL from "../../../../config/api";
import { SORA, CARD, TONES } from "../components/studentTheme";
import { SectionTitle, ProgressRing, ProgressBar, Pill, EmptyState, Skeleton } from "../components/StudentUI";

const TERM_LABELS = {
  THREE_MONTH: "3-Month",
  SIX_MONTH: "6-Month",
  NINE_MONTH: "9-Month",
  FINAL_YEAR: "Final Year"
};
const termLabel = (t) => TERM_LABELS[t] || t || "Exam";

const formatSubjectDisplayName = (name) => {
  if (!name) return "";
  const clean = name.trim();
  if (clean.toLowerCase() === "bioloagy" || clean.toLowerCase() === "biolagy" || clean.toLowerCase() === "biolgy") {
    return "Biology";
  }
  return name;
};

function ResultMarks() {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const API = API_URL;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  useEffect(() => {
    const fetchResultDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API}/api/student/results`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = Array.isArray(res.data) ? res.data : [];
        const match = data.find(
          (r) => String(r.resultId) === String(resultId) || String(r._id) === String(resultId)
        );
        if (match) {
          setResult(match);
        } else {
          setError("The requested academic result could not be found or is not published.");
        }
      } catch (err) {
        console.error("Error fetching result marks detail:", err);
        setError(err.response?.data?.message || "Failed to load marks details. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (resultId) {
      fetchResultDetail();
    }
  }, [API, resultId]);

  const isPass = result && (result.overallResult || "PASS").toUpperCase() === "PASS";
  const pct = result ? (typeof result.percentage === "number" ? result.percentage : parseFloat(result.percentage) || 0) : 0;
  const subjects = result && Array.isArray(result.subjects) ? result.subjects : [];

  return (
    <div style={{ fontFamily: SORA }} className="w-full max-w-4xl mx-auto space-y-5 text-left pb-10">
      <button
        type="button"
        onClick={() => navigate("/student/results")}
        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white dark:bg-[#0B132A] border border-slate-200/70 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-sm font-bold shadow-sm transition cursor-pointer"
      >
        <FaArrowLeft className="text-xs text-purple-600 dark:text-purple-300" /> All results
      </button>

      {loading && (
        <div className="space-y-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      )}

      {!loading && (error || !result) && (
        <EmptyState
          icon={<FaExclamationTriangle className="text-amber-500" />}
          title="Result not available"
          subtitle={error || "This result may have been unpublished or removed by your school."}
          action={
            <button
              type="button"
              onClick={() => navigate("/student/results")}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-bold shadow-lg shadow-purple-600/25 cursor-pointer"
            >
              Back to results
            </button>
          }
        />
      )}

      {!loading && result && (
        <>
          {/* Summary */}
          <section className={`${CARD} p-5 sm:p-6`}>
            <p className="text-xs font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-300">Mark sheet</p>
            <h1 className="mt-1 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              {termLabel(result.examTerm)} exam
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {result.academicYear} · Class {result.className}{result.section ? `-${result.section}` : ""}
              {result.publishedAt && (
                <> · Published {new Date(result.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</>
              )}
            </p>

            <div className="mt-5 flex items-center gap-5">
              <ProgressRing value={pct} tone={isPass ? (pct >= 75 ? "emerald" : "amber") : "rose"} size={104} stroke={9} label="score" />
              <div className="grid grid-cols-2 gap-2.5 flex-1 min-w-0">
                <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Result</p>
                  <p className={`mt-1 text-lg font-black leading-none flex items-center gap-1.5 ${isPass ? TONES.emerald.text : TONES.rose.text}`}>
                    {isPass ? <FaCheckCircle className="text-sm" /> : <FaTimesCircle className="text-sm" />}
                    {isPass ? "Pass" : "Fail"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Grade</p>
                  <p className="mt-1 text-lg font-black leading-none text-purple-600 dark:text-purple-300">{result.overallGrade || "N/A"}</p>
                </div>
                <div className="col-span-2 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 p-3">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total marks</p>
                  <p className="mt-1 text-lg font-black leading-none text-slate-900 dark:text-white">
                    {result.totalMarksObtained}
                    <span className="text-sm font-bold text-slate-400"> / {result.totalMaxMarks}</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          {result.teacherRemarks && (
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/20 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">Teacher's remarks</p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{result.teacherRemarks}</p>
            </div>
          )}

          <SectionTitle action={<Pill tone="purple">{subjects.length} subjects</Pill>}>Subject-wise marks</SectionTitle>

          {subjects.length === 0 ? (
            <EmptyState icon={<FaBookOpen />} title="No subject details" subtitle="Subject marks for this result are not available." />
          ) : (
            <div className="space-y-2.5">
              {subjects.map((sub, sIdx) => {
                const absent = sub.isAbsent;
                const max = Number(sub.maxMarks) || 0;
                const got = absent ? 0 : Number(sub.marksObtained) || 0;
                const subPct = max > 0 ? (got / max) * 100 : 0;
                const tone = absent ? "rose" : subPct >= 75 ? "emerald" : subPct >= 33 ? "amber" : "rose";
                return (
                  <div key={sub.subjectId || sIdx} className={`${CARD} p-4`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-bold text-slate-900 dark:text-white truncate">
                          {formatSubjectDisplayName(sub.subjectName)}
                        </p>
                        {sub.remarks && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{sub.remarks}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {absent ? (
                          <Pill tone="rose">Absent</Pill>
                        ) : (
                          <span className="text-base font-black text-slate-900 dark:text-white">
                            {sub.marksObtained}<span className="text-sm font-bold text-slate-400">/{sub.maxMarks}</span>
                          </span>
                        )}
                        <span className={`min-w-[2.5rem] h-8 px-2 rounded-lg text-sm font-black flex items-center justify-center ${TONES[absent ? "rose" : "purple"].soft}`}>
                          {absent ? "AB" : sub.grade || "—"}
                        </span>
                      </div>
                    </div>
                    <ProgressBar value={subPct} tone={tone} className="mt-3" />
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ResultMarks;
