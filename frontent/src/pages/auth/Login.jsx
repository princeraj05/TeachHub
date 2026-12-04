import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { 
  FaEnvelope, 
  FaLock, 
  FaGraduationCap, 
  FaCheckCircle, 
  FaSun, 
  FaMoon,
  FaArrowRight,
  FaSchool,
  FaChalkboardTeacher,
  FaUserGraduate
} from "react-icons/fa";
import { auth, googleProvider } from "../../config/firebase";
import { signInWithPopup, signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import { Capacitor } from "@capacitor/core";
import { GoogleAuth } from "@codetrix-studio/capacitor-google-auth";
import { useTheme } from "../../context/ThemeContext";
import { usePlatform } from "../../context/PlatformContext";
import API_URL from "../../config/api";
import { initFCM } from "../../utils/fcm";

const SORA = "'Sora', sans-serif";

const DEFAULT_SCHOOL_BANNERS = [
  {
    name: "BAPU JI SMARK SCHOOL",
    motto: "Learn • Grow • Succeed",
    coverImage: "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=1000&auto=format&fit=crop",
    photo: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?q=80&w=300&auto=format&fit=crop"
  }
];

function Login({ scope }) {
  const navigate = useNavigate();
  const API = API_URL;
  const { platformName, logoUrl, platformConfig } = usePlatform();

  useEffect(() => {
    if (scope) {
      localStorage.setItem("loginSource", scope);
    }
  }, [scope]);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [devOtpMessage, setDevOtpMessage] = useState("");
  const { theme, toggleTheme } = useTheme();
  const [cooldown, setCooldown] = useState(0);

  // Live stats & school banners state with instant real fallbacks
  const [liveStats, setLiveStats] = useState(() => {
    try {
      const cached = localStorage.getItem("teachhub_platform_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.stats) return parsed.stats;
      }
    } catch (e) {}
    return platformConfig?.stats || { schools: 3, students: 0, teachers: 0, admins: 1 };
  });

  const [publicSchools, setPublicSchools] = useState(() => {
    try {
      const cached = localStorage.getItem("teachhub_platform_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.publicSchools && Array.isArray(parsed.publicSchools) && parsed.publicSchools.length > 0) {
          return parsed.publicSchools;
        }
      }
    } catch (e) {}
    return (platformConfig?.publicSchools && Array.isArray(platformConfig.publicSchools) && platformConfig.publicSchools.length > 0)
      ? platformConfig.publicSchools
      : DEFAULT_SCHOOL_BANNERS;
  });
  const [currentBannerIdx, setCurrentBannerIdx] = useState(0);

  useEffect(() => {
    if (platformConfig) {
      if (platformConfig.stats) {
        setLiveStats(platformConfig.stats);
      }
      if (platformConfig.publicSchools && Array.isArray(platformConfig.publicSchools) && platformConfig.publicSchools.length > 0) {
        setPublicSchools(platformConfig.publicSchools);
      }
    }
  }, [platformConfig]);

  useEffect(() => {
    const fetchAboutInfo = async () => {
      try {
        const res = await axios.get(`${API}/api/about-app`, { timeout: 30000 });
        if (res.data) {
          if (res.data.stats) {
            setLiveStats(res.data.stats);
          }
          if (res.data.publicSchools && Array.isArray(res.data.publicSchools) && res.data.publicSchools.length > 0) {
            setPublicSchools(res.data.publicSchools);
          }
          try {
            localStorage.setItem("teachhub_platform_config", JSON.stringify(res.data));
          } catch (e) {}
        }
      } catch (err) {
        console.error("Failed to load about info:", err);
      }
    };
    fetchAboutInfo();
  }, [API]);

  const getMediaUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("data:") || url.startsWith("blob:")) return url;
    const base = API || API_URL;
    const cleanBase = base.replace(/\/+$/, "");

    if (url.includes("/uploads/")) {
      const path = url.substring(url.indexOf("/uploads/"));
      return `${cleanBase}${path}`;
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    if (url.startsWith("/")) {
      return `${cleanBase}${url}`;
    }
    return `${cleanBase}/${url}`;
  };

  // Filter out any dummy/demo or generic 'my school' placeholder records
  const validPublicSchools = useMemo(() => {
    return publicSchools.filter(s => s && s.name && !s.name.toLowerCase().includes("demo school") && s.name.trim().toLowerCase() !== "my school");
  }, [publicSchools]);

  // Combine uploaded school banners with default banners fallback
  const bannersList = useMemo(() => {
    const uploaded = validPublicSchools.filter(s => s && ((s.coverImage && s.coverImage.trim() !== "") || (s.photo && s.photo.trim() !== "")));
    if (uploaded.length > 0) {
      return uploaded.map((s, idx) => ({
        name: s.name || `School ${idx + 1}`,
        motto: s.motto || "Learn • Grow • Succeed",
        photo: s.photo || "",
        coverImage: (s.coverImage && s.coverImage.trim() !== "")
          ? s.coverImage
          : DEFAULT_SCHOOL_BANNERS[idx % DEFAULT_SCHOOL_BANNERS.length].coverImage,
        coverPosition: s.coverPosition !== undefined ? s.coverPosition : 50
      }));
    }
    if (validPublicSchools.length > 0) {
      return validPublicSchools.map((s, idx) => ({
        name: s.name || `School ${idx + 1}`,
        motto: s.motto || "Learn • Grow • Succeed",
        photo: s.photo || "",
        coverImage: DEFAULT_SCHOOL_BANNERS[idx % DEFAULT_SCHOOL_BANNERS.length].coverImage,
        coverPosition: 50
      }));
    }
    return DEFAULT_SCHOOL_BANNERS;
  }, [validPublicSchools]);

  // 5-second auto-slide banner carousel
  useEffect(() => {
    if (bannersList.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBannerIdx((prev) => (prev + 1) % bannersList.length);
    }, 5000); // 5 sec per banner
    return () => clearInterval(interval);
  }, [bannersList.length]);

  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      try {
        GoogleAuth.initialize();
      } catch (err) {
        console.warn("GoogleAuth initialize warning:", err);
      }
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (token && role) {
      if (role === "superadmin") navigate("/superadmin/dashboard", { replace: true });
      else if (role === "admin") navigate("/admin/dashboard", { replace: true });
      else if (role === "teacher") navigate("/teacher/dashboard", { replace: true });
      else if (role === "student") navigate("/student/dashboard", { replace: true });
      else navigate("/pending", { replace: true });
    }
  }, [navigate]);

  const saveAuthAndNavigate = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("userId", data.user._id);
    localStorage.setItem("role", data.user.role);
    localStorage.setItem("schoolName", data.user.schoolName || "");
    localStorage.setItem("name", data.user.name);
    localStorage.setItem("avatar", data.user.avatar || "");

    initFCM(navigate);

    const role = data.user.role;

    if (role === "superadmin") {
      navigate("/superadmin/dashboard");
    } else if (role === "admin") {
      navigate("/admin/dashboard");
    } else if (role === "teacher") {
      navigate("/teacher/dashboard");
    } else if (role === "student") {
      navigate("/student/dashboard");
    } else {
      navigate("/pending");
    }
  };

  const syncWithBackend = async (idToken) => {
    try {
      let data;
      try {
        const res = await axios.post(`${API}/api/auth/firebase-sync`, { idToken }, { timeout: 45000 });
        data = res.data;
      } catch (axiosErr) {
        console.warn("Axios sync failed, trying native fetch fallback:", axiosErr);
        const nativeRes = await fetch(`${API}/api/auth/firebase-sync`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken })
        });
        if (!nativeRes.ok) {
          const errBody = await nativeRes.json().catch(() => ({}));
          throw new Error(errBody.message || errBody.error || `HTTP ${nativeRes.status}`);
        }
        data = await nativeRes.json();
      }
      saveAuthAndNavigate(data);
    } catch (error) {
      console.error("Backend sync error:", error);
      let errDetails = error.response?.data?.message 
        || error.response?.data?.error 
        || error.message 
        || "Sync Failed";
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        errDetails = "Backend server is warming up. Please wait 10 seconds and try again.";
      }
      const statusText = error.response?.status ? ` [HTTP ${error.response.status}]` : "";
      alert(`Backend Sync Failed${statusText}:\n${errDetails}\n\nAPI: ${API}`);
    }
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) return;
    if (cooldown > 0) return;
    setLoading(true);
    setDevOtpMessage("");
    try {
      const res = await axios.post(`${API}/api/auth/send-otp`, { email }, { timeout: 45000 });
      setOtpSent(true);
      if (res.data.otp) {
        setDevOtpMessage(`Verification code: ${res.data.otp} (SMTP failed/Dev Mode)`);
      } else {
        setDevOtpMessage("Verification code sent to your email address!");
      }
      setCooldown(60);
    } catch (error) {
      console.error("Send OTP error:", error);
      let errDetails = error.response?.data?.message 
        || error.response?.data?.error 
        || error.message 
        || "Failed to send OTP";
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        errDetails = "Backend server is warming up on Render. Please wait 10 seconds and try tapping Send OTP again.";
      }
      const statusText = error.response?.status ? ` [HTTP ${error.response.status}]` : "";
      alert(`Send OTP Failed${statusText}:\n${errDetails}\n\nAPI: ${API}`);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!email || !otp) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auth/verify-otp`, { email, otp }, { timeout: 45000 });
      saveAuthAndNavigate(res.data);
    } catch (error) {
      console.error("Verify OTP error:", error);
      let errDetails = error.response?.data?.message 
        || error.response?.data?.error 
        || error.message 
        || "Invalid or expired OTP";
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        errDetails = "Backend server is warming up on Render. Please wait 10 seconds and try again.";
      }
      const statusText = error.response?.status ? ` [HTTP ${error.response.status}]` : "";
      alert(`Verify OTP Failed${statusText}:\n${errDetails}\n\nAPI: ${API}`);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      if (!auth) {
        throw new Error("Firebase Auth is not initialized. Please check network connection.");
      }
      let idToken;
      if (Capacitor.isNativePlatform()) {
        const user = await GoogleAuth.signIn();
        const googleIdToken = user?.authentication?.idToken;
        if (!googleIdToken) {
          throw new Error("Google Sign-In completed but no ID Token was received.");
        }
        try {
          const credential = GoogleAuthProvider.credential(googleIdToken);
          const userCredential = await signInWithCredential(auth, credential);
          idToken = await userCredential.user.getIdToken();
        } catch (fbErr) {
          console.warn("Firebase credential sign-in fallback to Google ID token:", fbErr);
          idToken = googleIdToken;
        }
      } else {
        const userCredential = await signInWithPopup(auth, googleProvider);
        idToken = await userCredential.user.getIdToken();
      }
      await syncWithBackend(idToken);
    } catch (error) {
      console.error("Google login error:", error);
      if (
        error.code === "auth/popup-closed-by-user" || 
        error.code === "auth/cancelled-popup-request"
      ) {
        return;
      }
      const errStr = String(error?.message || error || "");
      const errCode = error?.code || error?.status || "UNKNOWN_ERR";
      const errMsg = error?.message || String(error || "Google Sign-In Failed");
      if (
        error.code === "auth/invalid-credential" || 
        errStr.includes("invalid-credential") || 
        errStr.includes("401") ||
        errStr.includes("UNAUTHENTICATED")
      ) {
        alert(
          `Google Sign-In Error [${errCode}]:\n${errMsg}\n\n` +
          "1. Verify 'myschool-admin-panel.vercel.app' in Firebase Console -> Authentication -> Authorized Domains.\n" +
          "2. Ensure Google Provider is active in Firebase Console.\n\n" +
          "Or sign in using Email OTP."
        );
      } else {
        alert(`Google Sign-In Error [Code: ${errCode}]:\n${errMsg}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const currentBanner = bannersList[currentBannerIdx] || bannersList[0];
  const FALLBACK_COVER = "https://images.unsplash.com/photo-1562774053-701939374585?q=80&w=1000&auto=format&fit=crop";

  // Portal-specific copy so each app (Teacher / Student / Admin) feels like its own product
  const scopeMeta = {
    teacher: { label: "Teacher Portal", Icon: FaChalkboardTeacher, hint: "Manage classes, attendance and assignments" },
    student: { label: "Student Portal", Icon: FaUserGraduate, hint: "Check classes, homework and results" },
    admin: { label: "Admin Portal", Icon: FaSchool, hint: "Run your school from one place" },
  }[scope] || { label: "Sign in", Icon: FaGraduationCap, hint: "One account for students, teachers and admins" };
  const ScopeIcon = scopeMeta.Icon;
  const brandName = platformName || "Your School";

  const resetToEmail = () => {
    setOtpSent(false);
    setOtp("");
    setDevOtpMessage("");
  };

  const Spinner = () => (
    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
  );

  const primaryBtn =
    "group w-full h-12 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm tracking-wide transition-all duration-300 shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 flex items-center justify-center gap-2";

  const inputBase =
    "w-full h-12 bg-white dark:bg-[#151D36] border border-slate-200 dark:border-white/10 rounded-2xl text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-4 focus:ring-purple-500/15 focus:border-purple-500 transition-all";

  // Single login form shared by the desktop and mobile layouts
  const loginCard = (
    <div className="w-full bg-white/95 dark:bg-[#0D152A]/95 backdrop-blur-2xl p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xl shadow-slate-900/5 dark:shadow-2xl transition-all duration-300">
      {/* Header */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xl shadow-lg shadow-purple-600/30 mb-4">
          <ScopeIcon />
        </div>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-purple-600 dark:text-purple-400">
          {scopeMeta.label}
        </span>
        <h2 className="text-2xl xl:text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
          {otpSent ? "Check your email" : "Welcome back"}
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1.5 leading-relaxed">
          {otpSent ? (
            <>
              We sent a 6-digit code to{" "}
              <span className="font-bold text-slate-700 dark:text-slate-200 break-all">{email}</span>
            </>
          ) : (
            scopeMeta.hint
          )}
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6" aria-hidden="true">
        <span className="h-1.5 flex-1 rounded-full bg-purple-600" />
        <span className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${otpSent ? "bg-purple-600" : "bg-slate-200 dark:bg-white/10"}`} />
      </div>

      {/* OTP status message */}
      {devOtpMessage && (
        <div role="status" className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-3 animate-fadeIn">
          <FaCheckCircle className="text-emerald-500 text-base shrink-0" />
          <span className="leading-snug">{devOtpMessage}</span>
        </div>
      )}

      {!otpSent ? (
        <form onSubmit={handleSendOtp} className="space-y-4" noValidate={false}>
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
              Email address
            </label>
            <div className="relative group">
              <FaEnvelope className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400 dark:text-slate-500 text-sm pointer-events-none group-focus-within:text-purple-600 dark:group-focus-within:text-purple-400 transition-colors" />
              <input
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value.trim())}
                required
                className={`${inputBase} pl-11 pr-4 text-sm font-semibold`}
              />
            </div>
          </div>

          <button type="submit" disabled={loading || !email} className={primaryBtn}>
            {loading ? (
              <Spinner />
            ) : (
              <>
                <span>Send OTP</span>
                <FaArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>

          <div className="relative py-1 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200/80 dark:border-white/10" />
            </div>
            <span className="relative z-10 bg-white dark:bg-[#0D152A] px-3 text-slate-400 dark:text-slate-500 font-bold text-[11px] uppercase tracking-widest">
              or
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:border-slate-300 dark:hover:border-white/20 active:scale-[0.98] text-slate-700 dark:text-slate-200 font-bold text-sm transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label htmlFor="login-otp" className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
              Verification code
            </label>
            <div className="relative">
              <FaLock className="absolute top-1/2 -translate-y-1/2 left-4 text-slate-400 dark:text-slate-500 text-sm pointer-events-none" />
              <input
                id="login-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                autoFocus
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
                className={`${inputBase} pl-11 pr-4 text-center tracking-[0.5em] font-mono text-lg font-black`}
              />
            </div>
          </div>

          <button type="submit" disabled={loading || otp.length < 4} className={primaryBtn}>
            {loading ? (
              <Spinner />
            ) : (
              <>
                <span>Verify &amp; Sign In</span>
                <FaArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>

          <div className="flex justify-between items-center text-sm pt-1">
            <button
              type="button"
              onClick={resetToEmail}
              className="text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 font-semibold transition-colors cursor-pointer"
            >
              Change email
            </button>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={loading || cooldown > 0}
              className={`font-bold transition-colors ${
                cooldown > 0
                  ? "text-slate-400 dark:text-slate-500 cursor-not-allowed"
                  : "text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 cursor-pointer"
              }`}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  const footer = (
    <div className="text-center space-y-1.5">
      <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
        Secure sign-in with a one-time code &bull; {brandName}
      </p>
      <div className="flex items-center justify-center gap-3 text-xs font-semibold">
        <Link to="/privacy-policy" className="text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
          Privacy Policy
        </Link>
        <span className="text-slate-300 dark:text-slate-600">&bull;</span>
        <Link to="/terms-of-service" className="text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
          Terms
        </Link>
      </div>
    </div>
  );

  const themeToggle = (size) => (
    <button
      type="button"
      onClick={toggleTheme}
      className={`${size === "sm" ? "p-2.5" : "p-3"} rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 shadow-sm transition-all duration-200 cursor-pointer active:scale-95`}
      aria-label="Toggle theme"
    >
      {theme === "dark" ? (
        <FaSun className={`text-amber-400 ${size === "sm" ? "text-sm" : "text-lg"}`} />
      ) : (
        <FaMoon className={`text-purple-600 ${size === "sm" ? "text-sm" : "text-lg"}`} />
      )}
    </button>
  );

  const brandMark = (size) =>
    logoUrl ? (
      <img src={getMediaUrl(logoUrl)} alt={brandName} className={`${size} object-contain rounded-xl shrink-0`} />
    ) : (
      <div className={`${size} rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-md shadow-purple-600/30 shrink-0 text-white text-sm`}>
        <FaGraduationCap />
      </div>
    );

  const sliderDots = (compact) =>
    bannersList.length > 1 && (
      <div className={`absolute ${compact ? "top-2.5 right-2.5 px-2 py-1 gap-1" : "top-3.5 right-3.5 px-3 py-1.5 gap-1.5"} flex items-center bg-black/45 backdrop-blur-md rounded-full border border-white/10`}>
        {bannersList.map((_, idx) => (
          <button
            type="button"
            key={idx}
            aria-label={`Show school ${idx + 1}`}
            onClick={() => setCurrentBannerIdx(idx)}
            className={`${compact ? "h-1.5" : "h-2"} rounded-full transition-all cursor-pointer ${
              idx === currentBannerIdx
                ? `bg-purple-400 ${compact ? "w-3.5" : "w-5"}`
                : `bg-white/40 hover:bg-white/70 ${compact ? "w-1.5" : "w-2"}`
            }`}
          />
        ))}
      </div>
    );

  const bannerCaption = (compact) => (
    <div className={`absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-end ${compact ? "p-4" : "p-5"} text-left text-white`}>
      <div className="flex items-center gap-3">
        {currentBanner.photo ? (
          <img
            src={getMediaUrl(currentBanner.photo)}
            alt=""
            onError={(e) => { e.currentTarget.style.display = "none"; }}
            className={`${compact ? "w-8 h-8 rounded-lg" : "w-10 h-10 rounded-xl"} object-cover border border-white/30`}
          />
        ) : (
          <div className={`${compact ? "w-8 h-8 rounded-lg text-xs" : "w-10 h-10 rounded-xl text-sm"} bg-purple-600/80 backdrop-blur-md flex items-center justify-center border border-white/30 text-white`}>
            <FaSchool />
          </div>
        )}
        <div className="min-w-0">
          <h3 className={`font-black ${compact ? "text-sm" : "text-base"} tracking-wide text-white leading-tight truncate`}>{currentBanner.name}</h3>
          <p className={`${compact ? "text-[10px]" : "text-xs"} text-white/80 font-medium mt-0.5 truncate`}>{currentBanner.motto || "Learn • Grow • Succeed"}</p>
        </div>
      </div>
    </div>
  );

  const bannerImage = (extraClass) => (
    <img
      key={currentBanner.coverImage}
      src={getMediaUrl(currentBanner.coverImage) || FALLBACK_COVER}
      alt={currentBanner.name}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = FALLBACK_COVER;
      }}
      style={{ objectPosition: `center ${currentBanner.coverPosition !== undefined ? currentBanner.coverPosition : 50}%` }}
      className={`w-full h-full object-cover animate-fadeIn ${extraClass}`}
    />
  );

  const stats = [
    { label: "Schools", value: liveStats.schools ?? publicSchools.length, Icon: FaSchool, tone: "purple" },
    { label: "Teachers", value: liveStats.teachers || 0, Icon: FaChalkboardTeacher, tone: "indigo" },
    { label: "Students", value: liveStats.students || 0, Icon: FaUserGraduate, tone: "sky" },
  ];
  const toneClasses = {
    purple: { border: "border-purple-500/20", icon: "bg-purple-500/10 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400", text: "text-purple-600 dark:text-purple-400" },
    indigo: { border: "border-indigo-500/20", icon: "bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400", text: "text-indigo-600 dark:text-indigo-400" },
    sky: { border: "border-sky-500/20", icon: "bg-sky-500/10 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400", text: "text-sky-600 dark:text-sky-400" },
  };
  const statsGrid = (compact) => (
    <div className={`grid grid-cols-3 ${compact ? "gap-2" : "gap-4"} w-full`}>
      {stats.map(({ label, value, Icon, tone }) => (
        <div
          key={label}
          className={`bg-white/85 dark:bg-[#0E1528]/80 backdrop-blur-xl border ${toneClasses[tone].border} ${compact ? "rounded-xl py-2.5 px-1.5" : "rounded-2xl p-4"} text-center shadow-sm`}
        >
          <div className={`${compact ? "w-6 h-6 rounded-lg mb-1" : "w-8 h-8 rounded-xl mb-2"} mx-auto flex items-center justify-center ${toneClasses[tone].icon}`}>
            <Icon className={compact ? "text-[10px]" : "text-sm"} />
          </div>
          <p className={`${compact ? "text-base" : "text-xl"} font-black leading-none ${toneClasses[tone].text}`}>{value}</p>
          <p className={`${compact ? "text-[9px]" : "text-[10px]"} font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1.5`}>{label}</p>
        </div>
      ))}
    </div>
  );

  // Redirecting loader if token exists
  const tokenExists = localStorage.getItem("token");
  const roleExists = localStorage.getItem("role");
  if (tokenExists && roleExists) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070C18]">
        <div className="w-9 h-9 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen lg:h-screen w-full relative bg-slate-50 dark:bg-[#070C18] text-slate-900 dark:text-white transition-colors duration-300 overflow-x-hidden lg:overflow-hidden"
      style={{ fontFamily: SORA }}
    >
      {/* Ambient background glow */}
      <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-purple-600/15 dark:bg-purple-600/20 blur-[140px] pointer-events-none z-0" />
      <div className="absolute top-1/2 right-0 w-[600px] h-[600px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-[160px] pointer-events-none z-0" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 rounded-full bg-sky-500/10 dark:bg-sky-500/15 blur-[120px] pointer-events-none z-0" />

      {/* ── DESKTOP & LAPTOP SPLIT-SCREEN LAYOUT ── */}
      <div className="hidden lg:grid lg:grid-cols-12 h-full w-full relative z-10">
        {/* Left: branding, school carousel & stats */}
        <div className="lg:col-span-6 xl:col-span-7 h-full flex flex-col justify-between p-8 xl:p-12 border-r border-slate-200/60 dark:border-white/10 bg-slate-100/40 dark:bg-[#090F1E]/60 backdrop-blur-sm overflow-y-auto">
          <div className="flex items-center">
            <div className="flex items-center gap-3 bg-white/90 dark:bg-white/[0.06] backdrop-blur-xl border border-slate-200/80 dark:border-white/10 px-4 py-2.5 rounded-2xl shadow-sm">
              {brandMark("w-7 h-7")}
              <span className="text-base font-black tracking-tight text-slate-900 dark:text-white">{brandName}</span>
            </div>
          </div>

          <div className="my-auto py-6 max-w-xl mx-auto w-full flex flex-col items-center text-center">
            <div className="w-full relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 dark:border-white/10 bg-slate-900 h-56 xl:h-64 mb-7">
              {bannerImage("")}
              {bannerCaption(false)}
              {sliderDots(false)}
            </div>

            <h1 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight mb-3 text-slate-900 dark:text-white">
              Where Learning{" "}
              <span className="bg-gradient-to-r from-purple-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent">Comes Alive</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed max-w-md">
              A secure, unified platform for students, teachers, and admins — built to power modern education.
            </p>
          </div>

          <div className="max-w-xl mx-auto w-full pt-2">{statsGrid(false)}</div>
        </div>

        {/* Right: login card */}
        <div className="lg:col-span-6 xl:col-span-5 h-full flex flex-col justify-between p-8 xl:p-12 relative bg-white/60 dark:bg-[#070C18] overflow-y-auto">
          <div className="flex items-center justify-end w-full">{themeToggle("lg")}</div>
          <div className="my-auto w-full max-w-md mx-auto py-6">{loginCard}</div>
          {footer}
        </div>
      </div>

      {/* ── MOBILE / APP LAYOUT ── */}
      <div className="lg:hidden flex flex-col min-h-screen px-4 pb-6 pt-[max(1rem,env(safe-area-inset-top))] gap-4 relative z-10 max-w-md mx-auto w-full">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            {brandMark("w-8 h-8")}
            <span className="text-base font-black tracking-tight text-slate-900 dark:text-white truncate">{brandName}</span>
          </div>
          {themeToggle("sm")}
        </div>

        <div className="w-full relative rounded-2xl overflow-hidden shadow-md border border-slate-200/80 dark:border-white/10 bg-slate-900 aspect-[2.4/1]">
          {bannerImage("")}
          {bannerCaption(true)}
          {sliderDots(true)}
        </div>

        {loginCard}

        {statsGrid(true)}

        <div className="mt-auto pt-2">{footer}</div>
      </div>
    </div>
  );
}

export default Login;
