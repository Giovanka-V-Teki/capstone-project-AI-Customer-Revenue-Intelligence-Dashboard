import { useMemo, useState } from "react";
import {
  Search,
  Download,
  SlidersHorizontal,
  Users,
  Target,
  ShieldCheck,
  Wallet,
  ChevronDown,
  Info,
  AlertTriangle,
  CheckCircle2,
  ArrowUpDown,
  RotateCcw,
  Eye,
  X,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";

const sample = [
  {
    id: "CUST-0001",
    name: "Customer Demo 001",
    lifecycle: "At Risk",
    churn: "High",
    score: 0.86,
    clv: "High",
    action: "RENEWAL_REMINDER",
    priority: "High",
    eligible: true,
    reason: "Eligible and within reminder window",
    probability: 0.5485,
    ev: 204584,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0002",
    name: "Customer Demo 002",
    lifecycle: "Active",
    churn: "Medium",
    score: 0.52,
    clv: "Medium",
    action: "RETENTION",
    priority: "Medium",
    eligible: true,
    reason: "Eligible for retention action",
    probability: 0.5811,
    ev: 217066,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0003",
    name: "Customer Demo 003",
    lifecycle: "Churned",
    churn: "High",
    score: 0.94,
    clv: "Low",
    action: "NO_ACTION",
    priority: "Low",
    eligible: false,
    reason: "Membership expired",
    probability: 0,
    ev: 0,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0004",
    name: "Customer Demo 004",
    lifecycle: "At Risk",
    churn: "High",
    score: 0.79,
    clv: "High",
    action: "RENEWAL_REMINDER",
    priority: "High",
    eligible: false,
    reason: "Outside reminder day",
    probability: 0.4401,
    ev: 167709,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0005",
    name: "Customer Demo 005",
    lifecycle: "Dormant",
    churn: "High",
    score: 0.91,
    clv: "Medium",
    action: "NO_ACTION",
    priority: "Low",
    eligible: false,
    reason: "Personalization blocked",
    probability: 0,
    ev: 0,
    consent: "Opt-out",
    complaint: false,
  },
  {
    id: "CUST-0006",
    name: "Customer Demo 006",
    lifecycle: "Active",
    churn: "Low",
    score: 0.24,
    clv: "High",
    action: "RETENTION",
    priority: "Medium",
    eligible: true,
    reason: "Eligible for retention action",
    probability: 0.5811,
    ev: 217066,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0007",
    name: "Customer Demo 007",
    lifecycle: "At Risk",
    churn: "High",
    score: 0.82,
    clv: "High",
    action: "NO_ACTION",
    priority: "Low",
    eligible: false,
    reason: "Open complaint",
    probability: 0,
    ev: 0,
    consent: "Opt-in",
    complaint: true,
  },
  {
    id: "CUST-0008",
    name: "Customer Demo 008",
    lifecycle: "Reactivated",
    churn: "Medium",
    score: 0.43,
    clv: "Medium",
    action: "WIN_BACK",
    priority: "Medium",
    eligible: false,
    reason: "Win-back not eligible",
    probability: 0,
    ev: 0,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0009",
    name: "Customer Demo 009",
    lifecycle: "Loyal",
    churn: "Low",
    score: 0.18,
    clv: "High",
    action: "RETENTION",
    priority: "Medium",
    eligible: true,
    reason: "Eligible for retention action",
    probability: 0.62,
    ev: 231000,
    consent: "Opt-in",
    complaint: false,
  },
  {
    id: "CUST-0010",
    name: "Customer Demo 010",
    lifecycle: "Other",
    churn: "Medium",
    score: 0.57,
    clv: "Medium",
    action: "NO_ACTION",
    priority: "Low",
    eligible: false,
    reason: "No qualifying action",
    probability: 0,
    ev: 0,
    consent: "Opt-out",
    complaint: false,
  },
];
const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
const fmt = (n) => new Intl.NumberFormat("id-ID").format(n);

function Metric({ icon: Icon, label, value, note }) {
  return (
    <div className="bg-white border border-[#E3E8EF] rounded-lg p-5 shadow-sm">
      <div className="flex justify-between">
        <span className="text-xs tracking-wider font-semibold text-[#5A6B80]">
          {label}
        </span>
        <Icon size={19} className="text-[#0868B2]" />
      </div>
      <div className="text-2xl font-semibold text-[#011D3F] mt-4">{value}</div>
      <p className="text-xs text-[#8290A1] mt-2">{note}</p>
    </div>
  );
}
function Select({ value, onChange, options, language }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none bg-white border border-[#DCE3EC] rounded-md px-3 py-2.5 pr-8 text-sm outline-none focus:border-[#0868B2]"
      >
        {options.map((x) => (
          <option key={x} value={x}>
            {translateText(x, language)}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8290A1] pointer-events-none"
      />
    </div>
  );
}
function Status({ good, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${good ? "bg-[#E8F5EF] text-[#16805D]" : "bg-[#FFF3E8] text-[#B45309]"}`}
    >
      {good ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}{" "}
      {children}
    </span>
  );
}

export default function CampaignOptimisation({ language = "English" }) {
  const [search, setSearch] = useState("");
  const [eligibility, setEligibility] = useState("All");
  const [lifecycle, setLifecycle] = useState("All");
  const [action, setAction] = useState("All");
  const [priority, setPriority] = useState("All");
  const [sort, setSort] = useState("ev");
  const [selected, setSelected] = useState(null);
  const [showNote, setShowNote] = useState(true);

  const rows = useMemo(() => {
    const result = sample.filter((r) => {
      const q = search.toLowerCase();
      return (
        (!q || `${r.id} ${r.name}`.toLowerCase().includes(q)) &&
        (eligibility === "All" ||
          (eligibility === "Eligible" ? r.eligible : !r.eligible)) &&
        (lifecycle === "All" || r.lifecycle === lifecycle) &&
        (action === "All" || r.action === action) &&
        (priority === "All" || r.priority === priority)
      );
    });
    return result.sort((a, b) =>
      sort === "ev"
        ? b.ev - a.ev
        : sort === "score"
          ? b.score - a.score
          : a.name.localeCompare(b.name),
    );
  }, [search, eligibility, lifecycle, action, priority, sort]);

  const exportCsv = () => {
    const headers = [
      "customer_id",
      "customer_name",
      "lifecycle_stage",
      "churn_risk",
      "churn_score",
      "recommended_action",
      "action_priority",
      "campaign_eligible",
      "eligibility_reason",
      "probability",
      "expected_value_rp",
    ];
    const data = rows.map((r) => [
      r.id,
      r.name,
      r.lifecycle,
      r.churn,
      r.score,
      r.action,
      r.priority,
      r.eligible,
      r.reason,
      r.probability,
      r.ev,
    ]);
    const csv = [headers, ...data]
      .map((row) =>
        row.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign-optimisation-demo.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const eligible = sample.filter((r) => r.eligible);
  return (
    <LocalizedContent language={language}>
    <div className="space-y-7">
      <header>
        <p className="text-xs tracking-widest font-bold text-[#0868B2] mb-2">
          CUSTOMER & REVENUE INTELLIGENCE
        </p>
        <h1 className="text-3xl font-semibold text-[#011D3F]">
          Campaign Optimisation
        </h1>
        <p className="text-sm text-[#5A6B80] mt-2">
          Prioritise customer actions using eligibility, lifecycle, churn risk
          and expected value.
        </p>
      </header>

      {showNote && (
        <div className="bg-[#EDF4FA] border border-[#C7D8E8] rounded-lg p-4 flex gap-3">
          <Info size={19} className="text-[#0868B2] shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#011D3F]">
              Frontend demonstration data
            </p>
            <p className="text-xs text-[#52677F] mt-1 leading-5">
              Rows below are illustrative sample records for testing the
              interface, not live decisions from DuckDB. Project audit figures
              (50,000 decisions, 499 ineligible win-back and 453 open
              complaints) will be connected to the backend later.
            </p>
          </div>
          <button onClick={() => setShowNote(false)}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Metric
          icon={Users}
          label="SAMPLE CUSTOMERS"
          value={fmt(sample.length)}
          note="Records in this UI preview"
        />
        <Metric
          icon={ShieldCheck}
          label="ELIGIBLE SAMPLE"
          value={fmt(eligible.length)}
          note="Sample records passing eligibility"
        />
        <Metric
          icon={Wallet}
          label="SAMPLE EXPECTED VALUE"
          value={money(eligible.reduce((s, r) => s + r.ev, 0))}
          note="Sum of illustrative eligible rows"
        />
        <Metric
          icon={Target}
          label="NOT ELIGIBLE SAMPLE"
          value={fmt(sample.length - eligible.length)}
          note="Review the decision reason"
        />
      </div>

      <section className="bg-white border border-[#E3E8EF] rounded-lg p-5">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal size={18} className="text-[#0868B2]" />
          <h2 className="font-semibold text-[#011D3F]">Campaign Filters</h2>
          <button
            onClick={() => {
              setSearch("");
              setEligibility("All");
              setLifecycle("All");
              setAction("All");
              setPriority("All");
              setSort("ev");
            }}
            className="ml-auto text-xs text-[#0868B2] flex items-center gap-1"
          >
            <RotateCcw size={13} /> Reset filters
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          <div>
            <label className="block text-[10px] font-bold tracking-wider text-[#5A6B80] mb-2">
              SEARCH CUSTOMER
            </label>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ID or name"
                className="w-full border border-[#DCE3EC] rounded-md py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-wider text-[#5A6B80] mb-2">
              ELIGIBILITY
            </label>
            <Select
              language={language}
              value={eligibility}
              onChange={setEligibility}
              options={["All", "Eligible", "Not eligible"]}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-wider text-[#5A6B80] mb-2">
              LIFECYCLE
            </label>
            <Select
              language={language}
              value={lifecycle}
              onChange={setLifecycle}
              options={[
                "All",
                "New",
                "Active",
                "Loyal",
                "At Risk",
                "Dormant",
                "Churned",
                "Reactivated",
                "Other",
              ]}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-wider text-[#5A6B80] mb-2">
              RECOMMENDED ACTION
            </label>
            <Select
              language={language}
              value={action}
              onChange={setAction}
              options={[
                "All",
                "RENEWAL_REMINDER",
                "RETENTION",
                "WIN_BACK",
                "NO_ACTION",
              ]}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold tracking-wider text-[#5A6B80] mb-2">
              PRIORITY
            </label>
            <Select
              language={language}
              value={priority}
              onChange={setPriority}
              options={["All", "High", "Medium", "Low"]}
            />
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#E3E8EF] rounded-lg overflow-hidden">
        <div className="p-5 border-b border-[#E3E8EF] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-[#011D3F]">
              Customer Action Recommendations
            </h2>
            <p className="text-xs text-[#8290A1] mt-1">
              {rows.length} sample records match the selected filters.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <ArrowUpDown size={14} />
            <select
              language={language}
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="border border-[#DCE3EC] rounded-md px-2 py-2 bg-white"
            >
              <option value="ev">Sort: Expected value</option>
              <option value="score">Sort: Churn score</option>
              <option value="name">Sort: Customer name</option>
            </select>
            <button
              onClick={exportCsv}
              className="flex items-center gap-2 bg-[#011D3F] text-white px-3 py-2 rounded-md text-xs font-semibold"
            >
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm whitespace-nowrap">
            <thead className="bg-[#F8FAFC] text-[10px] tracking-wider text-[#5A6B80]">
              <tr>
                {[
                  "CUSTOMER",
                  "LIFECYCLE",
                  "CHURN",
                  "RECOMMENDED ACTION",
                  "PRIORITY",
                  "ELIGIBILITY",
                  "PROBABILITY",
                  "EXPECTED VALUE",
                  "DETAIL",
                ].map((x) => (
                  <th key={x} className="text-left p-4">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                >
                  <td className="p-4">
                    <span className="font-semibold text-[#011D3F]">
                      {r.name}
                    </span>
                    <span className="block text-xs text-[#8290A1] mt-1">
                      {r.id}
                    </span>
                  </td>
                  <td className="p-4">{r.lifecycle}</td>
                  <td className="p-4">
                    <span
                      className={`font-semibold ${r.churn === "High" ? "text-[#B45309]" : r.churn === "Medium" ? "text-[#0868B2]" : "text-[#16805D]"}`}
                    >
                      {r.churn}
                    </span>
                    <span className="block text-xs text-[#8290A1] mt-1">
                      {Math.round(r.score * 100)} score
                    </span>
                  </td>
                  <td className="p-4 text-xs font-semibold text-[#173D68]">
                    {r.action}
                  </td>
                  <td className="p-4">{r.priority}</td>
                  <td className="p-4">
                    <Status good={r.eligible}>
                      {r.eligible ? "Eligible" : "Not eligible"}
                    </Status>
                  </td>
                  <td className="p-4 tabular-nums">
                    {(r.probability * 100).toFixed(1)}%
                  </td>
                  <td className="p-4 font-semibold tabular-nums">
                    {money(r.ev)}
                  </td>
                  <td className="p-4">
                    <button
                      onClick={() => setSelected(r)}
                      className="text-[#0868B2] hover:underline text-xs font-semibold"
                    >
                      View reason
                    </button>
                  </td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan="9" className="text-center p-12 text-[#8290A1]">
                    No sample customers match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="bg-white border border-[#E3E8EF] rounded-lg p-5">
          <h2 className="font-semibold text-[#011D3F]">
            Eligibility Decision Guide
          </h2>
          <p className="text-xs text-[#8290A1] mt-1">
            Reason codes used in the project decision logic.
          </p>
          <div className="mt-4 space-y-3">
            {[
              [
                "OUTSIDE_REMINDER_DAY",
                "Pelanggan berada di luar hari pengingat yang ditentukan.",
              ],
              [
                "NO_ACTION – MEMBERSHIP_EXPIRED",
                "Membership sudah kedaluwarsa sehingga tidak diberi tindakan renewal.",
              ],
              [
                "PERSONALIZATION_BLOCKED",
                "Kontak personalisasi diblokir, misalnya karena consent.",
              ],
              [
                "OPEN_COMPLAINT",
                "Pelanggan memiliki keluhan terbuka sehingga perlu ditangani terlebih dahulu.",
              ],
              [
                "WIN_BACK_NOT_ELIGIBLE",
                "Pelanggan belum memenuhi syarat tindakan win-back.",
              ],
            ].map(([code, desc]) => (
              <div
                key={code}
                className="border-b border-[#E3E8EF] pb-3 last:border-0"
              >
                <p className="text-xs font-bold text-[#173D68]">{code}</p>
                <p className="text-xs text-[#687A90] mt-1 leading-5">{desc}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="bg-white border border-[#E3E8EF] rounded-lg p-5">
          <h2 className="font-semibold text-[#011D3F]">
            Business Rules & Interpretation
          </h2>
          <div className="mt-4 space-y-3 text-sm text-[#5A6B80] leading-6">
            <p>
              <strong className="text-[#011D3F]">Eligibility first.</strong>{" "}
              High churn score does not automatically mean a customer can be
              contacted. Consent, open complaints, reminder timing and
              action-specific rules must be checked.
            </p>
            <p>
              <strong className="text-[#011D3F]">Expected value.</strong>{" "}
              Probability and expected value should come from the renewal model
              and database-derived parameters, not manually assigned frontend
              values.
            </p>
            <p>
              <strong className="text-[#011D3F]">
                No action is a decision.
              </strong>{" "}
              Customers marked NO_ACTION should retain their reason code for
              auditability.
            </p>
          </div>
        </section>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#011D3F]/40 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white w-full max-w-xl rounded-xl shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                  CUSTOMER DECISION DETAIL
                </p>
                <h2 className="text-xl font-semibold text-[#011D3F] mt-2">
                  {selected.name}
                </h2>
                <p className="text-xs text-[#8290A1] mt-1">{selected.id}</p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 my-5">
              {[
                ["Recommended action", selected.action],
                [
                  "Eligibility",
                  selected.eligible ? "Eligible" : "Not eligible",
                ],
                ["Probability", `${(selected.probability * 100).toFixed(1)}%`],
                ["Expected value", money(selected.ev)],
              ].map(([label, value]) => (
                <div key={label} className="bg-[#F5F7FA] rounded-lg p-4">
                  <p className="text-xs text-[#8290A1]">{label}</p>
                  <p className="font-semibold text-sm mt-2">{value}</p>
                </div>
              ))}
            </div>
            <div className="border border-[#E3E8EF] rounded-lg p-4">
              <p className="text-xs font-bold tracking-wider text-[#5A6B80]">
                ELIGIBILITY REASON
              </p>
              <p className="text-sm text-[#011D3F] mt-2">{selected.reason}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div>
                <span className="text-xs text-[#8290A1]">
                  Marketing consent
                </span>
                <p className="font-medium mt-1">{selected.consent}</p>
              </div>
              <div>
                <span className="text-xs text-[#8290A1]">Open complaint</span>
                <p className="font-medium mt-1">
                  {selected.complaint ? "Yes" : "No"}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-[#8290A1] mt-5">
              Illustrative frontend record. Verify final decision and reason
              against backend output.
            </p>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
