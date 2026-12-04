import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Database,
  Download,
  Info,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { ApiState } from "../components/ApiData";
import useApi from "../hooks/useApi";
import LocalizedContent from "../i18n/LocalizedContent";

const unavailable = "Data Not Available";
const emptyList = [];
const tabs = [
  "Overview",
  "Pipeline",
  "Model Monitoring",
  "Renewal Parameters",
  "Data Quality",
];

function countDisplay(value, language) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return unavailable;
  }
  return new Intl.NumberFormat(language === "Bahasa Indonesia" ? "id-ID" : "en-US", {
    maximumFractionDigits: 0,
  }).format(Number(value));
}

function percentDisplay(value, language) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return unavailable;
  }
  return new Intl.NumberFormat(language === "Bahasa Indonesia" ? "id-ID" : "en-US", {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(Number(value));
}

function statusLabel(status, isID) {
  if (!isID) return status || unavailable;
  return {
    Ready: "Siap",
    Recorded: "Tersimpan",
    Review: "Perlu ditinjau",
    Unavailable: "Tidak tersedia",
    Missing: "Tidak ditemukan",
    Empty: "Kosong",
  }[status] || status || unavailable;
}

function Status({ value, isID }) {
  const normalized = value || "Unavailable";
  const good = ["Ready", "Recorded"].includes(normalized);
  const warn = normalized === "Review";
  const className = good
    ? "bg-[#E8F5EF] text-[#16805D]"
    : warn
      ? "bg-[#FFF3E8] text-[#B45309]"
      : normalized === "Missing"
        ? "bg-[#FDECEC] text-[#B42318]"
        : "bg-slate-100 text-slate-600";
  const Icon = good ? CheckCircle2 : warn ? AlertTriangle : Clock3;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      <Icon size={12} />
      {statusLabel(normalized, isID)}
    </span>
  );
}

function Metric({ icon: Icon, label, value, note, loading, isID }) {
  return (
    <article className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</span>
        <Icon size={19} className="text-[#0868B2]" />
      </div>
      <div className="mt-4 break-words text-2xl font-semibold text-[#011D3F]">
        {loading ? (isID ? "Memuat..." : "Loading...") : value ?? unavailable}
      </div>
      <p className="mt-2 text-xs leading-5 text-[#8290A1]">{note}</p>
    </article>
  );
}

export default function DataAIOperations({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [tab, setTab] = useState("Overview");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [showNotice, setShowNotice] = useState(true);
  const operations = useApi("/api/operations/overview");
  const data = operations.data;
  const summary = data?.summary;
  const pipeline = data?.pipeline || emptyList;
  const modelRegistry = data?.model_registry || emptyList;
  const operationalChecks = data?.operational_checks || emptyList;
  const renewalParameters = data?.renewal_parameters || emptyList;
  const auditMetrics = data?.audit_metrics || emptyList;
  const qualityFindings = data?.quality_findings || emptyList;
  const churnClasses = data?.churn_classes || emptyList;
  const filteredModels = useMemo(
    () => modelRegistry.filter((model) =>
      `${model.name} ${model.version} ${model.status}`.toLowerCase().includes(query.toLowerCase()),
    ),
    [modelRegistry, query],
  );

  const metrics = [
    {
      label: isID ? "CUSTOMERS SCORED" : "CUSTOMERS SCORED",
      icon: Database,
      value: countDisplay(summary?.customers_scored, language),
      note: isID
        ? "Pelanggan unik dengan prediksi churn tersimpan; bukan keputusan renewal."
        : "Distinct customers with stored churn predictions; not renewal decisions.",
    },
    {
      label: isID ? "MEMBERSHIP STATES" : "MEMBERSHIP STATES",
      icon: BrainCircuit,
      value: countDisplay(summary?.membership_state_count, language),
      note: isID
        ? "Status membership deskriptif; bukan segmen lifecycle yang disetujui."
        : "Descriptive membership states; not approved lifecycle segments.",
    },
    {
      label: isID ? "DATA QUALITY FLAGS" : "DATA QUALITY FLAGS",
      icon: ShieldCheck,
      value: countDisplay(summary?.data_quality_flag_rows, language),
      note: isID
        ? `${countDisplay(summary?.active_quality_checks, language)} pemeriksaan memiliki temuan; pemeriksaan dapat tumpang tindih.`
        : `${countDisplay(summary?.active_quality_checks, language)} checks have findings; checks may overlap.`,
    },
    {
      label: isID ? "RENEWAL RULE STATUS" : "RENEWAL RULE STATUS",
      icon: Activity,
      value: statusLabel(summary?.renewal_rule_status, isID),
      note: isID
        ? "Tidak ada konfigurasi rule atau keluaran keputusan tervalidasi."
        : "No validated rule configuration or decision output is stored.",
    },
  ];

  const exportAudit = () => {
    if (!data) return;
    const rows = [
      ["check", "value", "status", "description"],
      ...auditMetrics.map((item) => [
        item.name,
        item.value ?? unavailable,
        item.status,
        isID ? item.note_id || item.note : item.note,
      ]),
      ...qualityFindings.map((item) => [
        item.name,
        item.count ?? unavailable,
        item.status,
        isID ? item.note_id || item.note : item.note,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "data-ai-operations-audit.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const itemText = (item, key) =>
    isID ? item[`${key}_id`] || item[key] || unavailable : item[key] || unavailable;

  return (
    <LocalizedContent language={language}>
      <div className="space-y-7">
        <header>
          <p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">
            CUSTOMER &amp; REVENUE INTELLIGENCE
          </p>
          <h1 className="text-3xl font-semibold text-[#011D3F]">Data &amp; AI Operations</h1>
          <p className="mt-2 text-sm text-[#5A6B80]">
            {isID
              ? "Pantau kesiapan data DuckDB, keluaran model tersimpan, aturan renewal, dan kualitas data operasional."
              : "Monitor DuckDB data readiness, stored model outputs, renewal rules, and operational data quality."}
          </p>
        </header>

        {showNotice && (
          <div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
            <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-[#011D3F]">
                {isID ? "Pemantauan operasional hanya-baca" : "Read-only operational monitoring"}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#52677F]">
                {isID
                  ? "Angka ditarik dari tabel DuckDB yang tersedia. Halaman ini tidak menjalankan training, pipeline, keputusan renewal, atau tindakan pelanggan."
                  : "Metrics are read from available DuckDB tables. This page does not run training, pipelines, renewal decisions, or customer actions."}
              </p>
            </div>
            <button type="button" onClick={() => setShowNotice(false)} aria-label={isID ? "Tutup pemberitahuan" : "Dismiss notice"}>
              <X size={17} />
            </button>
          </div>
        )}

        <ApiState
          loading={operations.loading}
          error={operations.error}
          retry={operations.retry}
          language={language}
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <Metric key={metric.label} {...metric} loading={operations.loading} isID={isID} />
          ))}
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
              {item}
            </button>
          ))}
        </div>

        {tab === "Overview" && (
          <div className="space-y-5">
            <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-[#011D3F]">
                    {isID ? "Alur kerja operasional" : "Operational workflow"}
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    {isID
                      ? "Status sumber dan keluaran yang benar-benar tersimpan."
                      : "Status of source data and outputs actually stored."}
                  </p>
                </div>
                <Status
                  value={data ? data.database.status : "Unavailable"}
                  isID={isID}
                />
              </div>
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-5">
                {pipeline.map((stage, index) => (
                  <article key={stage.name} className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="flex size-7 items-center justify-center rounded-full bg-[#E7F0F8] text-xs font-bold text-[#0868B2]">
                        {index + 1}
                      </span>
                      <Status value={stage.status} isID={isID} />
                    </div>
                    <p className="text-sm font-semibold text-[#011D3F]">{stage.name}</p>
                    <p className="mt-2 text-xs leading-5 text-[#687A90]">
                      {itemText(stage, "description")}
                    </p>
                    <p className="mt-3 text-xs leading-5 text-[#8290A1]">
                      {itemText(stage, "detail")}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
                <h2 className="font-semibold text-[#011D3F]">
                  {isID ? "Registry model" : "Model registry"}
                </h2>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {isID
                    ? "Ketersediaan keluaran dan metadata model yang tersimpan."
                    : "Availability of stored model outputs and metadata."}
                </p>
                <div className="mt-4 space-y-3">
                  {modelRegistry.map((model) => (
                    <button
                      key={model.name}
                      type="button"
                      onClick={() => setSelected(model)}
                      className="flex w-full items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 text-left last:border-0"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#173D68]">{model.name}</p>
                        <p className="mt-1 text-xs text-[#8290A1]">
                          {model.version} · {isID ? "Referensi terakhir" : "Last reference"}: {model.date}
                        </p>
                      </div>
                      <Status value={model.status} isID={isID} />
                    </button>
                  ))}
                  {!modelRegistry.length && !operations.loading && (
                    <p className="py-6 text-center text-sm text-[#8290A1]">{unavailable}</p>
                  )}
                </div>
              </section>

              <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
                <h2 className="font-semibold text-[#011D3F]">
                  {isID ? "Pemeriksaan operasional utama" : "Key operational checks"}
                </h2>
                <div className="mt-4 space-y-4">
                  {operationalChecks.map((check) => (
                    <div key={check.name} className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#173D68]">{check.name}</p>
                        <p className="mt-1 text-xs text-[#8290A1]">
                          {check.value === null || check.value === undefined
                            ? unavailable
                            : typeof check.value === "number"
                              ? countDisplay(check.value, language)
                              : check.value}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#8290A1]">
                          {itemText(check, "detail")}
                        </p>
                      </div>
                      <Status value={check.status} isID={isID} />
                    </div>
                  ))}
                  {!operationalChecks.length && !operations.loading && (
                    <p className="py-6 text-center text-sm text-[#8290A1]">{unavailable}</p>
                  )}
                </div>
                {data?.database && (
                  <div className="mt-5 border-t border-[#E3E8EF] pt-4">
                    <p className="text-xs font-semibold text-[#5A6B80]">
                      {isID ? "Kesiapan tabel sumber" : "Source table readiness"}:{" "}
                      {countDisplay(data.database.present_source_count, language)} /{" "}
                      {countDisplay(data.database.expected_source_count, language)}
                    </p>
                    <div className="mt-3 space-y-2">
                      {data.database.source_tables.map((source) => (
                        <div key={source.name} className="flex items-center justify-between gap-3 text-xs">
                          <span className="text-[#687A90]">
                            {isID
                              ? {
                                  "Customer profiles": "Profil pelanggan",
                                  Transactions: "Transaksi",
                                  "Membership history": "Riwayat membership",
                                  "Customer consents": "Consent pelanggan",
                                  "Churn features": "Fitur churn",
                                  "Stored churn predictions": "Prediksi churn tersimpan",
                                  "Stored customer CLV": "CLV pelanggan tersimpan",
                                  Complaints: "Keluhan",
                                }[source.label] || source.label
                              : source.label}
                          </span>
                          <span className="flex items-center gap-2">
                            {countDisplay(source.row_count, language)}
                            <Status value={source.status} isID={isID} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
              <h2 className="font-semibold text-[#011D3F]">
                {isID ? "Keluaran prediksi churn tersimpan" : "Stored churn prediction output"}
              </h2>
              <p className="mt-1 text-xs text-[#8290A1]">
                {isID
                  ? "Kelas dan probabilitas berasal dari dataset_churn_predicted; tidak dihitung ulang."
                  : "Classes and probabilities come from dataset_churn_predicted; they are not recalculated."}
              </p>
              {churnClasses.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead className="bg-[#F8FAFC] text-xs uppercase text-[#5A6B80]">
                      <tr>
                        <th className="px-3 py-3">{isID ? "Kelas tersimpan" : "Stored class"}</th>
                        <th className="px-3 py-3">{isID ? "Pelanggan" : "Customers"}</th>
                        <th className="px-3 py-3">{isID ? "Rata-rata probabilitas churn" : "Average churn probability"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {churnClasses.map((row) => (
                        <tr key={row.churn_pred} className="border-t border-[#E3E8EF]">
                          <td className="px-3 py-3">{row.churn_pred}</td>
                          <td className="px-3 py-3">{countDisplay(row.customers, language)}</td>
                          <td className="px-3 py-3">{percentDisplay(row.average_churn_probability, language)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#8290A1]">{unavailable}</p>
              )}
            </section>
          </div>
        )}

        {tab === "Pipeline" && (
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <h2 className="font-semibold text-[#011D3F]">
              {isID ? "Pipeline pemrosesan data" : "Data processing pipeline"}
            </h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              {isID
                ? "Tinjau setiap tahap dan ketersediaan keluaran aktual."
                : "Review each stage and the availability of actual outputs."}
            </p>
            <div className="mt-5 space-y-3">
              {pipeline.map((stage, index) => (
                <div key={stage.name} className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E3E8EF] p-4">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-[#E7F0F8] font-bold text-[#0868B2]">
                    {index + 1}
                  </div>
                  <div className="min-w-[220px] flex-1">
                    <p className="text-sm font-semibold text-[#011D3F]">{stage.name}</p>
                    <p className="mt-1 text-xs text-[#8290A1]">{itemText(stage, "description")}</p>
                    <p className="mt-1 text-xs text-[#8290A1]">{itemText(stage, "detail")}</p>
                  </div>
                  <Status value={stage.status} isID={isID} />
                </div>
              ))}
              {!pipeline.length && !operations.loading && (
                <p className="py-6 text-center text-sm text-[#8290A1]">{unavailable}</p>
              )}
            </div>
          </section>
        )}

        {tab === "Model Monitoring" && (
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[#011D3F]">
                  {isID ? "Registry model dan rules" : "Model & rules registry"}
                </h2>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {isID ? "Cari model dan komponen keputusan yang tercatat." : "Search recorded models and decision components."}
                </p>
              </div>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={isID ? "Cari model..." : "Search model..."}
                  className="rounded-md border border-[#DCE3EC] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"
                />
              </div>
            </div>
            <div className="mt-5 space-y-3">
              {filteredModels.map((model) => (
                <div key={model.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] p-4">
                  <div>
                    <p className="font-semibold text-[#011D3F]">{model.name}</p>
                    <p className="mt-1 text-xs text-[#8290A1]">
                      {model.version} · {isID ? "Referensi terakhir" : "Last reference"}: {model.date}
                    </p>
                    <p className="mt-2 max-w-3xl text-xs leading-5 text-[#8290A1]">
                      {itemText(model, "detail")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Status value={model.status} isID={isID} />
                    <button
                      type="button"
                      onClick={() => setSelected(model)}
                      className="text-xs font-semibold text-[#0868B2] hover:underline"
                    >
                      {isID ? "Detail" : "Details"}
                    </button>
                  </div>
                </div>
              ))}
              {!filteredModels.length && !operations.loading && (
                <p className="p-8 text-center text-sm text-[#8290A1]">
                  {isID ? "Model tidak ditemukan." : "No model found."}
                </p>
              )}
            </div>
          </section>
        )}

        {tab === "Renewal Parameters" && (
          <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
            <div className="border-b border-[#E3E8EF] p-5">
              <h2 className="font-semibold text-[#011D3F]">
                {isID ? "Parameter renewal" : "Renewal rule parameters"}
              </h2>
              <p className="mt-1 text-xs text-[#8290A1]">
                {isID
                  ? "Nilai hanya ditampilkan jika ditemukan pada konfigurasi backend yang tervalidasi."
                  : "Values are shown only when found in validated backend configuration."}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm">
                <thead className="bg-[#F8FAFC] text-left text-[10px] tracking-wider text-[#5A6B80]">
                  <tr>
                    <th className="p-4">{isID ? "PARAMETER" : "PARAMETER"}</th>
                    <th className="p-4">{isID ? "NILAI" : "VALUE"}</th>
                    <th className="p-4">{isID ? "KETERANGAN" : "DESCRIPTION"}</th>
                    <th className="p-4">{isID ? "STATUS" : "STATUS"}</th>
                  </tr>
                </thead>
                <tbody>
                  {renewalParameters.map((parameter) => (
                    <tr key={parameter.name} className="border-t border-[#E3E8EF]">
                      <td className="p-4 font-semibold text-[#173D68]">{parameter.name}</td>
                      <td className="p-4 font-semibold text-[#011D3F]">
                        {parameter.value ?? unavailable}
                      </td>
                      <td className="p-4 text-[#687A90]">{parameter.description}</td>
                      <td className="p-4"><Status value={parameter.status} isID={isID} /></td>
                    </tr>
                  ))}
                  {!renewalParameters.length && !operations.loading && (
                    <tr><td className="p-6 text-center text-[#8290A1]" colSpan={4}>{unavailable}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-5 text-xs leading-5 text-[#8290A1]">
              {isID
                ? summary?.renewal_rule_reason_id || "Konfigurasi aturan renewal tervalidasi tidak tersedia."
                : summary?.renewal_rule_reason || "Validated renewal rule configuration is unavailable."}
            </div>
          </section>
        )}

        {tab === "Data Quality" && (
          <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] p-5">
              <div>
                <h2 className="font-semibold text-[#011D3F]">Data quality &amp; decision audit</h2>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {isID
                    ? "Audit dibaca dari keluaran DuckDB; metrik keputusan yang sumbernya tidak tersedia tetap ditandai."
                    : "Audit is read from DuckDB outputs; decision metrics without a source remain unavailable."}
                </p>
              </div>
              <button
                type="button"
                onClick={exportAudit}
                disabled={!data}
                className="inline-flex items-center gap-2 rounded-md bg-[#011D3F] px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={14} /> {isID ? "Ekspor audit CSV" : "Export audit CSV"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              {auditMetrics.map((metric) => (
                <article key={metric.name} className="rounded-lg border border-[#E3E8EF] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold tracking-wider text-[#5A6B80]">{metric.name.toUpperCase()}</p>
                    <Status value={metric.status} isID={isID} />
                  </div>
                  <p className="mt-3 text-2xl font-semibold text-[#011D3F]">
                    {metric.value === null || metric.value === undefined
                      ? unavailable
                      : countDisplay(metric.value, language)}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#8290A1]">
                    {isID ? metric.note_id || metric.note : metric.note}
                  </p>
                </article>
              ))}
            </div>
            <div className="border-t border-[#E3E8EF] p-5">
              <h3 className="font-semibold text-[#011D3F]">
                {isID ? "Temuan pemeriksaan kualitas data" : "Data-quality findings"}
              </h3>
              <p className="mt-1 text-xs leading-5 text-[#8290A1]">
                {isID
                  ? "Hitungan adalah baris yang memenuhi pemeriksaan masing-masing; satu baris dapat memenuhi lebih dari satu pemeriksaan."
                  : "Counts are rows matching each individual check; a row may match more than one check."}
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {qualityFindings.map((finding) => (
                  <article key={finding.name} className="rounded-lg border border-[#E3E8EF] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#173D68]">{finding.name}</p>
                      <Status value={finding.status} isID={isID} />
                    </div>
                    <p className="mt-3 text-xl font-semibold text-[#011D3F]">
                      {countDisplay(finding.count, language)}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-[#8290A1]">
                      {isID ? finding.note_id || finding.note : finding.note}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#011D3F]/40 p-4"
            onClick={() => setSelected(null)}
          >
            <div
              className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex justify-between">
                <div>
                  <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                    {isID ? "DETAIL KOMPONEN" : "COMPONENT DETAILS"}
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-[#011D3F]">{selected.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded p-2 hover:bg-slate-100"
                  aria-label={isID ? "Tutup detail" : "Close details"}
                >
                  <X size={18} />
                </button>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#5A6B80]">{itemText(selected, "detail")}</p>
              <div className="mt-5 flex items-center justify-between border-t border-[#E3E8EF] pt-4 text-xs">
                <span className="text-[#8290A1]">{selected.version}</span>
                <Status value={selected.status} isID={isID} />
              </div>
            </div>
          </div>
        )}
      </div>
    </LocalizedContent>
  );
}
