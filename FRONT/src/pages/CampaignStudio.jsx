import { useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Plus,
  Search,
  CalendarDays,
  Users,
  Send,
  Pause,
  Play,
  Pencil,
  Trash2,
  X,
  Save,
  Filter,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Download,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";

const STORAGE_KEY = "capstone-campaign-studio-v1";
const seedCampaigns = [
  {
    id: 1,
    name: "At Risk Renewal Reminder",
    objective: "Renewal",
    audience: "At Risk · Eligible",
    channel: "WhatsApp",
    status: "Draft",
    startDate: "2026-12-05",
    endDate: "2026-12-12",
    audienceSize: 0,
    notes:
      "Target only customers who pass consent, complaint and reminder-window checks.",
  },
  {
    id: 2,
    name: "Loyal Customer Retention",
    objective: "Retention",
    audience: "Loyal · Eligible",
    channel: "Email",
    status: "Scheduled",
    startDate: "2026-12-08",
    endDate: "2026-12-15",
    audienceSize: 0,
    notes: "Retention communication for eligible loyal customers.",
  },
];
const objectives = [
  "Renewal",
  "Retention",
  "Win-back",
  "Reactivation",
  "Engagement",
];
const channels = ["WhatsApp", "Email", "Push Notification", "SMS"];
const statuses = ["Draft", "Scheduled", "Active", "Paused", "Completed"];

function readCampaigns() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return Array.isArray(saved) ? saved : seedCampaigns;
  } catch {
    return seedCampaigns;
  }
}
function Badge({ status }) {
  const style =
    {
      Draft: "bg-slate-100 text-slate-600",
      Scheduled: "bg-blue-50 text-blue-700",
      Active: "bg-green-50 text-green-700",
      Paused: "bg-amber-50 text-amber-700",
      Completed: "bg-purple-50 text-purple-700",
    }[status] || "bg-slate-100 text-slate-600";
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
}
function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-[10px] tracking-wider font-bold text-[#5A6B80] mb-2">
        {label}
      </span>
      {children}
    </label>
  );
}
const inputClass =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]";

export default function CampaignStudio({ language = "English" }) {
  const [campaigns, setCampaigns] = useState(readCampaigns);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    name: "",
    objective: "Renewal",
    audience: "At Risk · Eligible",
    channel: "WhatsApp",
    status: "Draft",
    startDate: "",
    endDate: "",
    notes: "",
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
  }, [campaigns]);

  const filtered = useMemo(
    () =>
      campaigns.filter(
        (c) =>
          (!query ||
            `${c.name} ${c.objective} ${c.audience}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (statusFilter === "All" || c.status === statusFilter),
      ),
    [campaigns, query, statusFilter],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      objective: "Renewal",
      audience: "At Risk · Eligible",
      channel: "WhatsApp",
      status: "Draft",
      startDate: "",
      endDate: "",
      notes: "",
    });
    setShowForm(true);
  };
  const openEdit = (campaign) => {
    setEditing(campaign);
    setForm({ ...campaign });
    setShowForm(true);
  };
  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      alert(translateText("Tanggal selesai tidak boleh sebelum tanggal mulai.", language));
      return;
    }
    if (editing)
      setCampaigns((old) =>
        old.map((c) =>
          c.id === editing.id ? { ...c, ...form, name: form.name.trim() } : c,
        ),
      );
    else
      setCampaigns((old) => [
        { ...form, id: Date.now(), name: form.name.trim(), audienceSize: 0 },
        ...old,
      ]);
    setShowForm(false);
  };
  const remove = (id) => {
    if (!window.confirm(translateText("Hapus campaign ini?", language))) return;
    setCampaigns((old) => old.filter((c) => c.id !== id));
    if (selected?.id === id) setSelected(null);
  };
  const changeStatus = (id, status) =>
    setCampaigns((old) => old.map((c) => (c.id === id ? { ...c, status } : c)));
  const exportCsv = () => {
    const header = [
      "name",
      "objective",
      "audience",
      "channel",
      "status",
      "start_date",
      "end_date",
      "notes",
    ];
    const csv = [header, ...filtered.map((c) => header.map((k) => c[k] ?? ""))]
      .map((row) =>
        row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign-studio.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const count = (status) => campaigns.filter((c) => c.status === status).length;

  return (
    <LocalizedContent language={language}>
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-widest font-bold text-[#0868B2] mb-2">
            CUSTOMER & REVENUE INTELLIGENCE
          </p>
          <h1 className="text-3xl font-semibold text-[#011D3F]">
            Campaign Studio
          </h1>
          <p className="text-sm text-[#5A6B80] mt-2">
            Create, organise and monitor customer campaign plans.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-md bg-[#0868B2] px-4 py-3 text-sm font-semibold text-white hover:bg-[#064E85]"
        >
          <Plus size={17} /> Create campaign
        </button>
      </header>

      <div className="rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 flex gap-3">
        <AlertCircle size={19} className="text-[#0868B2] shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-[#011D3F]">
            Campaign planning workspace
          </p>
          <p className="mt-1 text-xs leading-5 text-[#52677F]">
            This is a frontend planning module. Campaign records are stored in
            this browser only. Audience sizes, delivery results and actual sends
            are not connected to DuckDB or a messaging provider yet. Creating a
            campaign here does not contact customers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          [
            Megaphone,
            "Total campaigns",
            campaigns.length,
            "All campaign plans",
          ],
          [Pencil, "Draft", count("Draft"), "Still being prepared"],
          [Clock3, "Scheduled", count("Scheduled"), "Planned for later"],
          [Play, "Active", count("Active"), "Currently marked active"],
        ].map(([Icon, label, value, note]) => (
          <div
            key={label}
            className="bg-white border border-[#E3E8EF] rounded-lg p-5 shadow-sm"
          >
            <div className="flex justify-between">
              <span className="text-xs tracking-wider font-semibold text-[#5A6B80]">
                {label.toUpperCase()}
              </span>
              <Icon size={19} className="text-[#0868B2]" />
            </div>
            <div className="mt-4 text-3xl font-semibold text-[#011D3F]">
              {value}
            </div>
            <p className="mt-2 text-xs text-[#8290A1]">{note}</p>
          </div>
        ))}
      </div>

      <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-[#0868B2]" />
          <h2 className="font-semibold text-[#011D3F]">Campaign filters</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_240px]">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search campaign name, objective or audience"
              className={`${inputClass} pl-9`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option>All</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] p-5">
          <div>
            <h2 className="font-semibold text-[#011D3F]">Campaign plans</h2>
            <p className="mt-1 text-xs text-[#8290A1]">
              {filtered.length} campaigns shown
            </p>
          </div>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-md border border-[#DCE3EC] px-3 py-2 text-xs font-semibold text-[#173D68] hover:bg-slate-50"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Megaphone size={34} className="mx-auto text-[#A0AABA]" />
            <p className="mt-3 font-semibold text-[#011D3F]">
              No campaigns found
            </p>
            <p className="mt-1 text-sm text-[#8290A1]">
              Create a campaign or change the filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-sm">
              <thead className="bg-[#F8FAFC] text-[10px] tracking-wider text-[#5A6B80]">
                <tr>
                  {[
                    "CAMPAIGN",
                    "OBJECTIVE",
                    "AUDIENCE",
                    "CHANNEL",
                    "SCHEDULE",
                    "STATUS",
                    "ACTIONS",
                  ].map((h) => (
                    <th key={h} className="p-4 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                  >
                    <td className="p-4">
                      <button
                        onClick={() => setSelected(c)}
                        className="text-left font-semibold text-[#011D3F] hover:text-[#0868B2]"
                      >
                        {c.name}
                      </button>
                      <span className="mt-1 block text-xs text-[#8290A1]">
                        ID: {c.id}
                      </span>
                    </td>
                    <td className="p-4">{c.objective}</td>
                    <td className="p-4">{c.audience}</td>
                    <td className="p-4">{c.channel}</td>
                    <td className="p-4 text-xs text-[#5A6B80]">
                      {c.startDate || "—"}
                      <span className="mx-1">→</span>
                      {c.endDate || "—"}
                    </td>
                    <td className="p-4">
                      <Badge status={c.status} />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <button
                          title="Edit"
                          onClick={() => openEdit(c)}
                          className="rounded p-2 text-[#0868B2] hover:bg-blue-50"
                        >
                          <Pencil size={16} />
                        </button>
                        {c.status === "Active" ? (
                          <button
                            title="Pause"
                            onClick={() => changeStatus(c.id, "Paused")}
                            className="rounded p-2 text-amber-600 hover:bg-amber-50"
                          >
                            <Pause size={16} />
                          </button>
                        ) : (
                          <button
                            title="Mark active"
                            onClick={() => changeStatus(c.id, "Active")}
                            className="rounded p-2 text-green-700 hover:bg-green-50"
                          >
                            <Play size={16} />
                          </button>
                        )}
                        <button
                          title="Delete"
                          onClick={() => remove(c.id)}
                          className="rounded p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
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
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#0868B2]">
                  CAMPAIGN SETUP
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-[#011D3F]">
                  {editing ? "Edit campaign" : "Create campaign"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded p-2 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <Field label="CAMPAIGN NAME">
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputClass}
                    placeholder="e.g. December renewal reminder"
                  />
                </Field>
              </div>
              <Field label="OBJECTIVE">
                <select
                  value={form.objective}
                  onChange={(e) =>
                    setForm({ ...form, objective: e.target.value })
                  }
                  className={inputClass}
                >
                  {objectives.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="TARGET AUDIENCE">
                <select
                  value={form.audience}
                  onChange={(e) =>
                    setForm({ ...form, audience: e.target.value })
                  }
                  className={inputClass}
                >
                  {[
                    "At Risk · Eligible",
                    "Active · Eligible",
                    "Loyal · Eligible",
                    "Dormant · Eligible",
                    "Churned · Eligible",
                    "Custom saved segment",
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="CHANNEL">
                <select
                  value={form.channel}
                  onChange={(e) =>
                    setForm({ ...form, channel: e.target.value })
                  }
                  className={inputClass}
                >
                  {["WhatsApp", "Email", "Push Notification", "SMS"].map(
                    (x) => (
                      <option key={x}>{x}</option>
                    ),
                  )}
                </select>
              </Field>
              <Field label="STATUS">
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className={inputClass}
                >
                  {statuses.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
              <Field label="START DATE">
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="END DATE">
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                  className={inputClass}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="NOTES / CAMPAIGN DESCRIPTION">
                  <textarea
                    rows="3"
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    className={inputClass}
                    placeholder="Describe the campaign purpose and safeguards."
                  />
                </Field>
              </div>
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
                className="inline-flex items-center gap-2 rounded-md bg-[#0868B2] px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Save size={16} />
                {editing ? "Save changes" : "Create campaign"}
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
                  CAMPAIGN DETAIL
                </p>
                <h2 className="mt-2 text-xl font-semibold text-[#011D3F]">
                  {selected.name}
                </h2>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded p-2 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 space-y-3 text-sm">
              {[
                ["Objective", selected.objective],
                ["Audience", selected.audience],
                ["Channel", selected.channel],
                ["Status", selected.status],
                ["Start date", selected.startDate || "Not set"],
                ["End date", selected.endDate || "Not set"],
                ["Notes", selected.notes || "No notes"],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-[#E3E8EF] pb-3"
                >
                  <span className="text-[#8290A1]">{k}</span>
                  <span className="max-w-[65%] text-right font-medium text-[#011D3F]">
                    {v}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs text-[#8290A1]">
              Planning record only. No messages have been sent.
            </p>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
