import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CircleDollarSign,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const monthlyRevenue = [
  { month: "Jul", revenue: 7.8 },
  { month: "Agu", revenue: 8.4 },
  { month: "Sep", revenue: 8.1 },
  { month: "Okt", revenue: 9.6 },
  { month: "Nov", revenue: 10.2 },
  { month: "Des", revenue: 11.4 },
];

const branchRevenue = [
  { branch: "Cabang A", revenue: 3.2 },
  { branch: "Cabang B", revenue: 2.8 },
  { branch: "Cabang C", revenue: 2.4 },
  { branch: "Cabang D", revenue: 1.9 },
  { branch: "Cabang E", revenue: 1.1 },
];

const metrics = [
  {
    label: "Total pendapatan",
    value: "Rp 11,4 miliar",
    change: "+8,4%",
    icon: CircleDollarSign,
  },
  {
    label: "Jumlah transaksi",
    value: "21.680",
    change: "+5,2%",
    icon: Activity,
  },
  {
    label: "Rata-rata transaksi",
    value: "Rp 526 rb",
    change: "+2,8%",
    icon: BarChart3,
  },
  {
    label: "Pelanggan aktif",
    value: "8.420",
    change: "+3,1%",
    icon: Users,
  },
];

function formatBillions(value) {
  return `Rp ${String(value).replace(".", ",")} miliar`;
}

function formatAxisBillions(value) {
  return `${String(value).replace(".", ",")} M`;
}

function PublicDemoDashboard() {
  return (
    <main className="min-h-screen bg-[#F2F6FA] px-4 py-8 text-[#0B2340] sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-[0.18em] text-[#0B6FD4]">
              V-TEKI
            </p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
              Ringkasan performa penjualan
            </h1>
          </div>
          <span className="rounded-full bg-[#E3F2FF] px-4 py-2 text-sm font-semibold text-[#145A91]">
            Demo publik · Read-only
          </span>
        </header>

        <section
          aria-label="Pemberitahuan data demo"
          className="mb-6 flex gap-3 rounded-xl border border-[#B8D9F5] bg-white p-4 text-sm leading-6 text-[#38536E]"
        >
          <ArrowUpRight
            aria-hidden="true"
            className="mt-1 shrink-0 text-[#0B6FD4]"
            size={18}
          />
          <p>
            Angka dan grafik di halaman ini adalah data ilustrasi untuk demo,
            bukan data aktual. Dashboard publik tidak menampilkan detail
            pelanggan dan tidak terhubung ke API privat.
          </p>
        </section>

        <section
          aria-label="Metrik penjualan demo"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map(({ label, value, change, icon: Icon }) => (
            <article
              key={label}
              className="rounded-2xl border border-[#DFE8F0] bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <p className="text-sm font-semibold text-[#60748A]">{label}</p>
                <span className="rounded-xl bg-[#EAF2FC] p-2 text-[#0B6FD4]">
                  <Icon aria-hidden="true" size={19} />
                </span>
              </div>
              <p className="mt-5 text-2xl font-bold">{value}</p>
              <p className="mt-2 text-sm font-semibold text-[#16805D]">
                {change} <span className="font-normal text-[#8290A1]">vs. periode sebelumnya</span>
              </p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <article className="rounded-2xl border border-[#DFE8F0] bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="font-semibold">Tren pendapatan bulanan</h2>
              <p className="mt-1 text-sm text-[#8290A1]">
                Contoh nilai dalam miliar rupiah
              </p>
            </div>
            <div className="h-72" role="img" aria-label="Grafik tren pendapatan demo">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenue}>
                  <defs>
                    <linearGradient id="demoRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0B6FD4" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#0B6FD4" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tickFormatter={formatAxisBillions} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [formatBillions(value), "Pendapatan"]} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#0B6FD4"
                    strokeWidth={3}
                    fill="url(#demoRevenueFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="rounded-2xl border border-[#DFE8F0] bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="font-semibold">Pendapatan per cabang</h2>
              <p className="mt-1 text-sm text-[#8290A1]">
                Contoh nilai dalam miliar rupiah
              </p>
            </div>
            <div className="h-72" role="img" aria-label="Grafik pendapatan cabang demo">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchRevenue} layout="vertical" margin={{ left: 4 }}>
                  <CartesianGrid stroke="#E8EDF3" strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={formatAxisBillions} tick={{ fontSize: 11 }} />
                  <YAxis dataKey="branch" type="category" width={72} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => [formatBillions(value), "Pendapatan"]} />
                  <Bar dataKey="revenue" fill="#39A982" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>

        <footer className="mt-6 text-center text-xs text-[#8290A1]">
          Demo publik hanya berisi angka ilustrasi. Login dan endpoint analitik
          berakun tetap terpisah dan terlindungi.
        </footer>
      </div>
    </main>
  );
}

export default PublicDemoDashboard;
