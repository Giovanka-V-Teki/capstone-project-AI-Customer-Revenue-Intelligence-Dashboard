import { useState } from "react";
import ModuleIntro from "../components/ModuleIntro";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CircleDollarSign,
  HeartPulse,
  Info,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import useApi from "../hooks/useApi";
import {
  ApiChart,
  ApiState,
  DateRangeFields,
  MetricValue,
} from "../components/ApiData";
import { formatCount, formatCurrency, formatPercent } from "../utils/format";

const EMPTY_VALUE = "Data Not Available";
const INPUT_CLASS =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#52677F] disabled:bg-[#F7F9FC]";

function PageHeader({ language, title, description }) {
  return (
    <ModuleIntro
      language={language}
      eyebrow="CRM INTELLIGENCE"
      title={title}
      description={description}
    />
  );
}

function DataUnavailable({ language, detail }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
      <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
      <div>
        <p className="text-sm font-semibold text-[#011D3F]">{EMPTY_VALUE}</p>
        <p className="mt-1 text-xs leading-5 text-[#52677F]">
          {language === "Bahasa Indonesia" ? detail.id : detail.en}
        </p>
      </div>
    </div>
  );
}

function MetricGrid({ metrics, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map(({ label, definition, icon: Icon = Activity, value, loading, unavailable = false }) => (
        <article
          key={label}
          className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-[#5A6B80]">
              {label}
            </p>
            <Icon size={19} className="shrink-0 text-[#0868B2]" />
          </div>
          <p className="mt-5 break-words text-lg font-semibold leading-6 text-[#011D3F]">
            <MetricValue value={value} loading={loading} unavailable={unavailable} />
          </p>
          <p className="mt-2 text-xs leading-5 text-[#8290A1]">
            {isID ? definition.id : definition.en}
          </p>
        </article>
      ))}
    </section>
  );
}

function FilterPanel({
  language,
  labels,
  searchLabel,
  dateRange = false,
  startDate,
  endDate,
  onStartDate,
  onEndDate,
}) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
      {searchLabel && (
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {searchLabel}
          </span>
          <input
            type="search"
            disabled
            placeholder={isID ? "Data Not Available" : "Data Not Available"}
            className={INPUT_CLASS}
          />
        </label>
      )}
      {dateRange && (
        onStartDate && onEndDate ? (
          <DateRangeFields
            language={language}
            startDate={startDate}
            endDate={endDate}
            onStartDate={onStartDate}
            onEndDate={onEndDate}
          />
        ) : (
          <>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
                {isID ? "Tanggal mulai" : "Start date"}
              </span>
              <input type="date" disabled className={INPUT_CLASS} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
                {isID ? "Tanggal selesai" : "End date"}
              </span>
              <input type="date" disabled className={INPUT_CLASS} />
            </label>
          </>
        )
      )}
      {labels.map((label) => (
        <label key={label} className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {label}
          </span>
          <select disabled value="" className={INPUT_CLASS}>
            <option value="">{EMPTY_VALUE}</option>
          </select>
        </label>
      ))}
    </section>
  );
}

function ChartGrid({ panels, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {panels.map(({ title, description, icon: Icon = BarChart3, data, categoryKey, series, type, valueFormatter }) => (
        <article
          key={title}
          className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EAF2FF] text-[#1455A0]">
              <Icon size={19} />
            </span>
            <div>
              <h2 className="font-semibold text-[#011D3F]">{title}</h2>
              <p className="mt-1 text-xs leading-5 text-[#8290A1]">
                {isID ? description.id : description.en}
              </p>
            </div>
          </div>
          <div className="mt-5">
            {series ? <ApiChart data={data} categoryKey={categoryKey} series={series} type={type} language={language} valueFormatter={valueFormatter} /> : (
              <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-4 text-center">
                <p className="text-sm font-semibold text-[#8290A1]">{EMPTY_VALUE}</p>
              </div>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}

function UnavailableChart({ title, description, xAxis, yAxis, language }) {
  const isID = language === "Bahasa Indonesia";
  const tooltip = isID ? description.id : description.en;
  return (
    <article className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#011D3F]">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">{tooltip}</p>
        </div>
        <span
          title={tooltip}
          aria-label={tooltip}
          className="shrink-0 text-[#0868B2]"
        >
          <Info size={18} />
        </span>
      </div>
      <div
        role="img"
        aria-label={`${title}: ${EMPTY_VALUE}`}
        className="mt-4 flex min-h-40 items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-4 text-center"
        title={tooltip}
      >
        <p className="text-sm font-semibold text-[#8290A1]">{EMPTY_VALUE}</p>
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-[#8290A1]">
        <span>{isID ? `Sumbu X: ${xAxis}` : `X axis: ${xAxis}`}</span>
        <span>{isID ? `Sumbu Y: ${yAxis}` : `Y axis: ${yAxis}`}</span>
      </div>
    </article>
  );
}

function UnavailableTable({ title, columns, language }) {
  return (
    <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-[#011D3F]">{title}</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-[#F7F9FC] text-left text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-3 py-3">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={columns.length}
                className="px-3 py-8 text-center text-[#8290A1]"
              >
                {language === "Bahasa Indonesia"
                  ? "Data Not Available — tidak ada baris aktual yang dapat ditampilkan."
                  : "Data Not Available — no actual rows are available to display."}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RenewalMetricGrid({ language }) {
  const metrics = [
    ["Eligible Customers", "Pelanggan eligible dari keputusan renewal engine.", "Eligible customers from renewal engine decisions.", Users],
    ["Renewal Recommendations", "Rekomendasi renewal yang dikeluarkan engine.", "Renewal recommendations emitted by the engine.", RefreshCw],
    ["Expected Value", "Nilai ekspektasian dari output engine, tanpa dihitung ulang.", "Expected value from engine output, without recalculation.", CircleDollarSign],
    ["NO_ACTION Decisions", "Keputusan NO_ACTION dari output engine.", "NO_ACTION decisions from engine output.", Activity],
  ];
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([label, idDescription, enDescription, Icon]) => (
        <article
          key={label}
          className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold tracking-wider text-[#5A6B80]">
              {label}
            </p>
            <Icon size={19} className="shrink-0 text-[#0868B2]" />
          </div>
          <p className="mt-5 break-words text-lg font-semibold leading-6 text-[#011D3F]">
            {EMPTY_VALUE}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#8290A1]">
            {isID ? idDescription : enDescription}
          </p>
        </article>
      ))}
    </section>
  );
}

function CustomerIntelligenceRenewal({ language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-widest text-[#1976C9]">
          {isID ? "INTELLIGENCE PELANGGAN" : "CUSTOMER INTELLIGENCE"}
        </p>
        <h2 className="mt-1 text-xl font-semibold text-[#011D3F]">
          {isID
            ? "Customer Intelligence & Renewal Analysis"
            : "Customer Intelligence & Renewal Analysis"}
        </h2>
        <p className="mt-1 max-w-4xl text-sm leading-6 text-[#6F8196]">
          {isID
            ? "Analisis menggunakan segmentasi, nilai CLV, dan keputusan Renewal Engine yang tersimpan. Probabilitas, expected value, eligibility, dan business rules tidak dihitung ulang."
            : "Analysis uses stored segments, CLV values, and Renewal Engine decisions. Probability, expected value, eligibility, and business rules are not recalculated."}
        </p>
      </header>

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-[#011D3F]">RFM Segment Distribution</h3>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Jumlah dan persentase pelanggan per segmen menggunakan kategori serta karakteristik yang tersedia di customer_rfm."
              : "Customer counts and shares by segment use categories and characteristics available in customer_rfm."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <UnavailableChart
            language={language}
            title="RFM Segment Distribution"
            description={{
              id: "Distribusi pelanggan per segmen; tooltip menampilkan definisi segmen, jumlah, dan persentase setelah data tersedia.",
              en: "Customer distribution by segment; tooltips will show segment definition, count, and share when data is available.",
            }}
            xAxis={isID ? "Segmen RFM" : "RFM segment"}
            yAxis={isID ? "Pelanggan dan persentase" : "Customers and percentage"}
          />
          <UnavailableTable
            language={language}
            title={isID ? "Ringkasan Segmen RFM" : "RFM Segment Summary"}
            columns={[
              isID ? "Segmen" : "Segment",
              isID ? "Pelanggan" : "Customers",
              isID ? "Persentase" : "Share",
              isID ? "Karakteristik" : "Characteristics",
            ]}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-[#011D3F]">CLV Segment Analysis</h3>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Jumlah pelanggan dan total CLV per segmen. Nilai historis dan estimasi ditampilkan terpisah hanya jika keduanya tersedia di sumber."
              : "Customer counts and total CLV by segment. Historical and estimated values remain separate and appear only when each is available in the source."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <UnavailableChart
            language={language}
            title="CLV by Segment"
            description={{
              id: "Bar chart jumlah/nilai CLV per segmen; tooltip membedakan nilai historis dan estimasi jika tersedia.",
              en: "Bar chart of customer count/CLV by segment; tooltips distinguish historical and estimated values when available.",
            }}
            xAxis={isID ? "Segmen CLV" : "CLV segment"}
            yAxis={isID ? "Jumlah pelanggan / total CLV" : "Customer count / total CLV"}
          />
          <UnavailableTable
            language={language}
            title={isID ? "Ringkasan Segmen CLV" : "CLV Segment Summary"}
            columns={[
              isID ? "Segmen CLV" : "CLV Segment",
              isID ? "Pelanggan" : "Customers",
              isID ? "CLV Historis" : "Historical CLV",
              isID ? "CLV Estimasi" : "Estimated CLV",
            ]}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-[#011D3F]">Renewal Opportunity</h3>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Ringkasan baca-saja dari hasil Renewal Engine dan sumber pendukung. Tidak ada probabilitas, expected value, atau keputusan yang dihitung ulang."
              : "Read-only summary of Renewal Engine output and supporting sources. Probabilities, expected value, and decisions are not recalculated."}
          </p>
        </div>
        <RenewalMetricGrid language={language} />
        <UnavailableChart
          language={language}
          title={isID ? "Distribusi Keputusan Renewal" : "Renewal Decision Distribution"}
          description={{
            id: "Distribusi keputusan sesuai nilai aktual dari Renewal Engine, termasuk NO_ACTION jika tersedia.",
            en: "Decision distribution using actual Renewal Engine values, including NO_ACTION when available.",
          }}
          xAxis={isID ? "Keputusan engine" : "Engine decision"}
          yAxis={isID ? "Jumlah pelanggan" : "Customer count"}
        />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <UnavailableTable
            language={language}
            title={isID ? "Alasan NO_ACTION" : "NO_ACTION Reasons"}
            columns={[
              isID ? "Alasan engine" : "Engine reason",
              isID ? "Pelanggan" : "Customers",
            ]}
          />
          <UnavailableTable
            language={language}
            title={isID ? "Alasan Tidak Eligible" : "Ineligibility Reasons"}
            columns={[
              isID ? "Alasan engine" : "Engine reason",
              isID ? "Pelanggan" : "Customers",
            ]}
          />
        </div>
      </section>
    </section>
  );
}

function CustomerDirectoryTable({
  language,
  title,
  columns,
  search,
  searchLabel,
  onSearchChange,
  directory,
  offset,
  limit,
  onOffsetChange,
  renderRow,
}) {
  const isID = language === "Bahasa Indonesia";
  const rows = directory.data?.items || [];
  const total = directory.data?.total || 0;
  const page = Math.floor(offset / limit) + 1;
  const pageCount = Math.ceil(total / limit);
  return (
    <>
      <ApiState
        loading={directory.loading}
        error={directory.error}
        retry={directory.retry}
        language={language}
      />
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-semibold text-[#011D3F]">{title}</h2>
          <label className="w-full max-w-sm">
            <span className="sr-only">{searchLabel}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchLabel}
              className={INPUT_CLASS}
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
              <tr>
                {columns.map((column) => <th key={column} className="px-4 py-3">{column}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map(renderRow) : !directory.loading && !directory.error && (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-[#8290A1]">
                    {EMPTY_VALUE}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
          <p className="text-xs text-[#8290A1]">
            {isID ? "Jumlah record:" : "Records:"} {formatCount(total)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={offset === 0 || directory.loading}
              onClick={() => onOffsetChange(Math.max(0, offset - limit))}
              className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#52677F] disabled:opacity-50"
            >
              {isID ? "Sebelumnya" : "Previous"}
            </button>
            <span className="text-xs text-[#8290A1]">
              {pageCount ? `${page} / ${pageCount}` : EMPTY_VALUE}
            </span>
            <button
              type="button"
              disabled={offset + limit >= total || directory.loading}
              onClick={() => onOffsetChange(offset + limit)}
              className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#52677F] disabled:opacity-50"
            >
              {isID ? "Berikutnya" : "Next"}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

function CRMPage({ language, title, description, sources, children, apiConnected = false }) {
  return (
    <div className="space-y-6">
      <PageHeader language={language} title={title} description={description} />
      {!apiConnected && <DataUnavailable
        language={language}
        detail={{
          id: `Data aktual untuk fitur ini belum tersedia dari API. Sumber yang diperlukan: ${sources.join(", ")}. Tidak ada angka atau record pelanggan contoh yang ditampilkan.`,
          en: `Actual data for this feature is not available from the API. Required sources: ${sources.join(", ")}. No sample figures or customer records are shown.`,
        }}
      />}
      {children}
    </div>
  );
}

const crmSources = [
  "crm_customers",
  "customer_rfm",
  "customer_lifecycle",
  "customer_churn_risk",
  "customer_clv",
];

const overviewMetrics = [
  {
    label: "Total Customers",
    icon: Users,
    definition: {
      id: "Jumlah record pelanggan di crm_customers.",
      en: "Number of customer records in crm_customers.",
    },
  },
  {
    label: "New Customers in Period",
    icon: Users,
    definition: {
      id: "Pelanggan berdasarkan registration_date pada rentang tanggal terpilih.",
      en: "Customers whose registration_date falls within the selected date range.",
    },
  },
  {
    label: "Active Membership Customers",
    icon: Activity,
    definition: {
      id: "Jumlah crm_customers dengan membership_status Active; bukan lifecycle.",
      en: "crm_customers with membership_status Active; this is not lifecycle.",
    },
  },
  {
    label: "Predicted Churn Customers",
    icon: AlertTriangle,
    definition: {
      id: "Jumlah record dengan churn_pred=1 dari output model tersimpan.",
      en: "Records with churn_pred=1 from the stored model output.",
    },
  },
  {
    label: "Latest Cohort Next-Month Retention",
    icon: HeartPulse,
    definition: {
      id: "Rate retensi cohort bulanan terbaru dari query retention tervalidasi.",
      en: "Retention rate for the latest monthly cohort from the validated retention query.",
    },
  },
  {
    label: "Average Existing CLV",
    icon: CircleDollarSign,
    definition: {
      id: "Rata-rata hasil CLV tersimpan; tidak dihitung ulang dan bukan revenue.",
      en: "Average stored CLV result; not recalculated and not revenue.",
    },
  },
  {
    label: "Renewal Opportunities",
    icon: RefreshCw,
    definition: {
      id: "Pelanggan pada tahap lifecycle renewal hanya jika nilai tahap dan periode renewal terdefinisi di sumber aktual.",
      en: "Customers in a renewal lifecycle stage only when the stage values and renewal period are defined in the actual source.",
    },
  },
];

export function CRMOverview({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const overview = useApi("/api/crm/overview");
  const customers = useApi("/api/crm/customers/overview", {
    start_date: startDate,
    end_date: endDate,
  });
  const churn = useApi("/api/crm/churn");
  const clv = useApi("/api/crm/clv");
  const analysis = useApi("/api/crm/customer-analysis", {
    start_date: startDate,
    end_date: endDate,
  });
  const summary = overview.data?.customer_summary;
  const churned = churn.data?.class_distribution?.find((row) => Number(row.churn_pred) === 1);
  const latestRetention = analysis.data?.monthly_retention?.at(-1);
  const membershipRows = (customers.data?.membership_distribution || []).map((row) => ({
    ...row,
    membership_label: `${row.membership_tier} · ${row.membership_status}`,
  }));
  const metrics = overviewMetrics.map((item) => ({
    ...item,
    loading: overview.loading || customers.loading || churn.loading || clv.loading || analysis.loading,
    value: item.label === "Active Membership Customers"
      ? formatCount(summary?.active_membership_customers)
      : item.label === "Total Customers"
        ? formatCount(customers.data?.summary?.total_customers)
        : item.label === "New Customers in Period"
          ? formatCount(customers.data?.new_customers_in_period)
      : item.label === "Predicted Churn Customers"
        ? formatCount(churned?.customers)
        : item.label === "Latest Cohort Next-Month Retention"
          ? latestRetention ? formatPercent(latestRetention.next_month_retention_rate) : undefined
          : item.label === "Average Existing CLV"
            ? formatCurrency(clv.data?.stored_clv?.average_existing_clv)
            : undefined,
    unavailable: item.label === "Renewal Opportunities",
  }));
  const charts = [
    {
      title: "Churn Prediction Class Distribution",
      description: { id: "Distribusi kelas churn_pred model; bukan kejadian churn aktual.", en: "Distribution of model churn_pred classes; not observed churn." },
      icon: AlertTriangle,
      data: churn.data?.class_distribution,
      categoryKey: "churn_pred",
      series: [{ key: "customers", name: "Scored customers", color: "#0868B2" }],
    },
    {
      title: "Customer Retention",
      description: { id: "Pelanggan transaksi pada cohort yang kembali pada bulan kalender berikutnya.", en: "Customers from each transaction cohort returning in the next calendar month." },
      icon: HeartPulse,
      data: analysis.data?.monthly_retention,
      categoryKey: "cohort_month",
      series: [{ key: "next_month_retention_rate", name: "Next-month retention", color: "#16805D" }],
      type: "line",
    },
    {
      title: "Membership Distribution",
      description: { id: "Distribusi atribut membership aktual; bukan segmentasi lifecycle.", en: "Observed membership attribute distribution; not lifecycle segmentation." },
      icon: Users,
      data: membershipRows,
      categoryKey: "membership_label",
      series: [{ key: "customers", name: "Customers", color: "#7A5AF8" }],
    },
  ];
  return (
    <CRMPage
      language={language}
      title="Executive Overview"
      description={{
        id: "Pantau kesehatan pelanggan, churn, CLV, renewal, dan retention dengan definisi KPI yang terpisah.",
        en: "Monitor customer health, churn, CLV, renewal, and retention using clearly separated KPI definitions.",
      }}
      sources={[
        ...crmSources,
        "transactions",
        "membership_history",
        "customer_action_input",
        "customer_product_eligibility",
        "customer_consents",
        "complaints",
      ]}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={overview.loading || customers.loading || churn.loading || clv.loading || analysis.loading} error={overview.error || customers.error || churn.error || clv.error || analysis.error} retry={() => { overview.retry(); customers.retry(); churn.retry(); clv.retry(); analysis.retry(); }} language={language} />
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {[
          customers.data?.rfm_segments,
          customers.data?.customer_lifecycle,
          customers.data?.renewal_decisions,
          overview.data?.revenue_at_risk,
          overview.data?.renewal_opportunity,
          clv.data?.clv_segments,
          analysis.data?.rfm_segments,
          analysis.data?.customer_lifecycle,
        ].filter(Boolean).map((item, index) => (
          <div key={`${item.name}-${index}`} className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
            <p className="text-sm font-semibold text-[#011D3F]">{item.name}: {item.status}</p>
            <p className="mt-1 text-xs leading-5 text-[#52677F]">{item.reason}</p>
          </div>
        ))}
      </section>
      <CustomerIntelligenceRenewal language={language} />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        {isID
          ? "Churn Risk adalah kategori model, bukan kejadian churn. Retention dan peluang renewal hanya dapat dihitung bila cohort, periode, dan tahap lifecycle aktual tervalidasi."
          : "Churn Risk is a model category, not an observed churn event. Retention and renewal opportunities require validated cohorts, periods, and actual lifecycle stages."}
      </div>
      <ChartGrid panels={charts} language={language} />
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4">
        <p className="text-xs font-semibold text-[#5A6B80]">
          {isID ? "Periode data" : "Data period"}
        </p>
        <p className="mt-2 text-sm text-[#8290A1]">
          {analysis.data?.monthly_retention?.length ? `${analysis.data.monthly_retention[0].cohort_month} — ${analysis.data.monthly_retention.at(-1).cohort_month}` : EMPTY_VALUE}
        </p>
      </div>
    </CRMPage>
  );
}

export function CRMSegmentation({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [search, setSearch] = useState("");
  const [membershipTier, setMembershipTier] = useState("");
  const [branchId, setBranchId] = useState("");
  const [rfmScore, setRfmScore] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 25;
  const analysis = useApi("/api/crm/customer-segmentation");
  const directory = useApi("/api/crm/customers", {
    search: search || undefined,
    membership_tier: membershipTier || undefined,
    branch_id: branchId || undefined,
    rfm_score: rfmScore || undefined,
    limit,
    offset,
  });
  const membershipRows = (analysis.data?.membership_distribution || []).map(
    (row) => ({
      ...row,
      membership_label: `${row.membership_tier} · ${row.membership_status}`,
    }),
  );
  const comparisonRows = (analysis.data?.rfm_score_comparison || []).filter(
    (row) => row.customer_count > 0,
  );
  const dimensionRows = analysis.data?.rfm_dimension_distribution || [];
  const directoryItems = directory.data?.items || [];
  const totalCustomers = directory.data?.total || 0;
  const page = Math.floor(offset / limit) + 1;
  const pageCount = Math.ceil(totalCustomers / limit);
  const panels = [
    ["Descriptive RFM Score Overview", "Pelanggan dikelompokkan menurut skor RFM statistik deskriptif, bukan segmen bisnis.", "Customers are grouped by a descriptive statistical RFM score, not business segments."],
    ["Recency Analysis", "Median recency per quintile statistik; Q5 memiliki nilai recency lebih rendah.", "Median recency by statistical quintile; Q5 has lower recency values."],
    ["Frequency Analysis", "Median frequency per quintile statistik; Q5 memiliki frekuensi lebih tinggi.", "Median frequency by statistical quintile; Q5 has higher frequency values."],
    ["Monetary Analysis", "Median monetary per quintile statistik; Q5 memiliki nilai monetary lebih tinggi.", "Median monetary by statistical quintile; Q5 has higher monetary values."],
    ["Observed Membership Distribution", "Distribusi aktual berdasarkan membership dan status.", "Actual distribution by membership tier and status."],
    ["Customer Value by RFM Score", "Rata-rata CLV tersimpan per skor RFM deskriptif; tidak menunjukkan tier CLV yang disetujui.", "Average stored CLV by descriptive RFM score; this does not represent approved CLV tiers."],
    ["RFM Score Comparison", "Bandingkan rata-rata field RFM tersimpan per skor deskriptif.", "Compare average stored RFM fields by descriptive score."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  const dimensionPanel = (dimension) =>
    dimensionRows
      .filter((row) => row.dimension === dimension)
      .map((row) => ({ ...row, value: row.median_value }));
  const handleFilterChange = (setter) => (event) => {
    setter(event.target.value);
    setOffset(0);
  };
  return (
    <CRMPage
      language={language}
      title="Customer Segmentation"
      description={{
        id: "Tinjau atribut pelanggan dan skor RFM statistik deskriptif dari data aktual tanpa mengasumsikan label segmen bisnis.",
        en: "Review actual customer attributes and descriptive statistical RFM scores without assuming business segment labels.",
      }}
      sources={["dataset_churn_features", "crm_customers", "hasil_clv_per_pelanggan", "transactions", "branches"]}
      apiConnected
    >
      <ApiState
        loading={analysis.loading}
        error={analysis.error}
        retry={analysis.retry}
        language={language}
      />
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Skor RFM adalah jumlah quintile statistik (3–15), bukan nama segmen yang disetujui. Lifecycle tetap tidak tersedia karena definisi dan pemetaan belum tervalidasi. CLV di bawah adalah nilai tersimpan; batas tier CLV tidak diasumsikan."
          : "The RFM score is the sum of statistical quintiles (3–15), not an approved segment name. Lifecycle remains unavailable because its definitions and mapping are unvalidated. CLV below uses stored values; no tier boundaries are assumed."}
      </div>
      <ChartGrid
        panels={panels.map((panel) =>
          ({
            ...panel,
            ...(panel.title === "Descriptive RFM Score Overview"
              ? {
                  data: comparisonRows,
                  categoryKey: "rfm_score",
                  series: [{ key: "customer_count", name: "Customers", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "Recency Analysis"
              ? {
                  data: dimensionPanel("recency"),
                  categoryKey: "quintile_label",
                  series: [{ key: "value", name: "Median recency", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "Frequency Analysis"
              ? {
                  data: dimensionPanel("frequency"),
                  categoryKey: "quintile_label",
                  series: [{ key: "value", name: "Median frequency", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "Monetary Analysis"
              ? {
                  data: dimensionPanel("monetary"),
                  categoryKey: "quintile_label",
                  series: [{ key: "value", name: "Median monetary", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "Observed Membership Distribution"
              ? {
                  data: membershipRows,
                  categoryKey: "membership_label",
                  series: [{ key: "customers", name: "Customers", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "Customer Value by RFM Score"
              ? {
                  data: comparisonRows.filter((row) => row.average_stored_clv != null),
                  categoryKey: "rfm_score",
                  series: [{ key: "average_stored_clv", name: "Average stored CLV", color: "#0868B2" }],
                }
              : {}),
            ...(panel.title === "RFM Score Comparison"
              ? {
                  data: comparisonRows,
                  categoryKey: "rfm_score",
                  series: [
                    { key: "average_recency", name: "Average recency", color: "#0868B2" },
                    { key: "average_frequency", name: "Average frequency", color: "#20A779" },
                    { key: "average_monetary", name: "Average monetary", color: "#E59A21" },
                  ],
                }
              : {}),
          })
        )}
        language={language}
      />
      <ApiState
        loading={directory.loading}
        error={directory.error}
        retry={directory.retry}
        empty={Boolean(directory.data) && totalCustomers === 0}
        language={language}
      />
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-5">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Cari customer" : "Search customer"}
          </span>
          <input
            type="search"
            value={search}
            onChange={handleFilterChange(setSearch)}
            placeholder={isID ? "ID atau nama customer" : "Customer ID or name"}
            className={INPUT_CLASS}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            Membership Tier
          </span>
          <select value={membershipTier} onChange={handleFilterChange(setMembershipTier)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua tier" : "All tiers"}</option>
            {(directory.data?.filter_options?.membership_tiers || []).map((tier) => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Lifecycle Stage" : "Lifecycle Stage"}
          </span>
          <select disabled value="" className={INPUT_CLASS}>
            <option value="">{EMPTY_VALUE}</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Skor RFM deskriptif" : "Descriptive RFM score"}
          </span>
          <select value={rfmScore} onChange={handleFilterChange(setRfmScore)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua skor" : "All scores"}</option>
            {(directory.data?.filter_options?.descriptive_rfm_scores || []).map((score) => (
              <option key={score} value={score}>{score}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            Branch
          </span>
          <select value={branchId} onChange={handleFilterChange(setBranchId)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua branch" : "All branches"}</option>
            {(directory.data?.filter_options?.branches || []).map((branch) => (
              <option key={branch.branch_id} value={branch.branch_id}>
                {branch.branch_name}
              </option>
            ))}
          </select>
        </label>
      </section>
      <div className="overflow-x-auto rounded-xl border border-[#E3E8EF] bg-white shadow-sm">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
            <tr>{["Customer ID", "Customer Name", "Membership Tier", "Lifecycle Stage", "RFM Score", "Customer CLV", "Branch"].map((column) => <th key={column} className="px-4 py-3">{column}</th>)}</tr>
          </thead>
          <tbody>
            {directoryItems.length ? directoryItems.map((row) => (
              <tr key={row.customer_id} className="border-t border-[#E3E8EF]">
                <td className="px-4 py-3">{row.customer_id}</td>
                <td className="px-4 py-3">{row.customer_name || EMPTY_VALUE}</td>
                <td className="px-4 py-3">{row.membership_tier || EMPTY_VALUE}</td>
                <td className="px-4 py-3">{EMPTY_VALUE}</td>
                <td className="px-4 py-3">{row.descriptive_rfm_score ?? EMPTY_VALUE}</td>
                <td className="px-4 py-3">{formatCurrency(row.stored_clv)}</td>
                <td className="px-4 py-3">{row.last_transaction_branch || EMPTY_VALUE}</td>
              </tr>
            )) : !directory.loading && !directory.error && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-[#8290A1]">{EMPTY_VALUE}</td></tr>
            )}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] px-4 py-3">
          <p className="text-xs text-[#8290A1]">
            {isID ? "Jumlah record:" : "Records:"} {formatCount(totalCustomers)}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={offset === 0 || directory.loading} onClick={() => setOffset(Math.max(0, offset - limit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#52677F] disabled:opacity-50">
              {isID ? "Sebelumnya" : "Previous"}
            </button>
            <span className="text-xs text-[#8290A1]">
              {pageCount ? `${page} / ${pageCount}` : EMPTY_VALUE}
            </span>
            <button type="button" disabled={offset + limit >= totalCustomers || directory.loading} onClick={() => setOffset(offset + limit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#52677F] disabled:opacity-50">
              {isID ? "Berikutnya" : "Next"}
            </button>
          </div>
        </div>
      </div>
      <DataUnavailable
        language={language}
        detail={{
          id: "Lifecycle stage dan nama segmen bisnis RFM tetap Data Not Available. Grafik RFM menggunakan skor quintile deskriptif yang dijelaskan di atas; seluruh nilai berasal dari tabel DuckDB aktual.",
          en: "Lifecycle stages and named business RFM segments remain Data Not Available. RFM charts use the descriptive quintile score explained above; all values are sourced from DuckDB.",
        }}
      />
    </CRMPage>
  );
}

export function CRMLifecycle({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const lifecycle = useApi("/api/crm/customer-lifecycle");
  const segments = lifecycle.data?.segments || [];
  const hasSnapshot = Boolean(lifecycle.data?.total_customers);
  const membershipRows = lifecycle.data?.distribution_by_membership || [];
  const branchRows = lifecycle.data?.distribution_by_branch || [];
  const movementRows = lifecycle.data?.observed_membership_movement || [];
  const stages = [
    { label: "New Customers", segment: "New Customers" },
    { label: "Active Customers", segment: "Active Customers" },
    { label: "Loyal Customers", segment: "Loyal Customers" },
    { label: "At-Risk Customers", segment: "At Risk Customers" },
    { label: "Dormant Customers", segment: "Dormant Customers" },
    { label: "Churned Customers", segment: null },
    { label: "Reactivated Customers", segment: "Reactivated Customers" },
  ];
  const colors = ["#0868B2", "#20A779", "#E59A21", "#D85B60", "#8A63B8", "#28A4A1"];
  const segmentSeries = segments.map((row, index) => ({
    key: row.segment,
    name: row.segment,
    color: colors[index % colors.length],
  }));
  const pivotBy = (rows, getKey, getLabel) => {
    const groups = new Map();
    rows.forEach((row) => {
      const key = getKey(row);
      const group = groups.get(key) || { label: getLabel(row) };
      group[row.segment] = row.customer_count;
      groups.set(key, group);
    });
    return Array.from(groups.values()).map((group) => ({
      ...Object.fromEntries(segments.map(({ segment }) => [segment, group[segment] || 0])),
      ...group,
    }));
  };
  const membershipChartRows = pivotBy(
    membershipRows,
    (row) => `${row.membership_tier || "Unknown"}|${row.membership_status || "Unknown"}`,
    (row) => `${row.membership_tier || "Unknown"} · ${row.membership_status || "Unknown"}`,
  ).map((row) => ({ ...row, membership_label: row.label }));
  const branchChartRows = pivotBy(
    branchRows,
    (row) => row.branch_id || "unassigned",
    (row) => row.branch_label,
  ).map((row) => ({ ...row, branch_label: row.label }));
  const movementTypeLabels = Array.from(
    new Set(
      movementRows.map(
        (row) =>
          `${row.previous_membership_tier} -> ${row.new_membership_tier} · ${row.change_reason}`,
      ),
    ),
  ).sort();
  const movementByMonth = new Map();
  movementRows.forEach((row) => {
    const month = row.transition_month;
    const label = `${row.previous_membership_tier} -> ${row.new_membership_tier} · ${row.change_reason}`;
    const monthRow = movementByMonth.get(month) || { transition_month: month };
    monthRow[label] = row.unique_customers;
    movementByMonth.set(month, monthRow);
  });
  const movementChartRows = Array.from(movementByMonth.values()).sort(
    (left, right) => left.transition_month.localeCompare(right.transition_month),
  );
  const movementSeries = movementTypeLabels.map((label, index) => ({
    key: label,
    name: label,
    color: colors[index % colors.length],
  }));
  const charts = [
    ["Lifecycle Distribution", "Snapshot segmen audiens deskriptif; bukan model lifecycle CRM yang disetujui.", "Descriptive audience-segment snapshot; not an approved CRM lifecycle model."],
    ["Lifecycle Trend", "Tren memerlukan snapshot lifecycle historis yang tidak tersedia.", "A trend requires historical lifecycle snapshots, which are unavailable."],
    ["Customer Movement", "Perubahan tier membership yang tercatat; bukan perpindahan stage lifecycle.", "Recorded membership-tier changes; not lifecycle-stage movement."],
    ["Customer Distribution by Membership", "Snapshot deskriptif menurut tier dan status membership; membership bukan lifecycle.", "Descriptive snapshot by membership tier and status; membership is not lifecycle."],
    ["Lifecycle by Branch", "Branch berdasarkan transaksi completed terakhir pada tanggal snapshot.", "Branch is based on the latest completed transaction as of the snapshot date."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  const metrics = stages.map(({ label, segment }) => {
    const rule = lifecycle.data?.segment_rules?.find(
      (item) => item.segment === segment,
    );
    const result = segments.find((item) => item.segment === segment);
    return {
      label,
      icon: Activity,
      value: segment && hasSnapshot ? formatCount(result?.customer_count) : undefined,
      unavailable: !segment || !hasSnapshot,
      loading: lifecycle.loading,
      definition: segment
        ? {
            id: rule?.definition_id || "Aturan snapshot deskriptif tersedia dari shared audience engine.",
            en: rule?.definition_en || "Descriptive snapshot rule from the shared audience engine.",
          }
        : {
            id: "Status churn aktual tidak tersedia; prediksi churn bukan kejadian churn.",
            en: "Observed churn status is unavailable; churn prediction is not a churn event.",
          },
    };
  });
  return (
    <CRMPage
      language={language}
      title="Customer Lifecycle"
      description={{
        id: "Tinjau snapshot pelanggan deskriptif; histori perpindahan hanya ditampilkan jika tersedia.",
        en: "Review the descriptive customer snapshot; lifecycle movement is shown only when history exists.",
      }}
      sources={["crm_customers", "transactions", "membership_history", "dataset_churn_predicted", "branches"]}
      apiConnected
    >
      <ApiState
        loading={lifecycle.loading}
        error={lifecycle.error}
        retry={lifecycle.retry}
        empty={Boolean(lifecycle.data) && lifecycle.data.total_customers === 0}
        language={language}
      />
      <MetricGrid metrics={metrics} language={language} />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        <p>
          {isID
            ? lifecycle.data?.definitions_note_id
            : lifecycle.data?.definitions_note}
        </p>
        <p className="mt-1">
          {isID ? "Tanggal snapshot: " : "Snapshot date: "}
          {lifecycle.data?.as_of_date || EMPTY_VALUE}
        </p>
      </div>
      <ChartGrid
        panels={charts.map((panel) => ({
          ...panel,
          ...(panel.title === "Lifecycle Distribution"
            ? {
                data: hasSnapshot ? segments : [],
                categoryKey: "segment",
                series: [{ key: "customer_count", name: "Customers", color: "#0868B2" }],
              }
            : {}),
          ...(panel.title === "Customer Distribution by Membership"
            ? {
                data: membershipChartRows,
                categoryKey: "membership_label",
                series: segmentSeries,
              }
            : {}),
          ...(panel.title === "Customer Movement" && movementSeries.length
            ? {
                data: movementChartRows,
                categoryKey: "transition_month",
                series: movementSeries,
                type: "line",
              }
            : {}),
          ...(panel.title === "Lifecycle by Branch"
            ? {
                data: branchChartRows,
                categoryKey: "branch_label",
                series: segmentSeries,
              }
            : {}),
        }))}
        language={language}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "Churned Customers, Lifecycle Trend, dan perpindahan stage lifecycle tetap Data Not Available. Panel Customer Movement menampilkan perubahan tier membership aktual, bukan lifecycle. Snapshot memakai aturan audiens deskriptif yang bukan model lifecycle CRM yang disetujui.",
          en: "Churned Customers, Lifecycle Trend, and lifecycle-stage movement remain Data Not Available. Customer Movement shows actual membership-tier changes, not lifecycle. The snapshot uses descriptive audience rules, not an approved CRM lifecycle model.",
        }}
      />
    </CRMPage>
  );
}

export function CRMChurnIntelligence({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 25;
  const churn = useApi("/api/crm/churn");
  const directory = useApi("/api/crm/customers", {
    search: search || undefined,
    sort_by: "churn_prob",
    sort_order: "desc",
    limit,
    offset,
  });
  const classRows = churn.data?.class_distribution || [];
  const probabilityRows = churn.data?.probability_distribution || [];
  const membershipRows = churn.data?.risk_by_membership || [];
  const branchRows = churn.data?.risk_by_branch || [];
  const metrics = [
    {
      label: "Predicted Churn (class 1)",
      icon: AlertTriangle,
      definition: { id: "Jumlah output model tersimpan dengan churn_pred=1.", en: "Stored model outputs where churn_pred=1." },
      value: formatCount(classRows.find((row) => Number(row.churn_pred) === 1)?.customers),
      loading: churn.loading,
    },
    {
      label: "Predicted Non-Churn (class 0)",
      icon: Activity,
      definition: { id: "Jumlah output model tersimpan dengan churn_pred=0.", en: "Stored model outputs where churn_pred=0." },
      value: formatCount(classRows.find((row) => Number(row.churn_pred) === 0)?.customers),
      loading: churn.loading,
    },
    {
      label: "Average Churn Probability",
      icon: CircleDollarSign,
      definition: { id: "Rata-rata probabilitas pada output model tersimpan.", en: "Average probability from stored model output." },
      value: formatPercent(churn.data?.overall_probability?.average_churn_probability),
      loading: churn.loading,
    },
  ];
  const panels = [
    ["Churn Probability Distribution", "Distribusi output probabilitas model dalam bin tampilan 10%; bukan threshold keputusan.", "Stored model probabilities grouped into 10-point display bins; not decision thresholds."],
    ["Churn Output by Descriptive Segment", "Output churn menurut segmen audiens deskriptif; segmen At Risk memakai churn_pred=1, bukan lifecycle resmi atau perbandingan independen.", "Churn outputs by descriptive audience segment; At Risk uses churn_pred=1, not an official lifecycle or an independent comparison."],
    ["Churn Risk by Membership", "Jumlah class 0/1 dan probabilitas tersimpan menurut tier/status membership aktual.", "Stored class 0/1 counts and probabilities by observed membership tier/status."],
    ["Churn Risk by Branch", "Jumlah class 0/1 menurut branch transaksi completed terakhir.", "Class 0/1 counts by latest completed-transaction branch."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  const predictionClassSeries = [
    {
      key: "churn_class_0_customers",
      name: isID ? "Prediksi non-churn (kelas 0)" : "Predicted non-churn (class 0)",
      color: "#0868B2",
    },
    {
      key: "churn_class_1_customers",
      name: isID ? "Prediksi churn (kelas 1)" : "Predicted churn (class 1)",
      color: "#D85B60",
    },
  ];
  return (
    <CRMPage
      language={language}
      title="Churn Intelligence"
      description={{
        id: "Tinjau prediksi churn dari model yang ada tanpa melatih ulang model atau mengubah threshold.",
        en: "Review predictions from the existing churn model without retraining it or changing thresholds.",
      }}
      sources={["dataset_churn_predicted", "crm_customers", "transactions", "membership_history", "branches", "hasil_clv_per_pelanggan"]}
      apiConnected
    >
      <ApiState loading={churn.loading} error={churn.error} retry={churn.retry} language={language} />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        {language === "Bahasa Indonesia"
          ? "Churn probability dan class adalah output prediksi tersimpan, bukan bukti customer telah churn. Bin grafik hanya untuk tampilan; threshold dan model tidak diubah."
          : "Churn probability and class are stored model outputs, not evidence that a customer has churned. Chart bins are for display only; the model and thresholds are unchanged."}
          <p className="mt-1">
            {isID ? "Snapshot segmen deskriptif: " : "Descriptive segment snapshot: "}
            {churn.data?.descriptive_segment_as_of_date || EMPTY_VALUE}
            {isID
              ? ". Segmen At Risk menggunakan churn_pred=1, sehingga grafik ini bukan analisis lifecycle independen."
              : ". The At Risk segment uses churn_pred=1, so this is not an independent lifecycle analysis."}
          </p>
      </div>
      <MetricGrid metrics={metrics} language={language} />
      <ChartGrid
        panels={panels.map((panel) => ({
          ...panel,
          ...(panel.title === "Churn Probability Distribution"
            ? {
                data: probabilityRows,
                categoryKey: "probability_range",
                series: [{
                  key: "customers",
                  name: isID ? "Pelanggan" : "Customers",
                  color: "#0868B2",
                }],
              }
            : {}),
          ...(panel.title === "Churn Risk by Membership"
            ? {
                data: membershipRows,
                categoryKey: "membership_label",
                series: predictionClassSeries,
              }
            : {}),
          ...(panel.title === "Churn Output by Descriptive Segment"
            ? {
                data: churn.data?.risk_by_descriptive_segment || [],
                categoryKey: "segment",
                series: predictionClassSeries,
              }
            : {}),
          ...(panel.title === "Churn Risk by Branch"
            ? {
                data: branchRows,
                categoryKey: "branch_name",
                series: predictionClassSeries,
              }
            : {}),
        }))}
        language={language}
      />
      <CustomerDirectoryTable
        language={language}
        title="Customer Risk Detail"
        columns={[
          "Customer ID",
          "Customer Name",
          "Churn Probability",
          "Stored Churn Class",
          "Membership Tier",
          "Historical CLV",
          "Branch",
        ]}
        search={search}
        searchLabel={isID ? "Cari customer..." : "Search customers..."}
        onSearchChange={(value) => {
          setSearch(value);
          setOffset(0);
        }}
        directory={directory}
        offset={offset}
        limit={limit}
        onOffsetChange={setOffset}
        renderRow={(row) => (
          <tr key={row.customer_id} className="border-t border-[#E3E8EF]">
            <td className="px-4 py-3">{row.customer_id}</td>
            <td className="px-4 py-3">{row.customer_name || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{formatPercent(row.churn_prob)}</td>
            <td className="px-4 py-3">
              {row.churn_pred === 1
                ? (isID ? "Prediksi churn (kelas 1)" : "Predicted churn (class 1)")
                : row.churn_pred === 0
                  ? (isID ? "Prediksi non-churn (kelas 0)" : "Predicted non-churn (class 0)")
                  : EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">{row.membership_tier || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{formatCurrency(row.stored_clv)}</td>
            <td className="px-4 py-3">{row.last_transaction_branch || EMPTY_VALUE}</td>
          </tr>
        )}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "Lifecycle Stage dan Recommended Action tetap Data Not Available karena sumber lifecycle tervalidasi serta keluaran decision engine tidak tersedia. Grafik segmen di atas adalah snapshot deskriptif, bukan lifecycle resmi; segmen At Risk menggunakan churn_pred sehingga perbandingan tersebut bersifat sirkular.",
          en: "Lifecycle Stage and Recommended Action remain Data Not Available because validated lifecycle data and decision-engine outputs are absent. The segment chart is a descriptive snapshot, not an official lifecycle; its At Risk segment uses churn_pred, making that comparison circular.",
        }}
      />
    </CRMPage>
  );
}

export function CRMCLVProfitability({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 25;
  const clv = useApi("/api/crm/clv");
  const directory = useApi("/api/crm/customers", {
    search: search || undefined,
    sort_by: "stored_clv",
    sort_order: "desc",
    limit,
    offset,
  });
  const stats = clv.data?.stored_clv;
  const membershipRows = clv.data?.clv_by_membership || [];
  const branchRows = clv.data?.clv_by_branch || [];
  const descriptiveSegmentRows = clv.data?.clv_by_descriptive_segment || [];
  const highValueRows = directory.data?.items || [];
  const metrics = [
    ["Total Existing CLV", "total_existing_clv", "Total CLV tersimpan; tidak dihitung ulang.", "Stored total CLV; not recalculated."],
    ["Average Existing CLV", "average_existing_clv", "Rata-rata CLV tersimpan.", "Average stored CLV."],
    ["Median Existing CLV", "median_existing_clv", "Median CLV tersimpan.", "Median stored CLV."],
  ].map(([label, key, id, en]) => ({
    label,
    icon: CircleDollarSign,
    value: formatCurrency(stats?.[key]),
    loading: clv.loading,
    definition: { id, en },
  })).concat([{
    label: "CLV Segment",
    icon: CircleDollarSign,
    value: undefined,
    unavailable: true,
    loading: clv.loading,
    definition: {
      id: clv.data?.clv_segments?.reason || "Ambang segment CLV belum disetujui.",
      en: clv.data?.clv_segments?.reason || "CLV segment thresholds are not approved.",
    },
  }]);
  const panels = [
    ["CLV by Membership", "Rata-rata CLV tersimpan menurut tier/status membership aktual.", "Average stored CLV by observed membership tier/status."],
    ["Stored CLV by Descriptive Segment", "Snapshot segmen deskriptif, bukan lifecycle resmi atau tier CLV.", "Descriptive segment snapshot, not an official lifecycle or CLV tier."],
    ["CLV by Branch", "Rata-rata CLV tersimpan menurut branch transaksi completed terakhir.", "Average stored CLV by latest completed-transaction branch."],
    ["Highest Stored CLV Customers", "Peringkat nilai tersimpan tertinggi; tidak memakai threshold segmen.", "Highest stored-value ranking; no segment threshold is applied."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="CLV & Profitability"
      description={{
        id: "Gunakan nilai CLV yang telah dihitung project; profitability hanya ditampilkan jika profit dan margin tersedia.",
        en: "Use the project's existing CLV values; profitability is shown only when profit and margin data are available.",
      }}
      sources={["hasil_clv_per_pelanggan", "crm_customers", "transactions", "membership_history", "branches", "dataset_churn_predicted"]}
      apiConnected
    >
      <ApiState loading={clv.loading} error={clv.error} retry={clv.retry} language={language} />
      <MetricGrid metrics={metrics} language={language} />
      {stats && (
        <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-[#011D3F]">Stored CLV validation summary</h2>
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Minimum", stats.minimum_existing_clv],
              ["Maximum", stats.maximum_existing_clv],
              ["Customers with CLV", formatCount(stats.customers_with_clv)],
              ["Negative / zero records", `${formatCount(stats.negative_clv_customers)} / ${formatCount(stats.zero_clv_customers)}`],
            ].map(([label, value]) => <div key={label} className="rounded-lg bg-[#F7F9FC] p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-[#718198]">{label}</dt><dd className="mt-2 text-sm font-semibold text-[#172033]">{typeof value === "number" ? formatCurrency(value) : value}</dd></div>)}
          </dl>
          <p className="mt-4 text-xs leading-5 text-[#8290A1]">
            {language === "Bahasa Indonesia"
              ? "Nilai maksimum CLV yang tinggi juga dicatat dalam audit validasi; CLV segmen tetap unavailable sampai ambang disetujui."
              : "The unusually high maximum CLV is also recorded in the validation audit; CLV segments remain unavailable until thresholds are approved."}
          </p>
        </section>
      )}
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        <p>
          {isID
            ? "Grafik segmen memakai aturan audiens deskriptif, bukan lifecycle CRM resmi. Segmen At Risk menggunakan churn_pred; hasil perbandingan ini tidak independen."
            : "The segment chart uses descriptive audience rules, not an official CRM lifecycle. At Risk uses churn_pred, so this comparison is not independent."}
        </p>
        <p className="mt-1">
          {isID ? "Tanggal snapshot segmen: " : "Segment snapshot date: "}
          {clv.data?.descriptive_segment_as_of_date || EMPTY_VALUE}
        </p>
      </div>
      <ChartGrid
        panels={panels.map((panel) => ({
          ...panel,
          ...(panel.title === "CLV by Membership"
            ? {
                data: membershipRows,
                categoryKey: "membership_label",
                series: [{
                  key: "average_stored_clv",
                  name: isID ? "Rata-rata CLV tersimpan" : "Average stored CLV",
                  color: "#0868B2",
                }],
                valueFormatter: formatCurrency,
              }
            : {}),
          ...(panel.title === "Stored CLV by Descriptive Segment"
            ? {
                data: descriptiveSegmentRows,
                categoryKey: "segment",
                series: [{
                  key: "average_stored_clv",
                  name: isID ? "Rata-rata CLV tersimpan" : "Average stored CLV",
                  color: "#8A63B8",
                }],
                valueFormatter: formatCurrency,
              }
            : {}),
          ...(panel.title === "CLV by Branch"
            ? {
                data: branchRows,
                categoryKey: "branch_name",
                series: [{
                  key: "average_stored_clv",
                  name: isID ? "Rata-rata CLV tersimpan" : "Average stored CLV",
                  color: "#20A779",
                }],
                valueFormatter: formatCurrency,
              }
            : {}),
          ...(panel.title === "Highest Stored CLV Customers"
            ? {
                data: highValueRows.slice(0, 10),
                categoryKey: "customer_id",
                series: [{
                  key: "stored_clv",
                  name: isID ? "CLV tersimpan" : "Stored CLV",
                  color: "#E59A21",
                }],
                valueFormatter: formatCurrency,
              }
            : {}),
        }))}
        language={language}
      />
      <CustomerDirectoryTable
        language={language}
        title="Highest Stored CLV Customers"
        columns={["Customer ID", "Customer Name", "Customer CLV", "CLV Segment", "Membership Tier", "Lifecycle Stage", "Branch"]}
        search={search}
        searchLabel={isID ? "Cari customer..." : "Search customers..."}
        onSearchChange={(value) => {
          setSearch(value);
          setOffset(0);
        }}
        directory={directory}
        offset={offset}
        limit={limit}
        onOffsetChange={setOffset}
        renderRow={(row) => (
          <tr key={row.customer_id} className="border-t border-[#E3E8EF]">
            <td className="px-4 py-3">{row.customer_id}</td>
            <td className="px-4 py-3">{row.customer_name || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{formatCurrency(row.stored_clv)}</td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.membership_tier || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.last_transaction_branch || EMPTY_VALUE}</td>
          </tr>
        )}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "CLV Segment dan Lifecycle Stage tetap Data Not Available karena threshold CLV serta lifecycle tervalidasi belum tersedia. Daftar pelanggan diurutkan dari CLV tersimpan tertinggi, bukan keputusan kategori. Profit atau margin produk tidak tersedia dan tidak disamakan dengan Customer CLV.",
          en: "CLV Segment and Lifecycle Stage remain Data Not Available because validated CLV thresholds and lifecycle data are absent. The customer list is sorted by highest stored CLV, not assigned a category. Product profit or margin is unavailable and is not represented by Customer CLV.",
        }}
      />
    </CRMPage>
  );
}

export function CRMRenewalRetention({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 25;
  const analysis = useApi("/api/crm/customer-analysis", {
    start_date: startDate,
    end_date: endDate,
  });
  const directory = useApi("/api/crm/customers", {
    search: search || undefined,
    sort_by: "customer_name",
    sort_order: "asc",
    limit,
    offset,
  });
  const retentionRows = (analysis.data?.monthly_retention || []).map((row) => ({
    ...row,
    customers_not_returning_next_month:
      row.customers_in_source_month - row.customers_returning_next_month,
  }));
  const latestRetention = retentionRows.at(-1);
  const metrics = [
    {
      label: "Renewal Opportunity",
      icon: RefreshCw,
      unavailable: true,
      reasonID: "Tidak ada output renewal engine tervalidasi.",
      reasonEN: "No validated renewal-engine output is available.",
    },
    {
      label: "Customers in Review Queue",
      icon: Users,
      value: formatCount(directory.data?.total),
      loading: directory.loading,
      reasonID: "Jumlah pelanggan pada antrean pemeriksaan; bukan jumlah pelanggan eligible renewal.",
      reasonEN: "Customer count in the review queue; not the number eligible for renewal.",
    },
    {
      label: "Renewal Probability",
      icon: RefreshCw,
      unavailable: true,
      reasonID: "Probabilitas renewal tervalidasi tidak tersedia.",
      reasonEN: "Validated renewal probability is unavailable.",
    },
    {
      label: "Expected Renewal Value",
      icon: CircleDollarSign,
      unavailable: true,
      reasonID: "Output expected value renewal tervalidasi tidak tersedia.",
      reasonEN: "Validated renewal expected-value output is unavailable.",
    },
    {
      label: "Retention Opportunities (Observed Non-Return)",
      icon: HeartPulse,
      value: formatCount(latestRetention?.customers_not_returning_next_month),
      loading: analysis.loading,
      reasonID: "Pelanggan cohort terbaru tanpa transaksi tercatat bulan berikutnya; bukan daftar target atau keputusan tindakan.",
      reasonEN: "Latest-cohort customers with no recorded transaction the following month; not a target list or action decision.",
    },
  ].map(({ label, reasonID, reasonEN, ...metric }) => ({
    ...metric,
    label,
    icon: metric.icon || RefreshCw,
    definition: { id: reasonID, en: reasonEN },
  }));
  const observedRetentionMetrics = [
    {
      label: "Latest Cohort Next-Month Retention",
      value: formatPercent(latestRetention?.next_month_retention_rate),
      definition: {
        id: "Proporsi pelanggan cohort transaksi yang kembali pada bulan kalender berikutnya.",
        en: "Share of transaction-cohort customers who returned in the next calendar month.",
      },
    },
    {
      label: "Customers in Latest Cohort",
      value: formatCount(latestRetention?.customers_in_source_month),
      definition: {
        id: "Pelanggan unik dengan transaksi completed pada bulan cohort terakhir yang lengkap.",
        en: "Distinct customers with a completed transaction in the latest completed cohort month.",
      },
    },
    {
      label: "Returned Next Month",
      value: formatCount(latestRetention?.customers_returning_next_month),
      definition: {
        id: "Pelanggan cohort terakhir yang kembali bertransaksi pada bulan berikutnya.",
        en: "Latest-cohort customers who made another transaction in the following month.",
      },
    },
    {
      label: "Not Observed Returning",
      value: formatCount(latestRetention?.customers_not_returning_next_month),
      definition: {
        id: "Tidak ada transaksi cohort yang tercatat pada bulan berikutnya; bukan bukti churn atau eligibility.",
        en: "No cohort transaction was recorded in the following month; this is not proof of churn or eligibility.",
      },
    },
  ].map((metric) => ({
    ...metric,
    icon: HeartPulse,
    loading: analysis.loading,
  }));
  const panels = [
    ["Renewal Decision Distribution", "Distribusi keputusan engine renewal; output tervalidasi belum tersedia.", "Renewal-engine decision distribution; validated output is unavailable."],
    ["Renewal Performance by Segment", "Hasil renewal menurut segment tervalidasi; data belum tersedia.", "Renewal outcomes by validated segment; data is unavailable."],
    ["Retention Opportunities", "Pelanggan cohort yang tidak tercatat kembali pada bulan berikutnya; agregat deskriptif, bukan daftar eligible atau rekomendasi.", "Cohort customers not observed returning the next month; a descriptive aggregate, not an eligible list or recommendation."],
  ].map(([title, id, en]) => ({
    title,
    description: { id, en },
    ...(title === "Retention Opportunities"
      ? {
          data: retentionRows,
          categoryKey: "cohort_month",
          series: [{
            key: "customers_not_returning_next_month",
            name: isID ? "Tidak tercatat kembali" : "Not observed returning",
            color: "#D98A20",
          }],
          valueFormatter: formatCount,
        }
      : {}),
  }));
  panels.push({
    title: "Observed Next-Month Customer Retention",
    description: {
      id: "Retensi transaksi historis per cohort; bukan renewal, eligibility, atau rekomendasi tindakan.",
      en: "Historical transaction retention by cohort; not renewal, eligibility, or an action recommendation.",
    },
    data: retentionRows,
    categoryKey: "cohort_month",
    series: [{
      key: "next_month_retention_rate",
      name: isID ? "Retensi bulan berikutnya" : "Next-month retention",
      color: "#16805D",
    }],
    type: "line",
    valueFormatter: formatPercent,
  });
  return (
    <CRMPage
      language={language}
      title="Renewal & Retention"
      description={{
        id: "Pantau peluang renewal dan retention menggunakan output engine dan business rules yang sudah ada.",
        en: "Monitor renewal and retention opportunities using the existing engine output and business rules.",
      }}
      sources={["transactions", "crm_customers", "membership_history", "customer_action_input", "customer_churn_risk", "customer_clv", "customer_consents", "complaints"]}
      apiConnected
    >
      <FilterPanel
        language={language}
        labels={["Lifecycle Stage", "Churn Risk", "Membership Status", "Renewal Eligibility"]}
        dateRange
        startDate={startDate}
        endDate={endDate}
        onStartDate={setStartDate}
        onEndDate={setEndDate}
      />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        {isID
          ? "Retensi yang tersedia dihitung dari transaksi completed: pelanggan cohort yang kembali pada bulan kalender berikutnya. Ini bukan renewal atau peluang tindakan. Business rules renewal, consent, open complaint, contact frequency, probabilitas, dan expected value tidak dijalankan atau diubah."
          : "Available retention is measured from completed transactions: cohort customers returning in the next calendar month. This is not a renewal or action opportunity. Renewal, consent, open complaint, contact frequency, probability, and expected-value rules are neither run nor changed."}
      </div>
      <DataUnavailable
        language={language}
        detail={{
          id: "Keputusan renewal, eligibility, probabilitas, expected value, performa per segment, dan daftar peluang tindakan tetap Data Not Available: tidak ditemukan output engine renewal tervalidasi di DuckDB. Grafik non-return hanya ringkasan cohort dan tidak dipakai untuk merekonstruksi keputusan.",
          en: "Renewal decisions, eligibility, probability, expected value, segment performance, and actionable opportunity lists remain Data Not Available: no validated renewal-engine output was found in DuckDB. The non-return chart is only a cohort summary and is not used to reconstruct decisions.",
        }}
      />
      <MetricGrid metrics={metrics} language={language} />
      <MetricGrid metrics={observedRetentionMetrics} language={language} />
      <ApiState
        loading={analysis.loading}
        error={analysis.error}
        retry={analysis.retry}
        language={language}
      />
      <ChartGrid panels={panels} language={language} />
      <CustomerDirectoryTable
        language={language}
        title="Customer Review Queue"
        columns={[
          "Customer ID",
          "Customer Name",
          "Membership Status",
          "Membership Tier",
          "Renewal Eligibility",
          "Renewal Probability",
          "Expected Renewal Value",
          "Consent",
          "Open Complaints",
        ]}
        search={search}
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        onSearchChange={(value) => {
          setSearch(value);
          setOffset(0);
        }}
        directory={directory}
        offset={offset}
        limit={limit}
        onOffsetChange={setOffset}
        renderRow={(row) => (
          <tr key={row.customer_id} className="border-t border-[#E3E8EF]">
            <td className="px-4 py-3">{row.customer_id}</td>
            <td className="px-4 py-3">{row.customer_name || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.membership_status || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.membership_tier || EMPTY_VALUE}</td>
            <td className="px-4 py-3">
              {isID ? "Belum dievaluasi" : "Not evaluated"}
            </td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
            <td className="px-4 py-3">{EMPTY_VALUE}</td>
          </tr>
        )}
      />
    </CRMPage>
  );
}

export function CRMCustomerActionCenter({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 25;
  const queue = useApi("/api/crm/action-review-queue", {
    search: search || undefined,
    limit,
    offset,
  });
  const summary = queue.data?.summary;
  const actionLabels = {
    REVIEW_ONBOARDING: {
      id: "Tinjau onboarding",
      en: "Review onboarding",
    },
    REVIEW_ENGAGEMENT: {
      id: "Tinjau engagement",
      en: "Review engagement",
    },
    REVIEW_LOYALTY_RECOGNITION: {
      id: "Tinjau apresiasi loyalitas",
      en: "Review loyalty recognition",
    },
    REVIEW_RETENTION_OPTIONS: {
      id: "Tinjau opsi retensi",
      en: "Review retention options",
    },
    REVIEW_REENGAGEMENT_CONTEXT: {
      id: "Tinjau konteks re-engagement",
      en: "Review re-engagement context",
    },
    REVIEW_RETURN_EXPERIENCE: {
      id: "Tinjau pengalaman kembali",
      en: "Review return experience",
    },
  };
  const metrics = [
    {
      label: "Customer Records",
      icon: Users,
      value: formatCount(summary?.review_profiles),
      loading: queue.loading,
      definition: {
        id: "Profil pelanggan aktual yang tersedia untuk ditinjau; bukan jumlah pelanggan eligible.",
        en: "Actual customer profiles available for review; not an eligible-customer count.",
      },
    },
    {
      label: "Predicted Churn (class 1)",
      icon: AlertTriangle,
      value: formatCount(summary?.stored_churn_class_1_customers),
      loading: queue.loading,
      definition: {
        id: "Output kelas prediksi tersimpan; bukan kejadian churn atau rekomendasi tindakan.",
        en: "Stored prediction-class output; not an observed churn event or an action recommendation.",
      },
    },
    {
      label: "Manual Review Prompts",
      icon: RefreshCw,
      value: formatCount(summary?.manual_review_suggestions),
      loading: queue.loading,
      definition: {
        id: "Prompt tinjauan non-binding dari descriptive segment; bukan keputusan engine atau perintah kontak.",
        en: "Non-binding review prompts from descriptive segments; not engine decisions or contact instructions.",
      },
    },
    {
      label: "Action Priority",
      icon: Activity,
      value: isID ? "Urutan probabilitas" : "Probability-ranked",
      definition: {
        id: "Urutan tinjauan mengikuti churn probability tersimpan, tanpa kategori risiko atau threshold baru.",
        en: "Review order follows stored churn probability, without new risk categories or thresholds.",
      },
    },
    {
      label: "Lifecycle",
      icon: HeartPulse,
      unavailable: true,
      definition: {
        id: "Stage lifecycle CRM tervalidasi tidak tersedia.",
        en: "Validated CRM lifecycle stage is unavailable.",
      },
    },
    {
      label: "Eligibility",
      icon: ShieldCheck,
      value: formatCount(summary?.eligibility_needs_verification),
      loading: queue.loading,
      definition: {
        id: "Profil yang eligibility-nya perlu diverifikasi; angka ini bukan jumlah pelanggan eligible.",
        en: "Profiles whose eligibility requires verification; this is not an eligible-customer count.",
      },
    },
  ];
  return (
    <CRMPage
      language={language}
      title="Customer Action Center"
      description={{
        id: "Tinjau profil aktual dan prompt manual non-binding dari data deskriptif; keputusan dan eligibility engine tidak tersedia.",
        en: "Review actual profiles and non-binding manual prompts from descriptive data; engine decisions and eligibility are unavailable.",
      }}
      sources={["crm_customers", "dataset_churn_predicted", "hasil_clv_per_pelanggan", "dataset_churn_features", "customer_action_input", "customer_lifecycle", "customer_consents", "complaints"]}
      apiConnected
    >
      <div className="flex items-start gap-3 rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#946116]" />
        <p className="text-sm leading-6 text-[#87521A]">
          {isID
            ? "Prompt tindakan hanya membantu tinjauan manual berdasarkan descriptive segment dan urutan churn probability tersimpan. Ini bukan rekomendasi tervalidasi atau perintah kontak. Lifecycle resmi, consent, keluhan, dan eligibility tetap perlu diverifikasi; tidak ada pelanggan yang ditandai eligible."
            : "Action prompts only support manual review using descriptive segments and stored churn-probability order. They are not validated recommendations or contact instructions. Official lifecycle, consent, complaints, and eligibility still require verification; no customer is marked eligible."}
        </p>
      </div>
      <ApiState
        loading={queue.loading}
        error={queue.error}
        retry={queue.retry}
        language={language}
      />
      <MetricGrid metrics={metrics} language={language} />
      <CustomerDirectoryTable
        language={language}
        title="Customer Profile Review Queue"
        columns={[
          "Customer ID",
          "Customer Name",
          "Membership Status",
          "Membership Tier",
          "Descriptive Segment (not lifecycle)",
          "Stored Churn Prediction",
          "Churn Probability",
          "Historical CLV",
          "Descriptive RFM Score",
          "Manual Review Suggestion",
          "Action Priority",
          "Eligibility Reason",
          "Open Complaints",
        ]}
        search={search}
        searchLabel={isID ? "Cari customer..." : "Search customers..."}
        onSearchChange={(value) => {
          setSearch(value);
          setOffset(0);
        }}
        directory={queue}
        offset={offset}
        limit={limit}
        onOffsetChange={setOffset}
        renderRow={(row) => (
          <tr key={row.customer_id} className="border-t border-[#E3E8EF]">
            <td className="px-4 py-3">{row.customer_id}</td>
            <td className="px-4 py-3">{row.customer_name || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.membership_status || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.membership_tier || EMPTY_VALUE}</td>
            <td className="px-4 py-3">{row.descriptive_segment || EMPTY_VALUE}</td>
            <td className="px-4 py-3">
              {row.churn_pred === 1
                ? (isID ? "Prediksi churn (kelas 1)" : "Predicted churn (class 1)")
                : row.churn_pred === 0
                  ? (isID ? "Prediksi non-churn (kelas 0)" : "Predicted non-churn (class 0)")
                  : EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">{formatPercent(row.churn_prob)}</td>
            <td className="px-4 py-3">{formatCurrency(row.stored_clv)}</td>
            <td className="px-4 py-3">
              {row.descriptive_rfm_score ?? EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">
              {actionLabels[row.recommended_action_code]
                ? (isID
                    ? actionLabels[row.recommended_action_code].id
                    : actionLabels[row.recommended_action_code].en)
                : EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">
              {row.action_priority
                ? `${row.action_priority} · ${
                    isID ? "urutan skor" : "score order"
                  }`
                : EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">
              {row.eligibility_reason_code === "SAFEGUARDS_NOT_VERIFIED"
                ? (isID ? "Perlu verifikasi safeguards" : "Safeguards need verification")
                : EMPTY_VALUE}
            </td>
            <td className="px-4 py-3">
              {row.open_complaint_count ?? EMPTY_VALUE}
            </td>
          </tr>
        )}
      />
    </CRMPage>
  );
}
