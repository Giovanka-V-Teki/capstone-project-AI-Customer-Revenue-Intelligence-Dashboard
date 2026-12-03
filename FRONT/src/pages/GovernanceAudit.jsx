import { useMemo, useState } from "react";
import {
  ShieldCheck,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  Search,
  Download,
  Filter,
  Eye,
  X,
  LockKeyhole,
  MessageSquareWarning,
  FileCheck2,
  Clock3,
  ChevronDown,
  Info,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";

const auditRows = [
  {
    id: "AUD-0001",
    customer: "Customer Demo 001",
    customerId: "CUST-0001",
    action: "RENEWAL_REMINDER",
    eligible: true,
    reason: "ELIGIBLE",
    lifecycle: "At Risk",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:15",
    detail:
      "Customer passed the configured consent, complaint and reminder-window checks. Renewal reminder is eligible according to the current rule output.",
  },
  {
    id: "AUD-0002",
    customer: "Customer Demo 002",
    customerId: "CUST-0002",
    action: "NO_ACTION",
    eligible: false,
    reason: "OUTSIDE_REMINDER_DAY",
    lifecycle: "Active",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:16",
    detail:
      "Customer was not in the configured reminder-day window at the evaluation time.",
  },
  {
    id: "AUD-0003",
    customer: "Customer Demo 003",
    customerId: "CUST-0003",
    action: "NO_ACTION",
    eligible: false,
    reason: "MEMBERSHIP_EXPIRED",
    lifecycle: "Churned",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:17",
    detail:
      "Membership status did not meet the configured renewal rule. No action was recommended.",
  },
  {
    id: "AUD-0004",
    customer: "Customer Demo 004",
    customerId: "CUST-0004",
    action: "NO_ACTION",
    eligible: false,
    reason: "PERSONALIZATION_BLOCKED",
    lifecycle: "At Risk",
    consent: "Opt-out",
    complaint: "None",
    date: "2026-06-29 09:18",
    detail:
      "Personalization or contact permission was not available. The system blocks contact rather than bypassing consent.",
  },
  {
    id: "AUD-0005",
    customer: "Customer Demo 005",
    customerId: "CUST-0005",
    action: "NO_ACTION",
    eligible: false,
    reason: "OPEN_COMPLAINT",
    lifecycle: "Dormant",
    consent: "Granted",
    complaint: "Open",
    date: "2026-06-29 09:19",
    detail:
      "An open complaint exists. Customer contact for promotional or renewal action is held until the complaint is resolved according to policy.",
  },
  {
    id: "AUD-0006",
    customer: "Customer Demo 006",
    customerId: "CUST-0006",
    action: "WIN_BACK",
    eligible: false,
    reason: "WIN_BACK_NOT_ELIGIBLE",
    lifecycle: "Reactivated",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:20",
    detail:
      "The proposed win-back action did not pass the configured eligibility conditions.",
  },
  {
    id: "AUD-0007",
    customer: "Customer Demo 007",
    customerId: "CUST-0007",
    action: "RETENTION",
    eligible: true,
    reason: "ELIGIBLE",
    lifecycle: "Loyal",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:21",
    detail: "Customer meets the sample retention eligibility conditions.",
  },
  {
    id: "AUD-0008",
    customer: "Customer Demo 008",
    customerId: "CUST-0008",
    action: "NO_ACTION",
    eligible: false,
    reason: "CONTACT_FREQUENCY_LIMIT",
    lifecycle: "Active",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:22",
    detail:
      "Contact frequency safeguard prevents another message within the configured contact interval.",
  },
  {
    id: "AUD-0009",
    customer: "Customer Demo 009",
    customerId: "CUST-0009",
    action: "RENEWAL_REMINDER",
    eligible: true,
    reason: "ELIGIBLE",
    lifecycle: "At Risk",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:23",
    detail: "Customer passed the sample renewal eligibility checks.",
  },
  {
    id: "AUD-0010",
    customer: "Customer Demo 010",
    customerId: "CUST-0010",
    action: "NO_ACTION",
    eligible: false,
    reason: "NO_ACTION_REQUIRED",
    lifecycle: "Other",
    consent: "Granted",
    complaint: "None",
    date: "2026-06-29 09:24",
    detail:
      "No campaign action is recommended for this customer in the current evaluation.",
  },
];
const reasonDefinitions = [
  [
    "OUTSIDE_REMINDER_DAY",
    "Pelanggan berada di luar hari pemicu reminder yang ditentukan.",
  ],
  [
    "MEMBERSHIP_EXPIRED",
    "Status membership tidak memenuhi aturan renewal saat evaluasi.",
  ],
  ["PERSONALIZATION_BLOCKED", "Izin personalisasi atau kontak tidak tersedia."],
  [
    "OPEN_COMPLAINT",
    "Terdapat keluhan terbuka yang perlu ditangani terlebih dahulu.",
  ],
  [
    "WIN_BACK_NOT_ELIGIBLE",
    "Pelanggan tidak memenuhi persyaratan aksi win-back.",
  ],
  [
    "CONTACT_FREQUENCY_LIMIT",
    "Batas frekuensi kontak mencegah pengiriman pesan berikutnya.",
  ],
  [
    "NO_ACTION_REQUIRED",
    "Tidak ada tindakan yang direkomendasikan pada evaluasi ini.",
  ],
];
const inputClass =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]";
function Status({ eligible }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${eligible ? "bg-[#E8F5EF] text-[#16805D]" : "bg-[#FFF3E8] text-[#B45309]"}`}
    >
      {eligible ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}{" "}
      {eligible ? "Eligible" : "Not eligible"}
    </span>
  );
}
function Metric({ icon: Icon, label, value, note }) {
  return (
    <div className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-[#5A6B80]">
          {label}
        </span>
        <Icon size={19} className="text-[#0868B2]" />
      </div>
      <div className="mt-4 text-2xl font-semibold text-[#011D3F]">{value}</div>
      <p className="mt-2 text-xs text-[#8290A1]">{note}</p>
    </div>
  );
}

export default function GovernanceAudit({ language = "English" }) {
  const [tab, setTab] = useState("Decision Audit");
  const [query, setQuery] = useState("");
  const [eligibility, setEligibility] = useState("All");
  const [reason, setReason] = useState("All");
  const [selected, setSelected] = useState(null);
  const [showNotice, setShowNotice] = useState(true);

  const filtered = useMemo(
    () =>
      auditRows.filter(
        (r) =>
          (!query ||
            `${r.id} ${r.customer} ${r.customerId} ${r.action} ${r.reason}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (eligibility === "All" ||
            (eligibility === "Eligible" ? r.eligible : !r.eligible)) &&
          (reason === "All" || r.reason === reason),
      ),
    [query, eligibility, reason],
  );

  const exportCsv = () => {
    const headers = [
      "audit_id",
      "customer",
      "customer_id",
      "action",
      "eligible",
      "reason_code",
      "lifecycle",
      "consent",
      "complaint",
      "evaluated_at",
    ];
    const csv = [
      headers,
      ...filtered.map((r) => [
        r.id,
        r.customer,
        r.customerId,
        r.action,
        r.eligible,
        r.reason,
        r.lifecycle,
        r.consent,
        r.complaint,
        r.date,
      ]),
    ]
      .map((row) =>
        row.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "governance-decision-audit-demo.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <LocalizedContent language={language}>
    <div className="space-y-7">
      <header>
        <p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">
          CUSTOMER & REVENUE INTELLIGENCE
        </p>
        <h1 className="text-3xl font-semibold text-[#011D3F]">
          Governance & Audit
        </h1>
        <p className="mt-2 text-sm text-[#5A6B80]">
          Review decision traceability, eligibility safeguards, consent handling
          and reason codes.
        </p>
      </header>

      {showNotice && (
        <div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
          <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#011D3F]">
              Audit interface demonstration
            </p>
            <p className="mt-1 text-xs leading-5 text-[#52677F]">
              The sample audit rows illustrate the structure and interpretation
              of decision records. They are not the actual 50,000-row DuckDB
              decision output. The known project validation figures (499
              win-back not eligible and 453 open complaints) are shown as
              project audit context. Live audit records will be loaded from
              FastAPI later.
            </p>
          </div>
          <button onClick={() => setShowNotice(false)}>
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={ClipboardList}
          label="DECISION OUTPUT"
          value="50,000"
          note="Project decision records"
        />
        <Metric
          icon={AlertTriangle}
          label="WIN-BACK NOT ELIGIBLE"
          value="499"
          note="Known validation result"
        />
        <Metric
          icon={MessageSquareWarning}
          label="OPEN COMPLAINTS"
          value="453"
          note="Known validation result"
        />
        <Metric
          icon={ShieldCheck}
          label="AUDIT SAMPLE ROWS"
          value={auditRows.length}
          note="Illustrative rows in this interface"
        />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC]">
        {[
          "Decision Audit",
          "Reason Codes",
          "Consent & Safeguards",
          "Audit Principles",
        ].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === t ? "border-[#0868B2] text-[#0868B2]" : "border-transparent text-[#5A6B80] hover:text-[#011D3F]"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Decision Audit" && (
        <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
          <div className="border-b border-[#E3E8EF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[#011D3F]">
                  Decision audit trail
                </h2>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {filtered.length} illustrative records match the filters
                </p>
              </div>
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-md bg-[#011D3F] px-3 py-2 text-xs font-semibold text-white"
              >
                <Download size={14} /> Export CSV
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="relative md:col-span-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search customer, ID, action..."
                  className={`${inputClass} pl-9`}
                />
              </div>
              <select
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                className={inputClass}
              >
                <option>All</option>
                <option>Eligible</option>
                <option>Not eligible</option>
              </select>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={inputClass}
              >
                <option value="All">All reason codes</option>
                {reasonDefinitions.map(([code]) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm">
              <thead className="bg-[#F8FAFC] text-[10px] tracking-wider text-[#5A6B80]">
                <tr>
                  {[
                    "AUDIT ID",
                    "CUSTOMER",
                    "ACTION",
                    "ELIGIBILITY",
                    "REASON CODE",
                    "CONSENT",
                    "COMPLAINT",
                    "EVALUATED AT",
                    "DETAIL",
                  ].map((x) => (
                    <th key={x} className="p-4 text-left">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                  >
                    <td className="p-4 font-semibold text-[#173D68]">{r.id}</td>
                    <td className="p-4">
                      <strong className="text-[#011D3F]">{r.customer}</strong>
                      <span className="mt-1 block text-xs text-[#8290A1]">
                        {r.customerId}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-semibold">{r.action}</td>
                    <td className="p-4">
                      <Status eligible={r.eligible} />
                    </td>
                    <td className="p-4 text-xs text-[#5A6B80]">{r.reason}</td>
                    <td className="p-4 text-xs">{r.consent}</td>
                    <td className="p-4 text-xs">{r.complaint}</td>
                    <td className="p-4 text-xs text-[#8290A1]">{r.date}</td>
                    <td className="p-4">
                      <button
                        onClick={() => setSelected(r)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0868B2] hover:underline"
                      >
                        <Eye size={13} /> View
                      </button>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td colSpan="9" className="p-10 text-center text-[#8290A1]">
                      No audit records match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "Reason Codes" && (
        <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
          <h2 className="font-semibold text-[#011D3F]">
            Decision reason code dictionary
          </h2>
          <p className="mt-1 text-xs text-[#8290A1]">
            Human-readable explanation for why a customer is or is not
            recommended for action.
          </p>
          <div className="mt-5 space-y-3">
            {reasonDefinitions.map(([code, desc]) => (
              <div
                key={code}
                className="rounded-lg border border-[#E3E8EF] p-4"
              >
                <p className="text-sm font-bold text-[#173D68]">{code}</p>
                <p className="mt-2 text-sm leading-5 text-[#687A90]">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "Consent & Safeguards" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <div className="flex items-center gap-2">
              <LockKeyhole size={19} className="text-[#0868B2]" />
              <h2 className="font-semibold text-[#011D3F]">Consent handling</h2>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#8290A1]">
              Contact permission must be checked before a marketing or renewal
              communication is considered eligible.
            </p>
            <div className="mt-5 space-y-3">
              {[
                [
                  "WhatsApp consent",
                  "Check customer WhatsApp marketing permission",
                ],
                ["Email consent", "Check customer email marketing permission"],
                ["Push consent", "Check customer push notification permission"],
                [
                  "Personalization permission",
                  "Block personalized action when permission is unavailable",
                ],
              ].map(([a, b]) => (
                <div
                  key={a}
                  className="flex gap-3 border-b border-[#E3E8EF] pb-3 last:border-0"
                >
                  <CheckCircle2 size={17} className="mt-0.5 text-[#16805D]" />
                  <div>
                    <p className="text-sm font-semibold text-[#173D68]">{a}</p>
                    <p className="mt-1 text-xs text-[#8290A1]">{b}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck size={19} className="text-[#0868B2]" />
              <h2 className="font-semibold text-[#011D3F]">
                Contact safeguards
              </h2>
            </div>
            <div className="mt-5 space-y-4">
              {[
                [
                  "Open complaint",
                  "Hold action while a complaint is unresolved.",
                ],
                [
                  "Contact frequency",
                  "Respect the configured contact interval and maximum contact count.",
                ],
                [
                  "Reminder window",
                  "Only act within the allowed reminder-day window.",
                ],
                [
                  "Membership eligibility",
                  "Check current membership state before renewal action.",
                ],
                [
                  "Action eligibility",
                  "Do not treat a recommended action as permission to contact; run all safeguards first.",
                ],
              ].map(([a, b]) => (
                <div key={a}>
                  <p className="text-sm font-semibold text-[#173D68]">{a}</p>
                  <p className="mt-1 text-xs leading-5 text-[#8290A1]">{b}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "Audit Principles" && (
        <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
          <h2 className="font-semibold text-[#011D3F]">
            Governance principles
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                icon: FileCheck2,
                title: "Traceability",
                desc: "Every decision should retain the action, eligibility outcome and reason code used at evaluation time.",
              },
              {
                icon: LockKeyhole,
                title: "Consent first",
                desc: "Marketing channel consent and personalization permission must be respected before outreach.",
              },
              {
                icon: MessageSquareWarning,
                title: "Complaint protection",
                desc: "Customers with open complaints must be handled according to complaint safeguards.",
              },
              {
                icon: Clock3,
                title: "Frequency control",
                desc: "Contact timing and frequency limits prevent repeated or out-of-window communication.",
              },
              {
                icon: ShieldCheck,
                title: "Explainability",
                desc: "A user should be able to understand why an action was recommended or blocked.",
              },
              {
                icon: ClipboardList,
                title: "Audit export",
                desc: "Filtered audit records can be exported for review and documentation.",
              },
            ].map((x) => (
              <div
                key={x.title}
                className="rounded-lg border border-[#E3E8EF] p-4"
              >
                <div className="flex items-center gap-2">
                  <x.icon size={18} className="text-[#0868B2]" />
                  <p className="font-semibold text-[#173D68]">{x.title}</p>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#687A90]">
                  {x.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#011D3F]/55 p-3 sm:p-6 lg:p-8"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-trace-title"
            className="my-auto flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-5 border-b border-[#E3E8EF] px-6 py-6 sm:px-9 sm:py-7">
              <div>
                <p className="text-sm font-bold tracking-[0.16em] text-[#0868B2]">
                  DECISION TRACE
                </p>
                <h2
                  id="decision-trace-title"
                  className="mt-2 text-2xl font-bold leading-tight text-[#011D3F] sm:text-3xl lg:text-4xl"
                >
                  {selected.customer}
                </h2>
                <p className="mt-2 text-base text-[#718198]">
                  {selected.id} · {selected.customerId}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close detail"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-[#DCE3EC] p-3 text-[#52677F] hover:bg-[#F3F6FA]"
              >
                <X size={23} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-9 sm:py-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ["Action", selected.action],
                  [
                    "Eligibility",
                    selected.eligible ? "Eligible" : "Not eligible",
                  ],
                  ["Reason code", selected.reason],
                  ["Lifecycle", selected.lifecycle],
                  ["Consent", selected.consent],
                  ["Open complaint", selected.complaint],
                  ["Evaluated at", selected.date],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    className="min-h-[108px] rounded-xl border border-[#E3E8EF] bg-[#F7F9FC] p-5 sm:p-6"
                  >
                    <p className="text-sm font-semibold uppercase tracking-wide text-[#718198]">
                      {k}
                    </p>
                    <p className="mt-3 break-words text-lg font-bold leading-snug text-[#011D3F] sm:text-xl">
                      {v}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl border border-[#DCE3EC] bg-white p-6 sm:p-7">
                <p className="text-sm font-bold tracking-[0.12em] text-[#52677F]">
                  DECISION EXPLANATION
                </p>
                <p className="mt-3 text-base leading-8 text-[#40566F] sm:text-lg">
                  {selected.detail}
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-[#C7D8E8] bg-[#EDF4FA] p-5 sm:p-6">
                <div className="flex items-start gap-3">
                  <Info size={22} className="mt-1 shrink-0 text-[#0868B2]" />
                  <p className="text-sm leading-7 text-[#40566F] sm:text-base">
                    Illustrative audit example. Live record trace will be
                    retrieved from the backend.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 justify-end border-t border-[#E3E8EF] bg-[#FAFCFE] px-6 py-5 sm:px-9">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="min-h-[48px] rounded-lg bg-[#011D3F] px-8 py-3 text-base font-semibold text-white hover:bg-[#123B68]"
              >
                Close detail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
