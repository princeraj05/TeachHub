import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { FaCreditCard, FaHistory, FaCheckCircle, FaWallet, FaReceipt, FaSyncAlt, FaEye, FaDownload } from "react-icons/fa";
import { startBackendPayment } from "../../../../utils/razorpayCheckout";
import socket from "../../../../socket";
import API_URL from "../../../../config/api";
import { SORA, CARD, TONES } from "../components/studentTheme";
import { PageHeader, SectionTitle, StatTile, Pill, EmptyState, Skeleton } from "../components/StudentUI";

const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format((value || 0) / 100);

export default function StudentPayments() {
  const api = API_URL;
  const token = localStorage.getItem("token");
  const [payments, setPayments] = useState([]);
  const [plan, setPlan] = useState(null);
  const [summary, setSummary] = useState(null);
  const [options, setOptions] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const headers = { Authorization: `Bearer ${token}` };

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${api}/api/student-payments/dashboard`, { headers });
      setPayments(res.data.payments || []);
      setPlan(res.data.plan || null);
      setOptions(res.data.options || null);
      setSummary(res.data.summary || null);
    } catch {
      try {
        const [history, fee, modes, paymentSummary] = await Promise.all([
          axios.get(`${api}/api/payments`, { headers }),
          axios.get(`${api}/api/student-payments/fee-plan`, { headers }),
          axios.get(`${api}/api/payment-options`, { headers }),
          axios.get(`${api}/api/student-payments/summary`, { headers })
        ]);
        setPayments(history.data || []);
        setPlan(fee.data || null);
        setOptions(modes.data || null);
        setSummary(paymentSummary.data || null);
      } catch {
        setMessage("Payment information is currently unavailable.");
      }
    } finally {
      setLoading(false);
    }
  }, [api, token]);

  useEffect(() => {
    load();

    try {
      socket.connect();
    } catch (err) {
      console.error("Socket connect error:", err);
    }

    const handleRealtimeUpdate = () => {
      load();
    };

    socket.on("feePlan:updated", handleRealtimeUpdate);
    socket.on("paymentSettings:updated", handleRealtimeUpdate);
    socket.on("payment:updated", handleRealtimeUpdate);
    socket.on("payment:created", handleRealtimeUpdate);

    // 15-second background polling fallback to guarantee real-time updates even if WebSockets are blocked
    const intervalId = setInterval(load, 15000);

    const handleFocus = () => load();
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      socket.off("feePlan:updated", handleRealtimeUpdate);
      socket.off("paymentSettings:updated", handleRealtimeUpdate);
      socket.off("payment:updated", handleRealtimeUpdate);
      socket.off("payment:created", handleRealtimeUpdate);
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [load]);

  const payOnline = async () => {
    setBusy(true);
    setMessage("");
    try {
      const result = await startBackendPayment({
        apiBase: api,
        token,
        createOrderEndpoint: "/api/student-payments/create-order",
        customer: { name: localStorage.getItem("name") }
      });
      setMessage(result.status === "Successful" ? "Payment verified successfully." : "Payment is being verified.");
      await load();
    } catch (e) {
      try {
        await axios.post(`${api}/api/student-payments/cancel-processing`, {}, { headers });
      } catch (err) {
        console.error("Failed to cancel processing payment:", err.message);
      }
      setMessage(e.response?.data?.message || e.message || "Payment could not be completed.");
      await load();
    } finally {
      setBusy(false);
    }
  };

  const getReceipt = async (id, download = false) => {
    try {
      const response = await axios.get(`${api}/api/payments/${id}/receipt?download=1`, {
        headers,
        responseType: "blob"
      });
      const url = URL.createObjectURL(response.data);
      if (!download) {
        window.open(url, "_blank");
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = `receipt-${id}.html`;
        link.click();
      }
    } catch {
      setMessage("Receipt is not available.");
    }
  };

  const successfulPayments = payments.filter(p => p.status === "Successful");
  const totalPaid = summary?.totalPaid ?? successfulPayments.reduce((sum, p) => sum + p.amount, 0);
  const lastPayment = summary?.lastPayment || successfulPayments[0] || null;
  const isPlanConfigured = Boolean(plan && plan.active);

  const verifyPayment = async (p) => {
    setMessage("Checking payment status with Razorpay...");
    try {
      const { data } = await axios.post(`${api}/api/payments/${p._id}/verify-status`, {}, { headers });
      if (data.status === "Successful") {
        setMessage("Payment verified successfully.");
      } else {
        setMessage(data.message || "Payment is still processing or failed.");
      }
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || "Failed to verify payment status.");
    }
  };

  if (loading) {
    return (
      <div style={{ fontFamily: SORA }} className="max-w-4xl mx-auto space-y-4 pb-10">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-52" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
        <Skeleton className="h-60" />
      </div>
    );
  }

  const paymentStatus = !isPlanConfigured ? "Not configured" : summary?.paymentStatus || "Pending";
  const isPaid = summary?.remainingDays > 0 || summary?.paymentStatus === "Successful";
  const statusTone = (s) => (s === "Successful" ? "emerald" : s === "PendingVerification" || s === "Processing" || s === "Pending" ? "amber" : s === "Failed" ? "rose" : "slate");
  const statusText = (s) => (s === "PendingVerification" ? "Verifying" : s);

  return (
    <div style={{ fontFamily: SORA }} className="max-w-4xl mx-auto space-y-5 pb-10 text-left">
      <PageHeader icon={<FaCreditCard />} title="School Fee" subtitle="Pay fees and download receipts" />

      {message && (
        <div role="status" className="rounded-2xl border border-indigo-200 dark:border-indigo-500/25 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-3 text-sm font-semibold text-indigo-800 dark:text-indigo-200 flex items-start justify-between gap-3">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage("")} aria-label="Dismiss" className="text-indigo-400 hover:text-indigo-700 dark:hover:text-white cursor-pointer">
            ×
          </button>
        </div>
      )}

      {/* Fee card */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-600 via-indigo-600 to-sky-500 p-5 sm:p-6 text-white shadow-lg shadow-purple-600/20">
        <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold text-white/80 flex items-center gap-2"><FaCreditCard /> Monthly school fee</p>
            <p className="mt-2 text-4xl font-black tracking-tight">{isPlanConfigured ? money(plan.monthlyFee) : "—"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">
                {isPaid ? "Paid for this month" : statusText(paymentStatus)}
              </span>
              {summary?.remainingDays > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-xs font-bold">{summary.remainingDays} days left</span>
              )}
            </div>
          </div>

          <div className="sm:w-60">
            {!isPlanConfigured ? (
              <p className="rounded-2xl bg-white/15 border border-white/20 p-3 text-sm font-semibold">Your school hasn't set up fees yet.</p>
            ) : summary?.paymentStatus === "PendingVerification" ? (
              <p className="rounded-2xl bg-white/15 border border-white/20 p-3 text-sm font-semibold">This month's payment is being verified.</p>
            ) : isPaid ? (
              <p className="rounded-2xl bg-white/15 border border-white/20 p-3 text-sm font-semibold flex items-center gap-2">
                <FaCheckCircle /> This month is paid.
              </p>
            ) : options?.available === false ? (
              <p className="rounded-2xl bg-white/15 border border-white/20 p-3 text-sm font-semibold">Payment is unavailable right now. Please contact your school.</p>
            ) : (
              <div className="space-y-2">
                {options?.onlineEnabled && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={payOnline}
                    className="keep-white w-full h-12 rounded-2xl bg-white text-purple-700 text-sm font-black shadow-lg disabled:opacity-60 cursor-pointer active:scale-[0.98] transition"
                  >
                    {busy ? "Please wait…" : `Pay ${money(plan.monthlyFee)} online`}
                  </button>
                )}
                {options?.offlineEnabled && (
                  <p className="rounded-2xl bg-white/15 border border-white/20 p-3 text-xs font-semibold leading-relaxed">
                    To pay offline, meet your principal at school.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon={<FaWallet />} label="Total paid" value={money(totalPaid)} tone="emerald" />
        <StatTile
          icon={<FaHistory />}
          label="Last payment"
          value={lastPayment ? money(lastPayment.amount) : "—"}
          hint={lastPayment ? new Date(lastPayment.paidAt || lastPayment.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : undefined}
          tone="purple"
        />
      </div>

      {/* History */}
      <SectionTitle action={<Pill tone="purple">{payments.length}</Pill>}>Payment history</SectionTitle>
      {payments.length === 0 ? (
        <EmptyState icon={<FaReceipt />} title="No payments yet" subtitle="Your payments and receipts will appear here." />
      ) : (
        <div className={`${CARD} overflow-hidden divide-y divide-slate-100 dark:divide-white/5`}>
          {payments.map((p) => (
            <div key={p._id} className="p-4">
              <div className="flex items-start gap-3">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONES[statusTone(p.status)].soft}`}>
                  <FaReceipt />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-base font-black text-slate-900 dark:text-white">{money(p.amount)}</p>
                    <Pill tone={statusTone(p.status)} className="shrink-0">{statusText(p.status)}</Pill>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize">
                    {(p.purpose || "").replaceAll("_", " ").toLowerCase()} · {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    {p.receiptNumber ? ` · #${p.receiptNumber}` : ""}
                  </p>
                  {(p.receiptNumber || (["Pending", "Processing"].includes(p.status) && p.gateway === "razorpay")) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Pending", "Processing"].includes(p.status) && p.gateway === "razorpay" && (
                        <button type="button" onClick={() => verifyPayment(p)} className={SMALL_BTN}>
                          <FaSyncAlt className="text-[10px]" /> Check status
                        </button>
                      )}
                      {p.receiptNumber && (
                        <>
                          <button type="button" onClick={() => getReceipt(p._id, false)} className={SMALL_BTN}>
                            <FaEye className="text-[10px]" /> View receipt
                          </button>
                          <button type="button" onClick={() => getReceipt(p._id, true)} className={SMALL_BTN}>
                            <FaDownload className="text-[10px]" /> Download
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 px-1 leading-relaxed">
        One verified payment is allowed per billing month. Amounts and payment status are verified by the school.
      </p>
    </div>
  );
}

const SMALL_BTN =
  "h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:bg-slate-50 dark:hover:bg-white/[0.07] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer transition";
