import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  UserRound,
  Bell,
  Palette,
  ShieldCheck,
  Database,
  Save,
  RotateCcw,
  CheckCircle2,
  Info,
  LockKeyhole,
  Monitor,
  Moon,
  Sun,
  SlidersHorizontal,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";
import { translateText } from "../i18n/translations";

const KEY = "capstone-dashboard-settings-v1";
const defaults = {
  profileName: "Pengguna Utama",
  role: "Marketing",
  email: "admin@customerintelligence.local",
  language: "Bahasa Indonesia",
  dateFormat: "DD/MM/YYYY",
  compactMode: false,
  emailNotifications: true,
  auditNotifications: true,
  campaignNotifications: true,
  theme: "Light",
  defaultPage: "Executive Overview",
  confirmBeforeDelete: true,
};
function loadSettings() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return defaults;
  }
}
function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold text-[#173D68]">{label}</p>
        {description && (
          <p className="mt-1 text-xs text-[#8290A1]">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-[#0B6FD4]" : "bg-[#CBD5E1]"}`}
      >
        <span
          className={`absolute top-1 size-4 rounded-full bg-white shadow transition ${checked ? "left-6" : "left-1"}`}
        />
      </button>
    </div>
  );
}
function Field({ label, children, description }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">
        {label}
      </span>
      {children}
      {description && (
        <span className="mt-1 block text-xs text-[#8290A1]">{description}</span>
      )}
    </label>
  );
}
const input =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#173D68] outline-none focus:border-[#0B6FD4]";

export default function SettingsPage({
  language = "Bahasa Indonesia",
  onLanguageChange,
  theme = "Light",
  onThemeChange,
}) {
  const [settings, setSettings] = useState(loadSettings);
  const isID = language === "Bahasa Indonesia";
  useEffect(() => {
    setSettings((old) => ({ ...old, theme }));
  }, [theme]);
  const [tab, setTab] = useState("Profile");
  const [saved, setSaved] = useState(false);
  const update = (key, value) => {
    setSettings((old) => ({ ...old, [key]: value }));
    setSaved(false);
  };
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(settings));
    if (settings.language !== language) onLanguageChange?.(settings.language);
    setSaved(true);
  };
  const reset = () => {
    if (
      !window.confirm(
        translateText("Kembalikan pengaturan ke nilai awal?", language),
      )
    )
      return;
    setSettings(defaults);
    onThemeChange?.("Light");
    localStorage.setItem(KEY, JSON.stringify(defaults));
    onLanguageChange?.(defaults.language);
    setSaved(true);
  };
  const tabs = [
    { name: "Profile", label: "Profile", icon: UserRound },
    {
      name: "Preferences",
      label: "Preferences",
      icon: SlidersHorizontal,
    },
    {
      name: "Notifications",
      label: "Notifications",
      icon: Bell,
    },
    {
      name: "Appearance",
      label: "Appearance",
      icon: Palette,
    },
    {
      name: "Security",
      label: "Security",
      icon: ShieldCheck,
    },
    {
      name: "System Information",
      label: "System Information",
      icon: Database,
    },
  ];
  return (
    <LocalizedContent language={language}>
      <div className="space-y-7">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold tracking-widest text-[#0B6FD4]">
              CUSTOMER & REVENUE INTELLIGENCE
            </p>
            <h1 className="text-3xl font-semibold text-[#0B2340]">Settings</h1>
            <p className="mt-2 text-sm text-[#5A6B80]">
              {isID
                ? "Kelola profil dashboard, preferensi, notifikasi, dan pengaturan antarmuka."
                : "Manage dashboard profile, preferences, notifications and interface settings."}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={reset}
              className="inline-flex items-center gap-2 rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm font-semibold text-[#173D68]"
            >
              <RotateCcw size={15} /> {isID ? "Atur ulang" : "Reset"}
            </button>
            <button
              onClick={save}
              className="inline-flex items-center gap-2 rounded-md bg-[#0B6FD4] px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Save size={15} /> {isID ? "Simpan perubahan" : "Save changes"}
            </button>
          </div>
        </header>

        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-[#B9E2CE] bg-[#EFF9F3] p-3 text-sm text-[#176B4B]">
            <CheckCircle2 size={17} /> Pengaturan berhasil disimpan pada browser
            ini.
          </div>
        )}

        <div className="flex flex-col gap-5 lg:flex-row">
          <aside className="h-fit w-full shrink-0 rounded-lg border border-[#E3E8EF] bg-white p-2 lg:w-60">
            {tabs.map(({ name, label, icon: Icon }) => (
              <button
                key={name}
                onClick={() => setTab(name)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-semibold ${tab === name ? "bg-[#EAF2FD] text-[#0B6FD4]" : "text-[#5A6B80] hover:bg-[#F6F8FB]"}`}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </aside>

          <main className="min-w-0 flex-1 rounded-lg border border-[#E3E8EF] bg-white p-5 md:p-7">
            {tab === "Profile" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    User profile
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Account identity used in this dashboard interface.
                  </p>
                </div>
                <div className="flex items-center gap-4 rounded-lg bg-[#F7F9FC] p-4">
                  <div className="flex size-14 items-center justify-center rounded-full bg-[#DCEBFC] text-lg font-bold text-[#0B6FD4]">
                    PU
                  </div>
                  <div>
                    <p className="font-semibold text-[#0B2340]">
                      {settings.profileName}
                    </p>
                    <p className="mt-1 text-xs text-[#8290A1]">
                      Primary dashboard user
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="DISPLAY NAME">
                    <input
                      value={settings.profileName}
                      onChange={(e) => update("profileName", e.target.value)}
                      className={input}
                    />
                  </Field>
                  <Field label="EMAIL">
                    <input
                      type="email"
                      value={settings.email}
                      onChange={(e) => update("email", e.target.value)}
                      className={input}
                    />
                  </Field>
                  <Field
                    label="ROLE"
                    description="Role options configured for the project."
                  >
                    <select
                      value={settings.role}
                      onChange={(e) => update("role", e.target.value)}
                      className={input}
                    >
                      {["Marketing", "CRM", "Sales", "Product"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="ACCOUNT ACCESS">
                    <input
                      readOnly
                      value={isID ? "Pengguna utama" : "Primary user"}
                      className={`${input} bg-[#F7F9FC]`}
                    />
                  </Field>
                </div>
                <div className="rounded-lg border border-[#DCE3EC] p-4 text-xs leading-5 text-[#687A90]">
                  <LockKeyhole size={16} className="mb-2 text-[#0B6FD4]" />
                  Role di sini adalah label profil untuk kebutuhan antarmuka.
                  Pengaturan ini belum menerapkan autentikasi, pembatasan akses
                  API, atau hak akses backend.
                </div>
              </div>
            )}

            {tab === "Preferences" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    Dashboard preferences
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Choose the default behaviour of the workspace.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <Field label="DEFAULT LANDING PAGE">
                    <select
                      value={settings.defaultPage}
                      onChange={(e) => update("defaultPage", e.target.value)}
                      className={input}
                    >
                      {[
                        "Executive Overview",
                        "Customers",
                        "Segments",
                        "Campaign Optimisation",
                        "Campaign Studio",
                        "CLV & Profitability",
                        "Data & AI Operations",
                        "Governance & Audit",
                        "Experiments",
                        "Revenue Simulator",
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="LANGUAGE">
                    <select
                      value={settings.language}
                      onChange={(e) => {
                        update("language", e.target.value);
                        const next = { ...settings, language: e.target.value };
                        localStorage.setItem(KEY, JSON.stringify(next));
                        onLanguageChange?.(e.target.value);
                      }}
                      className={input}
                    >
                      <option>Bahasa Indonesia</option>
                      <option>English</option>
                    </select>
                  </Field>
                  <Field label="DATE FORMAT">
                    <select
                      value={settings.dateFormat}
                      onChange={(e) => update("dateFormat", e.target.value)}
                      className={input}
                    >
                      <option>DD/MM/YYYY</option>
                      <option>MM/DD/YYYY</option>
                      <option>YYYY-MM-DD</option>
                    </select>
                  </Field>
                </div>
                <div className="divide-y divide-[#E3E8EF]">
                  <Toggle
                    checked={settings.compactMode}
                    onChange={(v) => update("compactMode", v)}
                    label="Compact table mode"
                    description="Preference saved locally; table components must be wired to use it."
                  />
                </div>
              </div>
            )}

            {tab === "Notifications" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    Notification preferences
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Choose which dashboard events you want to highlight.
                  </p>
                </div>
                <div className="divide-y divide-[#E3E8EF]">
                  <Toggle
                    checked={settings.emailNotifications}
                    onChange={(v) => update("emailNotifications", v)}
                    label="Email notifications"
                    description="Preference for future system email notifications."
                  />
                  <Toggle
                    checked={settings.campaignNotifications}
                    onChange={(v) => update("campaignNotifications", v)}
                    label="Campaign updates"
                    description="Highlight campaign status and schedule changes."
                  />
                  <Toggle
                    checked={settings.auditNotifications}
                    onChange={(v) => update("auditNotifications", v)}
                    label="Audit and data-quality alerts"
                    description="Highlight consent, eligibility and data-quality issues."
                  />
                </div>
                <div className="rounded-lg bg-[#F7F9FC] p-4 text-xs leading-5 text-[#687A90]">
                  These are saved preferences only. Notification delivery is not
                  connected to an email or messaging service yet.
                </div>
              </div>
            )}

            {tab === "Appearance" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    Appearance
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Choose the preferred dashboard theme.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    {
                      name: "Light",
                      icon: Sun,
                      desc: "Bright workspace with white surfaces",
                    },
                    {
                      name: "Dark",
                      icon: Moon,
                      desc: "Dark workspace theme preference",
                    },
                  ].map(({ name, icon: Icon, desc }) => (
                    <button
                      key={name}
                      onClick={() => {
                        update("theme", name);
                        onThemeChange?.(name);
                        const next = { ...settings, theme: name };
                        localStorage.setItem(KEY, JSON.stringify(next));
                      }}
                      className={`rounded-lg border p-4 text-left ${settings.theme === name ? "border-[#0B6FD4] bg-[#F1F7FE]" : "border-[#E3E8EF] hover:bg-[#F8FAFC]"}`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon size={22} className="text-[#0B6FD4]" />
                        {settings.theme === name && (
                          <CheckCircle2 size={17} className="text-[#0B6FD4]" />
                        )}
                      </div>
                      <p className="mt-4 font-semibold text-[#0B2340]">
                        {name}
                      </p>
                      <p className="mt-1 text-xs text-[#8290A1]">{desc}</p>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#8290A1]">
                  Theme applies immediately to the dashboard and is saved in
                  this browser.
                </p>
              </div>
            )}

            {tab === "Security" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    Security & access
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Current frontend access configuration.
                  </p>
                </div>
                <div className="rounded-lg border border-[#E3E8EF] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-[#EAF2FD]">
                      <LockKeyhole size={19} className="text-[#0B6FD4]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#0B2340]">
                        Single primary-user workspace
                      </p>
                      <p className="mt-1 text-xs text-[#8290A1]">
                        Project interface is designed for one primary user.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 divide-y divide-[#E3E8EF]">
                    <Toggle
                      checked={settings.confirmBeforeDelete}
                      onChange={(v) => update("confirmBeforeDelete", v)}
                      label="Confirm before deleting"
                      description="Show a confirmation step before removing frontend records."
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-[#F2D6B5] bg-[#FFF8EF] p-4 text-xs leading-5 text-[#87521A]">
                  <strong>Security note:</strong> This frontend settings page
                  does not change login credentials or secure the application.
                  Before deployment, implement authentication, server-side role
                  enforcement, secure sessions and API authorization in FastAPI.
                  Do not store passwords in localStorage.
                </div>
              </div>
            )}

            {tab === "System Information" && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B2340]">
                    System information
                  </h2>
                  <p className="mt-1 text-xs text-[#8290A1]">
                    Current frontend project configuration.
                  </p>
                </div>
                <div className="divide-y divide-[#E3E8EF]">
                  {[
                    [
                      "Application",
                      "Customer & Revenue Intelligence Dashboard",
                    ],
                    ["Frontend framework", "React + Vite"],
                    ["Backend plan", "FastAPI"],
                    ["Analytical database", "DuckDB"],
                    ["Database file reference", "hasil.duckdb"],
                    ["Access model", "Single primary user"],
                    [
                      "Configured business roles",
                      "Marketing · CRM · Sales · Product",
                    ],
                    ["Settings storage", "Browser localStorage"],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                    >
                      <span className="text-[#687A90]">{k}</span>
                      <span className="font-semibold text-[#173D68]">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg bg-[#F7F9FC] p-4 text-xs leading-5 text-[#687A90]">
                  Database connection status, API health and deployment version
                  will be displayed here after the FastAPI backend is
                  implemented.
                </div>
              </div>
            )}
          </main>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[#E3E8EF] bg-white p-4">
          <div className="flex items-center gap-2 text-xs text-[#8290A1]">
            <Info size={15} />{" "}
            {isID
              ? "Jangan lupa menyimpan perubahan."
              : "Remember to save your changes."}
          </div>
          <button
            onClick={save}
            className="inline-flex items-center gap-2 rounded-md bg-[#0B6FD4] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Save size={15} /> {isID ? "Simpan pengaturan" : "Save settings"}
          </button>
        </div>
      </div>
    </LocalizedContent>
  );
}
