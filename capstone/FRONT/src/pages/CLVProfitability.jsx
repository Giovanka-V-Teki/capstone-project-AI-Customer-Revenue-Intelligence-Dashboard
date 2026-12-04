import { useMemo, useState } from "react";
import {
  Search,
  Download,
  Wallet,
  Users,
  TrendingUp,
  Target,
  ChevronDown,
  Info,
  X,
  BarChart3,
  PieChart as PieIcon,
  SlidersHorizontal,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

/*
 * CLV & PROFITABILITY
 * Versi tampilan diperbesar dan dibuat lebih lega.
 * Data di bawah masih SAMPLE / DEMO, belum mengambil data dari DuckDB/API.
 */

const sample = [
  {
    id: "CUST-0001",
    name: "Customer Demo 001",
    segment: "High Value",
    lifecycle: "Loyal",
    transactions: 18,
    revenue: 8450000,
    cost: 2180000,
    clv: 6270000,
    margin: 74.2,
    rfm: "Champions",
  },
  {
    id: "CUST-0002",
    name: "Customer Demo 002",
    segment: "High Value",
    lifecycle: "Active",
    transactions: 12,
    revenue: 6200000,
    cost: 1920000,
    clv: 4280000,
    margin: 69.0,
    rfm: "Loyal Customers",
  },
  {
    id: "CUST-0003",
    name: "Customer Demo 003",
    segment: "Low Value",
    lifecycle: "Churned",
    transactions: 3,
    revenue: 780000,
    cost: 310000,
    clv: 470000,
    margin: 60.3,
    rfm: "Lost",
  },
  {
    id: "CUST-0004",
    name: "Customer Demo 004",
    segment: "High Value",
    lifecycle: "At Risk",
    transactions: 15,
    revenue: 7100000,
    cost: 2050000,
    clv: 5050000,
    margin: 71.1,
    rfm: "At Risk",
  },
  {
    id: "CUST-0005",
    name: "Customer Demo 005",
    segment: "Medium Value",
    lifecycle: "Dormant",
    transactions: 7,
    revenue: 2450000,
    cost: 980000,
    clv: 1470000,
    margin: 60.0,
    rfm: "At Risk",
  },
  {
    id: "CUST-0006",
    name: "Customer Demo 006",
    segment: "Medium Value",
    lifecycle: "Active",
    transactions: 9,
    revenue: 3850000,
    cost: 1420000,
    clv: 2430000,
    margin: 63.1,
    rfm: "Potential Loyalist",
  },
  {
    id: "CUST-0007",
    name: "Customer Demo 007",
    segment: "High Value",
    lifecycle: "Loyal",
    transactions: 21,
    revenue: 9800000,
    cost: 2510000,
    clv: 7290000,
    margin: 74.4,
    rfm: "Champions",
  },
  {
    id: "CUST-0008",
    name: "Customer Demo 008",
    segment: "Low Value",
    lifecycle: "Reactivated",
    transactions: 4,
    revenue: 1250000,
    cost: 540000,
    clv: 710000,
    margin: 56.8,
    rfm: "New Customers",
  },
  {
    id: "CUST-0009",
    name: "Customer Demo 009",
    segment: "Medium Value",
    lifecycle: "Active",
    transactions: 10,
    revenue: 4200000,
    cost: 1510000,
    clv: 2690000,
    margin: 64.0,
    rfm: "Loyal Customers",
  },
  {
    id: "CUST-0010",
    name: "Customer Demo 010",
    segment: "Low Value",
    lifecycle: "Other",
    transactions: 2,
    revenue: 520000,
    cost: 240000,
    clv: 280000,
    margin: 53.8,
    rfm: "Lost",
  },
];

const colors = ["#0868B2", "#16805D", "#D69E36"];

const money = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const fmt = (value) => new Intl.NumberFormat("id-ID").format(value);

function Metric({ icon: Icon, label, value, note }) {
  return (
    <article className="min-h-[145px] rounded-xl border border-[#DCE4EF] bg-white p-6 shadow-sm transition-shadow hover:shadow-md sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-bold tracking-[0.12em] text-[#52677F]">
          {label}
        </span>
        <span className="rounded-lg bg-[#EDF4FA] p-2.5">
          <Icon size={23} className="text-[#0868B2]" />
        </span>
      </div>
      <div className="mt-4 break-words text-3xl font-semibold leading-tight text-[#011D3F] sm:text-4xl">
        {value}
      </div>
      <p className="mt-2 text-sm leading-5 text-[#718198]">{note}</p>
    </article>
  );
}

function Select({ value, onChange, options, language }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[48px] w-full appearance-none rounded-lg border border-[#D5DFEA] bg-white px-4 py-3 pr-10 text-base text-[#183653] outline-none transition focus:border-[#0868B2] focus:ring-2 focus:ring-[#0868B2]/15"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {translateText(option, language)}
          </option>
        ))}
      </select>
      <ChevronDown
        size={18}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#718198]"
      />
    </div>
  );
}

function SectionTitle({ icon: Icon, title, description }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-3">
        {Icon && (
          <span className="rounded-lg bg-[#EDF4FA] p-2.5">
            <Icon size={22} className="text-[#0868B2]" />
          </span>
        )}
        <h2 className="text-xl font-bold text-[#011D3F] sm:text-2xl">
          {title}
        </h2>
      </div>
      {description && (
        <p className="mt-2 text-sm leading-6 text-[#718198] sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export default function CLVProfitability({ language = "English" }) {
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("All");
  const [lifecycle, setLifecycle] = useState("All");
  const [sort, setSort] = useState("clv");
  const [selected, setSelected] = useState(null);
  const [showNote, setShowNote] = useState(true);

  const rows = useMemo(() => {
    const filtered = sample.filter(
      (customer) =>
        (!search ||
          `${customer.id} ${customer.name}`
            .toLowerCase()
            .includes(search.toLowerCase())) &&
        (segment === "All" || customer.segment === segment) &&
        (lifecycle === "All" || customer.lifecycle === lifecycle),
    );

    return [...filtered].sort((a, b) => {
      if (sort === "revenue") return b.revenue - a.revenue;
      if (sort === "margin") return b.margin - a.margin;
      if (sort === "transactions") return b.transactions - a.transactions;
      return b.clv - a.clv;
    });
  }, [search, segment, lifecycle, sort]);

  const totalRevenue = sample.reduce((sum, row) => sum + row.revenue, 0);
  const totalCost = sample.reduce((sum, row) => sum + row.cost, 0);
  const totalClv = sample.reduce((sum, row) => sum + row.clv, 0);
  const averageClv = totalClv / sample.length;

  const segmentData = ["High Value", "Medium Value", "Low Value"].map(
    (name) => ({
      name,
      value: sample
        .filter((row) => row.segment === name)
        .reduce((sum, row) => sum + row.clv, 0),
    }),
  );

  const lifecycleData = [
    "New",
    "Active",
    "Loyal",
    "At Risk",
    "Dormant",
    "Churned",
    "Reactivated",
    "Other",
  ]
    .map((name) => ({
      name,
      clv: sample
        .filter((row) => row.lifecycle === name)
        .reduce((sum, row) => sum + row.clv, 0),
    }))
    .filter((item) => item.clv > 0);

  const exportCsv = () => {
    const headers = [
      "customer_id",
      "customer_name",
      "clv_segment",
      "lifecycle_stage",
      "transaction_count",
      "revenue_rp",
      "cost_rp",
      "clv_rp",
      "margin_percent",
      "rfm_segment",
    ];

    const csv = [
      headers,
      ...rows.map((row) => [
        row.id,
        row.name,
        row.segment,
        row.lifecycle,
        row.transactions,
        row.revenue,
        row.cost,
        row.clv,
        row.margin,
        row.rfm,
      ]),
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "clv-profitability-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearch("");
    setSegment("All");
    setLifecycle("All");
    setSort("clv");
  };

  return (
    <LocalizedContent language={language}>
    <div className="w-full space-y-8 pb-10 text-[15px] text-[#183653] sm:space-y-9 lg:space-y-10">
      {/* PAGE HEADER */}
      <header className="flex flex-col gap-3 border-b border-[#DCE4EF] pb-6">
        <p className="text-sm font-bold tracking-[0.16em] text-[#0868B2]">
          CUSTOMER &amp; REVENUE INTELLIGENCE
        </p>
        <h1 className="text-3xl font-bold leading-tight text-[#011D3F] sm:text-4xl lg:text-[42px]">
          CLV &amp; Profitability
        </h1>
        <p className="max-w-4xl text-base leading-7 text-[#5A6B80] sm:text-lg">
          Understand customer value, revenue contribution and indicative
          profitability.
        </p>
      </header>

      {/* DEMO DATA NOTICE */}
      {showNote && (
        <div className="flex items-start gap-4 rounded-xl border border-[#C7D8E8] bg-[#EDF4FA] p-5 sm:p-6">
          <Info size={23} className="mt-0.5 shrink-0 text-[#0868B2]" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-bold text-[#011D3F]">
              Frontend demonstration data
            </p>
            <p className="mt-2 text-sm leading-6 text-[#52677F] sm:text-base">
              All customer-level amounts and charts on this page are
              illustrative sample values for interface testing. They are not
              calculated from the project&apos;s DuckDB tables. Later, connect
              this page to customer_clv, transactions, transaction_items and the
              approved CLV definitions before using the figures for business
              decisions.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close information"
            onClick={() => setShowNote(false)}
            className="rounded-lg p-2 text-[#52677F] transition hover:bg-white hover:text-[#011D3F]"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* KPI CARDS */}
      <section>
        <SectionTitle
          title="Customer value summary"
          description="Ringkasan nilai pelanggan berdasarkan data demonstrasi pada halaman ini."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-4">
          <Metric
            icon={Users}
            label="SAMPLE CUSTOMERS"
            value={fmt(sample.length)}
            note="Illustrative customer records"
          />
          <Metric
            icon={Wallet}
            label="SAMPLE REVENUE"
            value={money(totalRevenue)}
            note="Sum of sample customer revenue"
          />
          <Metric
            icon={TrendingUp}
            label="SAMPLE CLV"
            value={money(totalClv)}
            note={`Revenue less sample cost · Cost ${money(totalCost)}`}
          />
          <Metric
            icon={Target}
            label="AVERAGE CLV"
            value={money(averageClv)}
            note="Average per sample customer"
          />
        </div>
      </section>

      {/* CHARTS */}
      <section>
        <SectionTitle
          title="CLV analytics"
          description="Perbandingan kontribusi customer lifetime value berdasarkan segmen dan lifecycle pelanggan."
        />
        <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2">
          <article className="min-w-0 rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-sm sm:p-7">
            <SectionTitle
              icon={PieIcon}
              title="CLV Contribution by Segment"
              description="Illustrative total CLV by value segment."
            />
            <div className="h-[340px] w-full sm:h-[390px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={segmentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={82}
                    outerRadius={135}
                    paddingAngle={4}
                  >
                    {segmentData.map((item, index) => (
                      <Cell key={item.name} fill={colors[index]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => money(value)}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #DCE4EF",
                      fontSize: 14,
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={42}
                    wrapperStyle={{ fontSize: 14 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="min-w-0 rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-sm sm:p-7">
            <SectionTitle
              icon={BarChart3}
              title="CLV by Lifecycle"
              description="Sample value contribution across lifecycle stages."
            />
            <div className="h-[340px] w-full sm:h-[390px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lifecycleData}
                  margin={{ top: 12, right: 18, left: 12, bottom: 12 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E8EF" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "#52677F" }}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={58}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#52677F" }}
                    tickFormatter={(value) =>
                      `${Math.round(value / 1000000)} jt`
                    }
                    width={58}
                  />
                  <Tooltip
                    formatter={(value) => money(value)}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid #DCE4EF",
                      fontSize: 14,
                    }}
                  />
                  <Bar
                    dataKey="clv"
                    name="CLV"
                    fill="#0868B2"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={64}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </div>
      </section>

      {/* FILTER / EXPLORER */}
      <section className="rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-sm sm:p-7">
        <SectionTitle
          icon={Search}
          title="Customer Value Explorer"
          description="Cari dan saring pelanggan berdasarkan CLV segment serta lifecycle."
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-4">
          <div className="2xl:col-span-2">
            <label className="mb-2 block text-sm font-bold tracking-wide text-[#52677F]">
              SEARCH CUSTOMER
            </label>
            <div className="relative">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8290A1]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customer ID or name..."
                className="min-h-[48px] w-full rounded-lg border border-[#D5DFEA] bg-white py-3 pl-11 pr-4 text-base outline-none transition placeholder:text-[#9AA7B7] focus:border-[#0868B2] focus:ring-2 focus:ring-[#0868B2]/15"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold tracking-wide text-[#52677F]">
              CLV SEGMENT
            </label>
            <Select
              language={language}
              value={segment}
              onChange={setSegment}
              options={["All", "High Value", "Medium Value", "Low Value"]}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold tracking-wide text-[#52677F]">
              LIFECYCLE
            </label>
            <Select
              language={language}
              value={lifecycle}
              onChange={setLifecycle}
              options={[
                "All",
                "New",
                "Active",
                "Loyal",
                "At Risk",
                "Dormant",
                "Churned",
                "Reactivated",
                "Other",
              ]}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EDF3] pt-5">
          <p className="text-sm text-[#718198]">
            Menampilkan{" "}
            <strong className="text-[#011D3F]">{rows.length}</strong> dari{" "}
            {sample.length} sample customers.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D5DFEA] px-4 py-2 text-sm font-semibold text-[#31516F] transition hover:bg-[#F5F8FC]"
          >
            <SlidersHorizontal size={17} />
            Reset filters
          </button>
        </div>
      </section>

      {/* CUSTOMER TABLE */}
      <section className="overflow-hidden rounded-xl border border-[#DCE4EF] bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-[#DCE4EF] p-5 sm:p-7 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#011D3F] sm:text-2xl">
              Customer CLV &amp; Profitability
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#718198] sm:text-base">
              {rows.length} sample records shown · CLV = sample revenue − sample
              cost.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-semibold text-[#52677F]">
              Sort by
            </label>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="min-h-[44px] rounded-lg border border-[#D5DFEA] bg-white px-4 py-2 text-sm outline-none focus:border-[#0868B2]"
            >
              <option value="clv">CLV</option>
              <option value="revenue">Revenue</option>
              <option value="margin">Margin</option>
              <option value="transactions">Transactions</option>
            </select>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#011D3F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#123B68]"
            >
              <Download size={17} />
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
            <thead className="bg-[#F2F6FB] text-xs font-bold tracking-[0.08em] text-[#52677F]">
              <tr>
                {[
                  "CUSTOMER",
                  "CLV SEGMENT",
                  "LIFECYCLE",
                  "TRANSACTIONS",
                  "REVENUE",
                  "COST",
                  "CLV",
                  "MARGIN",
                  "DETAIL",
                ].map((heading) => (
                  <th key={heading} className="whitespace-nowrap px-5 py-5">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-[#E8EDF3] transition hover:bg-[#F8FAFD]"
                >
                  <td className="px-5 py-5">
                    <strong className="block text-base font-semibold text-[#011D3F]">
                      {row.name}
                    </strong>
                    <span className="mt-1 block text-sm text-[#8290A1]">
                      {row.id}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-5">
                    <span className="inline-flex rounded-full bg-[#EDF4FA] px-3 py-1.5 text-sm font-semibold text-[#145A9E]">
                      {row.segment}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 text-[#40566F]">
                    {row.lifecycle}
                  </td>
                  <td className="px-5 py-5 text-[#40566F]">
                    {fmt(row.transactions)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 text-[#40566F]">
                    {money(row.revenue)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 text-[#40566F]">
                    {money(row.cost)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 font-bold text-[#0868B2]">
                    {money(row.clv)}
                  </td>
                  <td className="px-5 py-5 font-semibold text-[#16805D]">
                    {row.margin.toFixed(1)}%
                  </td>
                  <td className="px-5 py-5">
                    <button
                      type="button"
                      onClick={() => setSelected(row)}
                      className="whitespace-nowrap rounded-md px-2 py-1 text-sm font-bold text-[#0868B2] hover:bg-[#EDF4FA]"
                    >
                      View detail
                    </button>
                  </td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-16 text-center text-base text-[#8290A1]"
                  >
                    No customers match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-[#E8EDF3] bg-[#FAFCFE] px-5 py-4 text-sm text-[#718198]">
          Jika tabel melebar, geser tabel ke kanan atau kiri untuk melihat
          seluruh kolom.
        </div>
      </section>

      {/* DEFINITIONS */}
      <section className="rounded-xl border border-[#DCE4EF] bg-white p-5 shadow-sm sm:p-7">
        <SectionTitle
          title="Metric definitions & interpretation"
          description="Penjelasan ringkas agar angka pada dashboard tidak salah ditafsirkan."
        />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-lg bg-[#F6F9FD] p-5">
            <p className="text-base font-bold text-[#173D68]">Revenue</p>
            <p className="mt-2 text-sm leading-6 text-[#687A90]">
              Recorded customer sales over the selected observation period.
            </p>
          </div>
          <div className="rounded-lg bg-[#F6F9FD] p-5">
            <p className="text-base font-bold text-[#173D68]">Cost</p>
            <p className="mt-2 text-sm leading-6 text-[#687A90]">
              Cost components included by the project&apos;s agreed
              profitability definition.
            </p>
          </div>
          <div className="rounded-lg bg-[#F6F9FD] p-5">
            <p className="text-base font-bold text-[#173D68]">CLV</p>
            <p className="mt-2 text-sm leading-6 text-[#687A90]">
              Customer lifetime value must follow the project&apos;s documented
              calculation method; this sample preview uses revenue minus cost
              only.
            </p>
          </div>
        </div>
      </section>

      {/* CUSTOMER DETAIL MODAL */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#071A30]/60 p-4 sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-detail-title"
            className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E8EDF3] pb-5">
              <div>
                <p className="text-sm font-bold tracking-[0.12em] text-[#0868B2]">
                  CUSTOMER VALUE DETAIL
                </p>
                <h2
                  id="customer-detail-title"
                  className="mt-2 text-2xl font-bold text-[#011D3F] sm:text-3xl"
                >
                  {selected.name}
                </h2>
                <p className="mt-1 text-sm text-[#8290A1]">{selected.id}</p>
              </div>
              <button
                type="button"
                aria-label="Close detail"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-[#52677F] transition hover:bg-[#F1F5F9]"
              >
                <X size={22} />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                ["CLV", money(selected.clv)],
                ["Revenue", money(selected.revenue)],
                ["Cost", money(selected.cost)],
                ["Margin", `${selected.margin.toFixed(1)}%`],
                ["Transactions", fmt(selected.transactions)],
                ["RFM segment", selected.rfm],
                ["CLV segment", selected.segment],
                ["Lifecycle", selected.lifecycle],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-[#F4F7FB] p-5">
                  <p className="text-sm font-medium text-[#718198]">{label}</p>
                  <p className="mt-2 break-words text-lg font-bold text-[#011D3F]">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-6 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
              Illustrative record only. Confirm the metric definitions and
              source fields before using live results.
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="min-h-[46px] rounded-lg bg-[#011D3F] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#123B68]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
