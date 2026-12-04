import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const EMPTY_VALUE = "Data Not Available";

export function ApiState({ loading, error, empty, retry, language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  if (loading) {
    return (
      <p role="status" className="rounded-lg bg-[#F7F9FC] px-4 py-3 text-sm text-[#52677F]">
        {isID ? "Memuat data aktual..." : "Loading actual data..."}
      </p>
    );
  }
  if (error) {
    const apiUnavailable = error === "API_UNAVAILABLE";
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F1D6A8] bg-[#FFF8EF] px-4 py-3 text-sm text-[#87521A]">
        <span>
          {apiUnavailable
            ? isID
              ? "Data API belum terhubung. Dashboard lokal tetap bisa digunakan."
              : "API data is not connected. The local dashboard remains available."
            : `${isID ? "Data API gagal dimuat:" : "API data could not be loaded:"} ${error}`}
        </span>
        <button type="button" onClick={retry} className="font-semibold underline">
          {isID ? "Coba lagi" : "Retry"}
        </button>
      </div>
    );
  }
  if (empty) {
    return (
      <p role="status" className="rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] px-4 py-6 text-center text-sm text-[#8290A1]">
        {isID ? "Tidak ada data untuk filter ini." : "No data is available for this filter."}
      </p>
    );
  }
  return null;
}

export function MetricValue({ value, loading, unavailable = false }) {
  if (loading) return "Loading...";
  if (unavailable || value === null || value === undefined) return EMPTY_VALUE;
  return value;
}

export function DateRangeFields({
  language = "English",
  startDate,
  endDate,
  onStartDate,
  onEndDate,
}) {
  const isID = language === "Bahasa Indonesia";
  return (
    <>
      <label>
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
          {isID ? "Tanggal mulai" : "Start date"}
        </span>
        <input
          type="date"
          value={startDate}
          max={endDate || undefined}
          onChange={(event) => onStartDate(event.target.value)}
          className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#172033]"
        />
      </label>
      <label>
        <span className="mb-1.5 block text-xs font-semibold text-[#5A6B80]">
          {isID ? "Tanggal selesai" : "End date"}
        </span>
        <input
          type="date"
          value={endDate}
          min={startDate || undefined}
          onChange={(event) => onEndDate(event.target.value)}
          className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#172033]"
        />
      </label>
    </>
  );
}

function axisLabel(value) {
  if (typeof value !== "string") return value;
  if (!/^\d{4}-\d{2}(?:-\d{2})?$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { year: "numeric", month: "short" }).format(date);
}

export function ApiChart({
  data,
  categoryKey,
  series,
  type = "bar",
  language = "English",
  valueFormatter = (value) => value,
  emptyMessage = EMPTY_VALUE,
}) {
  if (!data?.length) {
    return (
      <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] px-4 text-center text-sm text-[#8290A1]">
        {emptyMessage}
      </div>
    );
  }

  const Chart = type === "line" ? LineChart : BarChart;
  return (
    <div className="h-[260px] w-full" role="img" aria-label={language === "Bahasa Indonesia" ? "Grafik data aktual" : "Actual data chart"}>
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
          <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" />
          <XAxis dataKey={categoryKey} tickFormatter={axisLabel} tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={valueFormatter} tick={{ fontSize: 11 }} />
          <Tooltip
            labelFormatter={axisLabel}
            formatter={(value, name) => [valueFormatter(value), name]}
          />
          {series.length > 1 && <Legend />}
          {series.map((item) =>
            type === "line" ? (
              <Line
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.name}
                stroke={item.color}
                strokeWidth={2}
                dot={false}
              />
            ) : (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.name}
                fill={item.color}
                radius={[4, 4, 0, 0]}
              />
            ),
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}
