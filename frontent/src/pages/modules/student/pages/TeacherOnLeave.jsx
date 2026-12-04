import { useEffect, useState } from "react";
import axios from "axios";
import { FaUserTimes, FaCalendarAlt, FaBookOpen, FaCheckCircle } from "react-icons/fa";
import API_URL from "../../../../config/api";
import { SORA, CARD } from "../components/studentTheme";
import { PageHeader, SectionTitle, Pill, EmptyState, Skeleton } from "../components/StudentUI";


export default function TeacherOnLeave() {
  const API = API_URL;
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    axios
      .get(`${API}/api/teacher-leaves/active/list`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.message || "Could not load leave information"))
      .finally(() => setLoading(false));
  }, [API]);

  const fmt = (d) =>
    d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—";

  return (
    <div style={{ fontFamily: SORA }} className="max-w-4xl mx-auto space-y-5 pb-10 text-left">
      <PageHeader icon={<FaUserTimes />} title="Teacher On Leave" subtitle="Teachers who are away right now" />

      {error && (
        <div role="alert" className="rounded-2xl bg-rose-500/10 border border-rose-500/20 p-4 text-sm font-semibold text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : data.length === 0 ? (
        !error && (
          <EmptyState
            icon={<FaCheckCircle className="text-emerald-500" />}
            title="All teachers are present"
            subtitle="No teacher is on approved leave. Classes will run as scheduled."
          />
        )
      ) : (
        <>
          <SectionTitle action={<Pill tone="amber">{data.length} on leave</Pill>}>Currently away</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.map((x) => {
              const teacherName = x.teacher?.name || x.name || "Teacher";
              const initials = teacherName.split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
              return (
                <article key={x._id} className={`${CARD} p-4`}>
                  <div className="flex items-start gap-3">
                    <span className="w-11 h-11 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-black text-sm flex items-center justify-center shrink-0">
                      {initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-base font-bold text-slate-900 dark:text-white truncate">{teacherName}</p>
                        <Pill tone="amber" className="shrink-0">{x.status || "Approved"}</Pill>
                      </div>
                      {(x.subject || x.leaveType) && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <FaBookOpen className="text-[10px]" /> {x.subject || x.leaveType}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-100 dark:border-white/5 px-3 py-2.5 text-sm">
                    <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                      <FaCalendarAlt className="text-xs text-slate-400" />
                      {fmt(x.startDate || x.from)} – {fmt(x.endDate || x.to)}
                    </span>
                    {x.duration && (
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {typeof x.duration === "number" ? `${x.duration} day${x.duration === 1 ? "" : "s"}` : x.duration}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
