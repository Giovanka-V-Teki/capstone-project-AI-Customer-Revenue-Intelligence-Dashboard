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

function FilterPanel({ language, labels, searchLabel, dateRange = false }) {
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
      {panels.map(({ title, description, icon: Icon = BarChart3, data, categoryKey, series, type }) => (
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
            {series ? <ApiChart data={data} categoryKey={categoryKey} series={series} type={type} language={language} /> : (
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

function RecordTable({ language, title, columns, searchLabel }) {
  const isID = language === "Bahasa Indonesia";
  const [query, setQuery] = useState("");
  return (
    <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold text-[#011D3F]">{title}</h2>
        {searchLabel && (
          <label className="w-full max-w-sm">
            <span className="sr-only">{searchLabel}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={searchLabel}
              className={INPUT_CLASS}
            />
          </label>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left text-sm">
          <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-4 py-3">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-[#8290A1]"
              >
                {EMPTY_VALUE}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
        <p className="text-xs text-[#8290A1]">
          {isID ? "Jumlah record belum tersedia." : "Record count is unavailable."}
        </p>
        <div className="flex items-center gap-2">
          <button type="button" disabled className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#8290A1] disabled:opacity-50">
            {isID ? "Sebelumnya" : "Previous"}
          </button>
          <span className="text-xs text-[#8290A1]">{EMPTY_VALUE}</span>
          <button type="button" disabled className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#8290A1] disabled:opacity-50">
            {isID ? "Berikutnya" : "Next"}
          </button>
        </div>
      </div>
    </section>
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
        ].filter(Boolean).map((item) => (
          <div key={item.name} className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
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
  const panels = [
    ["RFM Segment Overview", "Ringkasan kategori RFM dari database.", "RFM category overview from the database."],
    ["Recency Analysis", "Analisis recency menurut field yang tersedia.", "Recency analysis using available database fields."],
    ["Frequency Analysis", "Analisis frekuensi transaksi aktual.", "Analysis of actual transaction frequency."],
    ["Monetary Analysis", "Analisis monetary tanpa mengubah definisi RFM.", "Monetary analysis without changing RFM definitions."],
    ["Customer Segment Distribution", "Distribusi customer berdasarkan segment yang telah ditentukan.", "Customer distribution by existing database segment."],
    ["Customer Value by Segment", "Perbandingan customer_clv per segment.", "Compare customer_clv by segment."],
    ["Segment Comparison", "Perbandingan karakteristik setiap segment.", "Compare characteristics across segments."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="Customer Segmentation"
      description={{
        id: "Pahami karakteristik segment pelanggan berdasarkan RFM, lifecycle, membership, dan nilai pelanggan.",
        en: "Understand customer segments through RFM, lifecycle, membership, and customer value.",
      }}
      sources={["customer_rfm", "crm_customers", "customer_lifecycle", "customer_clv", "customer_churn_risk"]}
    >
      <FilterPanel
        language={language}
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer" : "Search customer"}
        labels={["Segment", "Membership Tier", "Lifecycle Stage", "Branch"]}
      />
      <ChartGrid panels={panels} language={language} />
      <RecordTable
        language={language}
        title={language === "Bahasa Indonesia" ? "Customer dalam segment" : "Customers in segment"}
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        columns={["Customer ID", "Customer Name", "Membership Tier", "Lifecycle Stage", "RFM Segment", "Customer CLV", "Branch"]}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "Detail segment belum tersedia karena customer_rfm dan relasinya belum dapat dibaca.",
          en: "Segment details are unavailable because customer_rfm and its relationships cannot be read.",
        }}
      />
    </CRMPage>
  );
}

export function CRMLifecycle({ language = "English" }) {
  const stages = [
    "New Customers",
    "Active Customers",
    "Loyal Customers",
    "At-Risk Customers",
    "Dormant Customers",
    "Churned Customers",
    "Reactivated Customers",
  ];
  const charts = [
    ["Lifecycle Distribution", "Distribusi berdasarkan customer_lifecycle.", "Distribution from customer_lifecycle."],
    ["Lifecycle Trend", "Histori lifecycle belum tersedia; tidak ada tren historis yang diasumsikan.", "Lifecycle history is unavailable; no historical trend is assumed."],
    ["Customer Movement", "Perpindahan stage memerlukan histori perubahan lifecycle.", "Stage movement requires lifecycle change history."],
    ["Customer Distribution by Membership", "Distribusi lifecycle berdasarkan membership.", "Lifecycle distribution by membership."],
    ["Lifecycle by Branch", "Distribusi lifecycle untuk setiap branch.", "Lifecycle distribution for each branch."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="Customer Lifecycle"
      description={{
        id: "Tinjau distribusi lifecycle dan perpindahan pelanggan hanya jika data histori tersedia.",
        en: "Review lifecycle distribution and customer movement only when history is available.",
      }}
      sources={["customer_lifecycle", "crm_customers", "membership_history", "branches"]}
    >
      <MetricGrid
        language={language}
        metrics={stages.map((label) => ({
          label,
          icon: Activity,
          definition: {
            id: "Jumlah dihitung dari customer_lifecycle; data aktual belum tersedia.",
            en: "Count is sourced from customer_lifecycle; actual data is unavailable.",
          },
        }))}
      />
      <ChartGrid panels={charts} language={language} />
      <DataUnavailable
        language={language}
        detail={{
          id: "Tanpa histori perubahan lifecycle, halaman ini tidak menyimpulkan customer movement atau lifecycle trend dari snapshot saat ini.",
          en: "Without lifecycle change history, this page does not infer customer movement or lifecycle trends from a current snapshot.",
        }}
      />
    </CRMPage>
  );
}

export function CRMChurnIntelligence({ language = "English" }) {
  const churn = useApi("/api/crm/churn");
  const classRows = churn.data?.class_distribution || [];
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
    ["Churn Probability Distribution", "Distribusi probabilitas dari model yang tersedia.", "Probability distribution from the existing model."],
    ["Churn Risk by Lifecycle", "Bandingkan kategori churn risk menurut lifecycle.", "Compare churn risk categories by lifecycle."],
    ["Churn Risk by Membership", "Bandingkan kategori churn risk menurut membership.", "Compare churn risk categories by membership."],
    ["Churn Risk by Branch", "Bandingkan kategori churn risk menurut branch.", "Compare churn risk categories by branch."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="Churn Intelligence"
      description={{
        id: "Tinjau prediksi churn dari model yang ada tanpa melatih ulang model atau mengubah threshold.",
        en: "Review predictions from the existing churn model without retraining it or changing thresholds.",
      }}
      sources={["customer_churn_risk", "crm_customers", "customer_lifecycle", "customer_clv", "customer_action_input"]}
      apiConnected
    >
      <ApiState loading={churn.loading} error={churn.error} retry={churn.retry} language={language} />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        {language === "Bahasa Indonesia"
          ? "Churn probability dan risk category adalah prediksi model; keduanya bukan bukti customer telah churn. Threshold dan model tidak diubah."
          : "Churn probability and risk category are model predictions, not evidence that a customer has churned. The model and thresholds are unchanged."}
      </div>
      <MetricGrid metrics={metrics} language={language} />
      <ChartGrid panels={panels.map((panel, index) => index === 0 ? ({
        ...panel,
        data: classRows,
        categoryKey: "churn_pred",
        series: [{ key: "customers", name: "Scored customers", color: "#0868B2" }],
      }) : panel)} language={language} />
      <RecordTable
        language={language}
        title="Customer Risk Detail"
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        columns={["Customer ID", "Customer Name", "Churn Probability", "Churn Risk Category", "Lifecycle Stage", "Historical CLV", "Recommended Action"]}
      />
    </CRMPage>
  );
}

export function CRMCLVProfitability({ language = "English" }) {
  const clv = useApi("/api/crm/clv");
  const stats = clv.data?.stored_clv;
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
    ["CLV by Membership", "Customer CLV menurut membership.", "Customer CLV by membership."],
    ["CLV by Lifecycle", "Customer CLV menurut lifecycle.", "Customer CLV by lifecycle."],
    ["CLV by Branch", "Customer CLV menurut branch.", "Customer CLV by branch."],
    ["High Value Customers", "Daftar customer bernilai tinggi dari hasil aktual.", "High-value customers from actual results."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="CLV & Profitability"
      description={{
        id: "Gunakan nilai CLV yang telah dihitung project; profitability hanya ditampilkan jika profit dan margin tersedia.",
        en: "Use the project's existing CLV values; profitability is shown only when profit and margin data are available.",
      }}
      sources={["customer_clv", "transactions", "transaction_items", "crm_customers", "branches"]}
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
      <ChartGrid panels={panels} language={language} />
      <RecordTable
        language={language}
        title="High Value Customers"
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        columns={["Customer ID", "Customer Name", "Customer CLV", "CLV Segment", "Membership Tier", "Lifecycle Stage", "Branch"]}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "Profit atau margin produk tidak tersedia dan tidak disamakan dengan Customer CLV.",
          en: "Product profit and margin are unavailable and are not represented by Customer CLV.",
        }}
      />
    </CRMPage>
  );
}

export function CRMRenewalRetention({ language = "English" }) {
  const metrics = [
    "Renewal Opportunity",
    "Renewal Eligible Customers",
    "Renewal Probability",
    "Expected Renewal Value",
    "Retention Opportunities",
  ].map((label) => ({
    label,
    icon: RefreshCw,
    definition: {
      id: "Berdasarkan output renewal engine; belum tersedia dari backend.",
      en: "Based on renewal engine output; unavailable from the backend.",
    },
  }));
  const panels = [
    ["Renewal Decision Distribution", "Distribusi keputusan renewal aktual.", "Actual renewal decision distribution."],
    ["Renewal Performance by Segment", "Hasil renewal berdasarkan segment.", "Renewal outcomes by segment."],
    ["Retention Opportunities", "Peluang retensi dari output aktual.", "Retention opportunities from actual output."],
  ].map(([title, id, en]) => ({ title, description: { id, en } }));
  return (
    <CRMPage
      language={language}
      title="Renewal & Retention"
      description={{
        id: "Pantau peluang renewal dan retention menggunakan output engine dan business rules yang sudah ada.",
        en: "Monitor renewal and retention opportunities using the existing engine output and business rules.",
      }}
      sources={["membership_history", "customer_action_input", "customer_churn_risk", "customer_clv", "customer_consents", "complaints"]}
    >
      <FilterPanel language={language} labels={["Lifecycle Stage", "Churn Risk", "Membership Status", "Renewal Eligibility"]} dateRange />
      <div className="rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4 text-sm leading-6 text-[#87521A]">
        {language === "Bahasa Indonesia"
          ? "Business rules renewal, consent, open complaint, contact frequency, probabilitas, dan expected value tidak diubah."
          : "Renewal business rules, consent, open complaint, contact frequency, probability, and expected value calculations are unchanged."}
      </div>
      <MetricGrid metrics={metrics} language={language} />
      <ChartGrid panels={panels} language={language} />
      <RecordTable
        language={language}
        title="Renewal Eligible Customers"
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        columns={["Customer ID", "Customer Name", "Membership Status", "Renewal Eligibility", "Renewal Probability", "Expected Renewal Value", "Consent", "Open Complaints"]}
      />
    </CRMPage>
  );
}

export function CRMCustomerActionCenter({ language = "English" }) {
  return (
    <CRMPage
      language={language}
      title="Customer Action Center"
      description={{
        id: "Prioritaskan tindak lanjut berdasarkan rekomendasi dan eligibility dari customer_action_input.",
        en: "Prioritize follow-up using recommendations and eligibility from customer_action_input.",
      }}
      sources={["customer_action_input", "crm_customers", "customer_lifecycle", "customer_churn_risk", "customer_clv", "customer_rfm", "customer_consents", "complaints"]}
    >
      <FilterPanel
        language={language}
        labels={["Recommended Action", "Action Priority", "Lifecycle", "Churn Risk", "Eligibility", "Membership Tier"]}
      />
      <div className="flex items-start gap-3 rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#946116]" />
        <p className="text-sm leading-6 text-[#87521A]">
          {language === "Bahasa Indonesia"
            ? "Periksa eligibility, consent, dan open complaints sebelum tindak lanjut. Data sumber belum tersedia, sehingga tidak ada pelanggan yang ditandai eligible atau direkomendasikan."
            : "Verify eligibility, consent, and open complaints before follow-up. Source data is unavailable, so no customers are marked eligible or recommended."}
        </p>
      </div>
      <RecordTable
        language={language}
        title="Customer Action Queue"
        searchLabel={language === "Bahasa Indonesia" ? "Cari customer..." : "Search customers..."}
        columns={["Customer Name", "Lifecycle Stage", "Churn Risk", "Churn Score", "Historical CLV", "RFM Segment", "Recommended Action", "Action Priority", "Eligibility Reason", "Open Complaints"]}
      />
    </CRMPage>
  );
}
