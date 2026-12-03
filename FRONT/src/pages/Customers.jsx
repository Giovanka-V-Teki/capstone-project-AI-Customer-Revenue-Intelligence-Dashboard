import { useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  UserRound,
  ShieldCheck,
  AlertTriangle,
  ShoppingBag,
  CalendarDays,
  ArrowUpDown,
  Settings2,
  RotateCcw,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";

const initialCustomers = [
  {
    id: "CUST-0001",
    name: "Customer Demo 001",
    churn: "High",
    lifecycle: "At Risk",
    clv: "Rp 2.400.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    rfm: "Potential Loyalist",
    lastPurchase: "2026-06-20",
  },
  {
    id: "CUST-0002",
    name: "Customer Demo 002",
    churn: "Low",
    lifecycle: "Loyal",
    clv: "Rp 5.100.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RETENTION",
    rfm: "Champions",
    lastPurchase: "2026-06-25",
  },
  {
    id: "CUST-0003",
    name: "Customer Demo 003",
    churn: "High",
    lifecycle: "Dormant",
    clv: "Rp 880.000",
    consent: "Opt-out",
    complaint: "Yes",
    action: "NO_ACTION",
    rfm: "At Risk",
    lastPurchase: "2026-02-12",
  },
  {
    id: "CUST-0004",
    name: "Customer Demo 004",
    churn: "Medium",
    lifecycle: "Active",
    clv: "Rp 1.700.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    rfm: "Loyal Customers",
    lastPurchase: "2026-06-15",
  },
  {
    id: "CUST-0005",
    name: "Customer Demo 005",
    churn: "High",
    lifecycle: "At Risk",
    clv: "Rp 3.800.000",
    consent: "Opt-in",
    complaint: "No",
    action: "WIN_BACK",
    rfm: "Cannot Lose Them",
    lastPurchase: "2026-03-11",
  },
  {
    id: "CUST-0006",
    name: "Customer Demo 006",
    churn: "Low",
    lifecycle: "New",
    clv: "Rp 450.000",
    consent: "Opt-in",
    complaint: "No",
    action: "NO_ACTION",
    rfm: "New Customers",
    lastPurchase: "2026-06-28",
  },
  {
    id: "CUST-0007",
    name: "Customer Demo 007",
    churn: "Medium",
    lifecycle: "Reactivated",
    clv: "Rp 2.100.000",
    consent: "Opt-out",
    complaint: "No",
    action: "NO_ACTION",
    rfm: "Promising",
    lastPurchase: "2026-06-10",
  },
  {
    id: "CUST-0008",
    name: "Customer Demo 008",
    churn: "High",
    lifecycle: "Churned",
    clv: "Rp 1.200.000",
    consent: "Opt-in",
    complaint: "Yes",
    action: "NO_ACTION",
    rfm: "Lost",
    lastPurchase: "2025-11-10",
  },
  {
    id: "CUST-0009",
    name: "Customer Demo 009",
    churn: "Low",
    lifecycle: "Loyal",
    clv: "Rp 4.600.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RETENTION",
    rfm: "Champions",
    lastPurchase: "2026-06-22",
  },
  {
    id: "CUST-0010",
    name: "Customer Demo 010",
    churn: "Medium",
    lifecycle: "Active",
    clv: "Rp 1.950.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    rfm: "Potential Loyalist",
    lastPurchase: "2026-06-18",
  },
  {
    id: "CUST-0011",
    name: "Customer Demo 011",
    churn: "High",
    lifecycle: "At Risk",
    clv: "Rp 2.800.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    rfm: "At Risk",
    lastPurchase: "2026-04-19",
  },
  {
    id: "CUST-0012",
    name: "Customer Demo 012",
    churn: "Low",
    lifecycle: "Active",
    clv: "Rp 3.200.000",
    consent: "Opt-in",
    complaint: "No",
    action: "RETENTION",
    rfm: "Loyal Customers",
    lastPurchase: "2026-06-26",
  },
];

const columns = [
  { id: "name", label: "CUSTOMER" },
  { id: "churn", label: "CHURN RISK" },
  { id: "lifecycle", label: "LIFECYCLE" },
  { id: "clv", label: "EST. CLV" },
  { id: "consent", label: "CONSENT" },
  { id: "complaint", label: "COMPLAINT" },
  { id: "action", label: "RECOMMENDED ACTION" },
];

function SelectFilter({ label, value, onChange, options, language }) {
  return (
    <div>
      <label className="block text-sm font-semibold tracking-wider text-[#5A6B80] mb-3">
        {label}
      </label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none border border-[#DCE3EC] bg-white rounded-md px-4 py-3.5 pr-10 text-base outline-none focus:border-[#0868B2]"
        >
          {options.map((o) => (
            <option key={o} value={o}>
              {translateText(o, language)}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#8290A1]"
        />
      </div>
    </div>
  );
}

function Status({ value, type }) {
  const colors = {
    High: "bg-red-50 text-red-700",
    Medium: "bg-amber-50 text-amber-700",
    Low: "bg-green-50 text-green-700",
    "At Risk": "bg-amber-50 text-amber-700",
    Churned: "bg-red-50 text-red-700",
    Loyal: "bg-green-50 text-green-700",
    Active: "bg-blue-50 text-blue-700",
    New: "bg-slate-100 text-slate-700",
    Reactivated: "bg-purple-50 text-purple-700",
    "Opt-in": "bg-green-50 text-green-700",
    "Opt-out": "bg-slate-100 text-slate-600",
    Yes: "bg-red-50 text-red-700",
    No: "bg-green-50 text-green-700",
  };

  return (
    <span
      className={`inline-flex px-2.5 py-1 rounded text-sm font-semibold ${colors[value] || "bg-slate-100 text-slate-600"}`}
    >
      {value}
    </span>
  );
}

function CustomerDrawer({ customer, onClose, isID, language }) {
  if (!customer) return null;

  return (
    <LocalizedContent language={language}>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#011D3F]/55 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="my-auto max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl sm:max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E3E8EF] p-6 flex justify-between items-center">
          <div>
            <p className="text-xs tracking-widest text-[#0868B2] font-bold">
              CUSTOMER 360
            </p>
            <h2 className="text-xl font-semibold text-[#011D3F] mt-1">
              {isID ? "Profil Pelanggan" : "Customer Profile"}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-4 mb-7">
            <div className="w-16 h-16 rounded-full bg-[#E7F0F8] flex items-center justify-center text-[#0868B2]">
              <UserRound size={30} />
            </div>
            <div>
              <h3 className="text-lg font-semibold">{customer.name}</h3>
              <p className="text-sm text-[#8290A1]">{customer.id}</p>
              <div className="mt-2">
                <Status value={customer.lifecycle} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-7">
            <div className="bg-[#F3F5F8] p-4 rounded-lg">
              <p className="text-xs text-[#8290A1]">{isID ? "Estimasi CLV" : "Estimated CLV"}</p>
              <p className="font-semibold text-xl mt-2">{customer.clv}</p>
            </div>
            <div className="bg-[#F3F5F8] p-4 rounded-lg">
              <p className="text-xs text-[#8290A1]">{isID ? "Risiko Churn" : "Churn Risk"}</p>
              <div className="mt-2">
                <Status value={customer.churn} />
              </div>
            </div>
          </div>

          <h4 className="font-semibold mb-4">{isID ? "Informasi Pelanggan" : "Customer Information"}</h4>

          {[
            ["Customer ID", customer.id],
            ["Lifecycle Stage", customer.lifecycle],
            ["RFM Segment", customer.rfm],
            ["Marketing Consent", customer.consent],
            ["Open Complaint", customer.complaint],
            ["Last Purchase", customer.lastPurchase],
          ].map(([k, v]) => (
            <div
              key={k}
              className="flex justify-between gap-4 py-3 border-b border-[#E3E8EF] text-sm"
            >
              <span className="text-[#8290A1]">{k}</span>
              <span className="font-medium text-right">{v}</span>
            </div>
          ))}

          <div className="mt-7">
            <h4 className="font-semibold mb-3">{isID ? "Rekomendasi Terbaru" : "Latest Recommendation"}</h4>
            <div className="border border-[#C7D8E8] bg-[#E7F0F8] rounded-lg p-4">
              <div className="text-xs font-bold tracking-wider text-[#0868B2] mb-2">
                DECISION ENGINE
              </div>
              <p className="font-semibold">{customer.action}</p>
              <p className="text-xs text-[#5A6B80] mt-2">
                {isID
                  ? "Ini adalah rekomendasi demonstrasi. Kelayakan aktual dan penjelasan keputusan akan berasal dari data proyek yang telah divalidasi."
                  : "This is a demonstration recommendation. Actual eligibility and decision explanations will come from the validated project data."}
              </p>
            </div>
          </div>

          <div className="mt-5 flex gap-2 items-start text-xs text-[#5A6B80]">
            <ShieldCheck size={17} className="shrink-0 text-[#0868B2]" />
            {isID
              ? "Identitas pribadi langsung disamarkan dalam demonstrasi ini."
              : "Direct personal identifiers are masked in this demo."}
          </div>
        </div>
      </div>
    </div>
    </LocalizedContent>
  );
}

function MarketingCustomersView({ language }) {
  const isID = language === "Bahasa Indonesia";
  const [query, setQuery] = useState("");
  const columns = [
    "Customer Profile",
    "Membership Tier",
    "Campaign Interaction",
    "Channel Preference",
    "Marketing Consent",
    "Customer Segment",
    "Purchase History",
  ];

  return (
    <div className="space-y-6">
        <header>
          <p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">
            CUSTOMER INTELLIGENCE
          </p>
          <h1 className="text-3xl font-semibold text-[#011D3F]">
            Customer Explorer
          </h1>
          <p className="mt-2 text-sm text-[#5A6B80]">
            {isID
              ? "Tinjau profil pelanggan dan sinyal yang relevan untuk perencanaan pemasaran."
              : "Review customer profiles and signals relevant to marketing planning."}
          </p>
        </header>
        <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
          <div>
            <p className="font-semibold text-[#011D3F]">Data Not Available</p>
            <p className="mt-1 text-sm leading-6 text-[#52677F]">
              {isID
                ? "Data pelanggan aktual belum terhubung. Tidak ada profil atau nilai pelanggan contoh yang ditampilkan."
                : "Actual customer data is not connected. No sample customer profiles or values are displayed."}
            </p>
          </div>
        </div>
        <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[#011D3F]">Customer Profile</h2>
              <p className="mt-1 text-xs text-[#8290A1]">
                {isID
                  ? "Cari pelanggan berdasarkan data yang tersedia."
                  : "Search customers using available records."}
              </p>
            </div>
            <label className="flex min-w-[240px] items-center gap-2 rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm">
              <Search size={16} />
              <input
                type="search"
                aria-label={isID ? "Cari pelanggan" : "Search customers"}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={isID ? "Cari pelanggan..." : "Search customers..."}
                className="min-w-0 flex-1 outline-none placeholder:text-[#8290A1]"
              />
            </label>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
                <tr>
                  {columns.map((column) => (
                    <th key={column} className="px-4 py-3">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center text-[#8290A1]">
                    {isID
                      ? query
                        ? "Data Not Available — tidak ada data pelanggan yang dapat dicocokkan karena sumber belum terhubung."
                        : "Data Not Available — hubungkan crm_customers dan tabel terkait untuk menampilkan Customer Profile."
                      : query
                        ? "Data Not Available — no customer data can be matched because the source is not connected."
                        : "Data Not Available — connect crm_customers and related tables to display Customer Profiles."}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        <p className="text-xs leading-5 text-[#8290A1]">
          {isID
            ? "Data yang dibutuhkan mencakup crm_customers, customer_rfm, customer_lifecycle, customer_clv, customer_churn_risk, customer_consents, campaign_history, dan digital_interactions."
            : "Required data includes crm_customers, customer_rfm, customer_lifecycle, customer_clv, customer_churn_risk, customer_consents, campaign_history, and digital_interactions."}
        </p>
    </div>
  );
}

export default function Customers({ language = "English", role }) {
  const isID = language === "Bahasa Indonesia";
  const [customers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState("Any");
  const [decision, setDecision] = useState("Any");
  const [segment, setSegment] = useState("Any");
  const [consent, setConsent] = useState("Any");
  const [complaint, setComplaint] = useState("Any");
  const [sort, setSort] = useState("Churn Desc");
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState(
    columns.map((c) => c.id),
  );
  const [showColumns, setShowColumns] = useState(false);
  const [dragged, setDragged] = useState(null);
  const pageSize = 8;

  const filtered = useMemo(() => {
    let result = customers.filter((c) => {
      return (
        (c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.id.toLowerCase().includes(search.toLowerCase())) &&
        (risk === "Any" || c.churn === risk) &&
        (decision === "Any" || c.action === decision) &&
        (segment === "Any" || c.lifecycle === segment) &&
        (consent === "Any" || c.consent === consent) &&
        (complaint === "Any" || c.complaint === complaint)
      );
    });

    if (sort === "Churn Desc") {
      const order = { High: 3, Medium: 2, Low: 1 };
      result.sort((a, b) => order[b.churn] - order[a.churn]);
    } else if (sort === "CLV Desc") {
      result.sort(
        (a, b) =>
          Number(b.clv.replace(/\D/g, "")) - Number(a.clv.replace(/\D/g, "")),
      );
    } else if (sort === "Customer A-Z") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [customers, search, risk, decision, segment, consent, complaint, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setSearch("");
    setRisk("Any");
    setDecision("Any");
    setSegment("Any");
    setConsent("Any");
    setComplaint("Any");
    setSort("Churn Desc");
    setPage(1);
  };

  const moveColumn = (target) => {
    if (!dragged || dragged === target) return;
    setVisibleColumns((old) => {
      const next = [...old];
      const from = next.indexOf(dragged);
      const to = next.indexOf(target);
      next.splice(from, 1);
      next.splice(to, 0, dragged);
      return next;
    });
    setDragged(null);
  };

  const cell = (c, key) => {
    if (key === "name")
      return (
        <button onClick={() => setSelected(c)} className="text-left">
          <span className="font-semibold text-[#011D3F] hover:text-[#0868B2]">
            {c.name}
          </span>
          <span className="block text-sm text-[#8290A1] mt-1">{c.id}</span>
        </button>
      );
    if (
      key === "churn" ||
      key === "lifecycle" ||
      key === "consent" ||
      key === "complaint"
    )
      return <Status value={c[key]} />;
    if (key === "clv") return <span className="font-semibold">{c.clv}</span>;
    if (key === "action")
      return (
        <span className="text-xs font-semibold text-[#0868B2]">{c.action}</span>
      );
    return c[key];
  };

  if (role === "Marketing") {
    return <MarketingCustomersView language={language} />;
  }

  return (
    <LocalizedContent language={language}>
    <div className="w-full max-w-none space-y-7 px-4 py-5 sm:px-6 lg:px-8 2xl:px-10">
      <div className="mb-7">
        <p className="text-sm tracking-[0.16em] font-bold text-[#0868B2] mb-3">
          CUSTOMER INTELLIGENCE
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#011D3F]">
          Customer Explorer
        </h1>
        <p className="text-base sm:text-lg text-[#5A6B80] mt-3">
          {isID ? "Cari, saring, dan jelajahi basis data pelanggan." : "Search, filter and explore the resolved customer base."}
        </p>
      </div>

      <div className="bg-white border-l-4 border-[#0868B2] border-y border-r border-[#E3E8EF] rounded-r-xl p-6 sm:p-7 mb-6">
        <h3 className="font-semibold mb-2">{isID ? "TENTANG MODUL INI" : "ABOUT THIS MODULE"}</h3>
        <p className="text-sm text-[#5A6B80] leading-6">
          {isID ? "Jelajahi profil pelanggan, tahap siklus hidup, risiko churn, nilai pelanggan, dan rekomendasi tindakan terbaru." : "Explore customer profiles, lifecycle stages, churn exposure, customer value and the latest recommended actions."}
        </p>
        <p className="mt-3 text-sm leading-6 text-[#8290A1]">
          {isID
            ? "Hanya 12 baris data demonstrasi yang tersedia pada frontend ini. Data pelanggan sebenarnya akan dimuat setelah backend terhubung."
            : "This frontend currently contains 12 illustrative demo rows. Actual customer records will load after the backend is connected."}
        </p>
      </div>

      <div className="bg-white border border-[#E3E8EF] rounded-xl p-6 sm:p-7 mb-6 shadow-sm">
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-[#0868B2]" />
            <h3 className="font-semibold">{isID ? "Filter Pelanggan" : "Customer Filters"}</h3>
          </div>
          <button
            onClick={resetFilters}
            className="text-xs text-[#0868B2] flex items-center gap-1"
          >
            <RotateCcw size={14} /> {isID ? "Atur ulang filter" : "Reset filters"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          <div>
            <label className="block text-sm font-semibold tracking-wider text-[#5A6B80] mb-3">
              {isID ? "CARI PELANGGAN" : "SEARCH CUSTOMER"}
            </label>
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={isID ? "Nama atau ID pelanggan" : "Name or customer ID"}
                className="w-full border border-[#DCE3EC] rounded-lg pl-11 pr-4 py-3.5 text-base outline-none focus:border-[#0868B2]"
              />
            </div>
          </div>

          <SelectFilter
            language={language}
            label={isID ? "RISIKO CHURN" : "CHURN RISK"}
            value={risk}
            onChange={(v) => {
              setRisk(v);
              setPage(1);
            }}
            options={["Any", "High", "Medium", "Low"]}
          />
          <SelectFilter
            language={language}
            label={isID ? "REKOMENDASI TINDAKAN" : "DECISION"}
            value={decision}
            onChange={(v) => {
              setDecision(v);
              setPage(1);
            }}
            options={[
              "Any",
              "RENEWAL_REMINDER",
              "RETENTION",
              "WIN_BACK",
              "NO_ACTION",
            ]}
          />
          <SelectFilter
            language={language}
            label={isID ? "SEGMEN SIKLUS HIDUP" : "LIFECYCLE SEGMENT"}
            value={segment}
            onChange={(v) => {
              setSegment(v);
              setPage(1);
            }}
            options={[
              "Any",
              "New",
              "Active",
              "Loyal",
              "At Risk",
              "Dormant",
              "Churned",
              "Reactivated",
            ]}
          />
          <SelectFilter
            language={language}
            label={isID ? "PERSETUJUAN PEMASARAN" : "MARKETING CONSENT"}
            value={consent}
            onChange={(v) => {
              setConsent(v);
              setPage(1);
            }}
            options={["Any", "Opt-in", "Opt-out"]}
          />
          <SelectFilter
            language={language}
            label={isID ? "KELUHAN TERBUKA" : "OPEN COMPLAINT"}
            value={complaint}
            onChange={(v) => {
              setComplaint(v);
              setPage(1);
            }}
            options={["Any", "Yes", "No"]}
          />
        </div>
      </div>

      <div className="bg-white border border-[#E3E8EF] rounded-xl overflow-hidden shadow-sm">
        <div className="p-6 sm:p-7 flex flex-col sm:flex-row justify-between gap-4 sm:items-center border-b border-[#E3E8EF]">
          <div>
            <h3 className="font-semibold text-lg">
              {filtered.length} customers
            </h3>
            <p className="text-sm text-[#8290A1] mt-1">
              {isID ? "Pilih pelanggan untuk membuka tampilan Customer 360." : "Select a customer to open Customer 360."}
            </p>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowColumns(!showColumns)}
              className="flex items-center gap-2 border border-[#DCE3EC] rounded-md px-3 py-2 text-sm"
            >
              <Settings2 size={16} /> {isID ? "Atur kolom" : "Manage columns"} <ChevronDown size={15} />
            </button>

            {showColumns && (
              <div className="absolute right-0 top-11 z-20 bg-white shadow-xl border border-[#E3E8EF] rounded-lg p-4 w-60">
                <p className="text-xs font-bold mb-3">{isID ? "KOLOM YANG DITAMPILKAN" : "VISIBLE COLUMNS"}</p>
                {columns.map((c) => (
                  <label
                    key={c.id}
                    className="flex items-center gap-2 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns.includes(c.id)}
                      onChange={(e) =>
                        setVisibleColumns((old) =>
                          e.target.checked
                            ? [...old, c.id]
                            : old.filter((x) => x !== c.id),
                        )
                      }
                    />
                    {c.label}
                  </label>
                ))}
                <button
                  onClick={() => setVisibleColumns(columns.map((c) => c.id))}
                  className="text-xs text-[#0868B2] mt-3"
                >
                  {isID ? "Pulihkan pengaturan awal" : "Restore default"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-base whitespace-nowrap">
            <thead className="bg-[#F8FAFC]">
              <tr>
                {columns
                  .filter((c) => visibleColumns.includes(c.id))
                  .map((c) => (
                    <th
                      key={c.id}
                      draggable
                      onDragStart={() => setDragged(c.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => moveColumn(c.id)}
                      className="text-left px-5 py-5 text-xs tracking-wider text-[#5A6B80] cursor-grab"
                    >
                      {c.label} <span className="text-[#B0BCCB]">⠿</span>
                    </th>
                  ))}
                <th className="px-5 py-4 text-[10px] text-[#5A6B80]">{isID ? "DETAIL" : "DETAIL"}</th>
              </tr>
            </thead>

            <tbody>
              {visibleRows.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                >
                  {columns
                    .filter((col) => visibleColumns.includes(col.id))
                    .map((col) => (
                      <td key={col.id} className="px-5 py-5">
                        {cell(c, col.id)}
                      </td>
                    ))}
                  <td className="px-5 py-5">
                    <button
                      onClick={() => setSelected(c)}
                      className="text-[#0868B2] hover:underline text-xs font-semibold flex items-center gap-1"
                    >
                      <Eye size={15} /> View
                    </button>
                  </td>
                </tr>
              ))}

              {visibleRows.length === 0 && (
                <tr>
                  <td
                    colSpan={visibleColumns.length + 1}
                    className="text-center py-14 text-[#8290A1]"
                  >
                    {isID ? "Tidak ada pelanggan yang sesuai." : "No matching customers found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="p-5 sm:p-6 border-t border-[#E3E8EF] flex items-center justify-between gap-3">
          <p className="text-xs text-[#8290A1]">
            {isID ? "Menampilkan " : "Showing "}{filtered.length ? (page - 1) * pageSize + 1 : 0}–
            {Math.min(page * pageSize, filtered.length)}{isID ? " dari " : " of "}{filtered.length}
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-2 border rounded disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>
            <span className="text-xs">
              {page} / {totalPages}
            </span>
            <button
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-2 border rounded disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      <CustomerDrawer customer={selected} isID={isID} language={language} onClose={() => setSelected(null)} />
    </div>
    </LocalizedContent>
  );
}
