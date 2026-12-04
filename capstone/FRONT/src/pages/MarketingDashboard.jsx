import { useMemo, useState } from "react";
import ModuleIntro from "../components/ModuleIntro";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Megaphone,
  Search,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import useApi from "../hooks/useApi";
import {
  ApiChart,
  ApiState,
  DateRangeFields,
  MetricValue,
} from "../components/ApiData";
import {
  formatCount,
  formatCurrency,
  formatPercent,
} from "../utils/format";
const EMPTY_VALUE = "Data Not Available";
const EMPTY_CAMPAIGN_GROUPS = [];

function PageHeader({ language, title, description, eyebrow = "MARKETING INTELLIGENCE" }) {
  return (
    <ModuleIntro
      language={language}
      eyebrow={eyebrow}
      title={title}
      description={description}
    />
  );
}

function DataUnavailable({ language, detail }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
      <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
      <div>
        <p className="text-sm font-semibold text-[#011D3F]">
          {EMPTY_VALUE}
        </p>
        <p className="mt-1 text-xs leading-5 text-[#52677F]">
          {isID ? detail.id : detail.en}
        </p>
      </div>
    </div>
  );
}

function formatRatio(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return EMPTY_VALUE;
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(value));
}

function formatDetailedPercent(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return EMPTY_VALUE;
  }
  return `${(Number(value) * 100).toFixed(2)}%`;
}

function MetricCard({ label, icon: Icon, language, definition, value, loading, unavailable = false }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <article className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-wider text-[#5A6B80]">
          {label}
        </p>
        <Icon size={19} className="shrink-0 text-[#0868B2]" />
      </div>
      <p className="mt-5 break-words text-lg font-semibold leading-6 text-[#011D3F]">
        <MetricValue value={value} loading={loading} unavailable={unavailable} />
      </p>
      <p className="mt-2 text-xs text-[#8290A1]">
        {definition
          ? isID ? definition.id : definition.en
          : isID ? "Menunggu integrasi data aktual." : "Awaiting actual data integration."}
      </p>
    </article>
  );
}

function EmptyPanel({ title, description, language, icon: Icon = ChartNoAxesCombined, children }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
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
        {children || (
          <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] px-4 text-center">
            <div>
              <p className="font-semibold text-[#52677F]">{EMPTY_VALUE}</p>
              <p className="mt-1 text-xs text-[#8290A1]">
                {isID
                  ? "Visualisasi akan ditampilkan setelah data tersedia."
                  : "The visualization will appear when data is available."}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function DateFilters({ language, startDate, endDate, onStartDate, onEndDate, period, onPeriod }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4">
      <label className="min-w-[155px] flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
          {isID ? "Periode analisis" : "Analysis period"}
        </span>
        <select
          value={period}
          onChange={(event) => onPeriod(event.target.value)}
          className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#172033]"
        >
          <option value="all">{isID ? "Semua data" : "All available"}</option>
          <option value="custom">{isID ? "Rentang tanggal" : "Custom range"}</option>
          <option value="7d">{isID ? "7 hari terakhir" : "Last 7 days"}</option>
          <option value="30d">{isID ? "30 hari terakhir" : "Last 30 days"}</option>
          <option value="90d">{isID ? "90 hari terakhir" : "Last 90 days"}</option>
        </select>
      </label>
      <label className="min-w-[155px] flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
          {isID ? "Tanggal mulai" : "Start date"}
        </span>
        <span className="flex items-center gap-2 rounded-md border border-[#DCE3EC] px-3">
          <CalendarDays size={15} className="text-[#8290A1]" />
          <input
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) => onStartDate(event.target.value)}
            className="min-w-0 flex-1 py-2.5 text-sm text-[#172033] outline-none"
          />
        </span>
      </label>
      <label className="min-w-[155px] flex-1">
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
          {isID ? "Tanggal selesai" : "End date"}
        </span>
        <span className="flex items-center gap-2 rounded-md border border-[#DCE3EC] px-3">
          <CalendarDays size={15} className="text-[#8290A1]" />
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => onEndDate(event.target.value)}
            className="min-w-0 flex-1 py-2.5 text-sm text-[#172033] outline-none"
          />
        </span>
      </label>
    </div>
  );
}

function useDateFilters() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [period, setPeriod] = useState("all");
  const selectPeriod = (value) => {
    setPeriod(value);
    if (value === "all" || value === "custom") {
      setStartDate("");
      setEndDate("");
      return;
    }
    const days = Number.parseInt(value, 10);
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    const toInputDate = (date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    setStartDate(toInputDate(start));
    setEndDate(toInputDate(end));
  };
  const setCustomStartDate = (value) => {
    setPeriod("custom");
    setStartDate(value);
  };
  const setCustomEndDate = (value) => {
    setPeriod("custom");
    setEndDate(value);
  };
  return {
    startDate,
    endDate,
    period,
    setStartDate: setCustomStartDate,
    setEndDate: setCustomEndDate,
    setPeriod: selectPeriod,
  };
}

function SourceNote({ language, sources }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <p className="text-xs leading-5 text-[#8290A1]">
      {isID ? "Sumber data yang dibutuhkan:" : "Required data sources:"}{" "}
      <span className="font-medium text-[#52677F]">{sources.join(", ")}</span>
    </p>
  );
}

export function MarketingOverview({ language = "English" }) {
  const dates = useDateFilters();
  const params = { start_date: dates.startDate, end_date: dates.endDate };
  const overview = useApi("/api/marketing/overview", params);
  const trend = useApi("/api/marketing/campaign-trend", params);
  const channels = useApi("/api/marketing/channel-performance", params);
  const campaignRevenue = useApi("/api/marketing/campaign-revenue", params);
  const audienceSegments = useApi("/api/marketing/audience-segments", {
    end_date: dates.endDate,
  });
  const metricValues = {
    "Campaign Exposures": overview.data ? formatCount(overview.data.total_campaign_exposures) : undefined,
    "Campaign Response Rate": overview.data ? formatPercent(overview.data.campaign_response_rate_per_exposure) : undefined,
    "Campaign Conversion Rate": overview.data ? formatPercent(overview.data.campaign_conversion_rate_per_exposure) : undefined,
    "Audience Reach": overview.data ? formatCount(overview.data.unique_audience_reach) : undefined,
    "Total Completed Revenue": campaignRevenue.data
      ? formatCurrency(campaignRevenue.data.overall_revenue)
      : undefined,
    "Campaign Revenue Contribution": EMPTY_VALUE,
  };
  const metrics = [
    {
      label: "Campaign Exposures",
      icon: Megaphone,
      definition: {
        id: "Jumlah baris exposure pada campaign_history dalam periode terpilih.",
        en: "Number of exposure rows in campaign_history for the selected period.",
      },
    },
    {
      label: "Campaign Response Rate",
      icon: Activity,
      definition: {
        id: "Event respons dibagi seluruh baris exposure.",
        en: "Response events divided by all exposure rows.",
      },
    },
    {
      label: "Campaign Conversion Rate",
      icon: Target,
      definition: {
        id: "Event konversi dibagi seluruh baris exposure.",
        en: "Conversion events divided by all exposure rows.",
      },
    },
    {
      label: "Audience Reach",
      icon: Users,
      definition: {
        id: "Jumlah audience unik yang terjangkau, bukan ukuran seluruh audiens target.",
        en: "Count of unique audience members reached, not the size of the full target audience.",
      },
    },
    {
      label: "Campaign Revenue Contribution",
      icon: ChartNoAxesCombined,
      definition: {
        id: "Revenue transaksi yang dapat diatribusikan ke campaign melalui relasi terverifikasi; tidak dihitung tanpa attribution key.",
        en: "Transaction revenue attributable to a campaign through a verified relationship; not calculated without an attribution key.",
      },
    },
    {
      label: "Total Completed Revenue",
      icon: ChartNoAxesCombined,
      definition: {
        id: "Total final_amount transaksi berstatus Completed; bukan revenue yang diatribusikan ke campaign.",
        en: "Total final_amount for Completed transactions; this is not campaign-attributed revenue.",
      },
    },
  ];
  const panels = [
    ["Campaign Performance Trend", "Tren ringkas jangkauan, respons, dan konversi campaign dari waktu ke waktu.", "High-level trend in campaign reach, responses, and conversions over time.", Activity],
    ["Channel Performance", "Ringkasan jangkauan dan hasil aktual per channel yang tersedia.", "Summary of reach and actual outcomes by available channel.", Users],
    ["Campaign Revenue Contribution", "Revenue campaign hanya ditampilkan jika transaksi memiliki relasi atribusi yang terverifikasi.", "Campaign revenue is shown only when transactions have a verified attribution relationship.", ChartNoAxesCombined],
    ["Audience Segment Overview", "Ringkasan audience menurut segment yang tersedia pada data pelanggan dan campaign.", "Audience summary by segments available in customer and campaign data.", ChartNoAxesCombined],
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        language={language}
        title="Executive Overview"
        description={{
          id: "Ringkasan aktivitas pemasaran, jangkauan audience, efektivitas channel, dan kontribusi campaign.",
          en: "Summary of marketing activity, audience reach, channel effectiveness, and campaign contribution.",
        }}
      />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map(({ label, icon, definition }) => (
          <MetricCard
            key={label}
            label={label}
            icon={icon}
            language={language}
            definition={definition}
            value={metricValues[label]}
            loading={
              label === "Campaign Revenue Contribution" ||
              label === "Total Completed Revenue"
                ? campaignRevenue.loading
                : overview.loading
            }
            unavailable={label === "Campaign Revenue Contribution"}
          />
        ))}
      </section>
      <ApiState loading={overview.loading} error={overview.error} retry={overview.retry} language={language} />
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {panels.map(([title, idDescription, enDescription, icon]) => (
          <EmptyPanel
            key={title}
            title={title}
            description={{ id: idDescription, en: enDescription }}
            icon={icon}
            language={language}
          >
            {title === "Campaign Performance Trend" ? (
              <>
                <ApiState loading={trend.loading} error={trend.error} empty={!trend.loading && !trend.error && !trend.data?.length} retry={trend.retry} language={language} />
                {!trend.loading && !trend.error && <ApiChart data={trend.data} categoryKey="exposure_month" series={[
                  { key: "campaign_exposures", name: "Exposures", color: "#0868B2" },
                  { key: "response_events", name: "Responses", color: "#16805D" },
                  { key: "conversion_events", name: "Conversions", color: "#B7791F" },
                ]} type="line" language={language} />}
              </>
            ) : title === "Channel Performance" ? (
              <>
                <ApiState loading={channels.loading} error={channels.error} empty={!channels.loading && !channels.error && !channels.data?.length} retry={channels.retry} language={language} />
                {!channels.loading && !channels.error && <ApiChart data={channels.data} categoryKey="channel" series={[
                  { key: "campaign_exposures", name: "Exposures", color: "#0868B2" },
                  { key: "response_events", name: "Responses", color: "#16805D" },
                  { key: "conversion_events", name: "Conversions", color: "#B7791F" },
                ]} language={language} />}
              </>
            ) : title === "Campaign Revenue Contribution" ? (
              <>
                <ApiState
                  loading={campaignRevenue.loading}
                  error={campaignRevenue.error}
                  retry={campaignRevenue.retry}
                  language={language}
                />
                {!campaignRevenue.loading && !campaignRevenue.error && campaignRevenue.data && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {[
                        ["Attributed Revenue", formatCurrency(campaignRevenue.data.attributed_revenue)],
                        ["Attributed Transactions", formatCount(campaignRevenue.data.attributed_transactions)],
                        ["Attributed Customers", formatCount(campaignRevenue.data.attributed_customers)],
                        ["Average Revenue per Campaign", formatCurrency(campaignRevenue.data.average_revenue_per_campaign)],
                        ["Revenue Contribution", formatPercent(campaignRevenue.data.revenue_contribution_pct)],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-3">
                          <p className="text-xs font-semibold text-[#5A6B80]">{label}</p>
                          <p className="mt-2 text-sm font-semibold text-[#011D3F]">{value}</p>
                        </div>
                      ))}
                    </div>
                    {campaignRevenue.data.attribution_available &&
                    campaignRevenue.data.campaigns.length > 0 ? (
                      <ApiChart
                        data={campaignRevenue.data.campaigns}
                        categoryKey="campaign_name"
                        series={[{
                          key: "attributed_revenue",
                          name: "Attributed Revenue",
                          color: "#0868B2",
                        }]}
                        language={language}
                      />
                    ) : (
                      <DataUnavailable
                        language={language}
                        detail={{
                          id: campaignRevenue.data.reason_id,
                          en: campaignRevenue.data.reason,
                        }}
                      />
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <ApiState
                  loading={audienceSegments.loading}
                  error={audienceSegments.error}
                  empty={
                    !audienceSegments.loading &&
                    !audienceSegments.error &&
                    !audienceSegments.data?.total_customers
                  }
                  retry={audienceSegments.retry}
                  language={language}
                />
                {!audienceSegments.loading &&
                  !audienceSegments.error &&
                  audienceSegments.data?.total_customers > 0 && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-[#011D3F]">
                          {language === "Bahasa Indonesia" ? "Total pelanggan" : "Total customers"}:{" "}
                          {formatCount(audienceSegments.data.total_customers)}
                        </p>
                        <p className="text-xs text-[#8290A1]">
                          {language === "Bahasa Indonesia" ? "Snapshot" : "Snapshot"}:{" "}
                          {audienceSegments.data.as_of_date || EMPTY_VALUE}
                        </p>
                      </div>
                      <ApiChart
                        data={audienceSegments.data.segments}
                        categoryKey="segment"
                        series={[{
                          key: "customer_count",
                          name: "Customers",
                          color: "#0868B2",
                        }]}
                        language={language}
                      />
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[420px] text-left text-sm">
                          <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
                            <tr>
                              <th className="px-3 py-2">{language === "Bahasa Indonesia" ? "Segmen" : "Segment"}</th>
                              <th className="px-3 py-2 text-right">{language === "Bahasa Indonesia" ? "Pelanggan" : "Customers"}</th>
                              <th className="px-3 py-2 text-right">{language === "Bahasa Indonesia" ? "Persentase" : "Share"}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {audienceSegments.data.segments.map((row) => (
                              <tr key={row.segment} className="border-t border-[#E3E8EF]">
                                <td className="px-3 py-2">{row.segment}</td>
                                <td className="px-3 py-2 text-right">{formatCount(row.customer_count)}</td>
                                <td className="px-3 py-2 text-right">{formatPercent(row.customer_share)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <details className="rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-[#1455A0]">
                          {language === "Bahasa Indonesia" ? "Dasar aturan segmentasi" : "Segmentation rule definitions"}
                        </summary>
                        <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-5 text-[#52677F]">
                          {audienceSegments.data.segment_rules.map((rule) => (
                            <li key={rule.segment}>
                              <span className="font-semibold">{rule.segment}:</span>{" "}
                              {language === "Bahasa Indonesia"
                                ? rule.definition_id
                                : rule.definition_en}
                            </li>
                          ))}
                        </ol>
                        <p className="mt-3 text-xs leading-5 text-[#8290A1]">
                          {language === "Bahasa Indonesia"
                            ? audienceSegments.data.definitions_note_id
                            : audienceSegments.data.definitions_note}
                          {" "}
                          {language === "Bahasa Indonesia"
                            ? "Batas loyal berbasis median monetary:"
                            : "Loyalty monetary threshold (cohort median):"}
                          {" "}
                          {formatCurrency(audienceSegments.data.parameters.loyal_monetary_threshold)}
                        </p>
                      </details>
                    </div>
                  )}
              </>
            )}
          </EmptyPanel>
        ))}
      </section>
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4">
        <SourceNote
          language={language}
          sources={["campaign_history", "transactions", "crm_customers", "membership_history", "dataset_churn_predicted", "digital_interactions"]}
        />
      </div>
    </div>
  );
}

const campaignColumns = [
  "Campaign Name",
  "Campaign Type",
  "Campaign Date",
  "Channel",
  "Exposure",
  "Response",
  "Conversion",
];
const campaignHistoryRows = [];

export function CampaignManagement({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const dates = useDateFilters();
  const [query, setQuery] = useState("");
  const [campaignType, setCampaignType] = useState("All");
  const [channel, setChannel] = useState("All");
  const [sortAscending, setSortAscending] = useState(true);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const pageSize = 10;
  const filteredRows = useMemo(
    () =>
      campaignHistoryRows
        .filter((row) =>
          Object.values(row).some((value) =>
            String(value).toLowerCase().includes(query.toLowerCase()),
          ),
        )
        .filter((row) => campaignType === "All" || row.type === campaignType)
        .filter((row) => channel === "All" || row.channel === channel)
        .filter((row) => !dates.startDate || row.date >= dates.startDate)
        .filter((row) => !dates.endDate || row.date <= dates.endDate)
        .sort((a, b) =>
          (sortAscending ? 1 : -1) * String(a.name).localeCompare(String(b.name)),
        ),
    [query, campaignType, channel, dates.startDate, dates.endDate, sortAscending],
  );
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <PageHeader
        language={language}
        title="Campaign Management"
        description={{
          id: "Telusuri riwayat campaign, exposure, respons, dan konversi dari campaign_history.",
          en: "Explore campaign history, exposure, responses, and conversions from campaign_history.",
        }}
      />
      <DataUnavailable
        language={language}
        detail={{
          id: "API yang tersedia hanya memberikan agregasi campaign, bukan record campaign individual. Gunakan Campaign Performance untuk hasil agregat; daftar management belum tersedia.",
          en: "The available API returns aggregated campaign results, not individual campaign records. Use Campaign Performance for aggregate results; the management list is unavailable.",
        }}
      />
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
          <label className="relative lg:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder={isID ? "Cari campaign..." : "Search campaigns..."}
              className="w-full rounded-md border border-[#DCE3EC] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"
            />
          </label>
          <label>
            <span className="sr-only">{isID ? "Jenis campaign" : "Campaign type"}</span>
            <select value={campaignType} onChange={(event) => setCampaignType(event.target.value)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="All">{isID ? "Semua jenis campaign" : "All campaign types"}</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "Channel" : "Channel"}</span>
            <select value={channel} onChange={(event) => setChannel(event.target.value)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="All">{isID ? "Semua channel" : "All channels"}</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => setSortAscending((current) => !current)}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm font-medium text-[#52677F]"
          >
            <ArrowUpDown size={15} /> {isID ? "Urutkan nama" : "Sort by name"}
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Tanggal mulai" : "Start date"}</span>
            <input type="date" value={dates.startDate} onChange={(event) => dates.setStartDate(event.target.value)} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Tanggal selesai" : "End date"}</span>
            <input type="date" value={dates.endDate} onChange={(event) => dates.setEndDate(event.target.value)} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
              <tr>
                {campaignColumns.map((column) => <th key={column} className="px-4 py-3">{column}</th>)}
                <th className="px-4 py-3">{isID ? "Detail" : "Detail"}</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length ? visibleRows.map((row) => (
                <tr key={row.id} className="border-t border-[#E3E8EF]">
                  {[row.name, row.type, row.date, row.channel, row.exposure, row.response, row.conversion].map((value, index) => <td key={`${row.id}-${index}`} className="px-4 py-3">{value}</td>)}
                  <td className="px-4 py-3"><button onClick={() => setSelected(row)} className="inline-flex items-center gap-1 font-semibold text-[#0868B2]"><Eye size={14} />{isID ? "Lihat" : "View"}</button></td>
                </tr>
              )) : (
                <tr><td colSpan={campaignColumns.length + 1} className="px-4 py-12 text-center text-[#8290A1]">{isID ? "Data Not Available — belum ada catatan campaign untuk ditampilkan." : "Data Not Available — there are no campaign records to display."}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
          <p className="text-xs text-[#8290A1]">
            {isID ? `${filteredRows.length} campaign` : `${filteredRows.length} campaigns`}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label={isID ? "Halaman sebelumnya" : "Previous page"} disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
            <span className="text-xs text-[#52677F]">{page} / {pageCount}</span>
            <button type="button" aria-label={isID ? "Halaman berikutnya" : "Next page"} disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
      {selected && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#011D3F]/55 p-4" onClick={() => setSelected(null)}>
          <section role="dialog" aria-modal="true" className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold tracking-widest text-[#0868B2]">CAMPAIGN DETAIL</p><h2 className="mt-2 text-xl font-semibold text-[#011D3F]">{selected.name}</h2></div>
              <button onClick={() => setSelected(null)} aria-label={isID ? "Tutup detail" : "Close details"}><X size={20} /></button>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
              {campaignColumns.slice(1).map((field) => <div key={field}><dt className="text-xs text-[#8290A1]">{field}</dt><dd className="mt-1 font-semibold text-[#172033]">{selected[field.toLowerCase().replace("campaign ", "")]}</dd></div>)}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}

export function CampaignPerformance({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const dates = useDateFilters();
  const params = { start_date: dates.startDate, end_date: dates.endDate };
  const overview = useApi("/api/marketing/overview", params);
  const campaigns = useApi("/api/marketing/campaigns", params);
  const trend = useApi("/api/marketing/campaign-trend", params);
  const metrics = [
    ["Campaign Exposures", Megaphone, "total_campaign_exposures", formatCount],
    ["Campaign Response Rate", Activity, "campaign_response_rate_per_exposure", formatPercent],
    ["Campaign Conversion Rate", Target, "campaign_conversion_rate_per_exposure", formatPercent],
  ];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Campaign Performance" description={{ id: "Evaluasi respons, konversi, tren, dan perbandingan hasil campaign.", en: "Evaluate campaign responses, conversions, trends, and comparative outcomes." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">{metrics.map(([label, icon, key, formatter]) => <MetricCard key={label} label={label} icon={icon} language={language} value={overview.data ? formatter(overview.data[key]) : undefined} loading={overview.loading} definition={{ en: key.includes("rate") ? "Events divided by exposure rows." : "Observed campaign exposure records.", id: key.includes("rate") ? "Event dibagi baris exposure." : "Record exposure campaign yang teramati." }} />)}</section>
      <ApiState loading={overview.loading} error={overview.error} retry={overview.retry} language={language} />
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel title="Campaign Performance by Type" description={{ id: "Performa per jenis campaign dari baris exposure.", en: "Performance by campaign type from exposure rows." }} language={language}>
          <ApiState loading={campaigns.loading} error={campaigns.error} empty={!campaigns.loading && !campaigns.error && !campaigns.data?.length} retry={campaigns.retry} language={language} />
          {!campaigns.loading && !campaigns.error && campaigns.data?.length > 0 && (
            <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-[#F7F9FC] text-xs uppercase text-[#5A6B80]"><tr>{["Campaign Type", "Exposures", "Unique Reach", "Responses", "Conversions", "Response Rate", "Conversion Rate"].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead><tbody>{campaigns.data.map((row) => <tr key={row.campaign_type} className="border-t border-[#E3E8EF]"><td className="px-3 py-3">{row.campaign_type || EMPTY_VALUE}</td><td className="px-3 py-3">{formatCount(row.campaign_exposures)}</td><td className="px-3 py-3">{formatCount(row.unique_audience_reach)}</td><td className="px-3 py-3">{formatCount(row.response_events)}</td><td className="px-3 py-3">{formatCount(row.conversion_events)}</td><td className="px-3 py-3">{formatPercent(row.response_rate_per_exposure)}</td><td className="px-3 py-3">{formatPercent(row.conversion_rate_per_exposure)}</td></tr>)}</tbody></table></div>
          )}
        </EmptyPanel>
        <EmptyPanel title="Campaign Trend" description={{ id: "Hasil dikelompokkan berdasarkan bulan exposure.", en: "Outcomes grouped by exposure month." }} language={language}>
          <ApiState loading={trend.loading} error={trend.error} empty={!trend.loading && !trend.error && !trend.data?.length} retry={trend.retry} language={language} />
          {!trend.loading && !trend.error && <ApiChart data={trend.data} categoryKey="exposure_month" series={[
            { key: "campaign_exposures", name: "Exposures", color: "#0868B2" },
            { key: "response_events", name: "Responses", color: "#16805D" },
            { key: "conversion_events", name: "Conversions", color: "#B7791F" },
          ]} type="line" language={language} />}
        </EmptyPanel>
      </section>
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5">
        <h2 className="font-semibold text-[#011D3F]">Campaign History Summary</h2>
        <p className="mt-1 text-xs leading-5 text-[#8290A1]">
          {isID
            ? "Endpoint yang tersedia mengagregasi hasil berdasarkan campaign type; record campaign individual tidak tersedia."
            : "The available endpoint aggregates outcomes by campaign type; individual campaign records are not exposed."}
        </p>
        <ApiState loading={campaigns.loading} error={campaigns.error} empty={!campaigns.loading && !campaigns.error && !campaigns.data?.length} retry={campaigns.retry} language={language} />
        {!campaigns.loading && !campaigns.error && campaigns.data?.length > 0 && (
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="bg-[#F7F9FC] text-left text-xs uppercase text-[#5A6B80]"><tr>{["Campaign Type", "Exposure Rows", "Unique Reach", "Response Events", "Conversion Events"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr></thead><tbody>{campaigns.data.map((row) => <tr key={row.campaign_type} className="border-t border-[#E3E8EF]"><td className="px-4 py-3">{row.campaign_type || EMPTY_VALUE}</td><td className="px-4 py-3">{formatCount(row.campaign_exposures)}</td><td className="px-4 py-3">{formatCount(row.unique_audience_reach)}</td><td className="px-4 py-3">{formatCount(row.response_events)}</td><td className="px-4 py-3">{formatCount(row.conversion_events)}</td></tr>)}</tbody></table></div>
        )}
      </section>
    </div>
  );
}

export function AudienceAnalytics({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const dates = useDateFilters();
  const analysis = useApi("/api/crm/customer-analysis", {
    start_date: dates.startDate,
    end_date: dates.endDate,
  });
  const churn = useApi("/api/crm/churn");
  const audience = useApi("/api/marketing/audience-analytics", {
    end_date: dates.endDate,
  });
  const panels = [
    ["Customer Distribution by Membership", "Distribusi pelanggan berdasarkan membership.", "Customer distribution by membership."],
    ["Customer Lifecycle Distribution", "Distribusi pelanggan berdasarkan lifecycle.", "Customer distribution by lifecycle."],
    ["RFM Segment Distribution", "Sebaran pelanggan berdasarkan RFM segment.", "Customer distribution by RFM segment."],
    ["Customer Value Distribution", "Distribusi nilai pelanggan berdasarkan CLV.", "Customer value distribution based on CLV."],
    ["At-Risk Customer Distribution", "Distribusi pelanggan dengan risiko churn.", "Distribution of customers by churn risk."],
    ["Marketing Audience Insights", "Insight audiens yang dapat membantu perencanaan target campaign.", "Audience insights to support campaign targeting."],
  ];
  const sources = ["crm_customers", "transactions", "membership_history", "dataset_churn_predicted", "hasil_clv_per_pelanggan", "dataset_churn_features"];
  const insightData = audience.data?.insights;
  const largestSegment = insightData?.largest_lifecycle_segment;
  const highestClv = insightData?.highest_clv_quintile;
  const predictedChurn = insightData?.predicted_churn_class_1;
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Audience Analytics" description={{ id: "Pahami karakteristik dan nilai pelanggan untuk perencanaan audiens campaign.", en: "Understand customer characteristics and value to plan campaign audiences." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <ApiState loading={analysis.loading || churn.loading || audience.loading} error={analysis.error || churn.error || audience.error} retry={() => { analysis.retry(); churn.retry(); audience.retry(); }} language={language} />
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4"><SourceNote language={language} sources={sources} /></div>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">{panels.map(([title, id, en]) => (
        <EmptyPanel key={title} title={title} description={{ id, en }} language={language}>
          {title === "Customer Distribution by Membership" ? (
            <ApiChart data={analysis.data?.membership_distribution} categoryKey="membership_tier" series={[{ key: "customers", name: "Customers", color: "#0868B2" }]} language={language} />
          ) : title === "Customer Lifecycle Distribution" ? (
            <div className="space-y-3">
              <ApiChart data={audience.data?.customer_lifecycle_distribution} categoryKey="segment" series={[{ key: "customer_count", name: isID ? "Pelanggan" : "Customers", color: "#0868B2" }]} language={language} />
              <p className="text-xs leading-5 text-[#8290A1]">
                {isID ? audience.data?.lifecycle_definition_note_id : audience.data?.lifecycle_definition_note}
              </p>
            </div>
          ) : title === "Customer Value Distribution" ? (
            <div className="space-y-3">
              <ApiChart data={audience.data?.customer_value_distribution} categoryKey="label" series={[{ key: "average_clv", name: isID ? "Rata-rata CLV tersimpan" : "Average stored CLV", color: "#16805D" }]} language={language} />
              <p className="text-xs leading-5 text-[#8290A1]">
                {isID ? audience.data?.customer_value_definition_note_id : audience.data?.customer_value_definition_note}
              </p>
            </div>
          ) : title === "RFM Segment Distribution" ? (
            <div className="space-y-3">
              <ApiChart data={audience.data?.rfm_score_distribution} categoryKey="rfm_score" series={[{ key: "customer_count", name: isID ? "Pelanggan" : "Customers", color: "#1455A0" }]} language={language} />
              <p className="text-xs leading-5 text-[#8290A1]">
                {isID ? audience.data?.rfm_definition_note_id : audience.data?.rfm_definition_note}
              </p>
            </div>
          ) : title === "At-Risk Customer Distribution" ? (
            <ApiChart data={churn.data?.class_distribution} categoryKey="churn_pred" series={[{ key: "customers", name: "Scored customers", color: "#B7791F" }]} language={language} />
          ) : title === "Marketing Audience Insights" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <article className="rounded-lg bg-[#F7F9FC] p-4">
                <p className="text-xs font-semibold text-[#5A6B80]">
                  {isID ? "Segmen deskriptif terbesar" : "Largest descriptive segment"}
                </p>
                <p className="mt-2 font-semibold text-[#011D3F]">
                  {largestSegment?.segment || EMPTY_VALUE}
                </p>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {largestSegment
                    ? `${formatCount(largestSegment.customer_count)} ${isID ? "pelanggan" : "customers"} · ${formatPercent(largestSegment.customer_share)}`
                    : EMPTY_VALUE}
                </p>
              </article>
              <article className="rounded-lg bg-[#F7F9FC] p-4">
                <p className="text-xs font-semibold text-[#5A6B80]">
                  {isID ? "Rata-rata CLV tertinggi" : "Highest average CLV"}
                </p>
                <p className="mt-2 font-semibold text-[#011D3F]">
                  {highestClv ? `Q${highestClv.quintile}` : EMPTY_VALUE}
                </p>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {highestClv
                    ? formatCurrency(highestClv.average_clv)
                    : EMPTY_VALUE}
                </p>
              </article>
              <article className="rounded-lg bg-[#F7F9FC] p-4">
                <p className="text-xs font-semibold text-[#5A6B80]">
                  {isID ? "Prediksi churn = 1" : "Stored churn prediction = 1"}
                </p>
                <p className="mt-2 font-semibold text-[#011D3F]">
                  {predictedChurn
                    ? formatCount(predictedChurn.customer_count)
                    : EMPTY_VALUE}
                </p>
                <p className="mt-1 text-xs text-[#8290A1]">
                  {predictedChurn
                    ? `${formatPercent(predictedChurn.customer_share)} ${isID ? "dari pelanggan yang diprediksi" : "of scored customers"}`
                    : EMPTY_VALUE}
                </p>
              </article>
              <p className="text-xs leading-5 text-[#8290A1] sm:col-span-3">
                {isID
                  ? "Insight dihitung dari segmentasi deskriptif, CLV tersimpan, dan kelas prediksi churn tersimpan; ini bukan rekomendasi targeting atau keputusan campaign."
                  : "Insights are computed from descriptive segments, stored CLV, and stored churn classes; they are not targeting recommendations or campaign decisions."}
              </p>
            </div>
          ) : (
            <DataUnavailable language={language} detail={{ id: "Data atau definisi business segment ini belum tersedia dan tidak diasumsikan.", en: "The data or approved business definition for this segment is unavailable and is not inferred." }} />
          )}
        </EmptyPanel>
      ))}</section>
    </div>
  );
}

export function ChannelAnalytics({ language = "English" }) {
  const dates = useDateFilters();
  const params = { start_date: dates.startDate, end_date: dates.endDate };
  const channels = useApi("/api/marketing/channel-performance", params);
  const trend = useApi("/api/marketing/campaign-trend", params);
  const interactions = useApi("/api/marketing/digital-interactions", params);
  const panels = [
    ["Campaign Exposure by Channel", "Exposure campaign berdasarkan channel.", "Campaign exposure by channel."],
    ["Response by Channel", "Jumlah respons berdasarkan channel.", "Responses by channel."],
    ["Conversion by Channel", "Jumlah konversi berdasarkan channel.", "Conversions by channel."],
    ["Digital Interaction by Channel", "Interaksi digital berdasarkan channel.", "Digital interactions by channel."],
    ["Channel Performance Comparison", "Perbandingan performa antar-channel.", "Performance comparison across channels."],
    ["Channel Activity Trend", "Tren aktivitas channel dari waktu ke waktu.", "Channel activity trend over time."],
  ];
  const sources = ["campaign_history", "digital_interactions", "customer_consents"];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Channel Analytics" description={{ id: "Bandingkan exposure, respons, konversi, dan aktivitas digital per channel.", en: "Compare exposure, responses, conversions, and digital activity by channel." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <ApiState loading={channels.loading || trend.loading || interactions.loading} error={channels.error || trend.error || interactions.error} retry={() => { channels.retry(); trend.retry(); interactions.retry(); }} language={language} />
      <div className="flex items-start gap-3 rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#946116]" />
        <p className="text-sm leading-6 text-[#87521A]">
          {language === "Bahasa Indonesia"
            ? "Periksa consent kanal pelanggan sebelum menggunakan hasil analisis untuk komunikasi pemasaran."
            : "Verify customer channel consent before using analytics results for marketing communication."}
        </p>
      </div>
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4"><SourceNote language={language} sources={sources} /></div>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">{panels.map(([title, id, en]) => (
        <EmptyPanel key={title} title={title} description={{ id, en }} language={language}>
          {title === "Campaign Exposure by Channel" || title === "Response by Channel" || title === "Conversion by Channel" || title === "Channel Performance Comparison" ? (
            <ApiChart data={channels.data} categoryKey="channel" series={[
              { key: "campaign_exposures", name: "Exposures", color: "#0868B2" },
              { key: "response_events", name: "Responses", color: "#16805D" },
              { key: "conversion_events", name: "Conversions", color: "#B7791F" },
            ]} language={language} />
          ) : title === "Channel Activity Trend" ? (
            <ApiChart data={trend.data} categoryKey="exposure_month" series={[
              { key: "campaign_exposures", name: "Exposures", color: "#0868B2" },
              { key: "response_events", name: "Responses", color: "#16805D" },
              { key: "conversion_events", name: "Conversions", color: "#B7791F" },
            ]} type="line" language={language} />
          ) : title === "Digital Interaction by Channel" ? (
            <div className="space-y-3">
              <ApiChart data={interactions.data} categoryKey="channel" series={[
                { key: "interaction_events", name: language === "Bahasa Indonesia" ? "Event interaksi" : "Interaction events", color: "#0868B2" },
                { key: "unique_interacting_customers", name: language === "Bahasa Indonesia" ? "Pelanggan unik" : "Unique customers", color: "#16805D" },
                { key: "unique_sessions", name: language === "Bahasa Indonesia" ? "Sesi unik" : "Unique sessions", color: "#B7791F" },
              ]} language={language} />
              <p className="text-xs leading-5 text-[#8290A1]">
                {language === "Bahasa Indonesia"
                  ? "Jumlah event, pelanggan unik, dan sesi unik adalah metrik berbeda. Interaksi digital bukan bukti consent untuk komunikasi pemasaran."
                  : "Event, unique-customer, and unique-session counts are distinct measures. Digital interactions do not establish consent for marketing communications."}
              </p>
            </div>
          ) : (
            <DataUnavailable language={language} detail={{ id: "Data untuk visualisasi ini belum tersedia.", en: "Data for this visualization is unavailable." }} />
          )}
        </EmptyPanel>
      ))}</section>
    </div>
  );
}

function SalesBranchRegionalIntelligence({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const dates = { start_date: startDate, end_date: endDate };
  const branches = useApi("/api/sales/branches", dates);
  const productPerformance = useApi("/api/sales/product-branches", dates);
  const customerDistribution = useApi(
    "/api/sales/customer-distribution-by-branch",
    dates,
  );
  const branchRows = branches.data || [];
  const productRows = productPerformance.data || [];
  const customerRows = customerDistribution.data || [];
  const productByBranch = useMemo(() => {
    const totals = new Map();
    for (const row of productRows) {
      const current = totals.get(row.branch_id) || {
        branch_id: row.branch_id,
        branch_name: row.branch_name,
        product_item_revenue: 0,
      };
      current.product_item_revenue += Number(row.product_item_revenue) || 0;
      totals.set(row.branch_id, current);
    }
    return [...totals.values()].sort(
      (left, right) => right.product_item_revenue - left.product_item_revenue,
    );
  }, [productRows]);
  const topProducts = productRows
    .slice()
    .sort((left, right) => right.product_item_revenue - left.product_item_revenue)
    .slice(0, 30);
  const loading =
    branches.loading ||
    productPerformance.loading ||
    customerDistribution.loading;
  const error =
    branches.error ||
    productPerformance.error ||
    customerDistribution.error;
  const retry = () => {
    branches.retry();
    productPerformance.retry();
    customerDistribution.retry();
  };
  const hasData =
    branchRows.length > 0 ||
    productRows.length > 0 ||
    customerRows.length > 0;
  return (
    <div className="space-y-6">
      <PageHeader
        language={language}
        title="Branch & Regional Intelligence"
        eyebrow="SALES INTELLIGENCE"
        description={{
          id: "Analisis revenue completed, transaksi, produk, dan pelanggan berdasarkan cabang transaksi.",
          en: "Analyze completed revenue, transactions, products, and customers by transaction branch.",
        }}
      />
      <section className="grid grid-cols-1 gap-4 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields
          language={language}
          startDate={startDate}
          endDate={endDate}
          onStartDate={setStartDate}
          onEndDate={setEndDate}
        />
      </section>
      <ApiState
        loading={loading}
        error={error}
        empty={!loading && !error && !hasData}
        retry={retry}
        language={language}
      />
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-xs leading-5 text-[#52677F]">
        <p>
          {isID
            ? "Revenue dan transaksi memakai transaksi berstatus Completed dan branch pada transaksi. Revenue produk memakai subtotal item, bukan profit atau final_amount."
            : "Revenue and transactions use Completed transactions and the branch recorded on each transaction. Product revenue uses item subtotals, not profit or transaction final_amount."}
        </p>
        <p className="mt-1">
          {isID
            ? "Pelanggan dihitung unik per cabang dari transaksi Completed; pelanggan yang berbelanja di beberapa cabang dapat muncul pada lebih dari satu cabang."
            : "Customers are counted distinctly per branch from Completed transactions; customers who shop at multiple branches can appear under multiple branches."}
        </p>
      </div>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID ? "Sumber data aktual:" : "Actual data sources:"}{" "}
        <span className="font-medium text-[#52677F]">
          branches, transactions, transaction_items, products
        </span>
      </p>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel
          title="Revenue by Branch"
          description={{
            id: "Jumlah final_amount dari transaksi Completed pada setiap cabang.",
            en: "Sum of final_amount from Completed transactions at each branch.",
          }}
          language={language}
        >
          <ApiChart
            data={branchRows}
            categoryKey="branch_name"
            series={[{
              key: "total_revenue",
              name: isID ? "Revenue" : "Revenue",
              color: "#16805D",
            }]}
            language={language}
            valueFormatter={(value) => formatCurrency(Number(value), language)}
          />
        </EmptyPanel>
        <EmptyPanel
          title="Transactions by Branch"
          description={{
            id: "Jumlah transaksi Completed unik pada setiap cabang.",
            en: "Distinct count of Completed transactions at each branch.",
          }}
          language={language}
        >
          <ApiChart
            data={branchRows}
            categoryKey="branch_name"
            series={[{
              key: "total_transactions",
              name: isID ? "Transaksi" : "Transactions",
              color: "#0868B2",
            }]}
            language={language}
            valueFormatter={(value) => formatCount(Number(value), language)}
          />
        </EmptyPanel>
        <EmptyPanel
          title="Average Transaction Value by Branch"
          description={{
            id: "Rata-rata final_amount per transaksi Completed pada setiap cabang.",
            en: "Average final_amount per Completed transaction at each branch.",
          }}
          language={language}
        >
          <ApiChart
            data={branchRows}
            categoryKey="branch_name"
            series={[{
              key: "average_transaction_value",
              name: isID ? "Nilai rata-rata transaksi" : "Average transaction value",
              color: "#B7791F",
            }]}
            language={language}
            valueFormatter={(value) => formatCurrency(Number(value), language)}
          />
        </EmptyPanel>
        <EmptyPanel
          title="Product Performance by Branch"
          description={{
            id: "Revenue subtotal produk dan rincian produk teratas per cabang.",
            en: "Product-line subtotal revenue and top product details per branch.",
          }}
          language={language}
        >
          <div className="space-y-4">
            <ApiChart
              data={productByBranch}
              categoryKey="branch_name"
              series={[{
                key: "product_item_revenue",
                name: isID ? "Revenue subtotal produk" : "Product item revenue",
                color: "#7A5AF8",
              }]}
              language={language}
              valueFormatter={(value) => formatCurrency(Number(value), language)}
            />
            <div className="max-h-72 overflow-auto rounded-lg border border-[#E3E8EF]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="sticky top-0 bg-[#F7F9FC] text-[#5A6B80]">
                  <tr>
                    <th className="px-3 py-2">{isID ? "Cabang" : "Branch"}</th>
                    <th className="px-3 py-2">{isID ? "Produk" : "Product"}</th>
                    <th className="px-3 py-2">{isID ? "Revenue item" : "Item revenue"}</th>
                    <th className="px-3 py-2">{isID ? "Unit terjual" : "Units sold"}</th>
                    <th className="px-3 py-2">{isID ? "Transaksi" : "Transactions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((row) => (
                    <tr
                      key={`${row.branch_id}-${row.product_id}`}
                      className="border-t border-[#E3E8EF]"
                    >
                      <td className="px-3 py-2">{row.branch_name}</td>
                      <td className="px-3 py-2">{row.product_name}</td>
                      <td className="px-3 py-2">
                        {formatCurrency(row.product_item_revenue, language)}
                      </td>
                      <td className="px-3 py-2">{formatCount(row.units_sold, language)}</td>
                      <td className="px-3 py-2">
                        {formatCount(row.purchasing_transactions, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!topProducts.length && (
                <p className="p-4 text-center text-xs text-[#8290A1]">
                  {isID ? "Tidak ada data untuk periode ini." : "No data for this period."}
                </p>
              )}
            </div>
          </div>
        </EmptyPanel>
        <EmptyPanel
          title="Customer Distribution by Branch"
          description={{
            id: "Jumlah customer_id unik dengan transaksi Completed pada setiap cabang.",
            en: "Distinct customer_id values with Completed transactions at each branch.",
          }}
          language={language}
        >
          <ApiChart
            data={customerRows}
            categoryKey="branch_name"
            series={[{
              key: "unique_customers",
              name: isID ? "Pelanggan unik" : "Unique customers",
              color: "#1455A0",
            }]}
            language={language}
            valueFormatter={(value) => formatCount(Number(value), language)}
          />
        </EmptyPanel>
      </section>
    </div>
  );
}

export function BranchRegionalIntelligence({ language = "English", role = "Marketing" }) {
  if (role === "Sales") {
    return <SalesBranchRegionalIntelligence language={language} />;
  }
  return <RoleBranchRegionalIntelligence language={language} role={role} />;
}

function RoleBranchRegionalIntelligence({ language = "English", role = "Marketing" }) {
  const isCRM = role === "CRM";
  const isMarketing = role === "Marketing";
  const isSales = role === "Sales";
  const isProduct = role === "Product";
  const branchIntelligence = useApi(
    isMarketing
      ? "/api/marketing/branch-intelligence"
      : "/api/crm/branch-intelligence",
  );
  const panels = isCRM
    ? [
      ["Customer Distribution by Branch", "Distribusi pelanggan berdasarkan branch.", "Customer distribution by branch."],
      ["Churn Risk by Branch", "Sebaran churn risk berdasarkan branch.", "Churn risk distribution by branch."],
      ["Customer CLV by Branch", "Perbandingan customer CLV per branch.", "Compare customer CLV across branches."],
      ["Retention by Branch", "Tinjau hasil retention berdasarkan branch.", "Review retention outcomes by branch."],
      ["Lifecycle Distribution by Branch", "Sebaran lifecycle pelanggan pada setiap branch.", "Customer lifecycle distribution across branches."],
    ]
    : isProduct
    ? [
      ["Product Revenue by Branch", "Revenue produk berdasarkan relasi branch yang terverifikasi.", "Product revenue using verified branch relationships."],
      ["Product Sales by Branch", "Unit produk terjual pada setiap branch.", "Product units sold at each branch."],
      ["Best Performing Product by Branch", "Produk dengan performa aktual tertinggi pada branch.", "Product with the strongest actual performance by branch."],
      ["Product Affinity by Branch", "Asosiasi produk per branch jika jumlah data mencukupi.", "Product association by branch when data volume is sufficient."],
      ["Product Distribution by Branch", "Distribusi penjualan produk berdasarkan branch.", "Product sales distribution by branch."],
    ]
    : isSales
    ? [
      ["Revenue by Branch", "Revenue transaksi valid berdasarkan branch.", "Revenue from valid transactions by branch."],
      ["Transactions by Branch", "Jumlah transaksi valid per branch.", "Count of valid transactions per branch."],
      ["Average Transaction Value by Branch", "Rata-rata final_amount per transaksi valid.", "Average final_amount per valid transaction."],
      ["Product Performance by Branch", "Performa produk berdasarkan transaksi dan branch.", "Product performance by transaction and branch."],
      ["Customer Distribution by Branch", "Distribusi pelanggan berdasarkan branch.", "Customer distribution by branch."],
    ]
    : isMarketing
    ? [
    ["Campaign Performance by Branch", "Bandingkan performa campaign berdasarkan branch.", "Compare campaign performance by branch."],
    ["Campaign Exposure by Branch", "Tinjau exposure campaign pada setiap branch.", "Review campaign exposure across branches."],
    ["Customer Distribution by Branch", "Lihat distribusi pelanggan berdasarkan branch.", "View customer distribution by branch."],
    ["Campaign Conversion by Branch", "Bandingkan conversion campaign berdasarkan branch.", "Compare campaign conversions by branch."],
    ]
    : [
      ["Branch Data Overview", "Ringkasan branch menunggu integrasi role dan data.", "Branch overview awaits role and data integration."],
    ];
  const sources = isCRM
    ? ["branches", "crm_customers", "transactions", "dataset_churn_predicted", "hasil_clv_per_pelanggan"]
    : isProduct
    ? ["branches", "transactions", "transaction_items", "products"]
    : isSales
    ? ["branches", "transactions", "transaction_items", "products", "crm_customers"]
    : isMarketing
    ? ["branches", "crm_customers", "transactions", "campaign_history"]
    : ["branches"];
  return (
    <div className="space-y-6">
      <PageHeader
        language={language}
        title="Branch & Regional Intelligence"
        eyebrow={isProduct ? "PRODUCT INTELLIGENCE" : isSales ? "SALES INTELLIGENCE" : isCRM ? "CRM INTELLIGENCE" : "MARKETING INTELLIGENCE"}
        description={{
          id: isCRM
            ? "Analisis lifecycle, churn risk, customer CLV, dan retention berdasarkan branch."
            : isProduct
              ? "Analisis performa produk, revenue, dan pola penjualan berdasarkan branch."
              : isSales
              ? "Analisis revenue dan transaksi berdasarkan branch dari relasi yang terverifikasi."
              : isMarketing
              ? "Analisis pelanggan dan performa campaign berdasarkan branch menggunakan relasi data yang terverifikasi."
              : "Ringkasan branch bersama untuk role aktif.",
          en: isCRM
            ? "Analyze lifecycle, churn risk, customer CLV, and retention by branch."
            : isProduct
              ? "Analyze product performance, revenue, and sales patterns by branch."
              : isSales
              ? "Analyze revenue and transactions by branch using verified relationships."
              : isMarketing
              ? "Analyze customers and campaign performance by branch using verified data relationships."
              : "Shared branch overview for the active role.",
        }}
      />
      {isCRM || isMarketing ? (
        <>
          <ApiState
            loading={branchIntelligence.loading}
            error={branchIntelligence.error}
            empty={
              !branchIntelligence.loading &&
              !branchIntelligence.error &&
              !(isCRM
                ? branchIntelligence.data?.branch_metrics?.length
                : branchIntelligence.data?.campaign_performance?.length)
            }
            retry={branchIntelligence.retry}
            language={language}
          />
          {branchIntelligence.data?.definitions && (
            <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-xs leading-5 text-[#52677F]">
              {isCRM ? (
                <>
                  <p>{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.branch_assignment : branchIntelligence.data.definitions.branch_assignment}</p>
                  <p className="mt-1">{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.churn : branchIntelligence.data.definitions.churn}</p>
                  <p className="mt-1">{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.clv : branchIntelligence.data.definitions.clv}</p>
                </>
              ) : (
                <>
                  <p>{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.customer_branch : branchIntelligence.data.definitions.customer_branch}</p>
                  <p className="mt-1">{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.campaign_branch : branchIntelligence.data.definitions.campaign_branch}</p>
                  <p className="mt-1">{language === "Bahasa Indonesia" ? branchIntelligence.data.definitions_id.rates : branchIntelligence.data.definitions.rates}</p>
                  <p className="mt-1">
                    {language === "Bahasa Indonesia" ? "Exposure tanpa branch:" : "Exposures without a branch:"}{" "}
                    {formatCount(branchIntelligence.data.unassigned_exposures)}
                  </p>
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <DataUnavailable
          language={language}
          detail={{
            id: isProduct
              ? "Tabel products, transactions, transaction_items, dan branches belum dapat diakses dari frontend. Relasi belum diverifikasi, sehingga tidak ada angka atau JOIN yang diasumsikan."
              : isSales
              ? "Tabel transaksi, produk, pelanggan, dan branches belum dapat diakses dari frontend. Relasi antar-tabel belum diverifikasi, sehingga tidak ada JOIN atau angka regional yang diasumsikan."
              : isMarketing
              ? "Tabel branches, crm_customers, dan campaign_history belum dapat diakses dari frontend. Relasi antar-tabel juga belum dapat diverifikasi, sehingga tidak ada JOIN atau angka regional yang diasumsikan."
              : "Data branch dan integrasi role ini belum tersedia.",
            en: isProduct
              ? "The products, transactions, transaction_items, and branches tables are not accessible from this frontend. Relationships are unverified, so no joins or regional figures are assumed."
              : isSales
              ? "Transaction, product, customer, and branches tables are not accessible from this frontend. Their relationships are unverified, so no joins or regional figures are assumed."
              : isMarketing
              ? "The branches, crm_customers, and campaign_history tables are not accessible from this frontend. Their relationships cannot be verified, so no joins or regional figures are assumed."
              : "Branch data and this role's integration are unavailable.",
          }}
        />
      )}
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4">
        <SourceNote language={language} sources={sources} />
      </div>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {panels.map(([title, id, en]) => (
          <EmptyPanel
            key={title}
            title={title}
            description={{ id, en }}
            language={language}
          >
            {isCRM && title === "Customer Distribution by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.branch_metrics}
                categoryKey="branch_name"
                series={[{ key: "customers", name: "Customers", color: "#0868B2" }]}
                language={language}
              />
            ) : isCRM && title === "Churn Risk by Branch" ? (
              <div className="space-y-3">
                <ApiChart
                  data={branchIntelligence.data?.branch_metrics}
                  categoryKey="branch_name"
                  series={[
                    { key: "churn_class_0_customers", name: language === "Bahasa Indonesia" ? "Kelas tersimpan 0" : "Stored class 0", color: "#16805D" },
                    { key: "churn_class_1_customers", name: language === "Bahasa Indonesia" ? "Kelas tersimpan 1" : "Stored class 1", color: "#B7791F" },
                    { key: "customers_without_churn_score", name: language === "Bahasa Indonesia" ? "Belum dinilai" : "Unscored", color: "#8290A1" },
                  ]}
                  language={language}
                />
                <div className="max-h-56 overflow-auto rounded-lg border border-[#E3E8EF]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#F7F9FC] text-[#5A6B80]">
                      <tr>
                        <th className="px-3 py-2">{language === "Bahasa Indonesia" ? "Cabang" : "Branch"}</th>
                        <th className="px-3 py-2">{language === "Bahasa Indonesia" ? "Rata-rata probabilitas churn tersimpan" : "Average stored churn probability"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(branchIntelligence.data?.branch_metrics || []).map((row) => (
                        <tr key={row.branch_id || row.branch_name} className="border-t border-[#E3E8EF]">
                          <td className="px-3 py-2">{row.branch_name}</td>
                          <td className="px-3 py-2">{formatDetailedPercent(row.average_stored_churn_probability)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs leading-5 text-[#8290A1]">
                  {language === "Bahasa Indonesia"
                    ? "Kelas dan probabilitas berasal dari output churn tersimpan; tidak ada ambang risiko tambahan yang dibuat."
                    : "Classes and probabilities come from stored churn outputs; no additional risk thresholds are inferred."}
                </p>
              </div>
            ) : isCRM && title === "Customer CLV by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.branch_metrics}
                categoryKey="branch_name"
                series={[{ key: "average_stored_clv", name: "Average stored CLV", color: "#16805D" }]}
                language={language}
              />
            ) : isCRM && title === "Retention by Branch" ? (
              <div className="space-y-3">
                <ApiChart
                  data={branchIntelligence.data?.retention_by_branch}
                  categoryKey="branch_name"
                  series={[{ key: "next_month_retention_rate", name: "Next-month retention", color: "#1455A0" }]}
                  language={language}
                />
                <p className="text-xs leading-5 text-[#8290A1]">
                  {language === "Bahasa Indonesia"
                    ? branchIntelligence.data?.definitions_id?.retention
                    : branchIntelligence.data?.definitions?.retention}
                </p>
              </div>
            ) : isCRM && title === "Lifecycle Distribution by Branch" ? (
              <DataUnavailable
                language={language}
                detail={{
                  id: "Sumber lifecycle dan definisi segmentasi yang tervalidasi belum tersedia. Membership tidak digunakan sebagai pengganti lifecycle.",
                  en: "No validated lifecycle source or segmentation definition is available. Membership is not used as a lifecycle substitute.",
                }}
              />
            ) : isMarketing && title === "Campaign Performance by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.campaign_performance}
                categoryKey="branch_name"
                series={[
                  { key: "response_rate_per_exposure", name: language === "Bahasa Indonesia" ? "Rate respons per exposure" : "Response rate per exposure", color: "#0868B2" },
                  { key: "conversion_rate_per_exposure", name: language === "Bahasa Indonesia" ? "Rate konversi per exposure" : "Conversion rate per exposure", color: "#16805D" },
                ]}
                language={language}
                valueFormatter={(value) => `${(Number(value) * 100).toFixed(1)}%`}
              />
            ) : isMarketing && title === "Campaign Exposure by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.campaign_performance}
                categoryKey="branch_name"
                series={[{ key: "campaign_exposures", name: language === "Bahasa Indonesia" ? "Exposure campaign" : "Campaign exposures", color: "#0868B2" }]}
                language={language}
              />
            ) : isMarketing && title === "Customer Distribution by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.customer_distribution}
                categoryKey="branch_name"
                series={[{ key: "customers", name: language === "Bahasa Indonesia" ? "Pelanggan" : "Customers", color: "#16805D" }]}
                language={language}
              />
            ) : isMarketing && title === "Campaign Conversion by Branch" ? (
              <ApiChart
                data={branchIntelligence.data?.campaign_performance}
                categoryKey="branch_name"
                series={[{ key: "conversion_events", name: language === "Bahasa Indonesia" ? "Event konversi" : "Conversion events", color: "#B7791F" }]}
                language={language}
              />
            ) : null}
          </EmptyPanel>
        ))}
      </section>
    </div>
  );
}

export function MarketingOptimization({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const dates = useDateFilters();
  const dateParams = { start_date: dates.startDate, end_date: dates.endDate };
  const campaignHistory = useApi("/api/marketing/campaign-history", {
    ...dateParams,
    limit: 100,
    offset: 0,
  });
  const channelPerformance = useApi("/api/marketing/channel-performance", dateParams);
  const audienceAnalytics = useApi("/api/marketing/audience-analytics", {
    end_date: dates.endDate,
  });
  const [planning, setPlanning] = useState({
    budget: "",
    objective: "",
    audience: "",
    channel: "",
    teamCapacity: "",
    startDate: "",
    endDate: "",
    scheduleTime: "",
  });
  const [costs, setCosts] = useState({
    whatsapp: "",
    email: "",
    push: "",
    incentive: "",
  });
  const updatePlanning = (key) => (event) =>
    setPlanning((current) => ({ ...current, [key]: event.target.value }));
  const updateCost = (key) => (event) =>
    setCosts((current) => ({ ...current, [key]: event.target.value }));
  const estimateMetrics = [
    {
      label: "Eligible Customer Pool",
      reason: {
        id: "Aturan eligibility campaign dan consent per kanal belum ditetapkan.",
        en: "Campaign eligibility rules and channel-specific consent have not been defined.",
      },
    },
    {
      label: "Recommended Customers",
      reason: {
        id: "Belum ada output rekomendasi dari shared intelligence engine.",
        en: "There is no recommendation output from a shared intelligence engine.",
      },
    },
    {
      label: "Expected Responses",
      reason: {
        id: "Forecast membutuhkan jumlah target dan model respons tervalidasi; rate historis bukan jaminan hasil mendatang.",
        en: "A forecast requires a target size and validated response model; historical rates do not guarantee future outcomes.",
      },
    },
    {
      label: "Expected Conversions",
      reason: {
        id: "Forecast konversi dan relasi transaksi-campaign belum tersedia.",
        en: "A validated conversion forecast and campaign-to-transaction relationship are unavailable.",
      },
    },
    {
      label: "Estimated Cost",
      reason: {
        id: "Tidak ada tarif biaya aktual yang tersimpan; input asumsi di atas belum dihitung sebagai biaya.",
        en: "No actual cost rates are stored; planning inputs above are not yet used as cost data.",
      },
    },
    {
      label: "Budget Utilisation",
      reason: {
        id: "Budget dan pengeluaran aktual tidak tersedia untuk dibandingkan.",
        en: "Actual budget and spend are unavailable for comparison.",
      },
    },
  ];
  const campaignGroups = campaignHistory.data?.items || EMPTY_CAMPAIGN_GROUPS;
  const rankedCampaigns = useMemo(
    () =>
      campaignGroups
        .filter((campaign) => campaign.exposure_count > 0)
        .slice()
        .sort(
          (left, right) =>
            left.conversion_rate_per_exposure - right.conversion_rate_per_exposure ||
            left.response_rate_per_exposure - right.response_rate_per_exposure ||
            left.campaign_name.localeCompare(right.campaign_name),
        ),
    [campaignGroups],
  );
  const lowPerformers = rankedCampaigns.slice(0, 3);
  const highPerformers = rankedCampaigns.slice(-3).reverse();
  const campaignRows = (rows) =>
    rows.length ? (
      <div className="space-y-3">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs uppercase text-[#5A6B80]">
              <tr>
                <th className="px-3 py-2">{isID ? "Ringkasan campaign" : "Campaign summary"}</th>
                <th className="px-3 py-2">{isID ? "Exposure" : "Exposures"}</th>
                <th className="px-3 py-2">{isID ? "Respons" : "Response"}</th>
                <th className="px-3 py-2">{isID ? "Konversi" : "Conversion"}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((campaign) => (
                <tr key={`${campaign.campaign_name}:${campaign.campaign_type}`} className="border-t border-[#E3E8EF]">
                  <td className="px-3 py-2 font-medium text-[#173D68]">
                    {campaign.campaign_name} / {campaign.campaign_type}
                  </td>
                  <td className="px-3 py-2">{formatCount(campaign.exposure_count)}</td>
                  <td className="px-3 py-2">{formatPercent(campaign.response_rate_per_exposure)}</td>
                  <td className="px-3 py-2">{formatPercent(campaign.conversion_rate_per_exposure)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs leading-5 text-[#8290A1]">
          {isID
            ? "Urutan relatif berdasarkan conversion rate per exposure, dengan response rate sebagai pemecah seri. Data dikelompokkan dari campaign_history menurut nama dan tipe; campaign_id tidak tersedia."
            : "Relative ranking uses conversion rate per exposure, with response rate as a tie-breaker. campaign_history is grouped by name and type; campaign_id is unavailable."}
        </p>
      </div>
    ) : (
      <p className="text-sm text-[#8290A1]">
        {isID ? "Tidak ada ringkasan campaign pada periode ini." : "No campaign summaries are available for this period."}
      </p>
    );
  const channelRows = channelPerformance.data || [];
  const audienceSegments =
    audienceAnalytics.data?.customer_lifecycle_distribution || [];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Campaign Optimization" description={{ id: "Rencanakan optimasi berdasarkan hasil campaign, audiens eligible, biaya, dan kapasitas tim.", en: "Plan optimization using campaign outcomes, eligible audiences, costs, and team capacity." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <ApiState
        loading={campaignHistory.loading || channelPerformance.loading || audienceAnalytics.loading}
        error={campaignHistory.error || channelPerformance.error || audienceAnalytics.error}
        retry={() => {
          campaignHistory.retry();
          channelPerformance.retry();
          audienceAnalytics.retry();
        }}
        language={language}
      />
      <section className="rounded-xl border border-[#C7D8E8] bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#011D3F]">
          {isID ? "Panduan menggunakan halaman ini" : "How to use this page"}
        </h2>
        <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-6 text-[#52677F]">
          <li>
            {isID
              ? "Pilih Periode analisis di atas untuk menyaring data historis. Rentang ini hanya untuk melihat riwayat, bukan jadwal campaign."
              : "Choose the Analysis period above to filter historical data. This range is for reviewing history, not scheduling a campaign."}
          </li>
          <li>
            {isID
              ? "Lihat campaign berperforma rendah/tinggi dan efektivitas channel sebagai pembanding. Angka respons dan konversi adalah hasil historis, bukan jaminan hasil berikutnya."
              : "Review low/high-performing campaigns and channel effectiveness for context. Response and conversion figures are historical results, not guarantees."}
          </li>
          <li>
            {isID
              ? "Isi anggaran, objective, gambaran target audiens, channel, kapasitas tim, dan jadwal sesuai rencana Anda. Acquisition untuk mencari pelanggan baru; Engagement untuk interaksi; Retention untuk mempertahankan; Renewal untuk perpanjangan; Reactivation/Win-back untuk mengajak pelanggan kembali."
              : "Enter your planned budget, objective, audience description, channel, team capacity, and schedule. Acquisition seeks new customers; Engagement encourages interaction; Retention keeps customers; Renewal covers renewals; Reactivation/Win-back invites customers back."}
          </li>
          <li>
            {isID
              ? "Masukkan asumsi biaya per pesan dan insentif hanya jika Anda sudah mengetahuinya. Kolom ini tidak menghitung estimasi biaya."
              : "Enter per-message and incentive cost assumptions only when you know them. These fields do not calculate estimated costs."}
          </li>
        </ol>
        <p className="mt-3 rounded-lg bg-[#EDF4FA] p-3 text-xs leading-5 text-[#52677F]">
          {isID
            ? "Isian perencanaan tidak disimpan atau menjalankan campaign. Eligibility, rekomendasi pelanggan, forecast, estimasi biaya, dan penggunaan budget belum dihitung di halaman ini. Pastikan consent kanal dan aturan internal sebelum menghubungi pelanggan."
            : "Planning inputs are not saved and do not launch a campaign. Eligibility, customer recommendations, forecasts, cost estimates, and budget utilization are not calculated here. Verify channel consent and internal rules before contacting customers."}
        </p>
      </section>
      <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Performa historis campaign, channel, dan profil segmen deskriptif tersedia dari DuckDB. Angka eligibility, rekomendasi, forecast, biaya, dan budget tetap Data Not Available karena aturan atau sumber aktualnya belum tersedia."
            : "Historical campaign and channel performance plus descriptive audience segments are available from DuckDB. Eligibility, recommendations, forecasts, cost, and budget remain Data Not Available because validated rules or actual source data are unavailable."}
        </p>
      </div>
      <section className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-[#011D3F]">{isID ? "Konfigurasi perencanaan campaign" : "Campaign planning configuration"}</h2>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Nilai di bawah hanya input perencanaan pada halaman ini; tidak disimpan atau diperlakukan sebagai data aktual."
              : "Values below are planning inputs on this page only; they are not saved or treated as actual data."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Campaign Budget (Rp)</span>
            <input type="number" min="0" value={planning.budget} onChange={updatePlanning("budget")} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Campaign Objective</span>
            <select value={planning.objective} onChange={updatePlanning("objective")} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="">{isID ? "Pilih objective" : "Select an objective"}</option>
              {["Acquisition", "Engagement", "Retention", "Renewal", "Reactivation", "Win-back"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Target Audience</span>
            <input value={planning.audience} onChange={updatePlanning("audience")} placeholder={isID ? "Customer segment" : "Customer segment"} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Communication Channel</span>
            <select value={planning.channel} onChange={updatePlanning("channel")} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="">{isID ? "Pilih channel" : "Select a channel"}</option>
              {["WhatsApp", "Email", "Push Notification"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Team Capacity</span>
            <input type="number" min="0" value={planning.teamCapacity} onChange={updatePlanning("teamCapacity")} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Start Date</span>
            <input type="date" value={planning.startDate} onChange={updatePlanning("startDate")} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">End Date</span>
            <input type="date" value={planning.endDate} onChange={updatePlanning("endDate")} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">Campaign Schedule</span>
            <input type="time" value={planning.scheduleTime} onChange={updatePlanning("scheduleTime")} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
        </div>
      </section>
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-[#011D3F]">{isID ? "Konfigurasi biaya" : "Cost configuration"}</h2>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Masukkan asumsi biaya Anda sendiri. Tidak ada tarif default; nilai ini belum memengaruhi estimasi."
              : "Enter your own cost assumptions. No default rates are supplied; these values do not yet affect estimates."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["whatsapp", "WhatsApp cost / message"],
            ["email", "Email cost / message"],
            ["push", "Push Notification cost / message"],
            ["incentive", "Incentive cost / conversion"],
          ].map(([key, label]) => (
            <label key={key} className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#52677F]">{label} (Rp)</span>
              <input type="number" min="0" step="0.01" value={costs[key]} onChange={updateCost(key)} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
            </label>
          ))}
        </div>
      </section>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {estimateMetrics.map(({ label, reason }) => <MetricCard key={label} label={label} icon={Activity} language={language} definition={reason} />)}
      </section>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel language={language} title={isID ? "Campaign berperforma rendah" : "Low-performing campaigns"} description={{ id: "Ringkasan campaign dengan conversion rate per exposure terendah pada periode yang dipilih.", en: "Campaign summaries with the lowest conversion rate per exposure in the selected period." }} icon={AlertTriangle}>
          {campaignRows(lowPerformers)}
        </EmptyPanel>
        <EmptyPanel language={language} title={isID ? "Campaign berperforma tinggi" : "High-performing campaigns"} description={{ id: "Ringkasan campaign dengan conversion rate per exposure tertinggi pada periode yang dipilih.", en: "Campaign summaries with the highest conversion rate per exposure in the selected period." }} icon={Target}>
          {campaignRows(highPerformers)}
        </EmptyPanel>
        <EmptyPanel language={language} title={isID ? "Efektivitas channel" : "Channel effectiveness"} description={{ id: "Bandingkan response dan conversion rate per exposure dari campaign_history.", en: "Compare response and conversion rates per exposure from campaign_history." }} icon={ChartNoAxesCombined}>
          {channelRows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead className="bg-[#F7F9FC] text-xs uppercase text-[#5A6B80]">
                  <tr>
                    <th className="px-3 py-2">Channel</th>
                    <th className="px-3 py-2">{isID ? "Exposure" : "Exposures"}</th>
                    <th className="px-3 py-2">{isID ? "Respons / exposure" : "Response / exposure"}</th>
                    <th className="px-3 py-2">{isID ? "Konversi / exposure" : "Conversion / exposure"}</th>
                  </tr>
                </thead>
                <tbody>
                  {channelRows.map((channel) => (
                    <tr key={channel.channel} className="border-t border-[#E3E8EF]">
                      <td className="px-3 py-2 font-medium text-[#173D68]">{channel.channel}</td>
                      <td className="px-3 py-2">{formatCount(channel.campaign_exposures)}</td>
                      <td className="px-3 py-2">{formatPercent(channel.response_rate_per_exposure)}</td>
                      <td className="px-3 py-2">{formatPercent(channel.conversion_rate_per_exposure)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#8290A1]">{isID ? "Data channel tidak tersedia." : "Channel data is unavailable."}</p>
          )}
        </EmptyPanel>
        <EmptyPanel language={language} title={isID ? "Target audiens" : "Audience profile"} description={{ id: "Distribusi profil segmen deskriptif; bukan keputusan eligibility.", en: "Descriptive audience segment distribution; this is not an eligibility decision." }} icon={Users}>
          {audienceSegments.length ? (
            <div className="space-y-3">
              <ApiChart data={audienceSegments} categoryKey="segment" series={[{ key: "customer_count", name: isID ? "Pelanggan" : "Customers", color: "#0868B2" }]} language={language} />
              <p className="text-xs leading-5 text-[#8290A1]">
                {isID
                  ? "Jumlah ini belum menerapkan consent, eligibility campaign, contact frequency, atau kapasitas tim."
                  : "These counts do not apply consent, campaign eligibility, contact frequency, or team-capacity rules."}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#8290A1]">{isID ? "Profil audiens tidak tersedia." : "Audience profile is unavailable."}</p>
          )}
        </EmptyPanel>
        <EmptyPanel language={language} title={isID ? "Allocation Comparison" : "Allocation Comparison"} description={{ id: "Perbandingan alokasi budget dan pelanggan memerlukan data biaya serta alokasi aktual.", en: "Budget and customer allocation comparison requires actual cost and allocation data." }} icon={ChartNoAxesCombined}>
          <DataUnavailable language={language} detail={{ id: "Tabel tidak memiliki budget, biaya, atau jumlah alokasi aktual per campaign.", en: "The source tables do not contain actual budget, cost, or customer-allocation amounts per campaign." }} />
        </EmptyPanel>
      </section>
      <div className="rounded-xl border border-[#E3E8EF] bg-white p-5">
        <h2 className="font-semibold text-[#011D3F]">{isID ? "Dasar rekomendasi" : "Recommendation evidence"}</h2>
        <p className="mt-2 text-sm leading-6 text-[#687A90]">
          {isID
            ? "Peringkat campaign dan channel di atas adalah ringkasan observasi historis, bukan prediksi atau rekomendasi aktivasi. Verifikasi consent per kanal dan aturan eligibility sebelum komunikasi."
            : "Campaign and channel rankings above are observed historical summaries, not forecasts or activation recommendations. Verify channel-specific consent and eligibility rules before outreach."}
        </p>
      </div>
    </div>
  );
}

export function NextBestOffer({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const dates = useDateFilters();
  const affinity = useApi("/api/marketing/product-affinity", {
    start_date: dates.startDate,
    end_date: dates.endDate,
    limit: 10,
    offset: 0,
  });
  const associations = affinity.data?.items || [];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Next Best Offer" description={{ id: "Tinjau asosiasi pembelian produk historis sebagai bukti eksploratif, bukan rekomendasi penawaran yang disetujui.", en: "Review historical product purchase associations as exploratory evidence, not approved offer recommendations." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <ApiState loading={affinity.loading} error={affinity.error} retry={affinity.retry} language={language} />
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Pasangan produk dihitung dari transaksi berstatus Completed. Support, confidence, dan lift menggambarkan asosiasi historis; bukan bukti sebab-akibat atau aturan rekomendasi Next Best Offer."
          : "Product pairs are calculated from Completed transactions. Support, confidence, and lift describe historical association; they are not causal evidence or an approved Next Best Offer rule."}
      </div>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel language={language} title={isID ? "Asosiasi produk teramati" : "Observed product associations"} description={{ id: "Pasangan produk yang tercatat dibeli bersama, diurutkan menurut jumlah transaksi bersama.", en: "Product pairs recorded in the same purchases, ordered by co-purchase transaction count." }} icon={Target}>
          {associations.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#F7F9FC] text-xs uppercase text-[#5A6B80]">
                  <tr>
                    {(isID
                      ? ["Pasangan produk", "Transaksi bersama", "Pelanggan unik", "Support", "Confidence A→B", "Confidence B→A", "Lift"]
                      : ["Product pair", "Co-purchase transactions", "Unique customers", "Support", "Confidence A→B", "Confidence B→A", "Lift"]
                    ).map((label) => <th key={label} className="px-3 py-3">{label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {associations.map((row) => (
                    <tr key={`${row.product_id_a}-${row.product_id_b}`} className="border-t border-[#E3E8EF]">
                      <td className="px-3 py-3 font-medium text-[#011D3F]">{row.product_name_a} + {row.product_name_b}</td>
                      <td className="px-3 py-3">{formatCount(row.co_purchase_transactions)}</td>
                      <td className="px-3 py-3">{formatCount(row.co_purchase_customers)}</td>
                      <td className="px-3 py-3">{formatDetailedPercent(row.support)}</td>
                      <td className="px-3 py-3">{formatPercent(row.confidence_a_to_b)}</td>
                      <td className="px-3 py-3">{formatPercent(row.confidence_b_to_a)}</td>
                      <td className="px-3 py-3">{formatRatio(row.lift)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#8290A1]">{isID ? "Tidak ada pasangan produk untuk periode ini." : "No product pairs are available for this period."}</p>
          )}
        </EmptyPanel>
        <EmptyPanel language={language} title={isID ? "Basis pelanggan historis" : "Historical customer overlap"} description={{ id: "Pelanggan unik yang pernah membeli setiap pasangan produk. Angka antar-pasangan dapat tumpang tindih dan bukan daftar pelanggan eligible.", en: "Unique customers who have purchased each product pair. Counts may overlap across pairs and are not an eligible-customer list." }} icon={Users}>
          {associations.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-left text-sm">
                <thead className="bg-[#F7F9FC] text-xs uppercase text-[#5A6B80]">
                  <tr>
                    <th className="px-3 py-3">{isID ? "Pasangan produk" : "Product pair"}</th>
                    <th className="px-3 py-3">{isID ? "Pelanggan historis" : "Historical customers"}</th>
                  </tr>
                </thead>
                <tbody>
                  {associations.map((row) => (
                    <tr key={`${row.product_id_a}-${row.product_id_b}`} className="border-t border-[#E3E8EF]">
                      <td className="px-3 py-3 font-medium text-[#011D3F]">{row.product_name_a} + {row.product_name_b}</td>
                      <td className="px-3 py-3">{formatCount(row.co_purchase_customers)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#8290A1]">{isID ? "Data pelanggan historis tidak tersedia untuk periode ini." : "Historical customer data is unavailable for this period."}</p>
          )}
        </EmptyPanel>
      </section>
      <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Engine rekomendasi dan aturan eligibility pelanggan belum tersedia. Jangan gunakan jumlah pembeli historis sebagai target campaign; sebelum komunikasi, verifikasi consent, eligibility, open complaints, dan contact frequency."
            : "A recommendation engine and customer-eligibility rules are not available. Do not use historical buyer counts as campaign targets; before outreach, verify consent, eligibility, open complaints, and contact frequency."}
        </p>
      </div>
    </div>
  );
}

