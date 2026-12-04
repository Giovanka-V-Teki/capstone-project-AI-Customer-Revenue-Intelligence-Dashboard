import { useEffect, useState } from "react";
import {
  FlaskConical,
  Plus,
  Search,
  Download,
  Play,
  Pause,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  X,
  Save,
  BarChart3,
  Users,
  TrendingUp,
  Info,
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
  Legend,
} from "recharts";

const seedExperiments = [
  {
    id: "EXP-001",
    name: "Renewal Reminder Timing",
    hypothesis:
      "A reminder around the observed renewal trigger window improves return rate.",
    objective: "Renewal rate",
    audience: "At Risk · Eligible",
    control: "No additional reminder",
    variant: "Reminder on trigger day",
    status: "Draft",
    start: "2026-12-05",
    end: "2026-12-19",
    notes:
      "Compare eligible customers only. Preserve consent, complaint and contact-frequency safeguards.",
  },
  {
    id: "EXP-002",
    name: "Retention Message Approach",
    hypothesis: "A concise retention message may improve customer response.",
    objective: "Response rate",
    audience: "Loyal · Eligible",
    control: "Standard message",
    variant: "Personalized message",
    status: "Planned",
    start: "2026-12-08",
    end: "2026-12-22",
    notes: "Message content and channel must follow consent settings.",
  },
];
const statusList = ["Draft", "Planned", "Running", "Paused", "Completed"];
const sampleResults = [
  {
    metric: "Return rate",
    control: 41.2,
    variant: 44.3,
    unit: "%",
    format: "percent",
  },
  {
    metric: "Average revenue per customer",
    control: 198500,
    variant: 207591,
    unit: "Rp",
    format: "money",
  },
  {
    metric: "Eligible customer response",
    control: 32.8,
    variant: 35.1,
    unit: "%",
    format: "percent",
  },
];
const input =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]";
function Status({ value }) {
  const c =
    {
      Draft: "bg-slate-100 text-slate-600",
      Planned: "bg-blue-50 text-blue-700",
      Running: "bg-green-50 text-green-700",
      Paused: "bg-amber-50 text-amber-700",
      Completed: "bg-purple-50 text-purple-700",
    }[value] || "bg-slate-100 text-slate-600";
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${c}`}>
      {value}
    </span>
  );
}
function Metric({ icon: Icon, label, value, note }) {
  return (
    <div className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-[#5A6B80]">
          {label}
        </span>
        <Icon size={19} className="text-[#0868B2]" />
      </div>
      <div className="mt-4 text-2xl font-semibold text-[#011D3F]">{value}</div>
      <p className="mt-2 text-xs text-[#8290A1]">{note}</p>
    </div>
  );
}
function initialExperiments() {
  try {
    const v = JSON.parse(
      localStorage.getItem("capstone-experiments-v1") || "null",
    );
    return Array.isArray(v) ? v : seedExperiments;
  } catch {
    return seedExperiments;
  }
}

export default function Experiments({ language = "English" }) {
  const [experiments, setExperiments] = useState(initialExperiments);
  const [tab, setTab] = useState("Experiment Registry");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    name: "",
    hypothesis: "",
    objective: "Renewal rate",
    audience: "At Risk · Eligible",
    control: "Current approach",
    variant: "Proposed approach",
    status: "Draft",
    start: "",
    end: "",
    notes: "",
  });
  useEffect(() => {
    localStorage.setItem(
      "capstone-experiments-v1",
      JSON.stringify(experiments),
    );
  }, [experiments]);
  const filtered = experiments.filter(
    (e) =>
      (!query ||
        `${e.name} ${e.id} ${e.objective}`
          .toLowerCase()
          .includes(query.toLowerCase())) &&
      (statusFilter === "All" || e.status === statusFilter),
  );
  const count = (s) => experiments.filter((e) => e.status === s).length;
  const create = () => {
    setEditing(null);
    setForm({
      name: "",
      hypothesis: "",
      objective: "Renewal rate",
      audience: "At Risk · Eligible",
      control: "Current approach",
      variant: "Proposed approach",
      status: "Draft",
      start: "",
      end: "",
      notes: "",
    });
    setShowForm(true);
  };
  const edit = (e) => {
    setEditing(e);
    setForm({ ...e });
    setShowForm(true);
  };
  const save = (ev) => {
    ev.preventDefault();
    if (!form.name.trim()) return;
    if (form.start && form.end && form.end < form.start) {
      alert(translateText("Tanggal selesai tidak boleh sebelum tanggal mulai.", language));
      return;
    }
    if (editing)
      setExperiments((old) =>
        old.map((x) =>
          x.id === editing.id ? { ...x, ...form, name: form.name.trim() } : x,
        ),
      );
    else
      setExperiments((old) => [
        {
          ...form,
          id: `EXP-${String(Date.now()).slice(-6)}`,
          name: form.name.trim(),
        },
        ...old,
      ]);
    setShowForm(false);
  };
  const remove = (id) => {
    if (confirm(translateText("Hapus eksperimen ini?", language)))
      setExperiments((old) => old.filter((x) => x.id !== id));
  };
  const updateStatus = (id, status) =>
    setExperiments((old) =>
      old.map((x) => (x.id === id ? { ...x, status } : x)),
    );
  const exportCsv = () => {
    const h = [
      "id",
      "name",
      "hypothesis",
      "objective",
      "audience",
      "control",
      "variant",
      "status",
      "start",
      "end",
      "notes",
    ];
    const csv = [h, ...filtered.map((e) => h.map((k) => e[k] ?? ""))]
      .map((r) =>
        r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "experiments-registry.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  const resultData = sampleResults.map((x) => ({
    metric: x.metric,
    Control: x.control,
    Variant: x.variant,
  }));
  return (
    <LocalizedContent language={language}>
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">
            CUSTOMER & REVENUE INTELLIGENCE
          </p>
          <h1 className="text-3xl font-semibold text-[#011D3F]">Experiments</h1>
          <p className="mt-2 text-sm text-[#5A6B80]">
            Plan, document and compare controlled customer strategy experiments.
          </p>
        </div>
        <button
          onClick={create}
          className="inline-flex items-center gap-2 rounded-md bg-[#0868B2] px-4 py-3 text-sm font-semibold text-white"
        >
          <Plus size={17} /> Create experiment
        </button>
      </header>
      <div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
        <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
        <div>
          <p className="text-sm font-semibold text-[#011D3F]">
            Experiment planning preview
          </p>
          <p className="mt-1 text-xs leading-5 text-[#52677F]">
            Experiment records are saved in this browser. The comparison figures
            shown in Results are illustrative reference values, not the outcome
            of a statistically validated experiment. No customer is assigned,
            contacted or randomized by this frontend.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={FlaskConical}
          label="TOTAL EXPERIMENTS"
          value={experiments.length}
          note="Experiment plans in this browser"
        />
        <Metric
          icon={Clock3}
          label="DRAFT"
          value={count("Draft")}
          note="Still being designed"
        />
        <Metric
          icon={Play}
          label="RUNNING"
          value={count("Running")}
          note="Marked as running"
        />
        <Metric
          icon={CheckCircle2}
          label="COMPLETED"
          value={count("Completed")}
          note="Marked as completed"
        />
      </div>
      <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC]">
        {[
          "Experiment Registry",
          "Results & Comparison",
          "Experiment Guidelines",
        ].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === t ? "border-[#0868B2] text-[#0868B2]" : "border-transparent text-[#5A6B80]"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Experiment Registry" && (
        <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] p-5">
            <div>
              <h2 className="font-semibold text-[#011D3F]">
                Experiment registry
              </h2>
              <p className="mt-1 text-xs text-[#8290A1]">
                {filtered.length} experiments shown
              </p>
            </div>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-md border border-[#DCE3EC] px-3 py-2 text-xs font-semibold text-[#173D68]"
            >
              <Download size={14} /> Export CSV
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 border-b border-[#E3E8EF] p-5 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search experiment..."
                className={`${input} pl-9`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={input}
            >
              <option>All</option>
              {statusList.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#8290A1]">
              No experiments found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-sm">
                <thead className="bg-[#F8FAFC] text-[10px] tracking-wider text-[#5A6B80]">
                  <tr>
                    {[
                      "EXPERIMENT",
                      "OBJECTIVE",
                      "AUDIENCE",
                      "CONTROL VS VARIANT",
                      "PERIOD",
                      "STATUS",
                      "ACTIONS",
                    ].map((x) => (
                      <th key={x} className="p-4 text-left">
                        {x}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr
                      key={e.id}
                      className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                    >
                      <td className="p-4">
                        <button
                          onClick={() => setSelected(e)}
                          className="text-left font-semibold text-[#011D3F] hover:text-[#0868B2]"
                        >
                          {e.name}
                        </button>
                        <span className="mt-1 block text-xs text-[#8290A1]">
                          {e.id}
                        </span>
                      </td>
                      <td className="p-4">{e.objective}</td>
                      <td className="p-4">{e.audience}</td>
                      <td className="p-4 text-xs">
                        {e.control} <span className="text-[#0868B2]">vs</span>{" "}
                        {e.variant}
                      </td>
                      <td className="p-4 text-xs text-[#687A90]">
                        {e.start || "—"} → {e.end || "—"}
                      </td>
                      <td className="p-4">
                        <Status value={e.status} />
                      </td>
                      <td className="p-4">
                        <div className="flex gap-1">
                          <button
                            onClick={() => edit(e)}
                            className="rounded p-2 text-[#0868B2] hover:bg-blue-50"
                            title="Edit"
                          >
                            ✎
                          </button>
                          <button
                            onClick={() =>
                              updateStatus(
                                e.id,
                                e.status === "Running" ? "Paused" : "Running",
                              )
                            }
                            className="rounded p-2 text-green-700 hover:bg-green-50"
                            title="Toggle running"
                          >
                            {e.status === "Running" ? (
                              <Pause size={16} />
                            ) : (
                              <Play size={16} />
                            )}
                          </button>
                          <button
                            onClick={() => remove(e.id)}
                            className="rounded p-2 text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            ×
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
      {tab === "Results & Comparison" && (
        <div className="space-y-5">
          <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
            <h2 className="font-semibold text-[#011D3F]">
              Control vs variant comparison
            </h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              Illustrative figures only · not a measured experiment result
            </p>
            <div className="mt-5 h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={resultData}
                  margin={{ left: 8, right: 15, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E8EF" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Control" fill="#8DA2B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Variant" fill="#0868B2" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="overflow-x-auto rounded-lg border border-[#E3E8EF] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-left text-[10px] tracking-wider text-[#5A6B80]">
                <tr>
                  <th className="p-4">METRIC</th>
                  <th className="p-4">CONTROL</th>
                  <th className="p-4">VARIANT</th>
                  <th className="p-4">DIFFERENCE</th>
                </tr>
              </thead>
              <tbody>
                {sampleResults.map((r) => (
                  <tr key={r.metric} className="border-t border-[#E3E8EF]">
                    <td className="p-4 font-semibold text-[#173D68]">
                      {r.metric}
                    </td>
                    <td className="p-4">
                      {r.format === "money"
                        ? `Rp ${r.control.toLocaleString("id-ID")}`
                        : `${r.control}%`}
                    </td>
                    <td className="p-4">
                      {r.format === "money"
                        ? `Rp ${r.variant.toLocaleString("id-ID")}`
                        : `${r.variant}%`}
                    </td>
                    <td className="p-4 font-semibold text-[#16805D]">
                      +
                      {r.format === "money"
                        ? `Rp ${(r.variant - r.control).toLocaleString("id-ID")}`
                        : `${(r.variant - r.control).toFixed(1)} pp`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
      {tab === "Experiment Guidelines" && (
        <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
          <h2 className="font-semibold text-[#011D3F]">
            Experiment design checklist
          </h2>
          <p className="mt-1 text-xs text-[#8290A1]">
            Recommended documentation before interpreting a campaign test.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              {
                title: "Define one hypothesis",
                desc: "State the expected change and why the intervention could affect the chosen outcome.",
              },
              {
                title: "Choose a primary metric",
                desc: "Specify one primary KPI, its unit, observation window and calculation method.",
              },
              {
                title: "Create comparable groups",
                desc: "Define control and variant assignment, eligibility and exclusion rules before launch.",
              },
              {
                title: "Protect customers",
                desc: "Apply consent, open-complaint, reminder timing and contact-frequency safeguards to both groups.",
              },
              {
                title: "Set sample and duration",
                desc: "Determine sample size and test duration using an appropriate statistical design.",
              },
              {
                title: "Evaluate uncertainty",
                desc: "Review confidence intervals, statistical power and practical business impact; do not rely on uplift alone.",
              },
            ].map((x) => (
              <div
                key={x.title}
                className="rounded-lg border border-[#E3E8EF] p-4"
              >
                <p className="font-semibold text-[#173D68]">{x.title}</p>
                <p className="mt-2 text-xs leading-5 text-[#687A90]">
                  {x.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#011D3F]/40 p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onSubmit={save}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                  EXPERIMENT SETUP
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-[#011D3F]">
                  {editing ? "Edit experiment" : "Create experiment"}
                </h2>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                <X size={19} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="md:col-span-2">
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  EXPERIMENT NAME
                </span>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={input}
                />
              </label>
              <label className="md:col-span-2">
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  HYPOTHESIS
                </span>
                <textarea
                  rows="2"
                  value={form.hypothesis}
                  onChange={(e) =>
                    setForm({ ...form, hypothesis: e.target.value })
                  }
                  className={input}
                />
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  PRIMARY OBJECTIVE
                </span>
                <select
                  value={form.objective}
                  onChange={(e) =>
                    setForm({ ...form, objective: e.target.value })
                  }
                  className={input}
                >
                  {[
                    "Renewal rate",
                    "Retention rate",
                    "Response rate",
                    "Revenue per customer",
                    "Reactivation rate",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  TARGET AUDIENCE
                </span>
                <select
                  value={form.audience}
                  onChange={(e) =>
                    setForm({ ...form, audience: e.target.value })
                  }
                  className={input}
                >
                  {[
                    "At Risk · Eligible",
                    "Active · Eligible",
                    "Loyal · Eligible",
                    "Dormant · Eligible",
                    "Saved segment",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  CONTROL GROUP
                </span>
                <input
                  value={form.control}
                  onChange={(e) =>
                    setForm({ ...form, control: e.target.value })
                  }
                  className={input}
                />
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  VARIANT GROUP
                </span>
                <input
                  value={form.variant}
                  onChange={(e) =>
                    setForm({ ...form, variant: e.target.value })
                  }
                  className={input}
                />
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  STATUS
                </span>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className={input}
                >
                  {statusList.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  START DATE
                </span>
                <input
                  type="date"
                  value={form.start}
                  onChange={(e) => setForm({ ...form, start: e.target.value })}
                  className={input}
                />
              </label>
              <label>
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  END DATE
                </span>
                <input
                  type="date"
                  value={form.end}
                  onChange={(e) => setForm({ ...form, end: e.target.value })}
                  className={input}
                />
              </label>
              <label className="md:col-span-2">
                <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
                  NOTES
                </span>
                <textarea
                  rows="2"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className={input}
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t border-[#E3E8EF] pt-5">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-[#DCE3EC] px-4 py-2.5 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#0868B2] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Save experiment
              </button>
            </div>
          </form>
        </div>
      )}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#011D3F]/40 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                  EXPERIMENT DETAIL
                </p>
                <h2 className="mt-2 text-xl font-semibold text-[#011D3F]">
                  {selected.name}
                </h2>
                <p className="mt-1 text-xs text-[#8290A1]">{selected.id}</p>
              </div>
              <button onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 space-y-3 text-sm">
              {[
                ["Hypothesis", selected.hypothesis || "Not provided"],
                ["Objective", selected.objective],
                ["Audience", selected.audience],
                ["Control", selected.control],
                ["Variant", selected.variant],
                ["Status", selected.status],
                [
                  "Period",
                  `${selected.start || "Not set"} – ${selected.end || "Not set"}`,
                ],
                ["Notes", selected.notes || "No notes"],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-[#E3E8EF] pb-3">
                  <p className="text-xs text-[#8290A1]">{k}</p>
                  <p className="mt-1 text-sm font-medium text-[#011D3F]">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
