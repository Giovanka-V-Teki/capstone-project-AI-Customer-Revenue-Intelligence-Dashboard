import { useMemo, useState } from "react";
import ModuleIntro from "../components/ModuleIntro";
import {
  Activity,
  BarChart3,
  CircleDollarSign,
  Info,
  Lightbulb,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";
import useApi from "../hooks/useApi";
import {
  ApiChart,
  ApiState,
  DateRangeFields,
  MetricValue,
} from "../components/ApiData";
import { formatCount, formatCurrency as formatApiCurrency } from "../utils/format";

const EMPTY_VALUE = "Data Not Available";
const SOURCES = [
  "transactions",
  "transaction_items",
  "products",
  "services",
  "crm_customers",
  "customer_clv",
  "customer_rfm",
  "customer_lifecycle",
  "customer_churn_risk",
  "customer_product_eligibility",
  "customer_action_input",
  "membership_history",
  "branches",
];
const INPUT_CLASS =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#172033] disabled:bg-[#F7F9FC]";

function PageHeader({ language, title, description }) {
  return (
    <ModuleIntro
      language={language}
      eyebrow="SALES INTELLIGENCE"
      title={title}
      description={description}
    />
  );
}

function DataUnavailable({ language, detail }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
      <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
      <div>
        <p className="text-sm font-semibold text-[#011D3F]">{EMPTY_VALUE}</p>
        <p className="mt-1 text-xs leading-5 text-[#52677F]">
          {isID ? detail.id : detail.en}
        </p>
      </div>
    </div>
  );
}

function SourceNote({ language, sources = SOURCES }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <p className="text-xs leading-5 text-[#8290A1]">
      {isID ? "Sumber data yang dibutuhkan:" : "Required data sources:"}{" "}
      <span className="font-medium text-[#52677F]">{sources.join(", ")}</span>
    </p>
  );
}

function SalesPage({ language, title, description, children, sources, apiConnected = false }) {
  return (
    <div className="space-y-6">
      <PageHeader language={language} title={title} description={description} />
      {!apiConnected && <DataUnavailable
        language={language}
        detail={{
          id: "API backend dan schema DuckDB tidak tersedia untuk audit kolom maupun relasi transaksi, item, produk, dan branch. Tidak ada transaksi atau hasil analisis contoh yang ditampilkan.",
          en: "The backend API and DuckDB schema are unavailable for auditing transaction, item, product, and branch columns or relationships. No sample transactions or analysis results are shown.",
        }}
      />}
      {children}
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4">
        <SourceNote language={language} sources={sources} />
      </div>
    </div>
  );
}

function MetricGrid({ metrics, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map(({ label, icon: Icon, explanation, value, loading, unavailable = false }) => (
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
            {isID ? explanation.id : explanation.en}
          </p>
        </article>
      ))}
    </section>
  );
}

function ChartGrid({ panels, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {panels.map(({ title, id, en, icon: Icon = BarChart3, data, categoryKey, series, type }) => (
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
                {isID ? id : en}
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

function FilterPanel({ language, filters, dateRange = true }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
      {dateRange && (
        <>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
              {isID ? "Tanggal mulai" : "Start date"}
            </span>
            <input type="date" disabled className={INPUT_CLASS} />
          </label>
          <label>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
              {isID ? "Tanggal selesai" : "End date"}
            </span>
            <input type="date" disabled className={INPUT_CLASS} />
          </label>
        </>
      )}
      {filters.map((filter) => (
        <label key={filter}>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {filter}
          </span>
          <select disabled value="" className={INPUT_CLASS}>
            <option value="">{EMPTY_VALUE}</option>
          </select>
        </label>
      ))}
    </section>
  );
}

function EmptyTable({ language, title, columns, search = false }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold text-[#011D3F]">{title}</h2>
        {search && (
          <label className="w-full max-w-sm">
            <span className="sr-only">
              {isID ? "Cari transaksi" : "Search transactions"}
            </span>
            <input
              type="search"
              disabled
              placeholder={EMPTY_VALUE}
              className={INPUT_CLASS}
            />
          </label>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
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
          <button
            type="button"
            disabled
            className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#8290A1] disabled:opacity-50"
          >
            {isID ? "Sebelumnya" : "Previous"}
          </button>
          <span className="text-xs text-[#8290A1]">{EMPTY_VALUE}</span>
          <button
            type="button"
            disabled
            className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs text-[#8290A1] disabled:opacity-50"
          >
            {isID ? "Berikutnya" : "Next"}
          </button>
        </div>
      </div>
    </section>
  );
}

const unavailableMetric = (label, icon, id, en) => ({
  label,
  icon,
  explanation: { id, en },
});

export function SalesOverview({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const executive = useApi("/api/executive/overview");
  const trend = useApi("/api/executive/revenue-trend", params);
  const customerAnalysis = useApi("/api/executive/customer-analysis", params);
  const branches = useApi("/api/sales/branches", params);
  const products = useApi("/api/sales/products", params);
  const summary = executive.data;
  const metrics = [
    { ...unavailableMetric("TOTAL REVENUE", CircleDollarSign, "Sum final_amount transaksi completed; ringkasan seluruh periode.", "Sum of final_amount for completed transactions; all-time summary."), value: formatApiCurrency(summary?.total_revenue), loading: executive.loading },
    { ...unavailableMetric("TOTAL TRANSACTIONS", Receipt, "Jumlah transaction_id unik berstatus Completed.", "Count of distinct transaction_id values with Completed status."), value: formatCount(summary?.total_transactions), loading: executive.loading },
    { ...unavailableMetric("AVERAGE TRANSACTION VALUE", TrendingUp, "Total final_amount dibagi transaksi Completed.", "Total final_amount divided by completed transactions."), value: formatApiCurrency(summary?.average_transaction_value), loading: executive.loading },
    { ...unavailableMetric("TOTAL CUSTOMERS", Users, "Jumlah pelanggan pada crm_customers; ringkasan seluruh periode.", "Count of customers in crm_customers; all-time summary."), value: formatCount(summary?.total_customers), loading: executive.loading },
  ];
  const panels = [
    { title: "Revenue Trend", id: "Revenue final_amount bulanan transaksi completed.", en: "Monthly final_amount revenue for completed transactions.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "total_revenue", name: "Revenue", color: "#0868B2" }], type: "line" },
    { title: "Sales by Branch", id: "Revenue transaksi completed berdasarkan branch.", en: "Completed transaction revenue by branch.", icon: CircleDollarSign, data: branches.data, categoryKey: "branch_name", series: [{ key: "total_revenue", name: "Revenue", color: "#16805D" }] },
    { title: "Top Products", id: "Revenue item produk; bukan final_amount dan bukan profit.", en: "Product item revenue; not transaction final_amount or profit.", icon: Package, data: products.data, categoryKey: "product_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#B7791F" }] },
    { title: "Enterprise Customer Retention", id: "Retensi bulanan observasi; cohort kembali pada bulan kalender berikutnya.", en: "Observed monthly retention; customers return in the next calendar month.", icon: Users, data: customerAnalysis.data?.monthly_retention, categoryKey: "cohort_month", series: [{ key: "next_month_retention_rate", name: "Next-month retention", color: "#1455A0" }], type: "line" },
  ];

  return (
    <SalesPage
      language={language}
      title="Executive Overview"
      description={{
        id: "Ringkasan revenue, transaksi, cabang, produk, dan peluang penjualan dari sumber project yang tervalidasi.",
        en: "Summary of revenue, transactions, branches, products, and sales opportunities from validated project sources.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={executive.loading || trend.loading || customerAnalysis.loading || branches.loading || products.loading} error={executive.error || trend.error || customerAnalysis.error || branches.error || products.error} retry={() => { executive.retry(); trend.retry(); customerAnalysis.retry(); branches.retry(); products.retry(); }} language={language} />
      <ChartGrid panels={panels} language={language} />
      <p className="text-xs text-[#8290A1]">
        {isID ? "Tanggal berlaku untuk tren dan rincian cabang/produk; KPI utama adalah ringkasan seluruh periode." : "Date filters apply to trend and branch/product breakdowns; headline KPIs are all-time summaries."}
      </p>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Revenue menggunakan final_amount hanya jika kolom, status transaksi valid, dan grain data telah diverifikasi. Revenue bukan profit; join item tidak boleh menggandakan nilai transaksi."
          : "Revenue uses final_amount only after its column, valid transaction statuses, and data grain are verified. Revenue is not profit; item joins must not duplicate transaction values."}
      </p>
    </SalesPage>
  );
}

export function SalesPerformance({ language = "English" }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 50;
  const params = { start_date: startDate, end_date: endDate };
  const overview = useApi("/api/sales/overview");
  const transactions = useApi("/api/sales/transactions", { ...params, limit, offset });
  const trend = useApi("/api/sales/revenue-trend", params);
  const summary = overview.data;
  const metrics = [
    { ...unavailableMetric("TOTAL REVENUE", CircleDollarSign, "Total final_amount transaksi completed.", "Total final_amount for completed transactions."), value: formatApiCurrency(summary?.total_revenue), loading: overview.loading },
    { ...unavailableMetric("TOTAL TRANSACTIONS", Receipt, "Jumlah transaksi completed yang unik.", "Count of distinct completed transactions."), value: formatCount(summary?.total_transactions), loading: overview.loading },
    { ...unavailableMetric("AVERAGE TRANSACTION VALUE", TrendingUp, "Revenue dibagi transaksi completed.", "Revenue divided by completed transactions."), value: formatApiCurrency(summary?.average_transaction_value), loading: overview.loading },
  ];
  const panels = [
    { title: "Monthly Revenue", id: "Revenue final_amount bulanan transaksi completed.", en: "Monthly final_amount revenue for completed transactions.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "total_revenue", name: "Revenue", color: "#0868B2" }], type: "line" },
  ];
  const items = transactions.data?.items || [];
  const columns = [
    ["transaction_date", "Transaction Date"],
    ["branch_name", "Branch"],
    ["channel", "Channel"],
    ["payment_method", "Payment Method"],
    ["completed_transactions", "Completed Transactions"],
    ["total_revenue", "Revenue"],
  ];
  return (
    <SalesPage
      language={language}
      title="Sales Performance"
      description={{
        id: "Evaluasi volume dan nilai transaksi berdasarkan produk, membership, cabang, dan periode.",
        en: "Evaluate transaction volume and value by product, membership, branch, and period.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={(value) => { setStartDate(value); setOffset(0); }} onEndDate={(value) => { setEndDate(value); setOffset(0); }} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={overview.loading || transactions.loading || trend.loading} error={overview.error || transactions.error || trend.error} retry={() => { overview.retry(); transactions.retry(); trend.retry(); }} language={language} />
      <ChartGrid panels={panels} language={language} />
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-[#011D3F]">Transaction Activity (Aggregated)</h2>
          <p className="mt-1 text-xs text-[#8290A1]">{transactions.data?.grain || "Aggregated transaction activity; no customer or transaction identifiers are exposed."}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]"><tr>{columns.map(([, label]) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
            <tbody>{items.length ? items.map((row, index) => <tr key={`${row.transaction_date}-${row.branch_id}-${row.channel}-${row.payment_method}-${index}`} className="border-t border-[#E3E8EF]">{columns.map(([key]) => <td key={key} className="px-4 py-3">{key === "total_revenue" ? formatApiCurrency(row[key]) : ["completed_transactions"].includes(key) ? formatCount(row[key]) : row[key] ?? EMPTY_VALUE}</td>)}</tr>) : (
              !transactions.loading && !transactions.error && <tr><td colSpan={columns.length} className="px-4 py-10 text-center text-[#8290A1]">{EMPTY_VALUE}</td></tr>
            )}</tbody>
          </table>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
          <span className="text-xs text-[#8290A1]">{items.length ? `${offset + 1}–${offset + items.length}` : "0 records"}</span>
          <div className="flex gap-2">
            <button type="button" disabled={offset === 0 || transactions.loading} onClick={() => setOffset((current) => Math.max(0, current - limit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{language === "Bahasa Indonesia" ? "Sebelumnya" : "Previous"}</button>
            <button type="button" disabled={items.length < limit || transactions.loading} onClick={() => setOffset((current) => current + limit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{language === "Bahasa Indonesia" ? "Berikutnya" : "Next"}</button>
          </div>
        </div>
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {language === "Bahasa Indonesia"
          ? "Endpoint mengembalikan agregasi harian berdasarkan tanggal, branch, channel, dan payment method; tidak mengekspos PII atau ID transaksi."
          : "The endpoint aggregates by date, branch, channel, and payment method; it does not expose PII or transaction IDs."}
      </p>
    </SalesPage>
  );
}

export function SalesRevenueAnalysis({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const overview = useApi("/api/sales/overview");
  const trend = useApi("/api/sales/revenue-trend", params);
  const branches = useApi("/api/sales/branches", params);
  const products = useApi("/api/sales/products", params);
  const metrics = [
    { ...unavailableMetric("TOTAL REVENUE", CircleDollarSign, "Total final_amount pada transaksi completed.", "Sum of final_amount for completed transactions."), value: formatApiCurrency(overview.data?.total_revenue), loading: overview.loading },
    { ...unavailableMetric("REVENUE GROWTH", TrendingUp, "Tidak dihitung karena endpoint tidak menyediakan periode pembanding.", "Not calculated because the endpoint does not provide a comparison period."), unavailable: true },
    { ...unavailableMetric("AVERAGE TRANSACTION VALUE", Receipt, "Revenue dibagi jumlah transaksi completed.", "Revenue divided by completed transaction count."), value: formatApiCurrency(overview.data?.average_transaction_value), loading: overview.loading },
  ];
  const panels = [
    { title: "Revenue Trend", id: "Perubahan revenue final_amount transaksi completed dari waktu ke waktu.", en: "Completed transaction final_amount revenue over time.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "total_revenue", name: "Revenue", color: "#0868B2" }], type: "line" },
    { title: "Revenue Contribution by Product", id: "Kontribusi final_amount produk berdasarkan grain transaksi yang benar.", en: "Product final_amount contribution at the correct transaction grain.", icon: Package },
    { title: "Revenue by Product Category", id: "Kategori ditampilkan jika tersedia pada sumber products.", en: "Category breakdown is shown only if available in products.", icon: BarChart3 },
    { title: "Revenue by Membership Tier", id: "Gunakan tier yang sesuai dengan waktu transaksi.", en: "Use the tier applicable at transaction time.", icon: Users },
    { title: "Revenue by Branch", id: "Revenue transaksi completed menurut branch.", en: "Completed transaction revenue by branch.", icon: CircleDollarSign, data: branches.data, categoryKey: "branch_name", series: [{ key: "total_revenue", name: "Revenue", color: "#16805D" }] },
    { title: "Revenue Distribution", id: "Distribusi nilai transaksi valid, bukan profit.", en: "Distribution of valid transaction values, not profit.", icon: Activity },
  ];
  return (
    <SalesPage
      language={language}
      title="Revenue Analysis"
      description={{
        id: "Analisis pola dan kontribusi revenue aktual; revenue tidak disamakan dengan profit.",
        en: "Analyze actual revenue patterns and contribution; revenue is not treated as profit.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={overview.loading || trend.loading || branches.loading || products.loading} error={overview.error || trend.error || branches.error || products.error} retry={() => { overview.retry(); trend.retry(); branches.retry(); products.retry(); }} language={language} />
      <ChartGrid panels={panels.map((panel) => panel.title === "Revenue Contribution by Product" ? ({
        ...panel,
        data: products.data,
        categoryKey: "product_name",
        series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#B7791F" }],
      }) : panel)} language={language} />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ["Top revenue product", Package, products.data?.[0]?.product_name || EMPTY_VALUE],
          ["Highest growth product", TrendingUp, EMPTY_VALUE],
          ["Top revenue branch", CircleDollarSign, branches.data?.[0]?.branch_name || EMPTY_VALUE],
          ["Revenue period change", Activity, EMPTY_VALUE],
        ].map(([title, Icon, value]) => (
          <article key={title} className="rounded-xl border border-[#E3E8EF] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#52677F]">{title}</h2>
              <Icon size={18} className="text-[#0868B2]" />
            </div>
            <p className="mt-5 font-semibold text-[#011D3F]">{value}</p>
            <p className="mt-2 text-xs text-[#8290A1]">
              {isID ? "Menunggu data transaksi aktual." : "Awaiting actual transaction data."}
            </p>
          </article>
        ))}
      </section>
    </SalesPage>
  );
}

export function SalesOpportunities({ language = "English" }) {
  const metrics = [
    unavailableMetric("CUSTOMER PURCHASE OPPORTUNITIES", Lightbulb, "Hanya prediksi yang berasal dari sumber opportunity terverifikasi.", "Only predictions from a verified opportunity source."),
    unavailableMetric("HIGH VALUE CUSTOMERS", Users, "CLV tinggi bukan bukti pembelian berikutnya.", "High CLV is not evidence of a future purchase."),
    unavailableMetric("POTENTIAL CROSS-SELL CUSTOMERS", ShoppingCart, "Peluang harus didukung eligibility dan histori pembelian.", "Opportunities must be supported by eligibility and purchase history."),
    unavailableMetric("POTENTIAL UPSELL CUSTOMERS", TrendingUp, "Peluang prediksi dipisahkan dari transaksi yang sudah terjadi.", "Predicted opportunities are separate from completed transactions."),
  ];
  return (
    <SalesPage
      language={language}
      title="Sales Opportunities"
      description={{
        id: "Identifikasi peluang transaksi dengan alasan yang dapat ditelusuri; peluang prediksi bukan pembelian aktual.",
        en: "Identify traceable purchase opportunities; predicted opportunities are not actual purchases.",
      }}
    >
      <FilterPanel language={language} filters={["Membership Tier", "Lifecycle Stage", "Product Eligibility", "Branch"]} />
      <MetricGrid metrics={metrics} language={language} />
      <EmptyTable
        language={language}
        title="Customer Purchase Opportunities"
        columns={["Customer ID", "Customer Name", "Membership Tier", "Customer CLV", "Historical Purchase Value", "Eligible Product", "Recommended Action", "Reason"]}
      />
      <p className="text-xs leading-5 text-[#8290A1]">
        {language === "Bahasa Indonesia"
          ? "Sumber yang diperlukan mencakup crm_customers, customer_product_eligibility, customer_action_input, customer_clv, dan transactions."
          : "Required sources include crm_customers, customer_product_eligibility, customer_action_input, customer_clv, and transactions."}
      </p>
    </SalesPage>
  );
}

export function SalesNextBestOffer({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <SalesPage
      language={language}
      title="Next Best Offer"
      description={{
        id: "Tinjau rekomendasi produk dari shared intelligence engine untuk mendukung keputusan penawaran Sales.",
        en: "Review product recommendations from the shared intelligence engine to support Sales offer decisions.",
      }}
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Cari pelanggan" : "Search customer"}
          </span>
          <input type="search" disabled placeholder={EMPTY_VALUE} className={INPUT_CLASS} />
        </label>
        {["Product", "Membership Tier", "Eligibility"].map((filter) => (
          <label key={filter}>
            <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{filter}</span>
            <select disabled value="" className={INPUT_CLASS}>
              <option value="">{EMPTY_VALUE}</option>
            </select>
          </label>
        ))}
      </section>
      <EmptyTable
        language={language}
        title="Next Best Offer Recommendations"
        columns={["Customer Name", "Recommended Product", "Recommendation Score", "Reason", "Product Eligibility", "Customer CLV", "Purchase History", "Recommended Action"]}
      />
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Shared intelligence engine belum tersedia pada frontend ini. Tidak ada score atau probability yang dibuat; eligibility dan business rules yang ada tidak diubah."
          : "The shared intelligence engine is unavailable in this frontend. No score or probability is fabricated; existing eligibility and business rules are unchanged."}
      </div>
    </SalesPage>
  );
}

export function ProductCrossSell({ language = "English" }) {
  const panels = [
    { title: "Frequently Purchased Together", id: "Pasangan produk yang muncul bersama dalam transaksi aktual.", en: "Product pairs appearing together in actual transactions.", icon: ShoppingCart },
    { title: "Product Affinity Matrix", id: "Matriks asosiasi produk berdasarkan transaksi yang terverifikasi.", en: "Product association matrix from verified transactions.", icon: Package },
    { title: "Cross-Sell Opportunities", id: "Peluang cross-sell dengan memperhatikan product eligibility.", en: "Cross-sell opportunities subject to product eligibility.", icon: Lightbulb },
    { title: "Product Combination Analysis", id: "Analisis kombinasi item tanpa menyatakan hubungan sebab-akibat.", en: "Item combination analysis without implying causality.", icon: BarChart3 },
    { title: "Product Purchase Frequency", id: "Frekuensi pembelian per produk dari transaction_items.", en: "Purchase frequency per product from transaction_items.", icon: Activity },
    { title: "Product Revenue Contribution", id: "Kontribusi revenue item dengan definisi nilai yang terverifikasi.", en: "Item revenue contribution using verified amount definitions.", icon: CircleDollarSign },
  ];
  return (
    <SalesPage
      language={language}
      title="Product Cross-Sell"
      description={{
        id: "Eksplorasi pola pembelian produk dari transaksi aktual untuk mendukung strategi cross-sell.",
        en: "Explore product purchase patterns from actual transactions to support cross-sell strategy.",
      }}
    >
      <FilterPanel language={language} filters={["Product", "Branch"]} />
      <ChartGrid panels={panels} language={language} />
      <div className="rounded-lg border border-[#E3E8EF] bg-white p-4 text-sm leading-6 text-[#52677F]">
        {language === "Bahasa Indonesia"
          ? "Support, confidence, dan lift hanya ditampilkan setelah dihitung dari transaksi aktual dan definisi basket yang tervalidasi. Asosiasi produk bukan hubungan sebab-akibat."
          : "Support, confidence, and lift will only be shown after calculation from actual transactions and a validated basket definition. Product association does not imply causation."}
      </div>
    </SalesPage>
  );
}

const formatNumber = (value, language) =>
  new Intl.NumberFormat(language === "Bahasa Indonesia" ? "id-ID" : "en-US", {
    maximumFractionDigits: 2,
  }).format(value);

const formatCurrency = (value, language) =>
  new Intl.NumberFormat(language === "Bahasa Indonesia" ? "id-ID" : "en-US", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export function SalesRevenueSimulator({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [inputs, setInputs] = useState({
    customerCount: "",
    product: "",
    conservativeRate: "",
    baseRate: "",
    bestRate: "",
    averageTransactionValue: "",
    periodDays: "",
  });
  const update = (key) => (event) =>
    setInputs((current) => ({ ...current, [key]: event.target.value }));
  const parsed = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(inputs).map(([key, value]) => [
          key,
          key === "product" ? value.trim() : value === "" ? null : Number(value),
        ]),
      ),
    [inputs],
  );
  const ratesValid =
    parsed.conservativeRate !== null &&
    parsed.baseRate !== null &&
    parsed.bestRate !== null &&
    parsed.conservativeRate >= 0 &&
    parsed.conservativeRate <= parsed.baseRate &&
    parsed.baseRate <= parsed.bestRate &&
    parsed.bestRate <= 100;
  const canCalculate =
    Number.isInteger(parsed.customerCount) &&
    parsed.customerCount >= 0 &&
    parsed.product.length > 0 &&
    ratesValid &&
    Number.isFinite(parsed.averageTransactionValue) &&
    parsed.averageTransactionValue >= 0 &&
    Number.isInteger(parsed.periodDays) &&
    parsed.periodDays > 0;
  const scenarios = canCalculate
    ? [
        { name: "Conservative Case", rate: parsed.conservativeRate },
        { name: "Base Case", rate: parsed.baseRate },
        { name: "Best Case", rate: parsed.bestRate },
      ].map((scenario) => ({
        ...scenario,
        transactions: parsed.customerCount * (scenario.rate / 100),
        revenue:
          parsed.customerCount *
          (scenario.rate / 100) *
          parsed.averageTransactionValue,
      }))
    : [];
  const inputFields = [
    {
      key: "customerCount",
      label: isID ? "Target Customer Count" : "Target Customer Count",
      type: "number",
      min: "0",
      step: "1",
    },
    {
      key: "product",
      label: isID ? "Selected Product" : "Selected Product",
      type: "text",
      placeholder: isID ? "Masukkan nama produk (asumsi)" : "Enter product name (assumption)",
    },
    {
      key: "baseRate",
      label: isID ? "Estimated Conversion Rate (%)" : "Estimated Conversion Rate (%)",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "conservativeRate",
      label: isID ? "Conservative Case Rate (%)" : "Conservative Case Rate (%)",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "bestRate",
      label: isID ? "Best Case Rate (%)" : "Best Case Rate (%)",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "averageTransactionValue",
      label: isID ? "Average Transaction Value (IDR)" : "Average Transaction Value (IDR)",
      type: "number",
      min: "0",
      step: "1",
    },
    {
      key: "periodDays",
      label: isID ? "Simulation Period (days)" : "Simulation Period (days)",
      type: "number",
      min: "1",
      step: "1",
    },
  ];
  return (
    <div className="space-y-6">
      <PageHeader
        language={language}
        title="Revenue Simulator"
        description={{
          id: "Bandingkan skenario revenue menggunakan asumsi yang Anda masukkan sendiri.",
          en: "Compare revenue scenarios using assumptions you provide.",
        }}
      />
      <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Hasil adalah simulasi dari input pengguna, bukan revenue aktual atau forecast perusahaan. Product catalogue dan data transaksi belum terhubung."
            : "Results are simulations from user inputs, not actual revenue or a company forecast. The product catalogue and transaction data are not connected."}
        </p>
      </div>
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#011D3F]">
          {isID ? "Asumsi simulasi" : "Simulation assumptions"}
        </h2>
        <p className="mt-1 text-xs leading-5 text-[#8290A1]">
          {isID
            ? "Isi setiap nilai. Rate skenario harus berurutan: Conservative ≤ Base ≤ Best."
            : "Complete each value. Scenario rates must be ordered: Conservative ≤ Base ≤ Best."}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {inputFields.map((field) => (
            <label key={field.key}>
              <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
                {field.label}
              </span>
              <input
                type={field.type}
                min={field.min}
                max={field.max}
                step={field.step}
                value={inputs[field.key]}
                onChange={update(field.key)}
                placeholder={field.placeholder || ""}
                className={INPUT_CLASS}
              />
            </label>
          ))}
        </div>
        {!ratesValid && (
          <p className="mt-4 text-sm text-[#B45309]">
            {isID
              ? "Periksa kembali rentang dan urutan conversion rate skenario."
              : "Check the range and ordering of the scenario conversion rates."}
          </p>
        )}
      </section>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          {
            label: isID ? "Estimated Transactions — Base Case" : "Estimated Transactions — Base Case",
            value: canCalculate
              ? formatNumber(scenarios[1].transactions, language)
              : EMPTY_VALUE,
            icon: Receipt,
          },
          {
            label: isID ? "Expected Revenue — Base Case" : "Expected Revenue — Base Case",
            value: canCalculate
              ? formatCurrency(scenarios[1].revenue, language)
              : EMPTY_VALUE,
            icon: CircleDollarSign,
          },
          {
            label: isID ? "Simulation Period" : "Simulation Period",
            value: canCalculate
              ? `${formatNumber(parsed.periodDays, language)} ${isID ? "hari" : "days"}`
              : EMPTY_VALUE,
            icon: Activity,
          },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</p>
              <Icon size={19} className="text-[#0868B2]" />
            </div>
            <p className="mt-5 break-words text-lg font-semibold text-[#011D3F]">{value}</p>
          </article>
        ))}
      </section>
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {scenarios.length ? scenarios.map((scenario) => (
          <article key={scenario.name} className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-[#011D3F]">{scenario.name}</h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              {isID ? "Rate asumsi pengguna" : "User-assumed rate"}: {formatNumber(scenario.rate, language)}%
            </p>
            <dl className="mt-5 space-y-3">
              <div className="flex justify-between gap-3 text-sm">
                <dt className="text-[#687A90]">{isID ? "Estimated Transactions" : "Estimated Transactions"}</dt>
                <dd className="font-semibold text-[#011D3F]">{formatNumber(scenario.transactions, language)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-[#E3E8EF] pt-3 text-sm">
                <dt className="text-[#687A90]">{isID ? "Expected Revenue" : "Expected Revenue"}</dt>
                <dd className="font-semibold text-[#011D3F]">{formatCurrency(scenario.revenue, language)}</dd>
              </div>
            </dl>
          </article>
        )) : (
          <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-[#DCE3EC] bg-white p-5 text-center text-sm text-[#8290A1] lg:col-span-3">
            {isID
              ? "Lengkapi asumsi untuk menghitung Conservative Case, Base Case, dan Best Case."
              : "Complete the assumptions to calculate Conservative Case, Base Case, and Best Case."}
          </div>
        )}
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Rumus: Target Customer Count × Conversion Rate × Average Transaction Value. Tidak ada biaya, margin, target perusahaan, atau nilai historis yang diasumsikan."
          : "Formula: Target Customer Count × Conversion Rate × Average Transaction Value. No costs, margins, company targets, or historical values are assumed."}
      </p>
    </div>
  );
}
