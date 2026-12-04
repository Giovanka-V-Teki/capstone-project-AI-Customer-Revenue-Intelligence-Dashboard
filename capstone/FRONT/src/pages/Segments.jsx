import { useEffect, useMemo, useState } from "react";
import {
  Users,
  TrendingUp,
  ShieldAlert,
  Plus,
  Trash2,
  GripVertical,
  Save,
  RotateCcw,
  ChevronDown,
  Search,
  X,
  Layers3,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Pencil,
  Eye,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";
import {
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
} from "recharts";

const STORAGE_KEY = "capstone-created-segments-v1";
const COLORS = [
  "#9AA9BB",
  "#1455A0",
  "#32A376",
  "#E6AE3D",
  "#8D7CC0",
  "#D85A70",
  "#5E9AC4",
  "#96A3B4",
];

const initialSegments = [
  {
    name: "New",
    count: 2,
    percentage: 0.004,
    description: "Pelanggan baru yang baru memasuki ekosistem.",
    color: "#6097A9",
    risk: "Low",
    value: "Rp 450 ribu",
    builtIn: true,
  },
  {
    name: "Active",
    count: 2706,
    percentage: 5.412,
    description: "Pelanggan yang masih aktif bertransaksi.",
    color: "#0868B2",
    risk: "Medium",
    value: "Rp 1,9 juta",
    builtIn: true,
  },
  {
    name: "Loyal",
    count: 11691,
    percentage: 23.382,
    description: "Pelanggan dengan hubungan transaksi yang kuat.",
    color: "#16805D",
    risk: "Low",
    value: "Rp 4,6 juta",
    builtIn: true,
  },
  {
    name: "At Risk",
    count: 4968,
    percentage: 9.936,
    description: "Pelanggan yang membutuhkan perhatian retensi.",
    color: "#D69E36",
    risk: "High",
    value: "Rp 2,8 juta",
    builtIn: true,
  },
  {
    name: "Dormant",
    count: 8672,
    percentage: 17.344,
    description: "Pelanggan yang mulai tidak aktif.",
    color: "#7C65B5",
    risk: "High",
    value: "Rp 1,2 juta",
    builtIn: true,
  },
  {
    name: "Churned",
    count: 20586,
    percentage: 41.172,
    description: "Pelanggan yang telah masuk kategori churn.",
    color: "#D46B56",
    risk: "High",
    value: "Rp 900 ribu",
    builtIn: true,
  },
  {
    name: "Reactivated",
    count: 260,
    percentage: 0.52,
    description: "Pelanggan yang kembali bertransaksi.",
    color: "#173D68",
    risk: "Medium",
    value: "Rp 2,1 juta",
    builtIn: true,
  },
  {
    name: "Other",
    count: 1115,
    percentage: 2.23,
    description: "Pelanggan yang belum masuk kategori utama.",
    color: "#8492A6",
    risk: "Medium",
    value: "Rp 1,5 juta",
    builtIn: true,
  },
];

const fieldOptions = {
  "Lifecycle Stage": [
    "New",
    "Active",
    "Loyal",
    "At Risk",
    "Dormant",
    "Churned",
    "Reactivated",
    "Other",
  ],
  "Churn Risk": ["Low", "Medium", "High"],
  "RFM Segment": [
    "Champions",
    "Loyal Customers",
    "Potential Loyalist",
    "At Risk",
    "Lost",
    "New Customers",
  ],
  "Marketing Consent": ["Opt-in", "Opt-out"],
  "Open Complaint": ["Yes", "No"],
  "Recommended Action": [
    "RENEWAL_REMINDER",
    "RETENTION",
    "WIN_BACK",
    "NO_ACTION",
  ],
  "CLV Segment": ["High Value", "Medium Value", "Low Value"],
};

const demoCustomers = [
  {
    id: "CUST-0001",
    name: "Customer Demo 001",
    lifecycle: "At Risk",
    churn: "High",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    clv: "High Value",
    rfm: "At Risk",
  },
  {
    id: "CUST-0002",
    name: "Customer Demo 002",
    lifecycle: "Loyal",
    churn: "Low",
    consent: "Opt-in",
    complaint: "No",
    action: "RETENTION",
    clv: "High Value",
    rfm: "Champions",
  },
  {
    id: "CUST-0003",
    name: "Customer Demo 003",
    lifecycle: "Dormant",
    churn: "High",
    consent: "Opt-out",
    complaint: "Yes",
    action: "NO_ACTION",
    clv: "Low Value",
    rfm: "Lost",
  },
  {
    id: "CUST-0004",
    name: "Customer Demo 004",
    lifecycle: "Active",
    churn: "Medium",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    clv: "Medium Value",
    rfm: "Potential Loyalist",
  },
  {
    id: "CUST-0005",
    name: "Customer Demo 005",
    lifecycle: "At Risk",
    churn: "High",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    clv: "High Value",
    rfm: "At Risk",
  },
  {
    id: "CUST-0006",
    name: "Customer Demo 006",
    lifecycle: "New",
    churn: "Low",
    consent: "Opt-in",
    complaint: "No",
    action: "NO_ACTION",
    clv: "Low Value",
    rfm: "New Customers",
  },
  {
    id: "CUST-0007",
    name: "Customer Demo 007",
    lifecycle: "Reactivated",
    churn: "Medium",
    consent: "Opt-out",
    complaint: "No",
    action: "NO_ACTION",
    clv: "Medium Value",
    rfm: "Potential Loyalist",
  },
  {
    id: "CUST-0008",
    name: "Customer Demo 008",
    lifecycle: "Churned",
    churn: "High",
    consent: "Opt-in",
    complaint: "Yes",
    action: "NO_ACTION",
    clv: "Low Value",
    rfm: "Lost",
  },
  {
    id: "CUST-0009",
    name: "Customer Demo 009",
    lifecycle: "Loyal",
    churn: "Low",
    consent: "Opt-in",
    complaint: "No",
    action: "RETENTION",
    clv: "High Value",
    rfm: "Champions",
  },
  {
    id: "CUST-0010",
    name: "Customer Demo 010",
    lifecycle: "Active",
    churn: "Medium",
    consent: "Opt-in",
    complaint: "No",
    action: "RENEWAL_REMINDER",
    clv: "Medium Value",
    rfm: "Loyal Customers",
  },
];

function loadSavedSegments() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    // Bersihkan duplikat nama lama yang mungkin sudah tersimpan sebelumnya.
    const unique = new Map();
    parsed.forEach((segment) => {
      const key = String(segment?.name || "")
        .trim()
        .toLowerCase();
      if (key && !unique.has(key)) unique.set(key, segment);
    });
    return [...unique.values()];
  } catch {
    return [];
  }
}

function MetricCard({ icon: Icon, label, value, note }) {
  return (
    <div className="segment-metric-card flex min-h-[150px] flex-col rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_8px_24px_rgba(23,32,51,0.045)]">
      <div className="flex items-center justify-between">
        <span className="text-xs tracking-wider font-semibold text-[#7B8495]">
          {label}
        </span>
        <Icon size={19} className="text-[#0868B2}" />
      </div>
      <div className="mt-3 text-3xl font-bold text-[#172033]">{value}</div>
      <p className="mt-auto pt-1 text-xs text-[#7B8495]">{note}</p>
    </div>
  );
}

function RuleSelect({ value, options, onChange }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none border border-[#DCE3EC] rounded-md bg-white px-3 py-3 pr-8 text-sm outline-none focus:border-[#0868B2]"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-[#8290A1]"
      />
    </div>
  );
}

function getCustomerValue(customer, field) {
  const map = {
    "Lifecycle Stage": "lifecycle",
    "Churn Risk": "churn",
    "RFM Segment": "rfm",
    "Marketing Consent": "consent",
    "Open Complaint": "complaint",
    "Recommended Action": "action",
    "CLV Segment": "clv",
  };
  return customer[map[field]];
}

function matchesRules(customer, rules, logic) {
  if (!rules.length) return false;
  const outcomes = rules.map((rule) => {
    const actual = getCustomerValue(customer, rule.field);
    const equal = actual === rule.value;
    return rule.operator === "not equals" ? !equal : equal;
  });
  return logic === "AND" ? outcomes.every(Boolean) : outcomes.some(Boolean);
}

function SegmentBuilder({ onSave, onCancelEdit, editingSegment, language }) {
  // Builder baru selalu kosong. Aturan lama hanya dimuat saat pengguna memilih Edit.
  const [rules, setRules] = useState(() => editingSegment?.rules || []);
  const [logic, setLogic] = useState(() => editingSegment?.logic || "AND");
  const [segmentName, setSegmentName] = useState(
    () => editingSegment?.name || "",
  );
  const [description, setDescription] = useState(
    () => editingSegment?.description || "",
  );
  const [dragged, setDragged] = useState(null);

  useEffect(() => {
    if (!editingSegment) return;
    setRules(editingSegment.rules || []);
    setLogic(editingSegment.logic || "AND");
    setSegmentName(editingSegment.name || "");
    setDescription(editingSegment.description || "");
  }, [editingSegment?.id]);

  const matches = useMemo(
    () =>
      demoCustomers.filter((customer) => matchesRules(customer, rules, logic)),
    [rules, logic],
  );

  const addRule = () =>
    setRules((old) => [
      ...old,
      {
        id: Date.now() + Math.random(),
        field: "Lifecycle Stage",
        operator: "equals",
        value: "Active",
      },
    ]);

  const updateRule = (id, key, value) => {
    setRules((old) =>
      old.map((rule) => {
        if (rule.id !== id) return rule;
        if (key === "field")
          return { ...rule, field: value, value: fieldOptions[value][0] };
        return { ...rule, [key]: value };
      }),
    );
  };

  const moveRule = (target) => {
    if (dragged == null || dragged === target) return;
    setRules((old) => {
      const next = [...old];
      const from = next.findIndex((rule) => rule.id === dragged);
      const to = next.findIndex((rule) => rule.id === target);
      if (from < 0 || to < 0) return old;
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
    setDragged(null);
  };

  const handleSave = () => {
    if (!segmentName.trim()) {
      alert(translateText("Masukkan nama segment terlebih dahulu.", language));
      return;
    }
    if (!rules.length) {
      alert(translateText("Tambahkan minimal satu kondisi sebelum menyimpan segment.", language));
      return;
    }
    onSave({
      id: editingSegment?.id || Date.now(),
      name: segmentName.trim(),
      description: description.trim(),
      rules,
      logic,
      count: matches.length,
      createdAt: editingSegment?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isCustom: true,
    });
  };

  return (
    <LocalizedContent language={language}>
    <div className="space-y-5">
      <div className="bg-[#E7F0F8] border border-[#C7D8E8] rounded-lg p-4 flex gap-3">
        <Sparkles size={20} className="text-[#0868B2] shrink-0" />
        <div>
          <p className="font-semibold text-sm text-[#011D3F]">
            {editingSegment ? "Edit Saved Segment" : "Create a New Segment"}
          </p>
          <p className="text-xs text-[#5A6B80] mt-1">
            {editingSegment
              ? "Perbarui aturan segmen yang sudah tersimpan. Perubahan akan menggantikan versi sebelumnya."
              : "Mulai dengan memberi nama segmen, tambahkan kondisi, lalu periksa preview sebelum menyimpan."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-[#5A6B80] block mb-2">
            SEGMENT NAME
          </label>
          <input
            value={segmentName}
            onChange={(e) => setSegmentName(e.target.value)}
            className="w-full border border-[#DCE3EC] rounded-md px-4 py-3 text-sm outline-none focus:border-[#0868B2]"
            placeholder="Enter segment name"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#5A6B80] block mb-2">
            DESCRIPTION
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-[#DCE3EC] rounded-md px-4 py-3 text-sm outline-none focus:border-[#0868B2]"
            placeholder="Describe this segment"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E3E8EF] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-semibold text-[#011D3F]">Segment Conditions</h3>
            <p className="text-xs text-[#8290A1] mt-1">
              Atur kondisi pelanggan. Gunakan AND/OR untuk menggabungkan aturan.
            </p>
          </div>
          <button
            onClick={addRule}
            className="flex items-center gap-2 bg-[#0868B2] text-white px-4 py-2.5 rounded-md text-sm font-medium hover:bg-[#064E85]"
          >
            <Plus size={16} /> Add condition
          </button>
        </div>

        <div className="space-y-3">
          {rules.map((rule, index) => (
            <div key={rule.id}>
              {index > 0 && (
                <div className="flex items-center gap-3 my-3">
                  <div className="h-px bg-[#E3E8EF] flex-1" />
                  <button
                    onClick={() =>
                      setLogic((old) => (old === "AND" ? "OR" : "AND"))
                    }
                    className="bg-[#E7F0F8] border border-[#C7D8E8] text-[#064A7A] rounded-full px-4 py-1 text-xs font-bold"
                  >
                    {logic} · click to switch
                  </button>
                  <div className="h-px bg-[#E3E8EF] flex-1" />
                </div>
              )}
              <div
                draggable
                onDragStart={() => setDragged(rule.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => moveRule(rule.id)}
                onDragEnd={() => setDragged(null)}
                className="grid grid-cols-1 md:grid-cols-[24px_1.2fr_1fr_1.2fr_38px] gap-3 items-center bg-[#F8FAFC] border border-[#E3E8EF] rounded-lg p-3"
              >
                <GripVertical
                  size={19}
                  className="text-[#8290A1] cursor-grab"
                />
                <div>
                  <label className="text-[10px] text-[#8290A1] block mb-1">
                    FIELD
                  </label>
                  <RuleSelect
                    value={rule.field}
                    options={Object.keys(fieldOptions)}
                    onChange={(v) => updateRule(rule.id, "field", v)}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#8290A1] block mb-1">
                    OPERATOR
                  </label>
                  <RuleSelect
                    value={rule.operator}
                    options={["equals", "not equals"]}
                    onChange={(v) => updateRule(rule.id, "operator", v)}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-[#8290A1] block mb-1">
                    VALUE
                  </label>
                  <RuleSelect
                    value={rule.value}
                    options={fieldOptions[rule.field]}
                    onChange={(v) => updateRule(rule.id, "value", v)}
                  />
                </div>
                <button
                  onClick={() =>
                    setRules((old) => old.filter((r) => r.id !== rule.id))
                  }
                  title="Remove condition"
                  className="p-2 text-red-500 hover:bg-red-50 rounded-md"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
          ))}
          {!rules.length && (
            <div className="border border-dashed border-[#C7D8E8] rounded-lg p-8 text-center text-sm text-[#8290A1]">
              Belum ada kondisi. Klik Add condition untuk mulai membangun
              segment.
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3 mt-5 pt-5 border-t border-[#E3E8EF]">
          <button
            onClick={() => setRules([])}
            className="text-sm text-[#5A6B80] flex items-center gap-2"
          >
            <RotateCcw size={15} /> Clear all
          </button>
          <div className="flex gap-2">
            {editingSegment && (
              <button
                onClick={onCancelEdit}
                className="border border-[#DCE3EC] px-4 py-3 rounded-md text-sm"
              >
                Cancel
              </button>
            )}
            <button
              onClick={handleSave}
              className="flex items-center gap-2 bg-[#011D3F] text-white px-5 py-3 rounded-md text-sm hover:bg-[#173D68]"
            >
              <Save size={16} />{" "}
              {editingSegment ? "Update segment" : "Save segment"}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E3E8EF] rounded-lg overflow-hidden">
        <div className="p-5 border-b border-[#E3E8EF] flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Segment Preview</h3>
            <p className="text-xs text-[#8290A1] mt-1">
              Matching records from the 10-record sample dataset
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold text-[#0868B2]">
              {matches.length}
            </div>
            <div className="text-xs text-[#8290A1]">Matched sample records</div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="segments-data-table w-full min-w-[900px] text-sm">
            <thead className="bg-[#F8FAFC] text-[10px] text-[#5A6B80]">
              <tr>
                <th className="text-left p-4">CUSTOMER</th>
                <th className="text-left p-4">LIFECYCLE</th>
                <th className="text-left p-4">CHURN RISK</th>
                <th className="text-left p-4">CONSENT</th>
                <th className="text-left p-4">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((c) => (
                <tr key={c.id} className="border-t border-[#E3E8EF]">
                  <td className="p-4 font-medium">
                    {c.name}
                    <span className="block text-xs text-[#8290A1] mt-1">
                      {c.id}
                    </span>
                  </td>
                  <td className="p-4">{c.lifecycle}</td>
                  <td className="p-4">{c.churn}</td>
                  <td className="p-4">{c.consent}</td>
                  <td className="p-4 text-[#0868B2] text-xs font-semibold">
                    {c.action}
                  </td>
                </tr>
              ))}
              {!matches.length && (
                <tr>
                  <td colSpan="5" className="text-center p-8 text-[#8290A1]">
                    Tidak ada sample customer yang cocok dengan kondisi ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </LocalizedContent>
  );
}

export default function Segments({ language = "English" }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const [selectedSegment, setSelectedSegment] = useState(null);
  const [savedSegments, setSavedSegments] = useState(loadSavedSegments);
  const [search, setSearch] = useState("");
  const [editingSegment, setEditingSegment] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSegments));
    } catch (error) {
      console.error("Unable to persist saved segments:", error);
    }
  }, [savedSegments]);

  const chartData = initialSegments.map((s) => ({
    name: s.name,
    customers: s.count,
  }));
  const allSegments = useMemo(
    () => [
      ...initialSegments,
      ...savedSegments.map((s) => ({
        ...s,
        count: s.count ?? 0,
        percentage: 0,
        description: s.description || "Custom segment created by user.",
        color: "#0868B2",
        risk: "Custom",
        value: "Calculated from sample",
        isCustom: true,
      })),
    ],
    [savedSegments],
  );

  const visibleSegments = allSegments.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()),
  );

  const saveSegment = (segment) => {
    const duplicate = savedSegments.some(
      (item) =>
        item.id !== segment.id &&
        item.name.trim().toLowerCase() === segment.name.trim().toLowerCase(),
    );
    if (duplicate) {
      alert(
        translateText(
          "Nama segmen sudah digunakan. Gunakan nama lain agar daftar tidak membingungkan.",
          language,
        ),
      );
      return;
    }
    setSavedSegments((old) => {
      const exists = old.some((item) => item.id === segment.id);
      return exists
        ? old.map((item) => (item.id === segment.id ? segment : item))
        : [...old, segment];
    });
    setEditingSegment(null);
    setActiveTab("Created Segments");
  };

  const deleteSegment = (id) => {
    if (!window.confirm(translateText("Hapus saved segment ini?", language))) return;
    setSavedSegments((old) => old.filter((item) => item.id !== id));
    if (selectedSegment?.id === id) setSelectedSegment(null);
  };

  const editSegment = (segment) => {
    setEditingSegment(segment);
    setActiveTab("Segment Builder");
  };

  return (
    <LocalizedContent language={language}>
    <div className="segments-page min-w-0 space-y-6">
      <div>
        <p className="mb-2 text-xs font-bold tracking-[0.16em] text-[#1455A0]">
          CUSTOMER INTELLIGENCE
        </p>
        <h1 className="text-4xl font-bold text-[#172033]">
          Customer Segmentation
        </h1>
        <p className="mt-2 text-sm text-[#7B8495]">
          Understand customer groups, value profiles, and lifecycle
          characteristics across all 8 segments.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-[#E6EAF0] border-l-4 border-l-[#1455A0] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="mb-1 text-sm font-bold text-[#172033]">ABOUT THIS MODULE</h3>
          <p className="text-sm leading-6 text-[#586274]">
            Analyze the eight customer lifecycle segments and create additional
            audience definitions using a visual rule builder. Saved custom
            segments are stored in this browser.
          </p>
        </div>
        <p className="shrink-0 text-xs text-[#7B8495] sm:max-w-[260px] sm:text-right">
          Demo note: preview counts use 10 sample records, not the full
          50,000-customer database.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            id: "Overview",
            title: "Overview",
            subtitle: "Ringkasan segmentasi",
          },
          {
            id: "Segment Explorer",
            title: "Segment Explorer",
            subtitle: "Jelajahi segmen pelanggan",
          },
          {
            id: "Segment Builder",
            title: "Segment Builder",
            subtitle: "Buat atau edit segmen",
          },
          {
            id: "Created Segments",
            title: `Created Segments (${savedSegments.length})`,
            subtitle: "Daftar segmen tersimpan",
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id === "Segment Builder") setEditingSegment(null);
              setActiveTab(tab.id);
            }}
            className={`min-h-[82px] rounded-xl border p-4 text-left transition ${activeTab === tab.id ? "border-[#1455A0] bg-[#EAF2FF] ring-1 ring-[#1455A0]" : "border-[#E6EAF0] bg-white hover:border-[#9BBDE5]"}`}
          >
            <span
              className={`block text-sm font-semibold ${activeTab === tab.id ? "text-[#172033]" : "text-[#4B5565]"}`}
            >
              {tab.title}
            </span>
            <span className="mt-1 block text-xs text-[#7B8495]">
              {tab.subtitle}
            </span>
          </button>
        ))}
      </div>

      {activeTab === "Overview" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <MetricCard
              icon={Users}
              label="Total Customers"
              value="50,000"
              note="Current project dataset"
            />
            <MetricCard
              icon={Layers3}
              label="Lifecycle Segments"
              value="8"
              note="Defined customer groups"
            />
            <MetricCard
              icon={ShieldAlert}
              label="High Risk Segments"
              value="3"
              note="Segments requiring attention"
            />
            <MetricCard
              icon={TrendingUp}
              label="Saved Segments"
              value={savedSegments.length}
              note="Custom segments in browser"
            />
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="flex min-h-[460px] min-w-0 flex-col rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_8px_24px_rgba(23,32,51,0.04)] sm:p-6">
              <h3 className="text-lg font-semibold text-[#172033]">
                Customer Distribution
              </h3>
              <p className="mt-1 text-sm text-[#7B8495]">
                Distribution across lifecycle segments
              </p>
              <div className="relative mt-3 h-[285px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={initialSegments}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={82}
                      outerRadius={120}
                      paddingAngle={2}
                    >
                      {initialSegments.map((s, i) => (
                        <Cell key={s.name} fill={COLORS[i]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) =>
                        Number(value).toLocaleString("en-US")
                      }
                    />
                  </RePieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-[#172033]">
                    50,000
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#7B8495]">
                    Customers
                  </span>
                </div>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2 2xl:grid-cols-4">
                {initialSegments.map((s, i) => (
                  <div key={s.name} className="flex min-w-0 items-center gap-2 text-xs">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: COLORS[i] }}
                    />
                    <span className="truncate text-[#586274]">{s.name}</span>
                    <strong className="ml-auto text-[#172033]">
                      {s.count.toLocaleString("en-US")}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex min-h-[460px] min-w-0 flex-col rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_8px_24px_rgba(23,32,51,0.04)] sm:p-6">
              <h3 className="text-lg font-semibold text-[#172033]">
                Customers by Segment
              </h3>
              <p className="mt-1 text-sm text-[#7B8495]">
                Customer count comparison across lifecycle stages
              </p>
              <div className="mt-3 min-h-[360px] flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ left: 8, right: 56, top: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF0" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 13, fill: "#7B8495" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={100}
                      tick={{ fontSize: 13, fill: "#586274" }}
                    />
                    <Tooltip
                      contentStyle={{
                        border: "1px solid #E6EAF0",
                        borderRadius: 12,
                        boxShadow: "0 8px 24px rgba(23,32,51,0.08)",
                      }}
                      formatter={(value) => Number(value).toLocaleString("en-US")}
                    />
                    <Bar
                      dataKey="customers"
                      fill="#1455A0"
                      barSize={20}
                      radius={[0, 6, 6, 0]}
                    >
                      <LabelList
                        dataKey="customers"
                        position="right"
                        formatter={(value) =>
                          Number(value).toLocaleString("en-US")
                        }
                        style={{
                          fill: "#586274",
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E6EAF0] bg-white shadow-[0_8px_24px_rgba(23,32,51,0.04)]">
            <div className="border-b border-[#E6EAF0] p-5 sm:px-6">
              <h3 className="text-lg font-semibold text-[#172033]">Lifecycle Segment Summary</h3>
              <p className="mt-1 text-sm text-[#7B8495]">
                Select a segment to inspect its characteristics and indicative value.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="segments-data-table w-full min-w-[900px] text-sm">
                <thead className="bg-[#F1F4F8] text-[10px] text-[#586274]">
                  <tr>
                    <th className="p-4 text-left">SEGMENT</th>
                    <th className="p-4 text-left">CUSTOMERS</th>
                    <th className="p-4 text-left">DISTRIBUTION</th>
                    <th className="p-4 text-left">RISK PROFILE</th>
                    <th className="p-4 text-left">INDICATIVE VALUE</th>
                    <th className="p-4 text-left">DETAIL</th>
                  </tr>
                </thead>
                <tbody>
                  {initialSegments.map((s) => (
                    <tr
                      key={s.name}
                      className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]"
                    >
                      <td className="p-4 font-semibold">{s.name}</td>
                      <td className="p-4">{s.count.toLocaleString("en-US")}</td>
                      <td className="p-4">{s.percentage.toFixed(2)}%</td>
                      <td className="p-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            s.risk === "Low"
                              ? "bg-emerald-50 text-emerald-700"
                              : s.risk === "Medium"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {s.risk}
                        </span>
                      </td>
                      <td className="p-4">{s.value}</td>
                      <td className="p-4">
                        <button
                          onClick={() => setSelectedSegment(s)}
                          className="inline-flex items-center gap-1 font-semibold text-[#1455A0] transition hover:text-[#0B3B78]"
                        >
                          Explore <ArrowRight size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "Segment Explorer" && (
        <>
          <div className="relative max-w-md">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lifecycle or created segment..."
              className="w-full border border-[#DCE3EC] rounded-md py-3 pl-10 pr-3 text-sm outline-none focus:border-[#0868B2]"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleSegments.map((s) => (
              <button
                key={s.id || s.name}
                onClick={() => setSelectedSegment(s)}
                className="bg-white border border-[#E3E8EF] rounded-lg p-5 text-left hover:border-[#0868B2] hover:shadow-md transition"
              >
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-lg text-[#011D3F]">
                    {s.name}
                  </span>
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ background: s.color }}
                  />
                </div>
                <div className="text-3xl font-semibold text-[#011D3F] mt-5">
                  {Number(s.count || 0).toLocaleString("en-US")}
                </div>
                <p className="text-xs text-[#8290A1] mt-1">
                  {s.isCustom
                    ? "Matching sample records"
                    : `Customers · ${s.percentage.toFixed(2)}%`}
                </p>
                <p className="text-sm text-[#5A6B80] mt-4 leading-6">
                  {s.description}
                </p>
                <div className="flex justify-between mt-5 pt-4 border-t border-[#E3E8EF] text-xs">
                  <span className="text-[#8290A1]">Risk: {s.risk}</span>
                  <span className="text-[#0868B2] font-semibold">
                    View details →
                  </span>
                </div>
              </button>
            ))}
            {!visibleSegments.length && (
              <p className="text-sm text-[#8290A1]">No segments found.</p>
            )}
          </div>
        </>
      )}

      {activeTab === "Segment Builder" && (
        <SegmentBuilder
          key={editingSegment?.id || "new-segment"}
          language={language}
          onSave={saveSegment}
          editingSegment={editingSegment}
          onCancelEdit={() => {
            setEditingSegment(null);
            setActiveTab("Created Segments");
          }}
        />
      )}

      {activeTab === "Created Segments" && (
        <div className="bg-white border border-[#E3E8EF] rounded-lg overflow-hidden">
          <div className="p-5 border-b border-[#E3E8EF] flex flex-wrap justify-between items-center gap-3">
            <div>
              <h3 className="font-semibold text-xl text-[#011D3F]">
                Segmen Tersimpan
              </h3>
              <p className="text-sm text-[#8290A1] mt-1">
                Halaman ini hanya menampilkan segmen yang sudah disimpan. Untuk
                membuat segmen baru, gunakan tombol di sebelah kanan.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingSegment(null);
                setActiveTab("Segment Builder");
              }}
              className="bg-[#0868B2] text-white px-4 py-2.5 rounded-md text-sm flex items-center gap-2"
            >
              <Plus size={16} /> Buat Segmen Baru
            </button>
          </div>
          {!savedSegments.length ? (
            <div className="p-12 text-center">
              <Layers3 size={34} className="mx-auto text-[#8290A1]" />
              <h4 className="font-semibold mt-4">Belum ada segmen tersimpan</h4>
              <p className="text-sm text-[#8290A1] mt-2">
                Buat segmen pertama melalui Segment Builder. Setelah disimpan,
                segmen akan muncul di halaman ini.
              </p>
              <button
                onClick={() => {
                  setEditingSegment(null);
                  setActiveTab("Segment Builder");
                }}
                className="mt-5 bg-[#0868B2] text-white px-5 py-3 rounded-md text-sm"
              >
                Buat Segmen Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="segments-data-table w-full min-w-[900px] text-sm">
                <thead className="bg-[#F8FAFC] text-[10px] text-[#5A6B80]">
                  <tr>
                    <th className="text-left p-4">SEGMENT NAME</th>
                    <th className="text-left p-4">CONDITIONS</th>
                    <th className="text-left p-4">SAMPLE MATCHES</th>
                    <th className="text-left p-4">LOGIC</th>
                    <th className="text-left p-4">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {savedSegments.map((segment) => (
                    <tr key={segment.id} className="border-t border-[#E3E8EF]">
                      <td className="p-4">
                        <strong>{segment.name}</strong>
                        <span className="block text-xs text-[#8290A1] mt-1">
                          {segment.description}
                        </span>
                      </td>
                      <td className="p-4">
                        {segment.rules?.length || 0} rules
                      </td>
                      <td className="p-4 font-semibold text-[#0868B2]">
                        {segment.count ?? 0}
                      </td>
                      <td className="p-4">{segment.logic}</td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            title="View"
                            onClick={() =>
                              setSelectedSegment({ ...segment, isCustom: true })
                            }
                            className="p-2 text-[#0868B2] hover:bg-blue-50 rounded"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            title="Edit"
                            onClick={() => editSegment(segment)}
                            className="p-2 text-[#0868B2] hover:bg-blue-50 rounded"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            title="Delete"
                            onClick={() => deleteSegment(segment.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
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
        </div>
      )}

      {selectedSegment && (
        <div
          className="fixed inset-0 z-50 bg-[#011D3F]/30 flex items-center justify-center p-4"
          onClick={() => setSelectedSegment(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-7xl max-h-[96vh] overflow-y-auto shadow-2xl p-6 sm:p-10 lg:p-14"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-base tracking-widest text-[#0868B2] font-bold">
                  SEGMENT PROFILE
                </p>
                <h2 className="text-3xl font-semibold text-[#011D3F] mt-2">
                  {selectedSegment.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedSegment(null)}
                className="p-3 hover:bg-slate-100 rounded-xl"
              >
                <X size={22} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 my-8">
              <div className="bg-[#F3F5F8] rounded-xl p-6">
                <p className="text-base text-[#8290A1]">
                  {selectedSegment.isCustom ? "Sample matches" : "Customers"}
                </p>
                <p className="text-3xl font-semibold mt-3">
                  {Number(selectedSegment.count || 0).toLocaleString("en-US")}
                </p>
              </div>
              <div className="bg-[#F3F5F8] rounded-xl p-6">
                <p className="text-base text-[#8290A1]">Logic</p>
                <p className="text-3xl font-semibold mt-3">
                  {selectedSegment.logic || selectedSegment.risk}
                </p>
              </div>
            </div>
            <p className="text-lg text-[#5A6B80] leading-8">
              {selectedSegment.description}
            </p>
            {selectedSegment.isCustom && (
              <div className="mt-7 space-y-3">
                <p className="font-semibold text-lg">Saved conditions</p>
                {(selectedSegment.rules || []).map((rule, index) => (
                  <div
                    key={rule.id}
                    className="text-lg leading-8 bg-[#F8FAFC] border border-[#E3E8EF] rounded-xl p-5"
                  >
                    {index > 0 && (
                      <strong className="text-[#0868B2] mr-2">
                        {selectedSegment.logic}
                      </strong>
                    )}
                    {rule.field} {rule.operator} {rule.value}
                  </div>
                ))}
              </div>
            )}
            {!selectedSegment.isCustom && (
              <div className="mt-7 space-y-4 text-lg">
                <div className="flex justify-between border-b border-[#E3E8EF] pb-4">
                  <span className="text-[#8290A1]">Risk profile</span>
                  <strong>{selectedSegment.risk}</strong>
                </div>
                <div className="flex justify-between border-b border-[#E3E8EF] pb-4">
                  <span className="text-[#8290A1]">Indicative value</span>
                  <strong>{selectedSegment.value}</strong>
                </div>
              </div>
            )}
            <button
              onClick={() => {
                setSelectedSegment(null);
                if (selectedSegment.isCustom) editSegment(selectedSegment);
                else {
                  setEditingSegment(null);
                  setActiveTab("Segment Builder");
                }
              }}
              className="mt-8 w-full bg-[#0868B2] text-white rounded-xl py-4 text-base font-semibold"
            >
              {selectedSegment.isCustom
                ? "Edit this segment"
                : "Create related segment"}
            </button>
          </div>
        </div>
      )}
    </div>
    </LocalizedContent>
  );
}
