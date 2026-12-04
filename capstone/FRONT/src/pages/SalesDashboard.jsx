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
      {panels.map(({ title, id, en, icon: Icon = BarChart3, data, categoryKey, series, type, valueFormatter }) => (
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
  const overview = useApi("/api/sales/overview", params);
  const summary = useApi("/api/sales/summary", params);
  const trend = useApi("/api/sales/revenue-trend", params);
  const branches = useApi("/api/sales/branches", params);
  const products = useApi("/api/sales/products", params);
  const metrics = [
    { ...unavailableMetric("TOTAL REVENUE", CircleDollarSign, "Total final_amount pada transaksi completed.", "Sum of final_amount for completed transactions."), value: formatApiCurrency(overview.data?.total_revenue), loading: overview.loading },
    { ...unavailableMetric("REVENUE GROWTH", TrendingUp, "Perubahan revenue terhadap periode pembanding dengan durasi sama.", "Revenue change compared with an equal-length previous period."), value: summary.data?.revenue_growth_pct == null ? EMPTY_VALUE : `${Number(summary.data.revenue_growth_pct).toFixed(2)}%`, loading: summary.loading },
    { ...unavailableMetric("AVERAGE TRANSACTION VALUE", Receipt, "Revenue dibagi jumlah transaksi completed.", "Revenue divided by completed transaction count."), value: formatApiCurrency(overview.data?.average_transaction_value), loading: overview.loading },
  ];
  const panels = [
    { title: "Revenue Trend", id: "Perubahan revenue final_amount transaksi completed dari waktu ke waktu.", en: "Completed transaction final_amount revenue over time.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "total_revenue", name: "Revenue", color: "#0868B2" }], type: "line" },
    { title: "Revenue Contribution by Product", id: "Kontribusi subtotal item product pada transaksi completed.", en: "Product item-subtotal contribution in completed transactions.", icon: Package },
    { title: "Revenue by Product Category", id: "Belum tersedia sebagai agregasi kategori pada ringkasan revenue ini.", en: "Not available as a category aggregate in this revenue summary.", icon: BarChart3 },
    { title: "Revenue by Membership Tier", id: "Tidak dihitung tanpa snapshot tier pada tanggal transaksi.", en: "Not calculated without membership snapshots at transaction date.", icon: Users },
    { title: "Revenue by Branch", id: "Revenue transaksi completed menurut branch.", en: "Completed transaction revenue by branch.", icon: CircleDollarSign, data: branches.data, categoryKey: "branch_name", series: [{ key: "total_revenue", name: "Revenue", color: "#16805D" }] },
    { title: "Revenue Distribution", id: "Distribusi nilai transaksi valid, bukan profit.", en: "Distribution of valid transaction values, not profit.", icon: Activity, data: summary.data?.revenue_distribution, categoryKey: "transaction_band", series: [{ key: "total_revenue", name: "Revenue", color: "#7C5CBF" }] },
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
      <ApiState loading={overview.loading || summary.loading || trend.loading || branches.loading || products.loading} error={overview.error || summary.error || trend.error || branches.error || products.error} retry={() => { overview.retry(); summary.retry(); trend.retry(); branches.retry(); products.retry(); }} language={language} />
      <ChartGrid panels={panels.map((panel) => panel.title === "Revenue Contribution by Product" ? ({
        ...panel,
        data: products.data,
        categoryKey: "product_name",
        series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#B7791F" }],
      }) : panel)} language={language} />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ["Top revenue product", Package, summary.data?.top_revenue_product?.product_name || products.data?.[0]?.product_name || EMPTY_VALUE, summary.data?.top_revenue_product ? formatApiCurrency(summary.data.top_revenue_product.product_item_revenue) : null],
          ["Highest growth product", TrendingUp, summary.data?.highest_growth_product?.product_name || EMPTY_VALUE, summary.data?.highest_growth_product?.revenue_growth_pct == null ? null : `${Number(summary.data.highest_growth_product.revenue_growth_pct).toFixed(2)}%`],
          ["Top revenue branch", CircleDollarSign, summary.data?.top_revenue_branch?.branch_name || branches.data?.[0]?.branch_name || EMPTY_VALUE, summary.data?.top_revenue_branch ? formatApiCurrency(summary.data.top_revenue_branch.total_revenue) : null],
          ["Revenue period change", Activity, summary.data?.revenue_period_change?.growth_pct == null ? EMPTY_VALUE : `${Number(summary.data.revenue_period_change.growth_pct).toFixed(2)}%`, summary.data?.revenue_period_change ? formatApiCurrency(summary.data.revenue_period_change.change) : null],
        ].map(([title, Icon, value, detail]) => (
          <article key={title} className="rounded-xl border border-[#E3E8EF] bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#52677F]">{title}</h2>
              <Icon size={18} className="text-[#0868B2]" />
            </div>
            <p className="mt-5 font-semibold text-[#011D3F]">{value}</p>
            <p className="mt-2 text-xs text-[#8290A1]">
              {detail || (isID ? "Menunggu data transaksi aktual." : "Awaiting actual transaction data.")}
            </p>
          </article>
        ))}
      </section>
    </SalesPage>
  );
}

export function SalesOpportunities({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [membershipTier, setMembershipTier] = useState("");
  const [branchId, setBranchId] = useState("");
  const customers = useApi("/api/crm/customers", {
    membership_tier: membershipTier,
    branch_id: branchId,
    sort_by: "historical_spending",
    sort_order: "desc",
    limit: 20,
    offset: 0,
  });
  const opportunityData = useApi("/api/sales/opportunities", {
    membership_tier: membershipTier,
    branch_id: branchId,
    limit: 20,
    offset: 0,
  });
  const customerItems = customers.data?.items || [];
  const highClvCustomers = customerItems.filter(
    (customer) => customer.stored_clv != null,
  );
  const metrics = [
    { ...unavailableMetric("CUSTOMER PURCHASE OPPORTUNITIES", Lightbulb, "Pelanggan dengan histori pembelian completed; ini bukan prediksi pembelian berikutnya.", "Customers with completed purchase history; this is not a prediction of their next purchase."), value: formatCount(customers.data?.total), loading: customers.loading },
    { ...unavailableMetric("HIGH VALUE CUSTOMERS", Users, "Jumlah profil pada halaman ini dengan CLV tersimpan; tidak menggunakan threshold segmentasi bisnis.", "Profiles on this page with stored CLV; no business segmentation threshold is inferred."), value: formatCount(highClvCustomers.length), loading: customers.loading },
    { ...unavailableMetric("POTENTIAL CROSS-SELL CUSTOMERS", ShoppingCart, "Pelanggan membeli produk A tetapi belum membeli produk B yang sering dibeli bersama pada transaksi completed.", "Customers who bought product A but not product B, which is frequently co-purchased in completed transactions."), value: formatCount(opportunityData.data?.cross_sell?.total), loading: opportunityData.loading },
    { ...unavailableMetric("POTENTIAL UPSELL CUSTOMERS", TrendingUp, "Pelanggan membeli produk dan belum membeli produk lebih mahal yang pernah terjual dalam kategori sama.", "Customers who bought a product and have not bought a higher-priced product sold in the same category."), value: formatCount(opportunityData.data?.upsell?.total), loading: opportunityData.loading },
  ];
  const filterOptions = customers.data?.filter_options;
  return (
    <SalesPage
      language={language}
      title="Sales Opportunities"
      description={{
        id: "Kandidat cross-sell berasal dari pola produk yang benar-benar dibeli bersama; kandidat upsell dari produk lebih mahal yang pernah terjual di kategori yang sama. Ini sinyal untuk ditinjau, bukan eligibility atau prediksi tervalidasi.",
        en: "Cross-sell candidates use products actually bought together; upsell candidates use higher-priced products with observed sales in the same category. These are review signals, not validated eligibility or predictions.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Membership Tier" : "Membership Tier"}
          </span>
          <select value={membershipTier} onChange={(event) => setMembershipTier(event.target.value)} className={INPUT_CLASS}>
            <option value="">Semua tier</option>
            {(filterOptions?.membership_tiers || []).map((tier) => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Branch" : "Branch"}
          </span>
          <select value={branchId} onChange={(event) => setBranchId(event.target.value)} className={INPUT_CLASS}>
            <option value="">Semua branch</option>
            {(filterOptions?.branches || []).map((branch) => (
              <option key={branch.branch_id} value={branch.branch_id}>{branch.branch_name}</option>
            ))}
          </select>
        </label>
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState
        loading={customers.loading || opportunityData.loading}
        error={customers.error || opportunityData.error}
        retry={() => { customers.retry(); opportunityData.retry(); }}
        language={language}
      />
      {[
        {
          title: "Potential Cross-Sell Customers",
          items: opportunityData.data?.cross_sell?.items || [],
          columns: ["Customer ID", "Customer Name", "Membership Tier", "CLV", "Historical Purchase Value", "Based on purchased", "Candidate product", "Co-purchase evidence"],
          evidence: (row) => `${formatCount(row.co_purchase_transactions)} transactions; ${(Number(row.confidence || 0) * 100).toFixed(2)}% of source-product transactions`,
        },
        {
          title: "Potential Upsell Customers",
          items: opportunityData.data?.upsell?.items || [],
          columns: ["Customer ID", "Customer Name", "Membership Tier", "CLV", "Historical Purchase Value", "Based on purchased", "Higher-priced product", "Observed evidence"],
          evidence: (row) => `${formatCount(row.target_completed_transactions)} completed transactions; ${formatApiCurrency(row.purchased_product_price)} → ${formatApiCurrency(row.recommended_product_price)}`,
        },
      ].map(({ title, items, columns, evidence }) => (
        <section key={title} className="overflow-x-auto rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-[#011D3F]">{title}</h2>
            <span className="text-xs text-[#8290A1]">
              {formatCount(items.length ? items[0].total_count : 0)} {isID ? "kandidat" : "candidates"}
            </span>
          </div>
          {items.length ? (
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3E8EF] text-xs text-[#52677F]">
                  {columns.map((column) => <th key={column} className="py-3 pr-4">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                {items.map((row) => (
                  <tr key={row.customer_id} className="border-b border-[#EEF2F6] last:border-0">
                    <td className="py-3 pr-4">{row.customer_id}</td>
                    <td className="py-3 pr-4 font-medium text-[#011D3F]">{row.customer_name}</td>
                    <td className="py-3 pr-4">{row.membership_tier || EMPTY_VALUE}</td>
                    <td className="py-3 pr-4">{row.stored_clv == null ? EMPTY_VALUE : formatApiCurrency(row.stored_clv)}</td>
                    <td className="py-3 pr-4">{formatApiCurrency(row.historical_spending)}</td>
                    <td className="py-3 pr-4">{row.based_on_product}</td>
                    <td className="py-3 pr-4 font-medium">{row.recommended_product}</td>
                    <td className="py-3 pr-4 text-xs text-[#52677F]">{evidence(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-6 text-center text-sm text-[#8290A1]">
              {opportunityData.loading ? (isID ? "Memuat kandidat dari transaksi..." : "Loading transaction-based candidates...") : (isID ? "Tidak ada kandidat untuk filter ini." : "No candidates match these filters.")}
            </p>
          )}
        </section>
      ))}
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Peluang dihitung dari transaksi completed aktual dan dapat dipakai sebagai daftar untuk review manual. Ini bukan keputusan eligibility, dan tidak menjamin pembelian."
          : "Opportunities are computed from actual completed transactions and can be used for manual review. They are not eligibility decisions and do not guarantee a purchase."}
      </p>
    </SalesPage>
  );
}

export function SalesNextBestOffer({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [searchInput, setSearchInput] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [membershipTier, setMembershipTier] = useState("");
  const [productFilter, setProductFilter] = useState("");
  const [lookupOffset, setLookupOffset] = useState(0);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const customers = useApi("/api/crm/customers", {
    search: customerSearch,
    membership_tier: membershipTier,
    sort_by: "historical_spending",
    sort_order: "desc",
    limit: 10,
    offset: lookupOffset,
  });
  const activeCustomer =
    selectedCustomer ||
    (!customerSearch ? customers.data?.items?.[0] || null : null);
  const nextBestOffer = useApi("/api/sales/next-best-offer", {
    customer_id: activeCustomer?.customer_id || "",
  });
  const recommendations = nextBestOffer.data?.recommendations || [];
  const visibleRecommendations = recommendations.filter(
    (recommendation) =>
      !productFilter || recommendation.recommended_product === productFilter,
  );
  const recommendationProducts = [...new Set(
    recommendations.map((recommendation) => recommendation.recommended_product),
  )];
  const submitSearch = (event) => {
    event.preventDefault();
    setLookupOffset(0);
    setSelectedCustomer(null);
    setCustomerSearch(searchInput.trim());
  };
  const describeReason = (recommendation) => {
    const reason = recommendation.reason;
    if (recommendation.recommendation_type === "Cross-sell") {
      return isID
        ? `${reason.based_on_product} dibeli bersama ${recommendation.recommended_product} pada ${formatCount(reason.co_purchase_transactions)} transaksi. Confidence observasi: ${(Number(reason.observed_confidence || 0) * 100).toFixed(2)}%.`
        : `${reason.based_on_product} co-occurred with ${recommendation.recommended_product} in ${formatCount(reason.co_purchase_transactions)} transactions. Observed confidence: ${(Number(reason.observed_confidence || 0) * 100).toFixed(2)}%.`;
    }
    return isID
      ? `${reason.based_on_product} memiliki kategori sama; produk tujuan berharga lebih tinggi dan tercatat pada ${formatCount(reason.target_completed_transactions)} transaksi completed.`
      : `${reason.based_on_product} is in the same category; the higher-priced target appears in ${formatCount(reason.target_completed_transactions)} completed transactions.`;
  };
  return (
    <SalesPage
      language={language}
      title="Next Best Offer"
      description={{
        id: "Tinjau kandidat penawaran dari pola pembelian completed dan histori pelanggan yang dapat ditelusuri.",
        en: "Review offer candidates derived from traceable customer histories and completed purchase patterns.",
      }}
      apiConnected
    >
      <form onSubmit={submitSearch} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="sm:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
            {isID ? "Cari pelanggan" : "Search customer"}
          </span>
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder={isID ? "Nama atau ID pelanggan" : "Customer name or ID"}
            className={INPUT_CLASS}
          />
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">Membership Tier</span>
          <select value={membershipTier} onChange={(event) => { setMembershipTier(event.target.value); setLookupOffset(0); }} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua tier" : "All tiers"}</option>
            {(customers.data?.filter_options?.membership_tiers || []).map((tier) => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-md bg-[#0868B2] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#075795]">
          {isID ? "Cari" : "Search"}
        </button>
      </form>
      <label className="block max-w-sm">
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">Product</span>
        <select value={productFilter} onChange={(event) => setProductFilter(event.target.value)} className={INPUT_CLASS} disabled={!recommendationProducts.length}>
          <option value="">{recommendationProducts.length ? (isID ? "Semua produk" : "All products") : (isID ? "Belum tersedia" : "Not available")}</option>
          {recommendationProducts.map((product) => <option key={product} value={product}>{product}</option>)}
        </select>
      </label>
      <div className="max-w-sm rounded-md border border-[#DCE3EC] bg-[#F7F9FC] px-3 py-2.5 text-sm text-[#52677F]">
        <span className="text-xs font-semibold text-[#5A6B80]">Eligibility</span>
        <p className="mt-1">{isID ? "Aturan eligibility tervalidasi belum tersedia." : "Validated eligibility rules are not available."}</p>
      </div>
      <ApiState loading={customers.loading} error={customers.error} retry={customers.retry} language={language} />
      {customerSearch && customers.data && (
        <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold text-[#011D3F]">
            {isID ? "Pilih pelanggan" : "Select a customer"}
          </h2>
          {customers.data.items.length ? (
            <div className="divide-y divide-[#EEF2F6]">
              {customers.data.items.map((customer) => (
                <button
                  type="button"
                  key={customer.customer_id}
                  onClick={() => { setSelectedCustomer(customer); setProductFilter(""); }}
                  className={`flex w-full flex-wrap items-center justify-between gap-2 py-3 text-left text-sm ${selectedCustomer?.customer_id === customer.customer_id ? "font-semibold text-[#0868B2]" : "text-[#172033]"}`}
                >
                  <span>{customer.customer_name} <span className="text-xs text-[#8290A1]">({customer.customer_id})</span></span>
                  <span className="text-xs text-[#52677F]">{customer.membership_tier || EMPTY_VALUE} · {formatApiCurrency(customer.historical_spending)}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-4 text-sm text-[#8290A1]">{isID ? "Pelanggan tidak ditemukan." : "No customers found."}</p>
          )}
          <div className="mt-4 flex items-center justify-between text-xs text-[#8290A1]">
            <span>{formatCount(customers.data.total)} {isID ? "pelanggan ditemukan" : "customers found"}</span>
            <div className="flex gap-2">
              <button type="button" disabled={lookupOffset === 0} onClick={() => setLookupOffset(Math.max(0, lookupOffset - 10))} className="rounded-md border border-[#DCE3EC] px-3 py-2 disabled:opacity-50">{isID ? "Sebelumnya" : "Previous"}</button>
              <button type="button" disabled={lookupOffset + 10 >= customers.data.total} onClick={() => setLookupOffset(lookupOffset + 10)} className="rounded-md border border-[#DCE3EC] px-3 py-2 disabled:opacity-50">{isID ? "Berikutnya" : "Next"}</button>
            </div>
          </div>
        </section>
      )}
      <ApiState
        loading={nextBestOffer.loading}
        error={nextBestOffer.error}
        retry={nextBestOffer.retry}
        language={language}
      />
      {activeCustomer && nextBestOffer.data && (
        <section className="overflow-x-auto rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="font-semibold text-[#011D3F]">
              {isID ? "Rekomendasi Next Best Offer" : "Next Best Offer Recommendations"}
            </h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              {nextBestOffer.data.customer?.customer_name} · {nextBestOffer.data.customer?.membership_tier || EMPTY_VALUE} · CLV: {nextBestOffer.data.customer?.stored_clv == null ? EMPTY_VALUE : formatApiCurrency(nextBestOffer.data.customer.stored_clv)}
              {!selectedCustomer && !customerSearch && (
                <span> · {isID ? "Contoh otomatis: pelanggan dengan histori belanja tertinggi; cari untuk mengganti." : "Auto-selected highest historical spender; search to change."}</span>
              )}
            </p>
            <p className="mt-1 text-xs text-[#8290A1]">
              {isID ? "Histori produk:" : "Product history:"} {nextBestOffer.data.purchase_history.map((item) => `${item.product_name} (${formatCount(item.units_purchased)})`).join(", ") || EMPTY_VALUE}
            </p>
          </div>
          {visibleRecommendations.length ? (
            <table className="w-full min-w-[1400px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3E8EF] text-xs text-[#52677F]">
                  {["Product Eligibility", "Recommendation Score", "Customer Name", "Recommended Product", "Reason", "Customer CLV", "Purchase History", "Action Suggestion", "Voucher Suggestion"].map((heading) => <th key={heading} className="py-3 pr-4">{heading}</th>)}
                </tr>
              </thead>
              <tbody>
                {visibleRecommendations.map((recommendation) => (
                  <tr key={`${recommendation.recommendation_type}-${recommendation.recommended_product}`} className="border-b border-[#EEF2F6] last:border-0">
                    <td className="py-3 pr-4" aria-label="Eligibility unavailable" title="No validated product eligibility rules">—</td>
                    <td className="py-3 pr-4" aria-label="Score unavailable" title="No validated recommendation score is available">—</td>
                    <td className="py-3 pr-4">{nextBestOffer.data.customer.customer_name}</td>
                    <td className="py-3 pr-4 font-medium">{recommendation.recommended_product}<span className="ml-1 text-xs text-[#8290A1]">({recommendation.recommendation_type})</span></td>
                    <td className="py-3 pr-4 text-xs text-[#52677F]">{describeReason(recommendation)}</td>
                    <td className="py-3 pr-4">{nextBestOffer.data.customer.stored_clv == null ? EMPTY_VALUE : formatApiCurrency(nextBestOffer.data.customer.stored_clv)}</td>
                    <td className="py-3 pr-4 text-xs">{recommendation.reason.based_on_product || EMPTY_VALUE}</td>
                    <td className="py-3 pr-4 text-xs">{isID ? `Sarankan menawarkan ${recommendation.recommended_product}; tinjau manual.` : recommendation.recommended_action}</td>
                    <td className="py-3 pr-4 text-xs">{isID ? "— Promo aktif atau eligibility voucher tervalidasi belum tersedia." : "— No verified active promotion or voucher eligibility is available."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="py-6 text-center text-sm text-[#8290A1]">{isID ? "Tidak ditemukan kandidat produk dari histori dan pola pembelian." : "No product candidates were found from purchase history and observed patterns."}</p>
          )}
        </section>
      )}
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Action hanya berupa saran penawaran produk untuk ditinjau Sales; sistem tidak membuat draft atau mengirim pesan. Voucher belum dapat disarankan karena campaign_history hanya mencatat paparan kampanye historis, bukan katalog promo aktif atau aturan eligibility voucher."
          : "Actions are product-offer suggestions for Sales to review; the system does not create drafts or send messages. Vouchers cannot be suggested because campaign_history records historical campaign exposures, not an active promotion catalog or voucher eligibility rules."}
      </div>
    </SalesPage>
  );
}

function EvidenceTable({ title, description, headers, rows, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="overflow-x-auto rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="font-semibold text-[#011D3F]">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-[#8290A1]">{description}</p>
      </div>
      {rows.length ? (
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E3E8EF] text-xs text-[#52677F]">
              {headers.map((header) => <th key={header} className="py-3 pr-4">{header}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-[#EEF2F6] last:border-0">
                {row.map((cell, cellIndex) => <td key={`${rowIndex}-${cellIndex}`} className="py-3 pr-4">{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="py-5 text-center text-sm text-[#8290A1]">
          {isID ? "Tidak ada data untuk filter ini." : "No data matches these filters."}
        </p>
      )}
    </section>
  );
}

export function ProductCrossSell({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [productId, setProductId] = useState("");
  const [branchId, setBranchId] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const affinity = useApi("/api/sales/product-affinity", {
    ...params,
    branch_id: branchId,
    product_id: productId,
    limit: 500,
    offset: 0,
  });
  const products = useApi("/api/sales/products", params);
  const branchPerformance = useApi("/api/sales/product-branches", params);
  const affinityRows = affinity.data?.items || [];
  const productRows = products.data || [];
  const branchRows = branchPerformance.data || [];
  const branches = useMemo(
    () => [...new Map(branchRows.map((row) => [row.branch_id, row.branch_name])).entries()]
      .map(([id, name]) => ({ id, name })),
    [branchRows],
  );
  const selectedProductPairs = affinityRows.filter(
    (row) => !productId || row.product_id_a === productId || row.product_id_b === productId,
  );
  const selectedProductSales = productRows.filter(
    (row) => !productId || row.product_id === productId,
  );
  const branchSales = branchId
    ? branchRows.filter((row) => row.branch_id === branchId)
    : [];
  const frequencyRows = (branchId ? branchSales : productRows)
    .filter((row) => !productId || row.product_id === productId)
    .slice()
    .sort((a, b) => b.purchasing_transactions - a.purchasing_transactions)
    .slice(0, 10);
  const revenueRows = (branchId ? branchSales : selectedProductSales)
    .filter((row) => !productId || row.product_id === productId)
    .slice()
    .sort((a, b) => b.product_item_revenue - a.product_item_revenue)
    .slice(0, 10);
  const topPairs = selectedProductPairs.slice(0, 10);
  const pairLabel = (row) => `${row.product_name_a} + ${row.product_name_b}`;
  const number = (value) => formatNumber(Number(value || 0), language);
  const percent = (value) => `${(Number(value || 0) * 100).toFixed(2)}%`;
  const panels = [
    {
      title: "Frequently Purchased Together",
      id: "Pasangan produk teratas yang muncul bersama dalam transaksi completed.",
      en: "Top product pairs appearing together in completed transactions.",
      icon: ShoppingCart,
      data: topPairs.map((row) => ({ ...row, pair_label: pairLabel(row) })),
      categoryKey: "pair_label",
      series: [{ key: "co_purchase_transactions", name: "Co-purchase transactions", color: "#0868B2" }],
    },
    {
      title: "Product Purchase Frequency",
      id: "Frekuensi transaksi dan unit product yang terjual.",
      en: "Purchasing transaction frequency and product units sold.",
      icon: Activity,
      data: frequencyRows,
      categoryKey: "product_name",
      series: [
        { key: "purchasing_transactions", name: "Purchasing transactions", color: "#16805D" },
        { key: "units_sold", name: "Units sold", color: "#7C5CBF" },
      ],
    },
    {
      title: "Product Revenue Contribution",
      id: "Revenue menggunakan subtotal item product; bukan profit atau final_amount transaksi.",
      en: "Revenue uses product item subtotals; it is not profit or transaction final_amount.",
      icon: CircleDollarSign,
      data: revenueRows,
      categoryKey: "product_name",
      series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#B7791F" }],
      valueFormatter: (value) => formatApiCurrency(value),
    },
  ];
  const affinityMatrixRows = topPairs.map((row) => [
    row.product_name_a,
    row.product_name_b,
    number(row.co_purchase_transactions),
    percent(row.support),
    percent(row.confidence_a_to_b),
    percent(row.confidence_b_to_a),
    number(row.lift),
  ]);
  const crossSellRows = topPairs.map((row) => [
    row.product_name_a,
    row.product_name_b,
    number(row.co_purchase_transactions),
    percent(row.confidence_a_to_b),
    isID ? "Belum tersedia" : "Unavailable",
  ]);
  const combinationRows = topPairs.map((row) => [
    row.product_name_a,
    row.product_name_b,
    number(row.co_purchase_customers),
    number(row.co_purchase_transactions),
    percent(row.support),
  ]);
  return (
    <SalesPage
      language={language}
      title="Product Cross-Sell"
      description={{
        id: "Eksplorasi pola pembelian produk dari transaksi aktual untuk mendukung strategi cross-sell.",
        en: "Explore product purchase patterns from actual transactions to support cross-sell strategy.",
      }}
      apiConnected
      sources={["transactions", "transaction_items", "products", "branches"]}
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-4">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">Product</span>
          <select value={productId} onChange={(event) => setProductId(event.target.value)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua produk" : "All products"}</option>
            {productRows.map((product) => <option key={product.product_id} value={product.product_id}>{product.product_name}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">Branch</span>
          <select value={branchId} onChange={(event) => setBranchId(event.target.value)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua cabang" : "All branches"}</option>
            {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </select>
        </label>
      </section>
      <ApiState
        loading={affinity.loading || products.loading || branchPerformance.loading}
        error={affinity.error || products.error || branchPerformance.error}
        retry={() => { affinity.retry(); products.retry(); branchPerformance.retry(); }}
        language={language}
      />
      <ChartGrid panels={panels} language={language} />
      <EvidenceTable
        title="Product Affinity Matrix"
        description={isID ? "Support, confidence, dan lift dihitung dari transaksi completed; asosiasi bukan sebab-akibat." : "Support, confidence, and lift are calculated from completed transactions; association is not causation."}
        headers={["Product A", "Product B", "Co-purchase Transactions", "Support", "Confidence A → B", "Confidence B → A", "Lift"]}
        rows={affinityMatrixRows}
        language={language}
      />
      <EvidenceTable
        title="Cross-Sell Opportunities"
        description={isID ? "Pasangan ditampilkan sebagai kandidat eksplorasi berdasarkan pembelian bersama, bukan keputusan eligibility." : "Pairs are exploratory candidates based on co-purchases, not eligibility decisions."}
        headers={["Purchased Product", "Associated Product", "Co-purchase Transactions", "Confidence", "Product Eligibility"]}
        rows={crossSellRows}
        language={language}
      />
      <EvidenceTable
        title="Product Combination Analysis"
        description={isID ? "Ringkasan pelanggan dan transaksi yang memiliki pasangan item pada basket yang sama." : "Summary of customers and transactions containing each item pair in the same basket."}
        headers={["Product A", "Product B", "Co-purchase Customers", "Co-purchase Transactions", "Support"]}
        rows={combinationRows}
        language={language}
      />
      <div className="rounded-lg border border-[#C7D8E8] bg-white p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Sumber data: transaksi berstatus Completed dan transaction_items bertipe PRODUCT. Revenue produk memakai subtotal item; support, confidence, dan lift adalah asosiasi observasional, bukan hubungan sebab-akibat atau eligibility."
          : "Sources: Completed transactions and PRODUCT transaction_items. Product revenue uses item subtotals; support, confidence, and lift are observational associations, not causal relationships or eligibility."}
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
  const catalog = useApi("/api/sales/products");
  const products = Array.isArray(catalog.data) ? catalog.data : [];
  const activeProducts = products.filter((product) => product.is_active);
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
  const fillExample = () => {
    setInputs({
      customerCount: "1000",
      product: activeProducts[0]?.product_id || "",
      conservativeRate: "5",
      baseRate: "10",
      bestRate: "15",
      averageTransactionValue: "500000",
      periodDays: "30",
    });
  };
  const clearInputs = () =>
    setInputs({
      customerCount: "",
      product: "",
      conservativeRate: "",
      baseRate: "",
      bestRate: "",
      averageTransactionValue: "",
      periodDays: "",
    });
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
  const ratesComplete =
    parsed.conservativeRate !== null &&
    parsed.baseRate !== null &&
    parsed.bestRate !== null;
  const ratesValid =
    ratesComplete &&
    parsed.conservativeRate >= 0 &&
    parsed.conservativeRate <= parsed.baseRate &&
    parsed.baseRate <= parsed.bestRate &&
    parsed.bestRate <= 100;
  const selectedProduct = products.some(
    (product) => product.is_active && product.product_id === parsed.product,
  );
  const canCalculate =
    Number.isInteger(parsed.customerCount) &&
    parsed.customerCount >= 0 &&
    selectedProduct &&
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
      label: isID ? "Jumlah target pelanggan" : "Target customer count",
      hint: isID
        ? "Jumlah orang yang Anda rencanakan untuk ditawari; contoh: 1.000."
        : "Number of people you plan to target; example: 1,000.",
      type: "number",
      min: "0",
      step: "1",
    },
    {
      key: "product",
      label: isID ? "Produk yang ditawarkan" : "Selected product",
      hint: isID
        ? "Pilih produk aktif dari katalog."
        : "Choose an active product from the catalogue.",
      type: "select",
    },
    {
      key: "conservativeRate",
      label: isID ? "Rate skenario konservatif (%)" : "Conservative case rate (%)",
      hint: isID
        ? "Perkiraan rendah; contoh: 5%. Harus paling kecil."
        : "Lower estimate; example: 5%. Must be the lowest rate.",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "baseRate",
      label: isID ? "Rate skenario Base (%)" : "Base case rate (%)",
      hint: isID
        ? "Perkiraan utama Anda; contoh: 10%."
        : "Your main estimate; example: 10%.",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "bestRate",
      label: isID ? "Rate skenario terbaik (%)" : "Best case rate (%)",
      hint: isID
        ? "Perkiraan tinggi; contoh: 15%. Harus paling besar."
        : "Higher estimate; example: 15%. Must be the highest rate.",
      type: "number",
      min: "0",
      max: "100",
      step: "0.1",
    },
    {
      key: "averageTransactionValue",
      label: isID ? "Perkiraan nilai satu transaksi (IDR)" : "Assumed value per transaction (IDR)",
      hint: isID
        ? "Nilai asumsi untuk satu transaksi; contoh: 500.000."
        : "Your assumed amount for one transaction; example: 500,000.",
      type: "number",
      min: "0",
      step: "1",
    },
    {
      key: "periodDays",
      label: isID ? "Lama periode simulasi (hari)" : "Simulation period (days)",
      hint: isID
        ? "Contoh: 30 hari. Hanya keterangan, tidak mengalikan hasil revenue."
        : "Example: 30 days. Informational only; it does not multiply revenue.",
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
            ? "Hasil adalah simulasi dari asumsi yang Anda masukkan, bukan revenue aktual atau forecast perusahaan. Produk dipilih dari katalog; nilai transaksi dan conversion rate tetap asumsi Anda."
            : "Results are simulations from assumptions you enter, not actual revenue or a company forecast. Products come from the catalogue; transaction value and conversion rates remain your assumptions."}
        </p>
      </div>
      <ApiState
        loading={catalog.loading}
        error={catalog.error}
        empty={!catalog.loading && !catalog.error && activeProducts.length === 0}
        retry={catalog.retry}
        language={language}
      />
      <section className="rounded-xl border border-[#C7D8E8] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-[#011D3F]">
              {isID ? "Cara menggunakan simulator" : "How to use the simulator"}
            </h2>
            <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-6 text-[#52677F]">
              <li>
                {isID
                  ? "Masukkan jumlah pelanggan yang ingin Anda tawari."
                  : "Enter how many customers you plan to target."}
              </li>
              <li>
                {isID
                  ? "Pilih produk dari katalog, lalu tentukan conversion rate Conservative, Base (perkiraan utama), dan Best."
                  : "Choose a catalogue product, then enter Conservative, Base (your main estimate), and Best conversion rates."}
              </li>
              <li>
                {isID
                  ? "Masukkan perkiraan nilai satu transaksi dan lama periode simulasi."
                  : "Enter an assumed value per transaction and the simulation period."}
              </li>
              <li>
                {isID
                  ? "Hasil langsung muncul. Rate harus berurutan: Conservative ≤ Base ≤ Best."
                  : "Results appear automatically. Rates must be ordered: Conservative ≤ Base ≤ Best."}
              </li>
            </ol>
            <p className="mt-3 text-xs leading-5 text-[#8290A1]">
              {isID
                ? "Contoh asumsi: 1.000 pelanggan, rate 5% / 10% / 15%, nilai transaksi Rp500.000. Periode hanya keterangan waktu dan tidak mengubah rumus."
                : "Example assumptions: 1,000 customers, rates 5% / 10% / 15%, and transaction value Rp500,000. The period is informational and does not change the formula."}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={fillExample}
              disabled={catalog.loading || Boolean(catalog.error) || activeProducts.length === 0}
              className="rounded-md bg-[#0868B2] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isID ? "Coba contoh" : "Try example"}
            </button>
            <button
              type="button"
              onClick={clearInputs}
              className="rounded-md border border-[#DCE3EC] bg-white px-4 py-2.5 text-sm font-semibold text-[#173D68]"
            >
              {isID ? "Kosongkan" : "Clear"}
            </button>
          </div>
        </div>
      </section>
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#011D3F]">
          {isID ? "Asumsi simulasi" : "Simulation assumptions"}
        </h2>
        <p className="mt-1 text-xs leading-5 text-[#8290A1]">
          {isID
            ? "Lengkapi semua kolom. Rate Base adalah perkiraan utama Anda."
            : "Complete every field. The Base rate is your main estimate."}
        </p>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {inputFields.map((field) => (
            <label key={field.key}>
              <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
                {field.label}
              </span>
              {field.type === "select" ? (
                <select
                  value={inputs[field.key]}
                  onChange={update(field.key)}
                  className={INPUT_CLASS}
                  disabled={
                    catalog.loading ||
                    Boolean(catalog.error) ||
                    activeProducts.length === 0
                  }
                >
                  <option value="">
                    {isID ? "Pilih produk dari katalog" : "Select a catalogue product"}
                  </option>
                  {activeProducts.map((product) => (
                    <option key={product.product_id} value={product.product_id}>
                      {product.product_name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={inputs[field.key]}
                  onChange={update(field.key)}
                  className={INPUT_CLASS}
                />
              )}
              {field.hint && (
                <span className="mt-1 block text-xs leading-5 text-[#8290A1]">
                  {field.hint}
                </span>
              )}
            </label>
          ))}
        </div>
        {ratesComplete && !ratesValid && (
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
            label: isID ? "Estimasi Transaksi — Skenario Base" : "Estimated Transactions — Base Case",
            value: canCalculate
              ? formatNumber(scenarios[1].transactions, language)
              : "—",
            icon: Receipt,
          },
          {
            label: isID ? "Estimasi Revenue — Skenario Base" : "Expected Revenue — Base Case",
            value: canCalculate
              ? formatCurrency(scenarios[1].revenue, language)
              : "—",
            icon: CircleDollarSign,
          },
          {
            label: isID ? "Periode Simulasi" : "Simulation Period",
            value: canCalculate
              ? `${formatNumber(parsed.periodDays, language)} ${isID ? "hari" : "days"}`
              : "—",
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
            <h2 className="font-semibold text-[#011D3F]">
              {isID
                ? scenario.name === "Conservative Case"
                  ? "Skenario Konservatif"
                  : scenario.name === "Base Case"
                    ? "Skenario Base"
                    : "Skenario Terbaik"
                : scenario.name}
            </h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              {isID ? "Rate asumsi Anda" : "Your assumed rate"}: {formatNumber(scenario.rate, language)}%
            </p>
            <dl className="mt-5 space-y-3">
              <div className="flex justify-between gap-3 text-sm">
                <dt className="text-[#687A90]">{isID ? "Estimasi transaksi" : "Estimated transactions"}</dt>
                <dd className="font-semibold text-[#011D3F]">{formatNumber(scenario.transactions, language)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-[#E3E8EF] pt-3 text-sm">
                <dt className="text-[#687A90]">{isID ? "Estimasi revenue" : "Expected revenue"}</dt>
                <dd className="font-semibold text-[#011D3F]">{formatCurrency(scenario.revenue, language)}</dd>
              </div>
            </dl>
          </article>
        )) : (
          <div className="flex min-h-36 items-center justify-center rounded-xl border border-dashed border-[#DCE3EC] bg-white p-5 text-center text-sm text-[#8290A1] lg:col-span-3">
            {isID
                ? "Klik “Coba contoh” atau lengkapi semua kolom untuk melihat hasil ketiga skenario."
              : "Complete the assumptions to calculate Conservative Case, Base Case, and Best Case."}
          </div>
        )}
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Rumus: Jumlah target pelanggan × rate conversion ÷ 100 × nilai satu transaksi. Estimasi transaksi dapat berupa angka desimal. Tidak ada biaya, margin, target perusahaan, atau nilai historis yang diasumsikan."
          : "Formula: Target Customer Count × Conversion Rate ÷ 100 × Average Transaction Value. Estimated transactions can be fractional. No costs, margins, company targets, or historical values are assumed."}
      </p>
    </div>
  );
}
