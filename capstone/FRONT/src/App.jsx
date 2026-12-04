import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Customer360 from "./pages/Customer360";
import Customers from "./pages/Customers";
import Segments from "./pages/Segments";
import CampaignOptimisation from "./pages/CampaignOptimisation";
import CampaignStudio from "./pages/CampaignStudio";
import CLVProfitability from "./pages/CLVProfitability";
import DataAIOperations from "./pages/DataAIOperations";
import GovernanceAudit from "./pages/GovernanceAudit";
import Experiments from "./pages/Experiments";
import RevenueSimulator from "./pages/RevenueSimulator";
import SettingsPage from "./pages/SettingsPage";
import AskTheData from "./pages/AskTheData";
import CampaignManagement from "./pages/CampaignManagement";
import {
  CRMOverview,
  CRMSegmentation,
  CRMLifecycle,
  CRMChurnIntelligence,
  CRMCLVProfitability,
  CRMRenewalRetention,
  CRMCustomerActionCenter,
} from "./pages/CRMDashboard";
import {
  roleConfigurations,
  roles,
} from "./config/roleConfig";
import { loadCampaignDrafts } from "./data/campaignDrafts";
import {
  MarketingOverview,
  CampaignPerformance,
  AudienceAnalytics,
  ChannelAnalytics,
  BranchRegionalIntelligence,
  MarketingOptimization,
  NextBestOffer,
} from "./pages/MarketingDashboard";
import {
  ProductCrossSell,
  SalesNextBestOffer,
  SalesOpportunities,
  SalesOverview,
  SalesPerformance,
  SalesRevenueAnalysis,
  SalesRevenueSimulator,
} from "./pages/SalesDashboard";
import {
  ProductAffinity,
  ProductAnalysis,
  ProductEligibility,
  ProductInsights,
  ProductOverview,
  ProductPerformance,
  ProductPortfolio,
} from "./pages/ProductDashboard";
import LocalizedContent from "./i18n/LocalizedContent";
import PublicDemoDashboard from "./pages/PublicDemoDashboard";
import {
  Users,
  PieChart,
  BrainCircuit,
  ShieldCheck,
  Bell,
  Search,
  LogOut,
  Eye,
  EyeOff,
  Menu,
  ChevronDown,
  Sparkles,
  Activity,
  CircleDollarSign,
  Check,
  BadgeCheck,
  ArrowUpRight,
  ArrowRight,
  ScanSearch,
  MessagesSquare,
  Target,
  MapPinned,
  AlertTriangle,
  Megaphone,
  Package,
  LoaderCircle,
  X,
} from "lucide-react";
import {
  clearAuthSession,
  expireAuthSession,
  getAuthSession,
  getCurrentUser,
  login as loginRequest,
  loginDemo as loginDemoRequest,
  logout as logoutRequest,
  requestRoleSwitch,
  saveAuthSession,
} from "./services/api";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Line,
} from "recharts";

function roleLabelFromApi(role) {
  const label =
    typeof role === "string"
      ? roles.find((item) => item.toLowerCase() === role.toLowerCase())
      : undefined;
  if (!roleConfigurations[label]) {
    throw new Error("The authentication server returned an invalid role.");
  }
  return label;
}

const ACTIVE_DASHBOARD_STORAGE_KEY = "vteki-active-dashboard-v1";
const PUBLIC_DEMO_MODE = import.meta.env.VITE_PUBLIC_DEMO_MODE === "true";

function dashboardRolesForUser(user) {
  const allowedRoles = Array.isArray(user.dashboard_roles)
    ? user.dashboard_roles
    : [user.role];
  return [...new Set(allowedRoles.map(roleLabelFromApi))];
}

function readDashboardRoute() {
  const params = new URLSearchParams(window.location.search);
  return {
    role: params.get("dashboard"),
    page: params.get("page"),
  };
}

function savedDashboardRole() {
  const role = localStorage.getItem(ACTIVE_DASHBOARD_STORAGE_KEY);
  return roleConfigurations[role] ? role : null;
}

function preferredDashboardForUser(user) {
  const availableRoles = dashboardRolesForUser(user);
  const routeRole = readDashboardRoute().role;
  const storedRole = savedDashboardRole();
  return [routeRole, storedRole, roleLabelFromApi(user.role)].find(
    (role) => availableRoles.includes(role),
  );
}

function saveDashboardRole(role) {
  localStorage.setItem(ACTIVE_DASHBOARD_STORAGE_KEY, role);
}

function updateDashboardUrl(role, page, replace = false) {
  const params = new URLSearchParams(window.location.search);
  params.set("dashboard", role);
  params.set("page", page);
  const url = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
  if (replace) {
    window.history.replaceState(window.history.state, "", url);
  } else {
    window.history.pushState({ dashboard: role, page }, "", url);
  }
}

function dashboardPageFor(role, requestedPage) {
  const roleConfig = roleConfigurations[role];
  if (!roleConfig) return "Executive Overview";
  const availablePages = roleConfig.sections.flatMap((section) =>
    section.items.map((item) => item.name),
  );
  return availablePages.includes(requestedPage)
    ? requestedPage
    : roleConfig.defaultPage;
}

const dashboardRoleIcons = {
  Marketing: Megaphone,
  CRM: Users,
  Sales: CircleDollarSign,
  Product: Package,
};

const revenueData = [
  { month: "Jan", actual: 320, forecast: 340, target: 360 },
  { month: "Feb", actual: 378, forecast: 370, target: 375 },
  { month: "Mar", actual: 345, forecast: 392, target: 390 },
  { month: "Apr", actual: 462, forecast: 434, target: 430 },
  { month: "May", actual: 421, forecast: 452, target: 445 },
  { month: "Jun", actual: 511, forecast: 479, target: 470 },
  { month: "Jul", actual: null, forecast: 521, target: 495 },
  { month: "Aug", actual: null, forecast: 552, target: 520 },
];

const riskBandData = [
  { band: "Under Rp 1jt", low: 23, medium: 181, high: 1001 },
  { band: "Rp 1jt - 5jt", low: 423, medium: 597, high: 645 },
  { band: "Over Rp 5jt", low: 1578, medium: 485, high: 668 },
];

const opportunityByBranch = [
  { branch: "Tangerang Selatan", value: 29.7 },
  { branch: "Jakarta Pusat", value: 27.8 },
  { branch: "Jakarta Selatan", value: 26.9 },
  { branch: "Bandung", value: 26.4 },
  { branch: "Yogyakarta", value: 17.2 },
  { branch: "Semarang", value: 15.9 },
];

const quickActions = [
  {
    titleID: "Buka Customer 360",
    titleEN: "Open Customer 360",
    descID:
      "Lihat profil pelanggan lengkap, riwayat, consent, dan aksi terbaru.",
    descEN:
      "View the complete customer profile, history, consent and latest action.",
    page: "Customers",
    icon: ScanSearch,
  },
  {
    titleID: "Tinjau optimasi kampanye",
    titleEN: "Review campaign optimisation",
    descID: "Lihat alokasi anggaran dan kapasitas kanal paling efisien.",
    descEN: "Inspect budget allocation and efficient channel capacity.",
    page: "Campaign Optimisation",
    icon: Target,
  },
  {
    titleID: "Tanya data",
    titleEN: "Ask the data",
    descID: "Gunakan pertanyaan cepat untuk insight tanpa query manual.",
    descEN: "Use guided prompts for insights without manual queries.",
    page: "Ask the Data",
    icon: MessagesSquare,
  },
  {
    titleID: "Cek tata kelola",
    titleEN: "Check governance",
    descID: "Audit aturan, anomali, dan status kualitas data proyek.",
    descEN: "Audit rules, anomalies and project data quality status.",
    page: "Governance & Audit",
    icon: ShieldCheck,
  },
];

const decisionHighlights = [
  {
    labelID: "Renewal reminder siap dijalankan",
    labelEN: "Renewal reminders ready to launch",
    value: "51",
    noteID: "Segmen Active pada hari trigger",
    noteEN: "Active segment inside trigger day",
    icon: BadgeCheck,
    accent: "#0B6FD4",
  },
  {
    labelID: "Pelanggan suppressed karena consent/complaint",
    labelEN: "Customers suppressed by consent/complaint",
    value: "952",
    noteID: "Perlu penanganan sebelum aktivasi",
    noteEN: "Require resolution before activation",
    icon: AlertTriangle,
    accent: "#B7791F",
  },
  {
    labelID: "Peluang incremental tertinggi",
    labelEN: "Highest incremental opportunity",
    value: "Rp 29.7jt",
    noteID: "Cabang Tangerang Selatan",
    noteEN: "Tangerang Selatan branch",
    icon: MapPinned,
    accent: "#16805D",
  },
];

function BrandLogo({ className = "", framed = false }) {
  return (
    <div className={`inline-flex items-center ${className}`}>
      <img
        src="/vteki-logo-dark.png"
        alt="V-TEKI IT & Business Consulting"
        className="block h-auto w-[170px] max-w-full object-contain"
        onError={(e) => {
          console.error("Logo V-TEKI gagal dimuat:", e.currentTarget.src);
        }}
      />
    </div>
  );
}

function DashboardBrandLogo() {
  return (
    <div className="flex w-full items-center justify-center px-2 py-3">
      <img
        src="/vteki-logo.webp"
        alt="V-TEKI IT & Business Consulting"
        className="block h-auto w-full max-w-[150px] object-contain"
        onError={(e) => {
          console.error(
            "Logo dashboard V-TEKI gagal dimuat:",
            e.currentTarget.src,
          );
        }}
      />
    </div>
  );
}

const SEARCH_PAGE_META = {
  "Executive Overview": {
    en: "Role-specific executive metrics and key business trends.",
    id: "Metrik eksekutif dan tren bisnis sesuai peran aktif.",
    keywords: ["overview", "dashboard", "ringkasan", "eksekutif", "trend", "tren"],
  },
  Customers: {
    en: "Customer directory and role-specific Customer 360 profile.",
    id: "Direktori pelanggan dan profil Customer 360 sesuai peran.",
    keywords: ["customer", "pelanggan", "profile", "profil", "360", "directory"],
  },
  "Ask the Data": {
    en: "Ask questions using the active role's data context.",
    id: "Ajukan pertanyaan dengan konteks data sesuai peran aktif.",
    keywords: ["ask", "data", "insight", "analysis", "analisis", "chatbot"],
  },
  "Branch & Regional Intelligence": {
    en: "Branch and regional performance intelligence.",
    id: "Analisis kinerja cabang dan wilayah.",
    keywords: ["branch", "regional", "cabang", "wilayah", "location", "lokasi"],
  },
  "Campaign Management": {
    en: "Manage campaign drafts, review available history, and view reports.",
    id: "Kelola draft campaign, tinjau riwayat, dan lihat laporan.",
    keywords: ["campaign", "kampanye", "management", "draft", "create", "buat"],
  },
  "Campaign Performance": {
    en: "Review campaign response, conversion, trend, and comparisons.",
    id: "Tinjau respons, konversi, tren, dan perbandingan campaign.",
    keywords: ["campaign", "kampanye", "performance", "kinerja", "response", "respons", "conversion", "konversi", "trend", "channel"],
  },
  "Audience Analytics": {
    en: "Explore customer segments and audience characteristics.",
    id: "Tinjau segmen pelanggan dan karakteristik audiens.",
    keywords: ["audience", "audiens", "segment", "segmen", "membership", "rfm", "lifecycle"],
  },
  "Channel Analytics": {
    en: "Compare campaign and digital interaction by channel.",
    id: "Bandingkan campaign dan interaksi digital berdasarkan channel.",
    keywords: ["channel", "saluran", "campaign", "kampanye", "digital", "interaction", "interaksi"],
  },
  "Campaign Optimization": {
    en: "Plan evidence-based campaign and audience improvements.",
    id: "Rencanakan optimasi campaign dan audiens berbasis data.",
    keywords: ["campaign", "kampanye", "optimization", "optimasi", "audience", "audiens", "recommendation", "rekomendasi"],
  },
  "Next Best Offer": {
    en: "Review eligible, consent-aware product offer recommendations.",
    id: "Tinjau rekomendasi penawaran produk yang memperhatikan eligibility dan consent.",
    keywords: ["offer", "penawaran", "product", "produk", "recommendation", "rekomendasi"],
  },
  "Customer Segmentation": {
    en: "Understand customer groups and actionable segments.",
    id: "Pahami kelompok pelanggan dan segmentasi yang dapat ditindaklanjuti.",
    keywords: ["customer", "pelanggan", "segmentation", "segmentasi", "segment", "segmen", "rfm"],
  },
  "Customer Lifecycle": {
    en: "Explore customer lifecycle stages and movement.",
    id: "Tinjau tahap dan perubahan lifecycle pelanggan.",
    keywords: ["customer", "pelanggan", "lifecycle", "siklus", "stage", "tahap"],
  },
  "Churn Intelligence": {
    en: "Review churn risk and customer retention signals.",
    id: "Tinjau risiko churn dan sinyal retensi pelanggan.",
    keywords: ["churn", "risk", "risiko", "retention", "retensi", "customer", "pelanggan"],
  },
  "CLV & Profitability": {
    en: "Explore customer lifetime value and profitability.",
    id: "Tinjau customer lifetime value dan profitabilitas.",
    keywords: ["clv", "customer lifetime value", "profitability", "profitabilitas", "value", "nilai"],
  },
  "Renewal & Retention": {
    en: "Review renewal opportunities and retention activity.",
    id: "Tinjau peluang renewal dan aktivitas retensi.",
    keywords: ["renewal", "retention", "perpanjangan", "retensi", "customer", "pelanggan"],
  },
  "Customer Action Center": {
    en: "Review customer actions and priority follow-up.",
    id: "Tinjau tindakan pelanggan dan tindak lanjut prioritas.",
    keywords: ["customer", "pelanggan", "action", "tindakan", "priority", "prioritas"],
  },
  "Sales Performance": {
    en: "Review sales performance and transaction trends.",
    id: "Tinjau kinerja penjualan dan tren transaksi.",
    keywords: ["sales", "penjualan", "performance", "kinerja", "transaction", "transaksi"],
  },
  "Revenue Analysis": {
    en: "Explore revenue performance and business drivers.",
    id: "Tinjau kinerja pendapatan dan faktor bisnis.",
    keywords: ["revenue", "pendapatan", "analysis", "analisis", "sales", "penjualan"],
  },
  "Sales Opportunities": {
    en: "Review sales opportunities and customer purchase signals.",
    id: "Tinjau peluang penjualan dan sinyal pembelian pelanggan.",
    keywords: ["sales", "penjualan", "opportunity", "peluang", "purchase", "pembelian"],
  },
  "Product Cross-Sell": {
    en: "Explore product cross-sell opportunities.",
    id: "Tinjau peluang cross-sell produk.",
    keywords: ["product", "produk", "cross sell", "cross-sell", "sales", "penjualan"],
  },
  "Revenue Simulator": {
    en: "Simulate revenue using assumptions entered by the user.",
    id: "Simulasikan pendapatan menggunakan asumsi yang dimasukkan pengguna.",
    keywords: ["revenue", "pendapatan", "simulator", "simulation", "simulasi"],
  },
  "Product Performance": {
    en: "Review product sales and performance measures.",
    id: "Tinjau penjualan dan ukuran kinerja produk.",
    keywords: ["product", "produk", "performance", "kinerja", "sales", "penjualan"],
  },
  "Product Portfolio": {
    en: "Explore the product and service catalogue.",
    id: "Tinjau katalog produk dan layanan.",
    keywords: ["product", "produk", "portfolio", "portofolio", "catalogue", "catalog", "katalog"],
  },
  "Product Analysis": {
    en: "Review product sales, value, and category analysis.",
    id: "Tinjau penjualan, nilai, dan analisis kategori produk.",
    keywords: ["product", "produk", "analysis", "analisis", "category", "kategori"],
  },
  "Product Affinity": {
    en: "Explore products frequently purchased together.",
    id: "Tinjau produk yang sering dibeli bersamaan.",
    keywords: ["product", "produk", "affinity", "basket", "purchased", "dibeli"],
  },
  "Product Eligibility": {
    en: "Review product eligibility rules and customer fit.",
    id: "Tinjau aturan eligibility produk dan kecocokan pelanggan.",
    keywords: ["product", "produk", "eligibility", "eligible", "customer", "pelanggan"],
  },
  "Product Insights": {
    en: "Review available product intelligence and insights.",
    id: "Tinjau intelligence dan insight produk yang tersedia.",
    keywords: ["product", "produk", "insight", "intelligence", "analisis"],
  },
  "Data Operations": {
    en: "Review data operations and pipeline status.",
    id: "Tinjau operasi data dan status pipeline.",
    keywords: ["data", "operations", "operasi", "pipeline"],
  },
  "Audit & Logs": {
    en: "Review governance, audit, and activity logs.",
    id: "Tinjau tata kelola, audit, dan log aktivitas.",
    keywords: ["audit", "logs", "log", "governance", "tata kelola"],
  },
  Settings: {
    en: "Manage application preferences and settings.",
    id: "Atur preferensi dan pengaturan aplikasi.",
    keywords: ["settings", "pengaturan", "preferences", "preferensi"],
  },
};

function SearchHighlight({ text, query }) {
  const term = query
    .trim()
    .split(/\s+/)
    .find((part) => text.toLowerCase().includes(part.toLowerCase()));
  if (!term) return text;

  const start = text.toLowerCase().indexOf(term.toLowerCase());
  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-[#D9ECFF] px-0.5 text-[#0B3B78]">
        {text.slice(start, start + term.length)}
      </mark>
      {text.slice(start + term.length)}
    </>
  );
}

function LoginPage({ onLogin, language, authNotice, demoLoginEnabled }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [loginMode, setLoginMode] = useState(
    demoLoginEnabled ? "demo" : "account",
  );
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    setIsSubmitting(true);
    try {
      await onLogin(
        loginMode === "demo"
          ? { mode: "demo", role: role.toLowerCase() }
          : {
              mode: "account",
              email: email.trim(),
              password,
              requested_role: role.toLowerCase(),
            },
      );
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F2F6FA] dark:bg-[#081A2D] lg:grid-cols-[1.1fr_.9fr]">
      <section className="relative hidden overflow-hidden bg-[radial-gradient(circle_at_top_left,#1C5FA6,transparent_42%),linear-gradient(145deg,#081A33_0%,#0B2340_55%,#123967_100%)] p-14 text-white lg:flex lg:min-h-screen lg:flex-col lg:justify-between xl:p-20">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -left-10 top-28 h-48 w-48 rounded-full bg-[#78B8FF] blur-3xl" />
          <div className="absolute right-16 top-16 h-56 w-56 rounded-full bg-[#0B6FD4] blur-3xl" />
          <div className="absolute bottom-20 left-20 h-64 w-64 rounded-full bg-[#8CE0C2] blur-3xl" />
        </div>
        <div className="relative z-10">
          <BrandLogo framed />
        </div>
        <div className="relative z-10 max-w-xl">
          <p className="mb-5 text-xs font-semibold tracking-[0.28em] text-[#BBD8F7]">
            UKDW × V-TEKI
          </p>
          <h1 className="text-5xl font-semibold leading-tight xl:text-6xl">
            Customer & Revenue Intelligence Platform
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-[#D7E8F9]">
            A modern decision workspace for customer insight, retention
            planning, campaign optimisation, and customer 360 analysis.
          </p>
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              ["4", "Role dashboards"],
              ["20", "Validated API endpoints"],
              ["Read-only", "Analytics access"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm"
              >
                <p className="text-2xl font-bold">{value}</p>
                <p className="mt-1 text-sm text-[#D6E5F5]">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="relative z-10 flex flex-wrap gap-3 text-xs text-[#D7E8F9]">
          {[
            "Executive Overview",
            "Customer 360",
            "Campaign Studio",
            "Revenue Simulator",
          ].map((item) => (
            <span
              key={item}
              className="rounded-full border border-white/15 bg-white/10 px-4 py-2"
            >
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-8 lg:px-12">
        <div className="w-full max-w-[680px]">
          <div className="mb-8 lg:hidden">
            <BrandLogo />
          </div>
          <div className="rounded-[28px] border border-[#D9E5F0] bg-white p-9 shadow-[0_20px_70px_rgba(11,35,64,0.10)] dark:border-[#244563] dark:bg-[#102A43] sm:p-14 lg:p-16">
            <div className="mb-9">
              <p className="mb-3 text-base font-bold tracking-[0.24em] text-[#0B6FD4]">
                WELCOME BACK
              </p>
              <h2 className="text-6xl font-semibold text-[#0B2340] dark:text-white">
                Sign in
              </h2>
              <p className="mt-3 text-xl leading-8 text-[#5A6B80] dark:text-[#C9D8E6]">
                Access your V-TEKI Customer & Revenue Intelligence workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {(authNotice || loginError) && (
                <p role="alert" className="rounded-xl border border-[#F1C6C6] bg-[#FFF1F1] px-4 py-3 text-sm text-[#9F1D1D]">
                  {loginError || authNotice}
                </p>
              )}
              {loginMode === "account" && (
              <div>
                <label className="mb-3 block text-lg font-semibold text-[#0B2340] dark:text-white">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="h-[72px] w-full rounded-xl border border-[#DCE3EC] bg-white px-5 text-xl outline-none transition focus:border-[#0B6FD4] focus:ring-4 focus:ring-[#D9ECFF] dark:border-[#32597A] dark:bg-[#0E2238] dark:text-white"
                  required
                />
              </div>
              )}

              {loginMode === "account" && (
              <div>
                <label className="mb-3 block text-lg font-semibold text-[#0B2340] dark:text-white">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-[72px] w-full rounded-xl border border-[#DCE3EC] bg-white px-5 pr-16 text-xl outline-none transition focus:border-[#0B6FD4] focus:ring-4 focus:ring-[#D9ECFF] dark:border-[#32597A] dark:bg-[#0E2238] dark:text-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5A6B80] hover:text-[#0B6FD4]"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              )}

              <div>
                <label className="mb-3 block text-lg font-semibold text-[#0B2340] dark:text-white">
                  Select your department
                </label>
                <div className="relative">
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                    className="h-[72px] w-full appearance-none rounded-xl border border-[#DCE3EC] bg-white px-5 pr-14 text-xl text-[#0B2340] outline-none transition focus:border-[#0B6FD4] focus:ring-4 focus:ring-[#D9ECFF] dark:border-[#32597A] dark:bg-[#0E2238] dark:text-white"
                  >
                    <option value="" disabled>
                      Select a department
                    </option>
                    {roles.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#5A6B80]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[72px] w-full items-center justify-center rounded-xl bg-[#0B2340] text-xl font-semibold text-white transition hover:bg-[#0E335D] dark:bg-[#0B6FD4] dark:hover:bg-[#095DB2]"
              >
                {isSubmitting
                  ? "Signing in..."
                  : loginMode === "demo"
                    ? "Sign in to demo dashboard"
                    : "Sign in"}
              </button>
              {demoLoginEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    setLoginMode((current) =>
                      current === "demo" ? "account" : "demo",
                    )
                  }
                  className="w-full text-sm font-semibold text-[#0B6FD4] hover:underline"
                >
                  {loginMode === "demo"
                    ? "Sign in with a permanent account"
                    : "Use local demo login"}
                </button>
              )}
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  note,
  icon: Icon,
  accent = "#0B6FD4",
  tone = "default",
}) {
  const toneClass =
    tone === "warn"
      ? "bg-[#FFF8EE] text-[#B7791F]"
      : tone === "danger"
        ? "bg-[#FFF1F1] text-[#B42318]"
        : tone === "success"
          ? "bg-[#EAF8F1] text-[#16805D]"
          : "bg-[#EAF2FC] text-[#0B6FD4]";

  return (
    <div className="rounded-xl border border-[#DFE8F0] bg-white p-4 shadow-[0_6px_18px_rgba(11,35,64,0.045)] dark:border-[#234463] dark:bg-[#102A43]">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#7D8EA4]">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#0B2340] dark:text-white">
            {value}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}
          style={{ boxShadow: `inset 0 0 0 1px ${accent}20` }}
        >
          <Icon size={20} style={{ color: accent }} />
        </div>
      </div>
      <p className="text-base leading-6 text-[#75879B] dark:text-[#A9BED1]">
        {note}
      </p>
    </div>
  );
}

function Overview({ language, onNavigate }) {
  const isID = language === "Bahasa Indonesia";

  return (
    <LocalizedContent language={language}>
    <div className="overview-page mx-auto grid w-full max-w-[1900px] min-w-0 gap-5">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-[24px] border border-[#D8E6F2] bg-[linear-gradient(115deg,#0B2340_0%,#104477_58%,#0B6FD4_100%)] px-6 py-6 text-white shadow-[0_14px_36px_rgba(11,35,64,0.15)] sm:px-8 sm:py-7">
        <div className="absolute -right-8 -top-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-[-70px] right-[22%] h-40 w-40 rounded-full bg-[#8CE0C2]/15 blur-3xl" />
        <div className="relative z-10 flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold tracking-[0.16em] text-[#D7E8F9]">
              <Sparkles size={14} />
              EXECUTIVE COMMAND CENTER
            </div>
            <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
              {isID
                ? "Dashboard V-TEKI yang lebih kaya insight dan siap dikembangkan"
                : "A richer V-TEKI dashboard ready for deeper intelligence"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#D7E8F9] sm:text-base">
              {isID
                ? "Memahami pelanggan, peluang pertumbuhan, prioritas tindakan, Customer 360, kesiapan keputusan, dan arah pertumbuhan bisnis."
                : "Understand customers, growth opportunities, action priorities, Customer 360, decision readiness and business growth."}
            </p>
          </div>
          <button
            onClick={() => onNavigate("Customers")}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0B3E74] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F1F7FD]"
          >
            {isID ? "Buka Customer 360" : "Open Customer 360"}
            <ArrowUpRight size={17} />
          </button>
        </div>
      </section>

      {/* KPI CARDS */}
      <section className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total customers"
          value="50,000"
          note={
            isID
              ? "Dataset pelanggan proyek capstone"
              : "Capstone customer dataset"
          }
          icon={Users}
          accent="#0B6FD4"
        />
        <StatCard
          title="Segments"
          value="8"
          note={
            isID
              ? "Lifecycle dan behavioural segments"
              : "Lifecycle and behavioural segments"
          }
          icon={PieChart}
          accent="#3979B9"
        />
        <StatCard
          title="Renewal decisions"
          value="50,000"
          note={isID ? "Siap untuk action engine" : "Ready for action engine"}
          icon={BrainCircuit}
          accent="#6558B5"
        />
        <StatCard
          title="Net campaign contribution"
          value="Rp 242.5jt"
          note={
            isID
              ? "Kontribusi bersih eksperimen kampanye"
              : "Net contribution from campaign experiments"
          }
          icon={CircleDollarSign}
          accent="#16805D"
          tone="success"
        />
      </section>

      {/* REVENUE + ACTION CENTER */}
      <section className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(330px,0.95fr)]">
        <article className="min-w-0 rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
                REVENUE TREND
              </p>
              <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
                Revenue trend, forecast and target
              </h2>
              <p className="mt-1 text-sm text-[#6F8196]">
                {isID
                  ? "Actual, forecast, dan target dalam satu chart."
                  : "Actuals, forecast and target in one chart."}
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-[#EAF2FC] px-3 py-1.5 text-xs font-semibold text-[#0B6FD4]">
              <Activity size={14} />
              {isID ? "Diperbarui 30 Jun 2026" : "Updated 30 Jun 2026"}
            </div>
          </div>
          <div className="h-[260px] w-full min-w-0 sm:h-[290px] xl:h-[310px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="areaRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0B6FD4" stopOpacity={0.18} />
                    <stop
                      offset="100%"
                      stopColor="#0B6FD4"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 4"
                  stroke="#E8EEF5"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6F8196", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6F8196", fontSize: 12 }}
                  width={42}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #DFE8F0",
                    boxShadow: "0 10px 24px rgba(11,35,64,.10)",
                    fontSize: 13,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#0B2340"
                  strokeWidth={3}
                  fill="url(#areaRevenue)"
                  name="Actual"
                  connectNulls={false}
                />
                <Area
                  type="monotone"
                  dataKey="forecast"
                  stroke="#0B6FD4"
                  strokeWidth={2.5}
                  strokeDasharray="6 5"
                  fill="none"
                  name="Forecast"
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  stroke="#16805D"
                  strokeWidth={2}
                  dot={false}
                  strokeDasharray="3 3"
                  name="Target"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[#60748B]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0B2340]" />
              Actual
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#0B6FD4]" />
              Forecast
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#16805D]" />
              Target
            </span>
          </div>
        </article>

        <article className="min-w-0 rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
              ACTION CENTER
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
              {isID ? "Highlight prioritas" : "Priority highlights"}
            </h2>
            <p className="mt-1 text-sm text-[#6F8196]">
              {isID
                ? "Tindakan utama yang perlu diperhatikan."
                : "Key actions that need attention."}
            </p>
          </div>
          <div className="space-y-3">
            {decisionHighlights.map((item, index) => {
              const Icon = item.icon;
              const tones = [
                "bg-[#EEF5FF] text-[#0B6FD4]",
                "bg-[#FFF7E8] text-[#B7791F]",
                "bg-[#EAF8F1] text-[#16805D]",
              ];
              return (
                <div
                  key={item.value + item.labelEN}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#E7EDF4] bg-[#FBFDFF] p-3.5"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[index % tones.length]}`}
                  >
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold leading-5 text-[#0B2340]">
                      {isID ? item.labelID : item.labelEN}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#71839A]">
                      {isID ? item.noteID : item.noteEN}
                    </p>
                  </div>
                  <p className="shrink-0 text-lg font-extrabold tabular-nums text-[#0B2340]">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      {/* CHURN RISK + BRANCH LIST */}
      <section className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)]">
        <article className="min-w-0 rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
              CHURN RISK
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
              Value band vs risk band
            </h2>
            <p className="mt-1 text-sm text-[#6F8196]">
              {isID
                ? "Sebaran pelanggan berdasarkan nilai dan tingkat risiko."
                : "Customer distribution by value and risk level."}
            </p>
          </div>
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-[#52677F]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#BCD4F2]" />
              Low risk
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2375CC]" />
              Medium risk
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0B3E74]" />
              High risk
            </span>
          </div>
          <div className="h-[280px] w-full min-w-0 sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={riskBandData}
                barCategoryGap="22%"
                barGap={4}
                margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 4"
                  stroke="#E8EEF5"
                  vertical={false}
                />
                <XAxis
                  dataKey="band"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#52677F", fontSize: 11, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#6F8196", fontSize: 11 }}
                  width={42}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #DFE8F0",
                    boxShadow: "0 10px 24px rgba(11,35,64,.10)",
                    fontSize: 13,
                  }}
                />
                <Bar
                  dataKey="low"
                  name="Low risk"
                  fill="#BCD4F2"
                  maxBarSize={76}
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="medium"
                  name="Medium risk"
                  fill="#2375CC"
                  maxBarSize={76}
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="high"
                  name="High risk"
                  fill="#0B3E74"
                  maxBarSize={76}
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="min-w-0 rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
                BRANCHES
              </p>
              <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
                Branch opportunity list
              </h2>
              <p className="mt-1 text-sm text-[#6F8196]">
                {isID
                  ? `${opportunityByBranch.length} cabang · peluang tertinggi`
                  : `${opportunityByBranch.length} branches · highest opportunity`}
              </p>
            </div>
            <button
              onClick={() => onNavigate("Campaign Optimisation")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#D7E4F2] px-3 py-2 text-xs font-bold text-[#0B3E74] transition hover:border-[#0B6FD4] hover:bg-[#F4F9FF]"
            >
              {isID ? "Lihat optimasi" : "View optimisation"}
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#E5ECF3]">
            <div className="grid grid-cols-[42px_minmax(0,1fr)_105px] gap-2 bg-[#F4F8FC] px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wide text-[#64778D] sm:grid-cols-[48px_minmax(0,1fr)_120px]">
              <span>No.</span>
              <span>Branch</span>
              <span className="text-right">
                Opportunity
              </span>
            </div>
            <div className="divide-y divide-[#E9EFF5]">
              {opportunityByBranch.map((item, index) => (
                <div
                  key={item.branch}
                  className="grid grid-cols-[42px_minmax(0,1fr)_105px] items-center gap-2 px-3 py-3 transition hover:bg-[#F8FBFF] sm:grid-cols-[48px_minmax(0,1fr)_120px]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF2FC] text-xs font-extrabold tabular-nums text-[#0B5EAA]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 truncate text-sm font-semibold text-[#243B55]">
                    {item.branch}
                  </span>
                  <span className="text-right text-sm font-extrabold tabular-nums text-[#0B6FD4]">
                    Rp {item.value} jt
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-[#8191A4]">
            {isID
              ? "Daftar mengikuti cabang yang tersedia pada data saat ini."
              : "List reflects the branches currently available in the data."}
          </p>
        </article>
      </section>

      {/* CUSTOMER 360 + QUICK ACCESS */}
      <section className="grid min-w-0 grid-cols-1 items-stretch gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(330px,0.9fr)]">
        <article className="min-w-0 rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
                CUSTOMER 360
              </p>
              <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
                Priority customer preview
              </h2>
            </div>
            <button
              onClick={() => onNavigate("Customers")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B2340] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#103A67]"
            >
              {isID ? "Buka modul" : "Open module"}
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="rounded-2xl border border-[#E3EBF3] bg-[#F8FBFF] p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B3E74] text-sm font-extrabold text-white">
                RH
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7D8EA4]">
                  {isID ? "Pelanggan demo" : "Demo customer"}
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#0B2340]">
                  Rani Halim
                </h3>
                <p className="text-xs text-[#6F8196]">
                  High churn · Dormant Reactivation · Silver tier
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                ["Lifetime revenue", "Rp 42.7jt"],
                ["Est. forward value", "Rp 1.2jt"],
                ["Last purchase", isID ? "187 hari" : "187 days"],
                ["Recommendation", "Dormant Reactivation"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-[#E3EBF3] bg-white p-3"
                >
                  <p className="text-xs text-[#7D8EA4]">{label}</p>
                  <p className="mt-1 text-sm font-bold text-[#0B2340]">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              ["DATA SOURCES", "4 connected sources"],
              ["CONSENT", "WhatsApp and email opt-in"],
              [
                "COMPLAINT",
                "No open complaint",
              ],
              ["NEXT BEST ACTION", "Send reactivation offer + reminder"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border border-[#E3EBF3] bg-white p-3"
              >
                <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#7D8EA4]">
                  {label}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#243B55]">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="flex min-w-0 flex-col rounded-[22px] border border-[#DFE8F0] bg-white p-5 shadow-[0_8px_24px_rgba(11,35,64,0.045)] sm:p-6">
          <div className="mb-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.15em] text-[#0B6FD4]">
              {isID ? "AKSES CEPAT" : "QUICK ACCESS"}
            </p>
            <h2 className="mt-1.5 text-xl font-bold text-[#0B2340]">
              {isID ? "Modul penting" : "Important modules"}
            </h2>
            <p className="mt-1 text-sm text-[#6F8196]">
              {isID
                ? "Lompat langsung ke modul utama."
                : "Jump directly to important modules."}
            </p>
          </div>
          <div className="mt-auto space-y-2.5">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.page}
                  onClick={() => onNavigate(item.page)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#E3EBF3] bg-[#FBFDFF] p-3 text-left transition hover:border-[#0B6FD4] hover:bg-[#F4F9FF]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FC] text-[#0B6FD4]">
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-[#0B2340]">
                      {isID ? item.titleID : item.titleEN}
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-[#71839A]">
                      {isID ? item.descID : item.descEN}
                    </span>
                  </span>
                  <ArrowRight size={16} className="shrink-0 text-[#0B6FD4]" />
                </button>
              );
            })}
          </div>
        </article>
      </section>
    </div>
    </LocalizedContent>
  );
}

function Dashboard({
  user,
  activeRole: workspaceRole,
  onLogout,
  onRoleChange,
  language,
  onLanguageChange,
  theme,
  onThemeChange,
}) {
  const allowedDashboardRoles = dashboardRolesForUser(user);
  const activeRole = allowedDashboardRoles.includes(workspaceRole)
    ? workspaceRole
    : roleLabelFromApi(user.role);
  const [activePage, setActivePage] = useState(() =>
    dashboardPageFor(activeRole, readDashboardRoute().page),
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => window.innerWidth >= 768,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [campaignSearchRows, setCampaignSearchRows] = useState([]);
  const [campaignSearchError, setCampaignSearchError] = useState("");
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [dashboardMenuOpen, setDashboardMenuOpen] = useState(false);
  const [isSwitchingDashboard, setIsSwitchingDashboard] = useState(false);
  const [dashboardSwitchError, setDashboardSwitchError] = useState("");
  const searchContainerRef = useRef(null);
  const dashboardMenuRef = useRef(null);
  const isID = language === "Bahasa Indonesia";
  const displayName =
    user.name || user.email?.split("@")[0] || (isID ? "Pengguna" : "User");
  const navSections = roleConfigurations[activeRole].sections;
  const ActiveDashboardIcon = dashboardRoleIcons[activeRole] || Activity;

  const refreshCampaignSearch = () => {
    if (activeRole !== "Marketing") {
      setCampaignSearchRows([]);
      setCampaignSearchError("");
      return;
    }

    try {
      setCampaignSearchRows(loadCampaignDrafts());
      setCampaignSearchError("");
    } catch (error) {
      setCampaignSearchRows([]);
      setCampaignSearchError(
        error instanceof Error ? error.message : "Campaign data could not be read.",
      );
    }
  };

  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const terms = query.split(/\s+/);
    const results = navSections.flatMap((section) =>
      section.items.flatMap((item) => {
        const meta = SEARCH_PAGE_META[item.name] || {
          en: `${item.name} page and available information.`,
          id: `Halaman ${item.name} dan informasi yang tersedia.`,
          keywords: [],
        };
        const description =
          isID ? meta.id : meta.en;
        const searchableText = [
          item.name,
          section.label,
          description,
          ...(meta.keywords || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!terms.every((term) => searchableText.includes(term))) return [];

        const name = item.name.toLowerCase();
        const score = terms.reduce(
          (total, term) =>
            total +
            (name === term ? 20 : name.startsWith(term) ? 12 : name.includes(term) ? 7 : 2),
          0,
        );
        return [{
          key: `page-${item.name}`,
          name: item.name,
          category: section.label,
          description,
          page: item.name,
          icon: item.icon,
          score,
        }];
      }),
    );

    if (activeRole === "Marketing") {
      campaignSearchRows.forEach((campaign) => {
        const description = [campaign.type, campaign.status, campaign.objective]
          .filter(Boolean)
          .join(" · ");
        const searchableText = [
          campaign.name,
          campaign.type,
          campaign.status,
          campaign.objective,
          ...(campaign.channels || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!terms.every((term) => searchableText.includes(term))) return;
        const name = campaign.name.toLowerCase();
        const score = terms.reduce(
          (total, term) =>
            total +
            (name === term ? 22 : name.startsWith(term) ? 14 : name.includes(term) ? 8 : 3),
          0,
        );
        results.push({
          key: `campaign-${campaign.id}`,
          name: campaign.name,
          category: isID ? "Campaign tersimpan" : "Saved campaign",
          description,
          page: "Campaign Management",
          icon: Megaphone,
          score,
        });
      });
    }

    return results.sort((left, right) => right.score - left.score).slice(0, 7);
  }, [activeRole, campaignSearchRows, isID, navSections, searchQuery]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!searchContainerRef.current?.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [searchOpen]);

  useEffect(() => {
    if (!showLogoutConfirmation) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setShowLogoutConfirmation(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [showLogoutConfirmation]);

  useEffect(() => {
    if (!dashboardMenuOpen) return undefined;
    const closeDashboardMenu = (event) => {
      if (!dashboardMenuRef.current?.contains(event.target)) {
        setDashboardMenuOpen(false);
      }
      if (event.type === "keydown" && event.key === "Escape") {
        setDashboardMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", closeDashboardMenu);
    document.addEventListener("keydown", closeDashboardMenu);
    return () => {
      document.removeEventListener("mousedown", closeDashboardMenu);
      document.removeEventListener("keydown", closeDashboardMenu);
    };
  }, [dashboardMenuOpen]);

  const handleSearchInput = (value) => {
    setSearchQuery(value);
    setSearchOpen(true);
    refreshCampaignSearch();
  };

  const allPages = useMemo(
    () =>
      navSections.flatMap((section) => section.items.map((item) => item.name)),
    [navSections],
  );
  const visiblePage = allPages.includes(activePage)
    ? activePage
    : roleConfigurations[activeRole].defaultPage;

  const navigateToPage = (page, { replace = false } = {}) => {
    if (!allPages.includes(page)) return;
    setActivePage(page);
    updateDashboardUrl(activeRole, page, replace);
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const selectDashboard = async (nextRole) => {
    if (
      !roleConfigurations[nextRole] ||
      !dashboardRolesForUser(user).includes(nextRole)
    ) {
      return;
    }
    setDashboardMenuOpen(false);
    if (nextRole === activeRole) return;

    setDashboardSwitchError("");
    setIsSwitchingDashboard(true);
    try {
      await onRoleChange(nextRole);
      const defaultPage = roleConfigurations[nextRole].defaultPage;
      setActivePage(defaultPage);
      setSearchQuery("");
      setSearchOpen(false);
      setCampaignSearchRows([]);
      setCampaignSearchError("");
      if (window.innerWidth < 768) setSidebarOpen(false);
      updateDashboardUrl(nextRole, defaultPage);
    } catch (error) {
      setDashboardSwitchError(
        error instanceof Error ? error.message : "Unable to switch dashboard.",
      );
    } finally {
      setIsSwitchingDashboard(false);
    }
  };

  const navigateFromSearch = (result) => {
    navigateToPage(result.page);
    setSearchQuery("");
    setSearchOpen(false);
    setCampaignSearchRows([]);
  };

  useEffect(() => {
    const route = readDashboardRoute();
    if (route.role !== activeRole || route.page !== visiblePage) {
      updateDashboardUrl(activeRole, visiblePage, true);
    }
  }, [activeRole, visiblePage]);

  useEffect(() => {
    const restoreDashboardRoute = async () => {
      const route = readDashboardRoute();
      const allowedRoles = dashboardRolesForUser(user);
      const nextRole = allowedRoles.includes(route.role)
        ? route.role
        : roleLabelFromApi(user.role);
      const nextPage = dashboardPageFor(nextRole, route.page);
      if (nextRole !== activeRole) {
        try {
          await onRoleChange(nextRole);
        } catch (error) {
          setDashboardSwitchError(
            error instanceof Error
              ? error.message
              : "Unable to restore the requested dashboard.",
          );
          updateDashboardUrl(activeRole, visiblePage, true);
          return;
        }
      }
      setActivePage(nextPage);
      setSearchQuery("");
      setSearchOpen(false);
    };
    window.addEventListener("popstate", restoreDashboardRoute);
    return () => window.removeEventListener("popstate", restoreDashboardRoute);
  }, [activeRole, onRoleChange, user, visiblePage]);

  const renderPage = () => {
    switch (visiblePage) {
      case "Executive Overview":
        if (activeRole === "CRM") return <CRMOverview language={language} />;
        if (activeRole === "Sales") return <SalesOverview language={language} />;
        if (activeRole === "Product") return <ProductOverview language={language} />;
        return activeRole === "Marketing"
          ? <MarketingOverview language={language} />
          : <Overview language={language} onNavigate={navigateToPage} />;
      case "Customers":
        return (
          <Customers
            language={language}
            role={activeRole}
            isDemo={user.is_demo === true}
          />
        );
      case "Customer 360":
        return (
          <Customer360
            language={language}
            role={activeRole}
            isDemo={user.is_demo === true}
          />
        );
      case "Ask the Data":
        return <AskTheData language={language} role={activeRole} />;
      case "Branch & Regional Intelligence":
        return <BranchRegionalIntelligence language={language} role={activeRole} />;
      case "Customer Segmentation":
        return <CRMSegmentation language={language} />;
      case "Customer Lifecycle":
        return <CRMLifecycle language={language} />;
      case "Churn Intelligence":
        return <CRMChurnIntelligence language={language} />;
      case "Renewal & Retention":
        return <CRMRenewalRetention language={language} />;
      case "Customer Action Center":
        return <CRMCustomerActionCenter language={language} />;
      case "Campaign Management":
        return <CampaignManagement language={language} />;
      case "Campaign Performance":
        return <CampaignPerformance language={language} />;
      case "Audience Analytics":
        return <AudienceAnalytics language={language} />;
      case "Channel Analytics":
        return <ChannelAnalytics language={language} />;
      case "Campaign Optimization":
        return <MarketingOptimization language={language} />;
      case "Next Best Offer":
        return activeRole === "Sales"
          ? <SalesNextBestOffer language={language} />
          : <NextBestOffer language={language} />;
      case "Sales Performance":
        return <SalesPerformance language={language} />;
      case "Revenue Analysis":
        return <SalesRevenueAnalysis language={language} />;
      case "Sales Opportunities":
        return <SalesOpportunities language={language} />;
      case "Product Cross-Sell":
        return <ProductCrossSell language={language} />;
      case "Product Performance":
        return <ProductPerformance language={language} />;
      case "Product Portfolio":
        return <ProductPortfolio language={language} />;
      case "Product Analysis":
        return <ProductAnalysis language={language} />;
      case "Product Affinity":
        return <ProductAffinity language={language} />;
      case "Product Eligibility":
        return <ProductEligibility language={language} />;
      case "Product Insights":
        return <ProductInsights language={language} />;
      case "Segments":
        return <Segments language={language} />;
      case "Campaign Optimisation":
        return <CampaignOptimisation language={language} />;
      case "Campaign Studio":
        return <CampaignStudio language={language} />;
      case "CLV & Profitability":
        return activeRole === "CRM"
          ? <CRMCLVProfitability language={language} />
          : <CLVProfitability language={language} />;
      case "Experiments":
        return <Experiments language={language} />;
      case "Revenue Simulator":
        return activeRole === "Sales"
          ? <SalesRevenueSimulator language={language} />
          : <RevenueSimulator language={language} />;
      case "Data & AI Operations":
      case "Data Operations":
        return <DataAIOperations language={language} />;
      case "Governance & Audit":
      case "Audit & Logs":
        return <GovernanceAudit language={language} />;
      case "Settings":
        return (
          <SettingsPage
            language={language}
            onLanguageChange={onLanguageChange}
            theme={theme}
            onThemeChange={onThemeChange}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="dashboard-shell min-h-screen bg-[#F7F8FC] text-[#172033]">
      <style>{`
        html, body, #root {
          width: 100%;
          min-width: 320px;
          min-height: 100%;
          margin: 0 !important;
          padding: 0 !important;
        }
        #root {
          max-width: none !important;
          text-align: left !important;
        }
        .dashboard-shell {
          width: 100%;
          max-width: none;
          min-height: 100vh;
          font-size: 19px;
          text-align: left;
          background: #F7F8FC;
          color: #172033;
        }
        .dashboard-shell .text-xs { font-size: 1rem; line-height: 1.5; }
        .dashboard-shell .text-sm { font-size: 1.15rem; line-height: 1.6; }
        .dashboard-shell .text-base { font-size: 1.2rem; line-height: 1.6; }
        .dashboard-shell .text-xl { font-size: 1.6rem; line-height: 1.35; }
        .dashboard-shell .text-2xl { font-size: 1.9rem; line-height: 1.3; }
        .dashboard-shell .text-3xl { font-size: 2.25rem; line-height: 1.2; }
        .dashboard-shell [class~="text-[10px]"],
        .dashboard-shell [class~="text-[11px]"] { font-size: 0.875rem !important; }
        .dashboard-shell button { line-height: 1.45; }
        .dashboard-shell .dashboard-layout {
          display: flex;
          width: 100%;
          min-width: 0;
        }
        .dashboard-shell .dashboard-sidebar {
          width: 250px !important;
          min-width: 250px !important;
          max-width: 250px !important;
          flex: 0 0 250px !important;
          background: #FFFFFF;
        }
        .dashboard-shell .dashboard-sidebar .text-base { font-size: 0.9rem !important; line-height: 1.4; }
        .dashboard-shell .dashboard-sidebar .text-sm { font-size: 0.78rem !important; line-height: 1.4; }
        .dashboard-shell .dashboard-sidebar .text-xs { font-size: 0.72rem !important; line-height: 1.4; }
        .dashboard-shell .dashboard-sidebar button { line-height: 1.35; }
        .dashboard-shell .dashboard-sidebar .sidebar-active {
          background: #0B3B78 !important;
          color: #FFFFFF !important;
        }
        .dashboard-shell .dashboard-sidebar .sidebar-active > div {
          background: transparent !important;
          color: #FFFFFF !important;
        }
        .dashboard-shell .dashboard-sidebar .sidebar-active:hover { background: #0B3B78 !important; }
        .dashboard-shell .dashboard-sidebar .sidebar-nav-icon {
          width: 2rem;
          height: 2rem;
          border-radius: 0.65rem;
        }
        .dashboard-shell .main-workspace {
          display: block;
          width: auto !important;
          min-width: 0;
          max-width: none !important;
          flex: 1 1 0% !important;
        }
        .dashboard-shell .workspace-content {
          display: block;
          width: 100% !important;
          max-width: none !important;
          min-width: 0;
          margin: 0;
        }
        .dashboard-shell .overview-page {
          display: grid;
          width: 100% !important;
          max-width: none !important;
          min-width: 0;
          margin-left: 0;
          margin-right: 0;
          grid-template-columns: minmax(0, 1fr);
        }
        .dashboard-shell .overview-page article { min-width: 0; }
        .dashboard-shell .overview-page h2 { font-size: 1.35rem; line-height: 1.35; }
        .dashboard-shell .overview-page p { overflow-wrap: anywhere; }
        @media (min-width: 1500px) {
          .dashboard-shell .workspace-content { padding-left: 2.5rem; padding-right: 2.5rem; }
        }
        @media (max-width: 767px) {
          .dashboard-shell { font-size: 15px; }
          .dashboard-shell .dashboard-sidebar {
            display: flex !important;
            position: fixed !important;
            inset: 0 auto 0 0;
            z-index: 50;
            width: min(250px, 84vw) !important;
            min-width: min(250px, 84vw) !important;
            max-width: min(250px, 84vw) !important;
            height: 100dvh;
            max-height: 100dvh;
          }
          .dashboard-shell .main-workspace { width: 100% !important; flex-basis: 100% !important; }
          .dashboard-shell .workspace-content { padding-left: 0.85rem; padding-right: 0.85rem; }
          .dashboard-shell .overview-page { gap: 1rem; }
          .dashboard-shell .overview-page section { min-width: 0; }
        }
        @media (min-width: 768px) and (max-width: 1100px) {
          .dashboard-shell .dashboard-sidebar {
            width: 240px !important; min-width: 240px !important;
            max-width: 240px !important; flex-basis: 240px !important;
          }
        }
      `}</style>
      <div className="dashboard-layout flex min-h-screen w-full">
        {sidebarOpen && (
          <button
            type="button"
            aria-label={isID ? "Tutup navigasi" : "Close navigation"}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-[#0B2340]/35 md:hidden"
          />
        )}
        {sidebarOpen && (
          <aside className="dashboard-sidebar sticky top-0 z-50 hidden h-screen max-h-screen w-[250px] min-w-[250px] shrink-0 self-start overflow-y-auto overscroll-contain border-r border-[#E6EAF0] bg-white px-4 py-5 md:flex md:flex-col">
            <div className="border-b border-[#E6EAF0] px-2 pb-3 pt-1">
              <DashboardBrandLogo />
              <p className="mt-1 text-center text-sm font-extrabold tracking-[0.14em] text-[#172033]">
                V-TEKI
              </p>
              <p className="mt-1 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#7B8495]">
                UKDW × V-TEKI
              </p>
            </div>

            <div className="mt-3 flex-1 space-y-3">
              {navSections.map((section) => (
                <div key={section.label}>
                  <p className="px-3 text-xs font-bold uppercase tracking-[0.12em] text-[#7B8495]">
                    {section.label}
                  </p>
                  <div className="mt-1 space-y-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = visiblePage === item.name;
                      return (
                        <button
                          key={item.name}
                          aria-current={active ? "page" : undefined}
                          onClick={() => {
                            navigateToPage(item.name);
                          }}
                          className={`group flex w-full items-center gap-2.5 rounded-xl px-3 py-1.5 text-left transition ${
                            active
                              ? "sidebar-active shadow-[0_5px_14px_rgba(11,59,120,0.18)]"
                              : "text-[#4B5565] hover:bg-[#F3F6FA] hover:text-[#0B3B78]"
                          }`}
                        >
                          <div
                            className={`sidebar-nav-icon flex shrink-0 items-center justify-center ${active ? "" : "text-[#1455A0]"}`}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-semibold leading-6">
                              {item.name}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-[#E6EAF0] px-1 pt-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF2FF] font-bold text-[#1455A0]">
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#172033]">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-[#7B8495]">
                    {user.role || "Marketing"}
                  </p>
                  <p className="truncate text-xs text-[#7B8495]">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={isID ? "Keluar" : "Sign out"}
                  title={isID ? "Keluar" : "Sign out"}
                  onClick={() => setShowLogoutConfirmation(true)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718198] transition hover:bg-[#FFF0F0] hover:text-[#B42318]"
                >
                  <LogOut size={17} />
                </button>
              </div>
            </div>
          </aside>
        )}

        <main className="main-workspace min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-[#E6EAF0] bg-white/95 backdrop-blur-xl">
            <div className="flex min-h-[78px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  onClick={() => setSidebarOpen((v) => !v)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6EAF0] bg-white text-[#172033] shadow-sm hover:border-[#1455A0] md:hidden lg:inline-flex"
                >
                  <Menu size={20} />
                </button>
                <div className="flex min-w-0 items-center"></div>
              </div>

              <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
                <div
                  className="relative order-3 w-full md:order-none md:w-[min(360px,32vw)]"
                  ref={searchContainerRef}
                >
                  <div className="flex items-center gap-2 rounded-xl border border-[#E6EAF0] bg-white px-3 py-2 shadow-sm focus-within:border-[#1976C9]">
                    <Search size={16} className="shrink-0 text-[#7D8EA4]" />
                    <input
                      type="search"
                      value={searchQuery}
                      aria-label={isID ? "Cari modul atau insight" : "Search modules or insights"}
                      aria-expanded={searchOpen}
                      aria-controls="global-search-results"
                      placeholder={isID ? "Cari modul atau insight..." : "Search modules or insights..."}
                      onFocus={() => {
                        refreshCampaignSearch();
                        setSearchOpen(true);
                      }}
                      onChange={(event) => handleSearchInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          setSearchOpen(false);
                        } else if (event.key === "Enter" && searchResults[0]) {
                          event.preventDefault();
                          navigateFromSearch(searchResults[0]);
                        }
                      }}
                      className="min-w-0 flex-1 appearance-none border-0 bg-transparent text-sm text-[#172033] outline-none placeholder:text-[#7B8495] focus:ring-0"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        aria-label={isID ? "Hapus pencarian" : "Clear search"}
                        onClick={() => {
                          setSearchQuery("");
                          setSearchOpen(true);
                          refreshCampaignSearch();
                        }}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#718198] hover:bg-[#EEF3F8]"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                  {searchOpen && (
                    <div
                      id="global-search-results"
                      role="listbox"
                      aria-label={isID ? "Hasil pencarian" : "Search results"}
                      className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(70vh,460px)] overflow-y-auto rounded-xl border border-[#D5E5F4] bg-white p-2 shadow-[0_16px_40px_rgba(11,35,64,0.16)]"
                    >
                      {!searchQuery.trim() ? (
                        <p className="px-3 py-4 text-sm text-[#718198]">
                          {isID
                            ? "Ketik nama halaman, modul, insight, atau campaign tersimpan."
                            : "Type a page, module, insight, or saved campaign name."}
                        </p>
                      ) : (
                        <>
                          {campaignSearchError && activeRole === "Marketing" && (
                            <p role="alert" className="mb-1 rounded-lg bg-[#FFF8EF] px-3 py-2 text-xs text-[#8A4B08]">
                              {isID ? "Data campaign tidak dapat dibaca:" : "Campaign data could not be read:"}{" "}
                              {campaignSearchError}
                            </p>
                          )}
                          {searchResults.length > 0 ? (
                            searchResults.map((result) => {
                              const Icon = result.icon;
                              return (
                                <button
                                  key={result.key}
                                  type="button"
                                  role="option"
                                  aria-selected="false"
                                  onClick={() => navigateFromSearch(result)}
                                  className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-[#F2F7FC] focus:bg-[#F2F7FC] focus:outline-none"
                                >
                                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FC] text-[#1976C9]">
                                    <Icon size={17} />
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-[#102A43]">
                                      <SearchHighlight text={result.name} query={searchQuery} />
                                    </span>
                                    <span className="mt-0.5 block text-xs font-medium text-[#1976C9]">
                                      {result.category}
                                    </span>
                                    <span className="mt-0.5 block line-clamp-2 text-xs leading-5 text-[#718198]">
                                      {result.description}
                                    </span>
                                  </span>
                                </button>
                              );
                            })
                          ) : (
                            <p className="px-3 py-4 text-sm text-[#718198]">
                              {isID ? "No Results Found — tidak ada hasil yang cocok." : "No Results Found."}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
                <div className="relative" ref={dashboardMenuRef}>
                  <button
                    type="button"
                    aria-label={isID ? "Pilih dashboard" : "Choose dashboard"}
                    aria-haspopup="menu"
                    aria-expanded={dashboardMenuOpen}
                    onClick={() => setDashboardMenuOpen((open) => !open)}
                    className="flex items-center gap-2 rounded-xl border border-[#E6EAF0] bg-white px-3 py-2 text-sm font-semibold text-[#172033] shadow-sm transition hover:border-[#1455A0] hover:bg-[#F7FAFF]"
                  >
                    {isSwitchingDashboard ? (
                      <LoaderCircle size={17} className="animate-spin text-[#1455A0]" />
                    ) : (
                      <ActiveDashboardIcon size={17} className="text-[#1455A0]" />
                    )}
                    <span>{activeRole}</span>
                    <ChevronDown size={15} className={`transition-transform ${dashboardMenuOpen ? "rotate-180" : ""}`} />
                  </button>
                  {dashboardMenuOpen && (
                    <div
                      role="menu"
                      aria-label={isID ? "Dashboard tersedia" : "Available dashboards"}
                      className="absolute right-0 top-full z-[70] mt-2 w-56 origin-top-right rounded-xl border border-[#D5E5F4] bg-white p-2 shadow-[0_16px_40px_rgba(11,35,64,0.16)] transition"
                    >
                      {dashboardRolesForUser(user)
                        .filter((role) => roleConfigurations[role])
                        .map((role) => {
                          const RoleIcon = dashboardRoleIcons[role] || Activity;
                          const selected = role === activeRole;
                          return (
                            <button
                              key={role}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={() => selectDashboard(role)}
                              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-[#F2F7FC] ${
                                selected ? "bg-[#EAF2FF] font-semibold text-[#1455A0]" : "text-[#52677F]"
                              }`}
                            >
                              <RoleIcon size={17} />
                              <span className="flex-1">{role}</span>
                              {selected && <Check size={16} aria-hidden="true" />}
                            </button>
                          );
                        })}
                    </div>
                  )}
                  {isSwitchingDashboard && (
                    <span role="status" className="sr-only">
                      {isID ? "Memuat dashboard" : "Loading dashboard"}
                    </span>
                  )}
                </div>
                {dashboardSwitchError && (
                  <span role="alert" className="text-xs text-[#9F1D1D]">
                    {dashboardSwitchError}
                  </span>
                )}
                <span className="rounded-full border border-[#D8E5F5] bg-[#EAF2FF] px-3 py-1.5 text-xs font-semibold tracking-[0.08em] text-[#1455A0]">
                  {user.is_demo
                    ? isID
                      ? "LOGIN DEMO"
                      : "DEMO LOGIN"
                    : activeRole === "Marketing" ||
                        activeRole === "CRM" ||
                        activeRole === "Sales" ||
                        activeRole === "Product"
                      ? "API INTEGRATED"
                      : isID
                        ? "DATA DEMO SINTETIS"
                        : "SYNTHETIC DEMO DATA"}
                </span>
                <button
                  onClick={() =>
                    onLanguageChange(
                      language === "Bahasa Indonesia"
                        ? "English"
                        : "Bahasa Indonesia",
                    )
                  }
                  className="rounded-xl border border-[#E6EAF0] bg-white px-4 py-2 text-sm font-semibold shadow-sm hover:border-[#1455A0]"
                >
                  {language === "Bahasa Indonesia" ? "EN" : "ID"}
                </button>
                <button className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6EAF0] bg-white shadow-sm hover:border-[#1455A0]">
                  <Bell size={18} />
                </button>
              </div>
            </div>
          </header>

          <div className="workspace-content mx-auto w-full max-w-none min-w-0 px-4 py-5 sm:px-6 md:px-7 lg:px-8 2xl:px-9 lg:py-6">
            {renderPage()}
            {!allPages.includes(visiblePage) && (
              <div className="rounded-3xl border border-[#DFE8F0] bg-white p-8 shadow-[0_12px_30px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43]">
                <h2 className="text-2xl font-bold">{visiblePage}</h2>
                <p className="mt-3 text-[#6F8196] dark:text-[#A8BBD0]">
                  {isID
                    ? "Halaman ini sedang disiapkan."
                    : "This page is being prepared."}
                </p>
              </div>
            )}
            <footer className="mt-8 pb-4 text-xs text-[#8A9AAE] dark:text-[#A8BBD0]">
              {isID
                ? "Customer & Revenue Intelligence · UKDW × V-TEKI · Ruang kerja demo"
                : "Customer & Revenue Intelligence · UKDW × V-TEKI · Demo workspace"}
            </footer>
          </div>
        </main>
      </div>
      {showLogoutConfirmation && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0B2340]/35 px-4 py-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirmation-title"
            className="w-full max-w-sm rounded-2xl border border-[#D5E5F4] bg-white p-5 shadow-[0_20px_60px_rgba(11,35,64,0.22)]"
          >
            <h2 id="logout-confirmation-title" className="text-lg font-semibold text-[#102A43]">
              {isID ? "Keluar dari V-TEKI?" : "Sign out of V-TEKI?"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#52677F]">
              {isID
                ? `Anda akan keluar dari akun ${displayName} (${user.email}).`
                : `You will sign out of ${displayName} (${user.email}).`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLogoutError("");
                  setShowLogoutConfirmation(false);
                }}
                className="rounded-lg border border-[#DCE3EC] px-4 py-2 text-sm font-semibold text-[#52677F] hover:bg-[#F7F9FC]"
              >
                {isID ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  setLogoutError("");
                  try {
                    await onLogout();
                    setShowLogoutConfirmation(false);
                  } catch (error) {
                    setLogoutError(error.message);
                  }
                }}
                className="rounded-lg bg-[#0B3B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1455A0]"
              >
                {isID ? "Keluar" : "Sign out"}
              </button>
            </div>
            {logoutError && (
              <p role="alert" className="mt-3 text-sm text-[#9F1D1D]">
                {logoutError}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function AuthenticatedApp() {
  const [user, setUser] = useState(null);
  const [activeDashboard, setActiveDashboard] = useState(() => {
    const routeRole = readDashboardRoute().role;
    if (roleConfigurations[routeRole]) return routeRole;
    return savedDashboardRole();
  });
  const [authStatus, setAuthStatus] = useState("checking");
  const [authNotice, setAuthNotice] = useState("");
  const [language, setLanguage] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("capstone-dashboard-settings-v1") || "{}",
      );
      return saved.language || "Bahasa Indonesia";
    } catch {
      return "Bahasa Indonesia";
    }
  });
  // Tampilan aplikasi dibuat tetap terang agar logo dan seluruh konten konsisten.
  const theme = "Light";
  const onThemeChange = () => {};

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setAuthStatus("anonymous");
      setAuthNotice(
        "Your session expired or is no longer valid. Please sign in again.",
      );
    };
    window.addEventListener("vteki:unauthorized", handleUnauthorized);

    getCurrentUser()
      .then((response) => {
        const account = response.data.user;
        const dashboardRole = account.is_demo
          ? roleLabelFromApi(account.role)
          : preferredDashboardForUser(account);
        setActiveDashboard(dashboardRole);
        saveDashboardRole(dashboardRole);
        setUser({
          ...account,
          role: roleLabelFromApi(account.role),
        });
        setAuthStatus("authenticated");
        setAuthNotice("");
      })
      .catch(() => {
        clearAuthSession();
        setUser(null);
        setAuthStatus("anonymous");
        setAuthNotice(
          "Your session expired or is no longer valid. Please sign in again.",
        );
      });

    return () => {
      window.removeEventListener("vteki:unauthorized", handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    const session = getAuthSession();
    if (!session) return undefined;
    const timeout = window.setTimeout(
      expireAuthSession,
      Math.max(0, session.expiresAt - Date.now()),
    );
    return () => window.clearTimeout(timeout);
  }, [user]);

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "light";
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "capstone-dashboard-settings-v1",
      JSON.stringify({ language }),
    );
  }, [language]);

  const handleLogin = async (credentials) => {
    const response =
      credentials.mode === "demo"
        ? await loginDemoRequest(credentials.role)
        : await loginRequest(credentials);
    const account = response.data.user;
    const roleLabel = roleLabelFromApi(account.role);
    saveAuthSession(response.data.expires_in);
    setActiveDashboard(roleLabel);
    saveDashboardRole(roleLabel);
    setUser({ ...account, role: roleLabel });
    setAuthStatus("authenticated");
    setAuthNotice("");
  };

  const handleLogout = async () => {
    await logoutRequest();
    clearAuthSession();
    setUser(null);
    setAuthStatus("anonymous");
    setAuthNotice("");
  };

  const handleRoleChange = useCallback(async (requestedRole) => {
    if (!user || !dashboardRolesForUser(user).includes(requestedRole)) return;
    if (user.is_demo) {
      const response = await requestRoleSwitch(requestedRole.toLowerCase());
      const account = response.data.user;
      saveAuthSession(response.data.expires_in);
      setUser({ ...account, role: roleLabelFromApi(account.role) });
    }
    setActiveDashboard(requestedRole);
    saveDashboardRole(requestedRole);
  }, [user]);

  if (authStatus === "checking") {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center bg-[#F2F6FA] text-sm font-semibold text-[#38536E]">
        Checking session...
      </div>
    );
  }

  return user && authStatus === "authenticated" ? (
    <Dashboard
      user={user}
      activeRole={activeDashboard || user.role}
      onLogout={handleLogout}
      onRoleChange={handleRoleChange}
      language={language}
      onLanguageChange={setLanguage}
      theme={theme}
      onThemeChange={onThemeChange}
    />
  ) : (
    <LoginPage
      onLogin={handleLogin}
      language={language}
      authNotice={authNotice}
      demoLoginEnabled={
        import.meta.env.VITE_DEMO_LOGIN_ENABLED === "true"
      }
    />
  );
}

function App() {
  if (PUBLIC_DEMO_MODE) return <PublicDemoDashboard />;
  return <AuthenticatedApp />;
}

export default App;
