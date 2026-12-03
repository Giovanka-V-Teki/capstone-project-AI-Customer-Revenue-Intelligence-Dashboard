import { useState } from "react";
import {
  Activity,
  BarChart3,
  CircleDollarSign,
  Info,
  Lightbulb,
  Package,
  PieChart,
  ShieldCheck,
  ShoppingCart,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import ModuleIntro from "../components/ModuleIntro";
import useApi from "../hooks/useApi";
import {
  ApiChart,
  ApiState,
  DateRangeFields,
  MetricValue,
} from "../components/ApiData";
import { formatCount, formatCurrency } from "../utils/format";

const EMPTY_VALUE = "Data Not Available";
const PRODUCT_SOURCES = ["products", "services"];
const SALES_SOURCES = ["products", "transactions", "transaction_items", "branches"];
const INPUT_CLASS =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#52677F] disabled:bg-[#F7F9FC]";

function PageHeader({ language, title, description }) {
  return (
    <ModuleIntro
      language={language}
      eyebrow="PRODUCT INTELLIGENCE"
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

function SourceNote({ language, sources }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <p className="text-xs leading-5 text-[#8290A1]">
      {isID ? "Sumber data yang dibutuhkan:" : "Required data sources:"}{" "}
      <span className="font-medium text-[#52677F]">{sources.join(", ")}</span>
    </p>
  );
}

function ProductPage({ language, title, description, children, sources = SALES_SOURCES, apiConnected = false }) {
  return (
    <div className="space-y-6">
      <PageHeader language={language} title={title} description={description} />
      {!apiConnected && <DataUnavailable
        language={language}
        detail={{
          id: "API backend dan schema DuckDB tidak tersedia untuk audit kolom maupun relasi produk, transaction_items, transaksi, dan branch. Tidak ada katalog atau hasil analisis contoh yang ditampilkan.",
          en: "The backend API and DuckDB schema are unavailable for auditing product, transaction_items, transaction, and branch columns or relationships. No sample catalogue or analysis findings are shown.",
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
      {metrics.map(({ label, icon: Icon, id, en, value, loading, unavailable = false }) => (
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
            {isID ? id : en}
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

function FilterPanel({ language, labels, dateRange = false }) {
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
      {labels.map((label) => (
        <label key={label}>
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

function EmptyTable({ language, title, columns, searchLabel }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold text-[#011D3F]">{title}</h2>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          {searchLabel && (
            <label className="w-full sm:w-56">
              <span className="sr-only">{searchLabel}</span>
              <input
                type="search"
                disabled
                placeholder={EMPTY_VALUE}
                className={INPUT_CLASS}
              />
            </label>
          )}
          <label className="w-full sm:w-48">
            <span className="sr-only">
              {isID ? "Urutkan" : "Sort"}
            </span>
            <select disabled value="" className={INPUT_CLASS}>
              <option value="">{isID ? "Urutkan — Data Not Available" : "Sort — Data Not Available"}</option>
            </select>
          </label>
        </div>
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

const metric = (label, icon, id, en) => ({ label, icon, id, en });

export function ProductOverview({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const overview = useApi("/api/product/overview", params);
  const performance = useApi("/api/product/performance", params);
  const affinity = useApi("/api/product/affinity", { ...params, limit: 10, offset: 0 });
  const branchPerformance = useApi("/api/product/branches", params);
  const products = performance.data || [];
  const branchRows = branchPerformance.data || [];
  const branchTotals = Object.values(
    branchRows.reduce((totals, row) => {
      const current = totals[row.branch_id] || {
        branch_name: row.branch_name,
        product_item_revenue: 0,
      };
      current.product_item_revenue += Number(row.product_item_revenue || 0);
      totals[row.branch_id] = current;
      return totals;
    }, {}),
  );
  const totalRevenue = products.reduce((sum, product) => sum + Number(product.product_item_revenue || 0), 0);
  const totalUnits = products.reduce((sum, product) => sum + Number(product.units_sold || 0), 0);
  const metrics = [
    { ...metric("TOTAL ACTIVE PRODUCTS", Package, "Jumlah produk aktif pada katalog.", "Number of active products in the catalogue."), value: formatCount(overview.data?.catalog_summary?.total_active_products), loading: overview.loading },
    { ...metric("PRODUCT ITEM REVENUE", CircleDollarSign, "Jumlah subtotal item produk pada transaksi completed; bukan final_amount.", "Sum of product item subtotals in completed transactions; not final_amount."), value: performance.loading ? undefined : formatCurrency(totalRevenue), loading: performance.loading },
    { ...metric("UNITS SOLD", ShoppingCart, "Jumlah quantity produk pada transaksi completed.", "Sum of product quantities in completed transactions."), value: performance.loading ? undefined : formatCount(totalUnits), loading: performance.loading },
  ];
  const panels = [
    { title: "Best Performing Products", id: "Ranking produk berdasarkan revenue item dari endpoint tervalidasi.", en: "Product ranking by item revenue from the validated endpoint.", icon: Target, data: products.slice(0, 10), categoryKey: "product_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }] },
    { title: "Product Affinity", id: "Pasangan produk pada transaksi completed; jumlah co-purchase bukan rekomendasi.", en: "Product pairs in completed transactions; co-purchase count is not a recommendation.", icon: ShoppingCart, data: affinity.data?.items, categoryKey: "product_name_a", series: [{ key: "co_purchase_transactions", name: "Co-purchase transactions", color: "#16805D" }] },
    { title: "Product Performance by Branch", id: "Subtotal produk dijumlahkan dari baris produk untuk setiap branch transaksi.", en: "Product subtotals are aggregated from product lines for each transaction branch.", icon: Users, data: branchTotals, categoryKey: "branch_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#7A5AF8" }] },
  ];
  return (
    <ProductPage
      language={language}
      title="Executive Overview"
      description={{
        id: "Ringkasan katalog, revenue produk, unit terjual, produk unggulan, affinity, dan performa berdasarkan branch.",
        en: "Summary of catalogue, product revenue, units sold, leading products, affinity, and branch performance.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={overview.loading || performance.loading || affinity.loading || branchPerformance.loading} error={overview.error || performance.error || affinity.error || branchPerformance.error} retry={() => { overview.retry(); performance.retry(); affinity.retry(); branchPerformance.retry(); }} language={language} />
      <ChartGrid panels={panels} language={language} />
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Revenue produk harus memakai nilai item yang terverifikasi dan bukan profit. Unit terjual adalah jumlah quantity; jumlah transaksi produk dihitung sebagai transaksi unik."
          : "Product revenue must use a verified item amount and is not profit. Units sold are the sum of quantity; product transaction count uses unique transactions."}
      </p>
    </ProductPage>
  );
}

export function ProductPerformance({ language = "English" }) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const performance = useApi("/api/product/performance", params);
  const trend = useApi("/api/product/trend", params);
  const branches = useApi("/api/product/branches", params);
  const products = performance.data || [];
  const branchTotals = Object.values(
    (branches.data || []).reduce((totals, row) => {
      const current = totals[row.branch_id] || {
        branch_name: row.branch_name,
        product_item_revenue: 0,
      };
      current.product_item_revenue += Number(row.product_item_revenue || 0);
      totals[row.branch_id] = current;
      return totals;
    }, {}),
  );
  const totalRevenue = products.reduce((sum, product) => sum + Number(product.product_item_revenue || 0), 0);
  const totalUnits = products.reduce((sum, product) => sum + Number(product.units_sold || 0), 0);
  const metrics = [
    { ...metric("TOTAL PRODUCT UNITS SOLD", ShoppingCart, "Jumlah quantity item produk.", "Sum of product item quantities."), value: performance.loading ? undefined : formatCount(totalUnits), loading: performance.loading },
    { ...metric("PRODUCT ITEM REVENUE", CircleDollarSign, "Subtotal item produk; bukan revenue transaksi final.", "Product item subtotal; not final transaction revenue."), value: performance.loading ? undefined : formatCurrency(totalRevenue), loading: performance.loading },
    { ...metric("PRODUCTS WITH SALES", Package, "Jumlah produk dengan baris penjualan pada periode.", "Products with sales rows in the selected period."), value: performance.loading ? undefined : formatCount(products.length), loading: performance.loading },
    { ...metric("AVERAGE SELLING VALUE", TrendingUp, "Tidak dihitung karena definisi average item belum disediakan.", "Not calculated because no average-item definition is provided."), unavailable: true },
  ];
  const panels = [
    { title: "Best Performing Products", id: "Ranking berdasarkan product_item_revenue dari transaksi completed.", en: "Ranked by product_item_revenue from completed transactions.", icon: Target, data: products.slice(0, 10), categoryKey: "product_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }] },
    { title: "Lowest Performing Products", id: "Produk dengan subtotal penjualan terendah pada hasil transaksi yang tersedia.", en: "Products with the lowest item subtotal in the available transaction results.", icon: Activity, data: products.slice(-10).reverse(), categoryKey: "product_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#D97706" }] },
    { title: "Product Sales Trend", id: "Tren unit terjual dan nilai penjualan dari waktu ke waktu.", en: "Units sold and sales value over time.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }], type: "line" },
    { title: "Product Performance by Branch", id: "Subtotal produk dijumlahkan dari baris item untuk setiap branch.", en: "Product subtotals are aggregated from item lines for each branch.", icon: Users, data: branchTotals, categoryKey: "branch_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#7A5AF8" }] },
  ];
  return (
    <ProductPage
      language={language}
      title="Product Performance"
      description={{
        id: "Evaluasi volume unit, nilai penjualan, transaksi unik, dan performa produk berdasarkan branch.",
        en: "Evaluate units, sales value, unique transactions, and product performance by branch.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <MetricGrid metrics={metrics} language={language} />
      <ApiState loading={performance.loading || trend.loading || branches.loading} error={performance.error || trend.error || branches.error} empty={!performance.loading && !performance.error && !products.length} retry={() => { performance.retry(); trend.retry(); branches.retry(); }} language={language} />
      <ChartGrid panels={panels} language={language} />
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div className="mb-4"><h2 className="font-semibold text-[#011D3F]">Product Performance Detail</h2><p className="mt-1 text-xs text-[#8290A1]">Product item revenue is subtotal, not final_amount; services are excluded.</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]"><tr>{["Product ID", "Product Name", "Category", "Units Sold", "Product Item Revenue", "Purchasing Transactions", "Active"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr></thead><tbody>{products.length ? products.map((row) => <tr key={row.product_id} className="border-t border-[#E3E8EF]"><td className="px-4 py-3">{row.product_id}</td><td className="px-4 py-3">{row.product_name}</td><td className="px-4 py-3">{row.category ?? EMPTY_VALUE}</td><td className="px-4 py-3">{formatCount(row.units_sold)}</td><td className="px-4 py-3">{formatCurrency(row.product_item_revenue)}</td><td className="px-4 py-3">{formatCount(row.purchasing_transactions)}</td><td className="px-4 py-3">{row.is_active ? "Yes" : "No"}</td></tr>) : !performance.loading && <tr><td colSpan={7} className="px-4 py-10 text-center text-[#8290A1]">{EMPTY_VALUE}</td></tr>}</tbody></table></div>
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {language === "Bahasa Indonesia"
          ? "Unit sold dihitung dari quantity item; transaction count adalah jumlah transaksi unik. Revenue tidak boleh dijumlahkan berulang setelah JOIN."
          : "Units sold come from item quantity; transaction count is the number of unique transactions. Revenue must not be duplicated after joins."}
      </p>
    </ProductPage>
  );
}

export function ProductPortfolio({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [itemType, setItemType] = useState("");
  const [active, setActive] = useState("");
  const [sortBy, setSortBy] = useState("item_revenue");
  const [sortOrder, setSortOrder] = useState("desc");
  const [offset, setOffset] = useState(0);
  const limit = 20;
  const catalog = useApi("/api/product/catalog", {
    search,
    category,
    item_type: itemType,
    active,
    sort_by: sortBy,
    sort_order: sortOrder,
    limit,
    offset,
  });
  const rows = catalog.data?.items || [];
  const total = catalog.data?.total || 0;
  const changeFilter = (setter) => (event) => {
    setter(event.target.value);
    setOffset(0);
  };
  return (
    <ProductPage
      language={language}
      title="Product Portfolio"
      description={{
        id: "Tinjau katalog products dan services bersama performa historis yang tersedia.",
        en: "Review the products and services catalogue alongside available historical performance.",
      }}
      sources={PRODUCT_SOURCES}
      apiConnected
    >
      <ApiState
        loading={catalog.loading}
        error={catalog.error}
        retry={catalog.retry}
        language={language}
      />
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Cari produk atau layanan" : "Search products or services"}</span>
          <input value={search} onChange={changeFilter(setSearch)} className={INPUT_CLASS} type="search" />
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Kategori" : "Category"}</span>
          <select value={category} onChange={changeFilter(setCategory)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua kategori" : "All categories"}</option>
            {(catalog.data?.filter_options?.categories || []).map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Jenis item" : "Item type"}</span>
          <select value={itemType} onChange={changeFilter(setItemType)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua jenis" : "All types"}</option>
            <option value="PRODUCT">Product</option>
            <option value="SERVICE">Service</option>
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Status katalog" : "Catalog status"}</span>
          <select value={active} onChange={changeFilter(setActive)} className={INPUT_CLASS}>
            <option value="">{isID ? "Semua status" : "All statuses"}</option>
            <option value="true">{isID ? "Aktif" : "Active"}</option>
            <option value="false">{isID ? "Tidak aktif" : "Inactive"}</option>
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Urutkan berdasarkan" : "Sort by"}</span>
          <select value={sortBy} onChange={changeFilter(setSortBy)} className={INPUT_CLASS}>
            <option value="item_revenue">{isID ? "Pendapatan item" : "Item revenue"}</option>
            <option value="units_sold">{isID ? "Unit terjual" : "Units sold"}</option>
            <option value="transaction_count">{isID ? "Jumlah transaksi" : "Transaction count"}</option>
            <option value="item_name">{isID ? "Nama item" : "Item name"}</option>
            <option value="price">{isID ? "Harga" : "Price"}</option>
          </select>
        </label>
        <label>
          <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">{isID ? "Arah urutan" : "Sort order"}</span>
          <select value={sortOrder} onChange={changeFilter(setSortOrder)} className={INPUT_CLASS}>
            <option value="desc">{isID ? "Menurun" : "Descending"}</option>
            <option value="asc">{isID ? "Menaik" : "Ascending"}</option>
          </select>
        </label>
      </section>
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-[#011D3F]">Product & Service Catalogue</h2>
          <p className="text-xs text-[#8290A1]">{formatCount(total)} {isID ? "item" : "items"}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
              <tr>{["ID", "Name", "Type", "Category", "Price", "Status", "Units Sold", "Item Revenue", "Transactions"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.item_type}-${row.item_id}`} className="border-t border-[#E3E8EF]">
                  <td className="px-4 py-3">{row.item_id}</td>
                  <td className="px-4 py-3 font-medium">{row.item_name}</td>
                  <td className="px-4 py-3">{row.item_type}</td>
                  <td className="px-4 py-3">{row.category ?? EMPTY_VALUE}</td>
                  <td className="px-4 py-3">{formatCurrency(row.price)}</td>
                  <td className="px-4 py-3">{row.is_active ? (isID ? "Aktif" : "Active") : (isID ? "Tidak aktif" : "Inactive")}</td>
                  <td className="px-4 py-3">{formatCount(row.units_sold)}</td>
                  <td className="px-4 py-3">{formatCurrency(row.item_revenue)}</td>
                  <td className="px-4 py-3">{formatCount(row.transaction_count)}</td>
                </tr>
              ))}
              {!rows.length && !catalog.loading && <tr><td colSpan={9} className="px-4 py-10 text-center text-[#8290A1]">{isID ? "Tidak ada item katalog untuk filter ini." : "No catalogue items match these filters."}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-[#E3E8EF] pt-3">
          <span className="text-xs text-[#8290A1]">{isID ? "Menampilkan" : "Showing"} {Math.min(offset + 1, total)}–{Math.min(offset + rows.length, total)} {isID ? "dari" : "of"} {total}</span>
          <div className="flex gap-2">
            <button type="button" disabled={offset === 0 || catalog.loading} onClick={() => setOffset((value) => Math.max(0, value - limit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Sebelumnya" : "Previous"}</button>
            <button type="button" disabled={offset + rows.length >= total || catalog.loading} onClick={() => setOffset((value) => value + limit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Berikutnya" : "Next"}</button>
          </div>
        </div>
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {language === "Bahasa Indonesia"
          ? "Katalog bersifat hanya-baca. Revenue adalah subtotal item produk/layanan pada transaksi completed, bukan profit atau final_amount."
          : "The catalogue is read-only. Revenue is the product/service item subtotal on completed transactions, not profit or final_amount."}
      </p>
    </ProductPage>
  );
}

export function ProductAnalysis({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const params = { start_date: startDate, end_date: endDate };
  const categories = useApi("/api/product/categories", params);
  const trend = useApi("/api/product/trend", params);
  const performance = useApi("/api/product/performance", params);
  const branches = useApi("/api/product/branches", params);
  const categoryRows = categories.data || [];
  const productRows = performance.data || [];
  const branchTotals = Object.values(
    (branches.data || []).reduce((totals, row) => {
      const current = totals[row.branch_id] || {
        branch_name: row.branch_name,
        product_item_revenue: 0,
      };
      current.product_item_revenue += Number(row.product_item_revenue || 0);
      totals[row.branch_id] = current;
      return totals;
    }, {}),
  );
  const panels = [
    { title: "Product Revenue Contribution", id: "Subtotal produk per kategori; bukan profit.", en: "Product subtotal by category; not profit.", icon: CircleDollarSign, data: categoryRows, categoryKey: "category", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }] },
    { title: "Product Sales Trend", id: "Tren penjualan produk berdasarkan transaksi completed.", en: "Product sales trend from completed transactions.", icon: TrendingUp, data: trend.data, categoryKey: "transaction_month", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }], type: "line" },
    { title: "Product Purchase Frequency", id: "Jumlah transaksi unik dengan setiap produk.", en: "Unique transactions containing each product.", icon: Activity, data: productRows.slice(0, 10), categoryKey: "product_name", series: [{ key: "purchasing_transactions", name: "Purchasing transactions", color: "#16805D" }] },
    { title: "Product Performance Comparison", id: "Perbandingan subtotal item dan unit aktual per produk.", en: "Comparison of observed item subtotals and units by product.", icon: BarChart3, data: productRows.slice(0, 10), categoryKey: "product_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#0868B2" }] },
    { title: "Product Performance by Membership", id: "Tidak dihitung: histori membership belum dipetakan secara temporal ke transaksi.", en: "Not calculated: membership history has not been temporally mapped to transactions.", icon: Users },
    { title: "Product Performance by Branch", id: "Subtotal produk dijumlahkan untuk setiap branch transaksi.", en: "Product subtotals are aggregated for each transaction branch.", icon: Package, data: branchTotals, categoryKey: "branch_name", series: [{ key: "product_item_revenue", name: "Product item revenue", color: "#7A5AF8" }] },
    { title: "Product Revenue Distribution", id: "Distribusi revenue; margin dan profit belum tersedia.", en: "Revenue distribution; margin and profit are unavailable.", icon: PieChart },
  ];
  return (
    <ProductPage
      language={language}
      title="Product Analysis"
      description={{
        id: "Analisis tren, kontribusi revenue, frekuensi pembelian, dan performa portofolio produk.",
        en: "Analyze trends, revenue contribution, purchase frequency, and product portfolio performance.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <ApiState
        loading={categories.loading || trend.loading || performance.loading || branches.loading}
        error={categories.error || trend.error || performance.error || branches.error}
        retry={() => { categories.retry(); trend.retry(); performance.retry(); branches.retry(); }}
        language={language}
      />
      <ChartGrid panels={panels} language={language} />
      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
        {isID
          ? "Pertumbuhan, margin/profit, customer preference, dan rekomendasi tidak disimpulkan dari satu periode transaksi. Membership per transaksi membutuhkan aturan temporal yang disetujui."
          : "Growth, margin/profit, customer preference, and recommendations are not inferred from a single transaction period. Membership per transaction requires an approved temporal rule."}
      </div>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Revenue produk bukan profit. Analisis pertumbuhan memerlukan periode pembanding dan definisi metrik yang konsisten."
          : "Product revenue is not profit. Growth analysis requires a comparison period and a consistent metric definition."}
      </p>
    </ProductPage>
  );
}

export function ProductAffinity({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 20;
  const affinity = useApi("/api/product/affinity", {
    start_date: startDate,
    end_date: endDate,
    limit,
    offset,
  });
  const pairs = affinity.data?.items || [];
  const panels = [
    { title: "Frequently Purchased Together", id: "Pasangan produk berdasarkan jumlah transaksi completed yang memuat keduanya.", en: "Product pairs by completed transactions containing both items.", icon: ShoppingCart, data: pairs, categoryKey: "product_name_a", series: [{ key: "co_purchase_transactions", name: "Co-purchase transactions", color: "#0868B2" }] },
    { title: "Product Affinity Matrix", id: "Matriks asosiasi yang dihitung dari transaction_items.", en: "Association matrix calculated from transaction_items.", icon: PieChart },
    { title: "Product Combination Analysis", id: "Pola kombinasi tanpa menyatakan hubungan sebab-akibat.", en: "Combination patterns without implying causality.", icon: Package },
    { title: "Cross-Sell Opportunities", id: "Peluang cross-sell berdasarkan pola dan eligibility aktual.", en: "Cross-sell opportunities based on actual patterns and eligibility.", icon: Lightbulb },
  ];
  return (
    <ProductPage
      language={language}
      title="Product Affinity"
      description={{
        id: "Analisis asosiasi pembelian antarproduk berdasarkan transactions dan transaction_items.",
        en: "Analyze product purchase associations using transactions and transaction_items.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={(value) => { setStartDate(value); setOffset(0); }} onEndDate={(value) => { setEndDate(value); setOffset(0); }} />
      </section>
      <ApiState loading={affinity.loading} error={affinity.error} retry={affinity.retry} language={language} />
      <ChartGrid panels={panels} language={language} />
      <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Support memakai universe transaksi completed yang memiliki minimal satu produk. Confidence bersifat directional; lift dan seluruh metrik menggambarkan asosiasi, bukan hubungan sebab-akibat atau rekomendasi."
            : "Support uses the universe of completed transactions containing at least one product. Confidence is directional; lift and all measures describe association, not causality or recommendations."}
        </p>
      </div>
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
        <div className="mb-4"><h2 className="font-semibold text-[#011D3F]">Observed Product Pairs</h2><p className="mt-1 text-xs text-[#8290A1]">Association measures are descriptive; no customer identities or action recommendations are exposed.</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]"><tr>{["Product A", "Product B", "Co-purchase Transactions", "Support", "Confidence A→B", "Confidence B→A", "Lift"].map((item) => <th key={item} className="px-4 py-3">{item}</th>)}</tr></thead><tbody>{pairs.length ? pairs.map((row) => <tr key={`${row.product_id_a}-${row.product_id_b}`} className="border-t border-[#E3E8EF]"><td className="px-4 py-3">{row.product_name_a}</td><td className="px-4 py-3">{row.product_name_b}</td><td className="px-4 py-3">{formatCount(row.co_purchase_transactions)}</td><td className="px-4 py-3">{Number(row.support).toFixed(4)}</td><td className="px-4 py-3">{Number(row.confidence_a_to_b).toFixed(4)}</td><td className="px-4 py-3">{Number(row.confidence_b_to_a).toFixed(4)}</td><td className="px-4 py-3">{Number(row.lift).toFixed(4)}</td></tr>) : !affinity.loading && <tr><td colSpan={7} className="px-4 py-10 text-center text-[#8290A1]">{EMPTY_VALUE}</td></tr>}</tbody></table></div>
        <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3">
          <button type="button" disabled={offset === 0 || affinity.loading} onClick={() => setOffset((current) => Math.max(0, current - limit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Sebelumnya" : "Previous"}</button>
          <button type="button" disabled={pairs.length < limit || affinity.loading} onClick={() => setOffset((current) => current + limit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Berikutnya" : "Next"}</button>
        </div>
      </section>
    </ProductPage>
  );
}

export function ProductEligibility({ language = "English" }) {
  const overview = useApi("/api/product/overview");
  const eligibility = overview.data?.product_eligibility;
  const metrics = [
    metric("ELIGIBLE CUSTOMERS", Users, "Jumlah pelanggan eligible menurut customer_product_eligibility.", "Eligible customer count according to customer_product_eligibility."),
    metric("ELIGIBLE PRODUCTS", Package, "Jumlah produk dengan eligibility yang tercatat.", "Number of products with recorded eligibility."),
  ];
  const panels = [
    { title: "Customer Eligibility Distribution", id: "Distribusi status eligibility pelanggan.", en: "Distribution of customer eligibility status.", icon: Users },
    { title: "Product Eligibility Distribution", id: "Distribusi produk menurut eligibility.", en: "Product distribution by eligibility.", icon: Package },
    { title: "Eligibility by Membership", id: "Eligibility menurut membership yang tersedia.", en: "Eligibility by available membership tier.", icon: PieChart },
    { title: "Eligibility by Lifecycle", id: "Eligibility menurut lifecycle yang tersedia.", en: "Eligibility by available lifecycle stage.", icon: Activity },
  ];
  return (
    <ProductPage
      language={language}
      title="Product Eligibility"
      description={{
        id: "Tinjau pelanggan dan produk berdasarkan hasil eligibility yang tersedia tanpa mengubah business rules.",
        en: "Review customers and products using available eligibility results without changing business rules.",
      }}
      sources={[
        "customer_product_eligibility",
        "crm_customers",
        "products",
        "customer_rfm",
        "customer_lifecycle",
        "customer_clv",
      ]}
      apiConnected
    >
      <ApiState loading={overview.loading} error={overview.error} retry={overview.retry} language={language} />
      {eligibility && (
        <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
          <p className="text-sm font-semibold text-[#011D3F]">{eligibility.name}: {eligibility.status}</p>
          <p className="mt-1 text-xs leading-5 text-[#52677F]">{eligibility.reason}</p>
        </div>
      )}
      <FilterPanel language={language} labels={["Product", "Membership Tier", "Lifecycle Stage", "Eligibility Status"]} />
      <MetricGrid metrics={metrics} language={language} />
      <ChartGrid panels={panels} language={language} />
      <EmptyTable
        language={language}
        title="Eligible Customer List"
        searchLabel={language === "Bahasa Indonesia" ? "Cari pelanggan" : "Search customer"}
        columns={["Customer ID", "Customer Name", "Product Name", "Eligibility Status", "Eligibility Reason"]}
      />
    </ProductPage>
  );
}

export function ProductInsights({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const insights = useApi("/api/product/insights", {
    start_date: startDate,
    end_date: endDate,
  });
  const data = insights.data || {};
  const factualPanels = [
    {
      title: "Best Performing Products",
      rows: data.top_products_by_item_revenue || [],
      name: "product_name",
      measure: "product_item_revenue",
      format: formatCurrency,
    },
    {
      title: "Observed Product Performance by Branch",
      rows: data.observed_branch_performance || [],
      name: "branch_name",
      measure: "product_item_revenue",
      format: formatCurrency,
    },
    {
      title: "Observed Product Associations",
      rows: data.observed_product_associations || [],
      name: null,
      measure: "co_purchase_transactions",
      format: formatCount,
    },
  ];
  const unavailableInsights = [
    ["Product Growth Opportunities", data.product_growth_opportunities],
    ["Customer Product Preferences", data.customer_product_preferences],
    ["Product Eligibility", data.product_eligibility],
    ["Product Recommendations", data.recommendations],
  ];
  return (
    <ProductPage
      language={language}
      title="Product Insights"
      description={{
        id: "Insight produk hanya ditampilkan jika didukung temuan dan data aktual yang dapat ditelusuri.",
        en: "Product insights are shown only when supported by traceable findings and actual data.",
      }}
      apiConnected
    >
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:grid-cols-2">
        <DateRangeFields language={language} startDate={startDate} endDate={endDate} onStartDate={setStartDate} onEndDate={setEndDate} />
      </section>
      <ApiState loading={insights.loading} error={insights.error} retry={insights.retry} language={language} />
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {factualPanels.map((panel) => (
          <article key={panel.title} className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF2FF] text-[#1455A0]"><Lightbulb size={19} /></span>
              <h2 className="font-semibold text-[#011D3F]">{panel.title}</h2>
            </div>
            <ul className="space-y-3">
              {panel.rows.slice(0, 5).map((row, index) => (
                <li key={`${row.product_id_a || row.product_id || row.branch_id || index}`} className="flex items-start justify-between gap-4 border-t border-[#E3E8EF] pt-3 text-sm">
                  <span className="font-medium text-[#52677F]">
                    {panel.name ? row[panel.name] : `${row.product_name_a} + ${row.product_name_b}`}
                  </span>
                  <span className="shrink-0 font-semibold text-[#011D3F]">{panel.format(row[panel.measure])}</span>
                </li>
              ))}
              {!panel.rows.length && !insights.loading && <li className="text-sm text-[#8290A1]">{EMPTY_VALUE}</li>}
            </ul>
          </article>
        ))}
      </section>
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {unavailableInsights.map(([title, metricValue]) => (
          <article key={title} className="rounded-xl border border-[#E3E8EF] bg-white p-5">
            <h2 className="mb-3 font-semibold text-[#011D3F]">{title}</h2>
            <p className="text-sm font-semibold text-[#52677F]">{metricValue?.status || EMPTY_VALUE}</p>
            <p className="mt-2 text-xs leading-5 text-[#8290A1]">{metricValue?.reason || (isID ? "Menunggu data API." : "Waiting for API data.")}</p>
          </article>
        ))}
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Temuan di atas adalah peringkat dan agregat deskriptif, bukan rekomendasi kausal. Growth, preference, eligibility, dan next-best-offer memerlukan aturan yang disetujui."
          : "These findings are descriptive rankings and aggregates, not causal recommendations. Growth, preference, eligibility, and next-best-offer require approved rules."}
      </p>
    </ProductPage>
  );
}
