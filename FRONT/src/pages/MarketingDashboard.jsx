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
  MetricValue,
} from "../components/ApiData";
import { formatCount, formatPercent } from "../utils/format";
const EMPTY_VALUE = "Data Not Available";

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
  const metricValues = {
    "Campaign Exposures": overview.data ? formatCount(overview.data.total_campaign_exposures) : undefined,
    "Campaign Response Rate": overview.data ? formatPercent(overview.data.campaign_response_rate_per_exposure) : undefined,
    "Campaign Conversion Rate": overview.data ? formatPercent(overview.data.campaign_conversion_rate_per_exposure) : undefined,
    "Audience Reach": overview.data ? formatCount(overview.data.unique_audience_reach) : undefined,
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
  ];
  const panels = [
    ["Campaign Performance Trend", "Tren ringkas jangkauan, respons, dan konversi campaign dari waktu ke waktu.", "High-level trend in campaign reach, responses, and conversions over time.", Activity],
    ["Channel Performance", "Ringkasan jangkauan dan hasil aktual per channel yang tersedia.", "Summary of reach and actual outcomes by available channel.", Users],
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
          <MetricCard key={label} label={label} icon={icon} language={language} definition={definition} value={metricValues[label]} loading={overview.loading} unavailable={label === "Campaign Revenue Contribution"} />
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
            ) : (
              <DataUnavailable language={language} detail={{ id: "Segmentasi audiens memerlukan business logic yang belum disetujui.", en: "Audience segmentation requires business logic that has not been approved." }} />
            )}
          </EmptyPanel>
        ))}
      </section>
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4">
        <SourceNote
          language={language}
          sources={["campaign_history", "crm_customers", "customer_rfm", "customer_lifecycle", "transactions", "transaction_items", "products"]}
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
  const dates = useDateFilters();
  const analysis = useApi("/api/crm/customer-analysis", {
    start_date: dates.startDate,
    end_date: dates.endDate,
  });
  const churn = useApi("/api/crm/churn");
  const panels = [
    ["Customer Distribution by Membership", "Distribusi pelanggan berdasarkan membership.", "Customer distribution by membership."],
    ["Customer Lifecycle Distribution", "Distribusi pelanggan berdasarkan lifecycle.", "Customer distribution by lifecycle."],
    ["RFM Segment Distribution", "Sebaran pelanggan berdasarkan RFM segment.", "Customer distribution by RFM segment."],
    ["Customer Value Distribution", "Distribusi nilai pelanggan berdasarkan CLV.", "Customer value distribution based on CLV."],
    ["At-Risk Customer Distribution", "Distribusi pelanggan dengan risiko churn.", "Distribution of customers by churn risk."],
    ["Marketing Audience Insights", "Insight audiens yang dapat membantu perencanaan target campaign.", "Audience insights to support campaign targeting."],
  ];
  const sources = ["crm_customers", "customer_rfm", "customer_lifecycle", "customer_clv", "customer_churn_risk", "customer_consents"];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Audience Analytics" description={{ id: "Pahami karakteristik dan nilai pelanggan untuk perencanaan audiens campaign.", en: "Understand customer characteristics and value to plan campaign audiences." }} />
      <DateFilters language={language} startDate={dates.startDate} endDate={dates.endDate} period={dates.period} onStartDate={dates.setStartDate} onEndDate={dates.setEndDate} onPeriod={dates.setPeriod} />
      <ApiState loading={analysis.loading || churn.loading} error={analysis.error || churn.error} retry={() => { analysis.retry(); churn.retry(); }} language={language} />
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4"><SourceNote language={language} sources={sources} /></div>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">{panels.map(([title, id, en]) => (
        <EmptyPanel key={title} title={title} description={{ id, en }} language={language}>
          {title === "Customer Distribution by Membership" ? (
            <ApiChart data={analysis.data?.membership_distribution} categoryKey="membership_tier" series={[{ key: "customers", name: "Customers", color: "#0868B2" }]} language={language} />
          ) : title === "At-Risk Customer Distribution" ? (
            <ApiChart data={churn.data?.class_distribution} categoryKey="churn_pred" series={[{ key: "customers", name: "Scored customers", color: "#B7791F" }]} language={language} />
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
      <ApiState loading={channels.loading || trend.loading} error={channels.error || trend.error} retry={() => { channels.retry(); trend.retry(); }} language={language} />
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
          ) : (
            <DataUnavailable language={language} detail={{ id: "Endpoint digital_interactions belum tersedia pada backend.", en: "No digital_interactions endpoint is available in the backend." }} />
          )}
        </EmptyPanel>
      ))}</section>
    </div>
  );
}

export function BranchRegionalIntelligence({ language = "English", role = "Marketing" }) {
  const isCRM = role === "CRM";
  const isMarketing = role === "Marketing";
  const isSales = role === "Sales";
  const isProduct = role === "Product";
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
    ? ["branches", "crm_customers", "customer_churn_risk", "customer_clv", "customer_lifecycle", "customer_action_input"]
    : isProduct
    ? ["branches", "transactions", "transaction_items", "products"]
    : isSales
    ? ["branches", "transactions", "transaction_items", "products", "crm_customers"]
    : isMarketing
    ? ["branches", "crm_customers", "campaign_history"]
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
      <DataUnavailable
        language={language}
        detail={{
          id: isCRM
            ? "Tabel branches dan sumber CRM belum dapat diakses dari frontend. Relasi antar-tabel belum diverifikasi, sehingga tidak ada JOIN atau angka regional yang diasumsikan."
            : isProduct
              ? "Tabel products, transactions, transaction_items, dan branches belum dapat diakses dari frontend. Relasi belum diverifikasi, sehingga tidak ada angka atau JOIN yang diasumsikan."
              : isSales
              ? "Tabel transaksi, produk, pelanggan, dan branches belum dapat diakses dari frontend. Relasi antar-tabel belum diverifikasi, sehingga tidak ada JOIN atau angka regional yang diasumsikan."
              : isMarketing
              ? "Tabel branches, crm_customers, dan campaign_history belum dapat diakses dari frontend. Relasi antar-tabel juga belum dapat diverifikasi, sehingga tidak ada JOIN atau angka regional yang diasumsikan."
              : "Data branch dan integrasi role ini belum tersedia.",
          en: isCRM
            ? "The branches table and CRM sources are not accessible from this frontend. Table relationships are unverified, so no joins or regional figures are assumed."
            : isProduct
              ? "The products, transactions, transaction_items, and branches tables are not accessible from this frontend. Relationships are unverified, so no joins or regional figures are assumed."
              : isSales
              ? "Transaction, product, customer, and branches tables are not accessible from this frontend. Their relationships are unverified, so no joins or regional figures are assumed."
              : isMarketing
              ? "The branches, crm_customers, and campaign_history tables are not accessible from this frontend. Their relationships cannot be verified, so no joins or regional figures are assumed."
              : "Branch data and this role's integration are unavailable.",
        }}
      />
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
          />
        ))}
      </section>
    </div>
  );
}

export function MarketingOptimization({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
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
    "Eligible Customer Pool",
    "Recommended Customers",
    "Expected Responses",
    "Expected Conversions",
    "Estimated Cost",
    "Budget Utilisation",
  ];
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Campaign Optimization" description={{ id: "Rencanakan optimasi berdasarkan hasil campaign, audiens eligible, biaya, dan kapasitas tim.", en: "Plan optimization using campaign outcomes, eligible audiences, costs, and team capacity." }} />
      <DataUnavailable language={language} detail={{ id: "Shared intelligence engine, campaign_history, data audiens, consent, dan eligibility belum terhubung. Hasil rekomendasi serta perhitungan tetap Data Not Available sampai sumber aktual tersedia.", en: "The shared intelligence engine, campaign_history, audience, consent, and eligibility data are not connected. Recommendations and calculations remain Data Not Available until actual sources are available." }} />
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
        {estimateMetrics.map((label) => <MetricCard key={label} label={label} icon={Activity} language={language} />)}
      </section>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel language={language} title={isID ? "Campaign berperforma rendah" : "Low-performing campaigns"} description={{ id: "Identifikasi campaign yang perlu dievaluasi berdasarkan respons dan konversi aktual.", en: "Identify campaigns for review based on actual responses and conversions." }} icon={AlertTriangle} />
        <EmptyPanel language={language} title={isID ? "Campaign berperforma tinggi" : "High-performing campaigns"} description={{ id: "Temukan campaign dengan hasil aktual terbaik sebagai bahan evaluasi.", en: "Find campaigns with the strongest actual outcomes for further review." }} icon={Target} />
        <EmptyPanel language={language} title={isID ? "Efektivitas channel" : "Channel effectiveness"} description={{ id: "Bandingkan efektivitas channel dari data exposure, respons, dan konversi.", en: "Compare channel effectiveness using exposure, response, and conversion data." }} icon={ChartNoAxesCombined} />
        <EmptyPanel language={language} title={isID ? "Target audiens" : "Audience targeting"} description={{ id: "Tinjau audience segment dan eligibility sebelum aktivasi campaign.", en: "Review audience segments and eligibility before campaign activation." }} icon={Users} />
        <EmptyPanel language={language} title={isID ? "Allocation Comparison" : "Allocation Comparison"} description={{ id: "Perbandingan alokasi budget dan pelanggan setelah data biaya dan audiens aktual tersedia.", en: "Compare budget and customer allocation once actual cost and audience data are available." }} icon={ChartNoAxesCombined} />
      </section>
      <div className="rounded-xl border border-[#E3E8EF] bg-white p-5">
        <h2 className="font-semibold text-[#011D3F]">{isID ? "Dasar rekomendasi" : "Recommendation evidence"}</h2>
        <p className="mt-2 text-sm leading-6 text-[#687A90]">
          {isID
            ? "Rekomendasi hanya akan ditampilkan setelah data campaign_history, audience, channel, dan consent dapat diverifikasi."
            : "Recommendations will only appear after campaign_history, audience, channel, and consent data can be verified."}
        </p>
      </div>
    </div>
  );
}

export function NextBestOffer({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <div className="space-y-6">
      <PageHeader language={language} title="Next Best Offer" description={{ id: "Tinjau penawaran yang direkomendasikan oleh shared intelligence engine untuk perencanaan pemasaran.", en: "Review offers recommended by the shared intelligence engine for marketing planning." }} />
      <DataUnavailable language={language} detail={{ id: "Rekomendasi Next Best Offer belum tersedia dari shared intelligence engine. Produk, alasan rekomendasi, dan target pelanggan tidak akan dibuat secara perkiraan.", en: "Next Best Offer recommendations are not available from the shared intelligence engine. Products, recommendation reasons, and target customers will not be fabricated." }} />
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <EmptyPanel language={language} title={isID ? "Rekomendasi penawaran" : "Offer recommendations"} description={{ id: "Produk dan alasan rekomendasi dari engine yang tersedia.", en: "Products and recommendation reasons from the available engine." }} icon={Target} />
        <EmptyPanel language={language} title={isID ? "Pelanggan yang sesuai" : "Eligible customers"} description={{ id: "Pelanggan yang dapat dipertimbangkan sebagai target campaign.", en: "Customers who may be considered for campaign targeting." }} icon={Users} />
      </section>
      <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Sebelum komunikasi dilakukan, verifikasi consent, eligibility, open complaints, dan contact frequency. Halaman ini tidak mengubah algoritma maupun business rules."
            : "Before outreach, verify consent, eligibility, open complaints, and contact frequency. This page does not change algorithms or business rules."}
        </p>
      </div>
    </div>
  );
}

