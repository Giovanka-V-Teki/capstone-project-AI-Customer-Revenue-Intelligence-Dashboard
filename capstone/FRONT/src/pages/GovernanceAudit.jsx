import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Download,
  Eye,
  FileCheck2,
  Info,
  LockKeyhole,
  MessageSquareWarning,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { ApiState } from "../components/ApiData";
import useApi from "../hooks/useApi";
import LocalizedContent from "../i18n/LocalizedContent";

const emptyList = [];
const unavailable = "Data Not Available";
const tabs = [
  "Decision Audit",
  "Reason Codes",
  "Consent & Safeguards",
  "Audit Principles",
];

function countDisplay(value, language) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return unavailable;
  }
  return new Intl.NumberFormat(language === "Bahasa Indonesia" ? "id-ID" : "en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function Status({ value, isID }) {
  const good = value === "Ready" || value === "Recorded";
  const review = value === "Review";
  const className = good
    ? "bg-[#E8F5EF] text-[#16805D]"
    : review
      ? "bg-[#FFF3E8] text-[#B45309]"
      : "bg-slate-100 text-slate-600";
  const Icon = good ? CheckCircle2 : review ? AlertTriangle : Clock3;
  const localized = isID
    ? { Ready: "Siap", Recorded: "Tersimpan", Review: "Perlu ditinjau", Unavailable: "Tidak tersedia" }[value] || value
    : value;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      <Icon size={12} /> {localized || unavailable}
    </span>
  );
}

function Metric({ icon: Icon, label, value, note }) {
  return (
    <article className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</span>
        <Icon size={19} className="text-[#0868B2]" />
      </div>
      <div className="mt-4 break-words text-2xl font-semibold text-[#011D3F]">{value}</div>
      <p className="mt-2 text-xs leading-5 text-[#8290A1]">{note}</p>
    </article>
  );
}

export default function GovernanceAudit({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [tab, setTab] = useState("Decision Audit");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [reasonFilter, setReasonFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [showNotice, setShowNotice] = useState(true);
  const audit = useApi("/api/operations/overview");
  const data = audit.data;
  const records = data?.audit_records || emptyList;
  const reasonCodes = data?.reason_codes || emptyList;
  const consentSummary = data?.consent_summary || emptyList;
  const metrics = data?.audit_metrics || emptyList;
  const decisionMetadata = data?.audit_metadata;
  const metricByName = (name) => metrics.find((metric) => metric.name === name);
  const displayRecordCount = metricByName("Operational audit checks")?.value;
  const filtered = useMemo(
    () =>
      records.filter((record) => {
        const searchText = [
          record.audit_id,
          record.record_type,
          record.source,
          record.source_table,
          record.reason_code,
          record.evidence,
        ].join(" ").toLowerCase();
        return (
          (!query || searchText.includes(query.toLowerCase())) &&
          (statusFilter === "All" || record.status === statusFilter) &&
          (reasonFilter === "All" || record.reason_code === reasonFilter)
        );
      }),
    [records, query, statusFilter, reasonFilter],
  );
  const localizedText = (item, key) =>
    isID ? item[`${key}_id`] || item[key] || unavailable : item[key] || unavailable;

  const exportCsv = () => {
    if (!filtered.length) return;
    const rows = [
      ["audit_id", "record_type", "source", "source_table", "record_count", "status", "reason_code", "evidence", "recorded_at"],
      ...filtered.map((record) => [
        record.audit_id,
        record.record_type,
        record.source,
        record.source_table,
        record.record_count ?? unavailable,
        record.status,
        record.reason_code,
        isID ? record.evidence_id || record.evidence : record.evidence,
        record.recorded_at ?? unavailable,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "governance-operational-audit.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const decisionOutput = metricByName("Decision output");
  const winbackCount = metricByName("Win-back not eligible");
  const complaints = metricByName("Open complaints");

  const principles = [
    {
      icon: FileCheck2,
      title: "Traceability",
      titleID: "Keterlacakan",
      desc: "Audit rows identify the checked source, finding, count and reason code. No individual decision records are stored in the source database.",
      descID: "Baris audit menunjukkan sumber, temuan, jumlah, dan reason code. Database sumber tidak menyimpan catatan keputusan individu.",
    },
    {
      icon: LockKeyhole,
      title: "Consent first",
      titleID: "Utamakan consent",
      desc: "Channel consent is reported as source data only. It does not by itself establish eligibility to contact a customer.",
      descID: "Consent kanal dilaporkan sebagai data sumber saja. Nilai consent tidak otomatis menetapkan kelayakan menghubungi pelanggan.",
    },
    {
      icon: MessageSquareWarning,
      title: "Complaint protection",
      titleID: "Perlindungan keluhan",
      desc: "Open complaints are surfaced for review. This page does not trigger or authorize customer outreach.",
      descID: "Keluhan terbuka ditampilkan untuk ditinjau. Halaman ini tidak menjalankan atau mengizinkan komunikasi pelanggan.",
    },
    {
      icon: Clock3,
      title: "Recorded timestamps",
      titleID: "Timestamp tercatat",
      desc: "The available sources do not contain decision-evaluation timestamps; none are inferred for these aggregate checks.",
      descID: "Sumber yang tersedia tidak memiliki timestamp evaluasi keputusan; timestamp tidak diasumsikan untuk pemeriksaan agregat.",
    },
    {
      icon: ShieldCheck,
      title: "Explainability",
      titleID: "Keterjelasan",
      desc: "Reason codes describe data-quality checks only. They are not recommendation or eligibility rule outputs.",
      descID: "Reason code menjelaskan pemeriksaan kualitas data saja, bukan rekomendasi atau hasil aturan eligibility.",
    },
    {
      icon: ClipboardList,
      title: "Audit export",
      titleID: "Ekspor audit",
      desc: "CSV contains the currently filtered aggregate source checks and excludes customer-level identifiers.",
      descID: "CSV berisi pemeriksaan sumber agregat sesuai filter dan tidak menyertakan identifier pelanggan.",
    },
  ];

  return (
    <LocalizedContent language={language}>
      <div className="space-y-7">
        <header>
          <p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">
            CUSTOMER &amp; REVENUE INTELLIGENCE
          </p>
          <h1 className="text-3xl font-semibold text-[#011D3F]">Governance &amp; Audit</h1>
          <p className="mt-2 text-sm text-[#5A6B80]">
            {isID
              ? "Tinjau temuan kualitas data, perlindungan consent, dan keterbatasan keluaran keputusan aktual."
              : "Review data-quality findings, consent safeguards, and limitations in actual decision outputs."}
          </p>
        </header>

        {showNotice && (
          <div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
            <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#011D3F]">
                {isID ? "Audit operasional aktual — data agregat" : "Live operational audit — aggregated data"}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#52677F]">
                {isID
                  ? "Catatan audit di bawah dihitung dari pemeriksaan sumber DuckDB dan bukan decision output. Database tidak menyediakan catatan keputusan individu, rule eligibility, atau waktu evaluasi. Consent yang tercatat bukan izin otomatis untuk menghubungi."
                  : "Audit rows below are derived from DuckDB source checks and are not decision output. The database does not provide individual decisions, eligibility rules, or evaluation timestamps. Recorded consent is not automatic authorization to contact."}
              </p>
            </div>
            <button type="button" onClick={() => setShowNotice(false)} aria-label={isID ? "Tutup pemberitahuan" : "Dismiss notice"}>
              <X size={17} />
            </button>
          </div>
        )}

        <ApiState loading={audit.loading} error={audit.error} retry={audit.retry} language={language} />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            icon={ClipboardList}
            label={isID ? "DECISION OUTPUT" : "DECISION OUTPUT"}
            value={decisionOutput?.value == null ? unavailable : countDisplay(decisionOutput.value, language)}
            note={isID ? "Tidak ada tabel keputusan aktual yang tervalidasi." : "No validated actual decision-output table is available."}
          />
          <Metric
            icon={AlertTriangle}
            label={isID ? "WIN-BACK NOT ELIGIBLE" : "WIN-BACK NOT ELIGIBLE"}
            value={winbackCount?.value == null ? unavailable : countDisplay(winbackCount.value, language)}
            note={isID ? "Aturan dan keluaran win-back tervalidasi tidak tersedia." : "Validated win-back rules and outputs are unavailable."}
          />
          <Metric
            icon={MessageSquareWarning}
            label={isID ? "OPEN COMPLAINTS" : "OPEN COMPLAINTS"}
            value={countDisplay(complaints?.value, language)}
            note={isID ? "Baris complaints dengan status In Progress." : "Complaint rows with status In Progress."}
          />
          <Metric
            icon={ShieldCheck}
            label={isID ? "PEMERIKSAAN AUDIT" : "AUDIT CHECKS"}
            value={countDisplay(displayRecordCount, language)}
            note={isID ? "Pemeriksaan agregat; bukan catatan keputusan individu." : "Aggregate checks; not individual decision records."}
          />
        </section>

        <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC]">
          {tabs.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`border-b-2 px-4 py-3 text-sm font-semibold ${
                tab === item
                  ? "border-[#0868B2] text-[#0868B2]"
                  : "border-transparent text-[#5A6B80] hover:text-[#011D3F]"
              }`}
            >
              {isID
                ? {
                    "Decision Audit": "Audit Data",
                    "Reason Codes": "Reason Code",
                    "Consent & Safeguards": "Consent & Perlindungan",
                    "Audit Principles": "Prinsip Audit",
                  }[item]
                : item}
            </button>
          ))}
        </div>

        {tab === "Decision Audit" && (
          <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
            <div className="border-b border-[#E3E8EF] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#011D3F]">
                    {isID ? "Jejak audit pemeriksaan sumber" : "Source-check audit trail"}
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    {isID
                      ? `${countDisplay(filtered.length, language)} dari ${countDisplay(records.length, language)} pemeriksaan agregat`
                      : `${countDisplay(filtered.length, language)} of ${countDisplay(records.length, language)} aggregate checks`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  disabled={!filtered.length}
                  className="inline-flex items-center gap-2 rounded-md bg-[#011D3F] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download size={14} /> {isID ? "Ekspor CSV" : "Export CSV"}
                </button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={isID ? "Cari sumber, temuan, reason code..." : "Search source, finding, reason code..."}
                    className="w-full rounded-md border border-[#DCE3EC] bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm"
                  aria-label={isID ? "Filter status" : "Filter status"}
                >
                  <option value="All">{isID ? "Semua status" : "All statuses"}</option>
                  <option value="Ready">{isID ? "Siap" : "Ready"}</option>
                  <option value="Review">{isID ? "Perlu ditinjau" : "Review"}</option>
                  <option value="Unavailable">{isID ? "Tidak tersedia" : "Unavailable"}</option>
                </select>
                <select
                  value={reasonFilter}
                  onChange={(event) => setReasonFilter(event.target.value)}
                  className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm"
                  aria-label={isID ? "Filter reason code" : "Filter reason code"}
                >
                  <option value="All">{isID ? "Semua reason code" : "All reason codes"}</option>
                  {reasonCodes.map((item) => (
                    <option key={item.code} value={item.code}>{item.code}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-sm">
                <thead className="bg-[#F8FAFC] text-[10px] tracking-wider text-[#5A6B80]">
                  <tr>
                    {(isID
                      ? ["AUDIT REF", "JENIS", "SUMBER", "JUMLAH BARIS", "STATUS", "REASON CODE", "WAKTU", "DETAIL"]
                      : ["AUDIT REF", "TYPE", "SOURCE", "ROW COUNT", "STATUS", "REASON CODE", "TIME", "DETAIL"]
                    ).map((heading) => (
                      <th key={heading} className="p-4 text-left">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((record) => (
                    <tr key={record.audit_id} className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]">
                      <td className="p-4 font-semibold text-[#173D68]">{record.audit_id}</td>
                      <td className="p-4">{record.record_type}</td>
                      <td className="p-4">
                        <strong className="text-[#011D3F]">{record.source}</strong>
                        <span className="mt-1 block text-xs text-[#8290A1]">{record.source_table}</span>
                      </td>
                      <td className="p-4">{countDisplay(record.record_count, language)}</td>
                      <td className="p-4"><Status value={record.status} isID={isID} /></td>
                      <td className="p-4 text-xs text-[#5A6B80]">{record.reason_code}</td>
                      <td className="p-4 text-xs text-[#8290A1]">
                        {record.recorded_at || (isID ? "Tidak tercatat" : "Not recorded")}
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => setSelected(record)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0868B2] hover:underline"
                        >
                          <Eye size={13} /> {isID ? "Lihat" : "View"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!filtered.length && !audit.loading && (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-[#8290A1]">
                        {isID ? "Tidak ada pemeriksaan audit yang cocok." : "No audit checks match these filters."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {decisionMetadata && !decisionMetadata.individual_decision_records_available && (
              <p className="border-t border-[#E3E8EF] bg-[#FAFBFD] p-4 text-xs leading-5 text-[#687A90]">
                {isID
                  ? "Jejak keputusan per pelanggan tidak tersedia: tabel sumber tidak memiliki decision output, action, eligibility, reason code keputusan, atau timestamp evaluasi."
                  : "Customer-level decision trace is unavailable: source tables contain no decision output, action, eligibility, decision reason code, or evaluation timestamp."}
              </p>
            )}
          </section>
        )}

        {tab === "Reason Codes" && (
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <h2 className="font-semibold text-[#011D3F]">
              {isID ? "Kode alasan pemeriksaan audit" : "Audit-check reason codes"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#8290A1]">
              {isID
                ? "Kode ini menjelaskan pemeriksaan agregat yang dilakukan, bukan keputusan bisnis atau eligibility pelanggan."
                : "These codes describe aggregate source checks, not business decisions or customer eligibility."}
            </p>
            <div className="mt-5 space-y-3">
              {reasonCodes.map((item) => (
                <article key={item.code} className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[#E3E8EF] p-4">
                  <div className="min-w-[220px] flex-1">
                    <p className="text-sm font-bold text-[#173D68]">{item.code}</p>
                    <p className="mt-2 text-sm leading-5 text-[#687A90]">{localizedText(item, "description")}</p>
                    <p className="mt-2 text-xs text-[#8290A1]">
                      {isID ? "Pemeriksaan:" : "Check:"} {item.source}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-lg font-semibold text-[#011D3F]">
                        {countDisplay(item.count, language)}
                      </p>
                      <p className="text-xs text-[#8290A1]">
                        {isID ? "baris cocok" : "matching rows"}
                      </p>
                    </div>
                    <Status value={item.status} isID={isID} />
                  </div>
                </article>
              ))}
              {!reasonCodes.length && !audit.loading && (
                <p className="py-8 text-center text-sm text-[#8290A1]">{unavailable}</p>
              )}
              {decisionMetadata && (
                <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-xs leading-5 text-[#87521A]">
                  {isID
                    ? "Kamus reason code untuk renewal, retention, dan win-back tidak tersedia karena decision engine tidak memiliki konfigurasi atau keluaran tervalidasi."
                    : "Reason-code definitions for renewal, retention and win-back are unavailable because no validated decision-engine configuration or output exists."}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === "Consent & Safeguards" && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
              <div className="flex items-center gap-2">
                <LockKeyhole size={19} className="text-[#0868B2]" />
                <h2 className="font-semibold text-[#011D3F]">
                  {isID ? "Consent tersimpan per kanal" : "Stored consent by channel"}
                </h2>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#8290A1]">
                {isID
                  ? "Hitungan pelanggan unik dari customer_consents. Consent personalisasi berbeda dari consent kanal; verifikasi tujuan dan status terkini sebelum kontak."
                  : "Distinct customer counts from customer_consents. Personalization consent differs from channel consent; verify purpose and current status before contact."}
              </p>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[460px] text-sm">
                  <thead className="bg-[#F8FAFC] text-left text-[10px] tracking-wider text-[#5A6B80]">
                    <tr>
                      {(isID
                        ? ["KANAL", "CATATAN", "TRUE", "FALSE", "KOSONG"]
                        : ["CHANNEL", "RECORDS", "TRUE", "FALSE", "MISSING"]
                      ).map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {consentSummary.map((item) => (
                      <tr key={item.channel} className="border-t border-[#E3E8EF]">
                        <td className="px-3 py-3 font-medium text-[#173D68]">
                          {isID && item.channel === "Personalization" ? "Personalisasi" : item.channel}
                        </td>
                        <td className="px-3 py-3">{countDisplay(item.total_records, language)}</td>
                        <td className="px-3 py-3">{countDisplay(item.granted, language)}</td>
                        <td className="px-3 py-3">{countDisplay(item.not_granted, language)}</td>
                        <td className="px-3 py-3">{countDisplay(item.missing, language)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!consentSummary.length && !audit.loading && (
                  <p className="py-8 text-center text-sm text-[#8290A1]">{unavailable}</p>
                )}
              </div>
            </section>
            <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck size={19} className="text-[#0868B2]" />
                <h2 className="font-semibold text-[#011D3F]">
                  {isID ? "Perlindungan komunikasi" : "Contact safeguards"}
                </h2>
              </div>
              <div className="mt-5 space-y-4">
                {[
                  [
                    isID ? "Consent kanal" : "Channel consent",
                    isID ? "Gunakan consent khusus kanal dan tujuan; nilai consent bukan keluaran eligibility." : "Use channel- and purpose-specific consent; consent values are not an eligibility output.",
                  ],
                  [
                    isID ? "Keluhan terbuka" : "Open complaints",
                    isID ? `${countDisplay(complaints?.value, language)} baris berstatus In Progress; periksa proses penanganan sebelum tindakan kontak.` : `${countDisplay(complaints?.value, language)} rows are In Progress; review handling before any customer contact.`,
                  ],
                  [
                    isID ? "Frekuensi kontak" : "Contact frequency",
                    isID ? "Tidak ada log kontak atau batas frekuensi tervalidasi pada endpoint ini." : "No contact log or validated frequency limit is available through this endpoint.",
                  ],
                  [
                    isID ? "Kelayakan tindakan" : "Action eligibility",
                    isID ? "Renewal dan win-back rules/outputs tidak tersedia; halaman tidak merekomendasikan tindakan." : "Renewal and win-back rules/outputs are unavailable; this page does not recommend actions.",
                  ],
                ].map(([title, detail]) => (
                  <div key={title} className="flex gap-3 border-b border-[#E3E8EF] pb-3 last:border-0">
                    <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#B7791F]" />
                    <div>
                      <p className="text-sm font-semibold text-[#173D68]">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-[#8290A1]">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "Audit Principles" && (
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <h2 className="font-semibold text-[#011D3F]">
              {isID ? "Prinsip governance" : "Governance principles"}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {principles.map((item) => (
                <article key={item.title} className="rounded-lg border border-[#E3E8EF] p-4">
                  <div className="flex items-center gap-2">
                    <item.icon size={18} className="text-[#0868B2]" />
                    <p className="font-semibold text-[#173D68]">
                      {isID ? item.titleID : item.title}
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-[#687A90]">
                    {isID ? item.descID : item.desc}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {selected && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#011D3F]/55 p-3 sm:p-6"
            onClick={() => setSelected(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="audit-trace-title"
              className="my-auto w-full max-w-3xl rounded-2xl border border-[#DCE3EC] bg-white p-6 shadow-2xl sm:p-8"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                    {isID ? "DETAIL PEMERIKSAAN AUDIT" : "AUDIT CHECK DETAIL"}
                  </p>
                  <h2 id="audit-trace-title" className="mt-2 text-2xl font-bold text-[#011D3F]">
                    {selected.source}
                  </h2>
                  <p className="mt-2 text-sm text-[#718198]">
                    {selected.audit_id} · {selected.source_table}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={isID ? "Tutup detail" : "Close detail"}
                  className="rounded-lg border border-[#DCE3EC] p-2 text-[#52677F] hover:bg-[#F3F6FA]"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  [isID ? "Jenis catatan" : "Record type", selected.record_type],
                  [isID ? "Jumlah baris" : "Row count", countDisplay(selected.record_count, language)],
                  ["Status", <Status key="status" value={selected.status} isID={isID} />],
                  ["Reason code", selected.reason_code],
                  [isID ? "Waktu tercatat" : "Recorded at", selected.recorded_at || (isID ? "Tidak tercatat" : "Not recorded")],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#718198]">{label}</p>
                    <div className="mt-2 break-words text-sm font-semibold text-[#011D3F]">{value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-[#E3E8EF] p-4">
                <p className="text-xs font-bold tracking-wider text-[#52677F]">
                  {isID ? "BUKTI SUMBER" : "SOURCE EVIDENCE"}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#40566F]">
                  {isID ? selected.evidence_id || selected.evidence : selected.evidence}
                </p>
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg bg-[#011D3F] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#123B68]"
                >
                  {isID ? "Tutup" : "Close"}
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </LocalizedContent>
  );
}
