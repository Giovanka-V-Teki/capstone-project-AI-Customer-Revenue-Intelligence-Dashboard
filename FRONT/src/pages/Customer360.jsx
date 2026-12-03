import {
  AlertTriangle,
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  Clock3,
  Mail,
  MessageCircle,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserRound,
  WalletCards,
} from "lucide-react";
import LocalizedContent from "../i18n/LocalizedContent";

const customer = {
  name: "Rani Halim",
  id: "CUST-0005",
  branch: "Jakarta Selatan Central",
  segment: "Dormant Reactivation",
  churn: "High 0.94",
  lifetimeRevenue: "Rp 42.7jt",
  estForwardValue: "Rp 1.2jt",
  lastPurchase: "187 hari lalu",
  membership: "Bronze",
  consent: "WhatsApp, Email",
  complaint: "No open complaint",
  nextAction: "Dormant Reactivation",
};

const journey = [
  {
    title: "Last completed purchase",
    when: "28 Dec 2025",
    note: "Transaction recorded from Jakarta Selatan Central branch.",
    icon: ShoppingBag,
  },
  {
    title: "Campaign exposure",
    when: "15 Jan 2026",
    note: "Received engagement message but did not convert within the response window.",
    icon: MessageCircle,
  },
  {
    title: "Churn risk update",
    when: "30 Jun 2026",
    note: "Customer entered the high-risk dormant cohort based on inactivity pattern.",
    icon: AlertTriangle,
  },
  {
    title: "Recommended next action",
    when: "Today",
    note: "Launch reactivation incentive via preferred contact channels.",
    icon: Sparkles,
  },
];

const interactions = [
  ["Email consent", "Opt-in"],
  ["WhatsApp consent", "Opt-in"],
  ["SMS consent", "Opt-out"],
  ["Open complaint", "No"],
  ["Sources", "4 connected systems"],
  ["Propensity band", "Medium-high"],
];

export default function Customer360({ language = "Bahasa Indonesia" }) {
  const isID = language === "Bahasa Indonesia";

  const kpis = [
    {
      title: isID ? "Lifetime revenue" : "Lifetime revenue",
      value: customer.lifetimeRevenue,
      icon: CircleDollarSign,
      tone: "text-[#16805D] bg-[#EAF8F1]",
    },
    {
      title: isID ? "Est. forward value" : "Est. forward value",
      value: customer.estForwardValue,
      icon: WalletCards,
      tone: "text-[#0B6FD4] bg-[#EAF2FC]",
    },
    {
      title: isID ? "Risiko churn" : "Churn risk",
      value: customer.churn,
      icon: AlertTriangle,
      tone: "text-[#B7791F] bg-[#FFF8EE]",
    },
    {
      title: isID ? "Aksi saat ini" : "Current action",
      value: customer.nextAction,
      icon: BadgeCheck,
      tone: "text-[#6558B5] bg-[#F0EEFF]",
    },
  ];

  return (
    <LocalizedContent language={language}>
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[28px] border border-[#D8E6F2] bg-[linear-gradient(135deg,#0B2340_0%,#103A67_55%,#0B6FD4_100%)] px-6 py-7 text-white shadow-[0_20px_60px_rgba(11,35,64,0.20)] sm:px-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-[0.2em] text-[#D7E8F9]">
              <UserRound size={14} />
              CUSTOMER 360
            </div>
            <h1 className="text-3xl font-semibold sm:text-4xl">Customer 360</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#D7E8F9] sm:text-base">
              {isID
                ? "Halaman ini ditambahkan sebagai modul khusus untuk melihat ringkasan pelanggan secara menyeluruh: nilai, riwayat, consent, interaksi, dan next best action."
                : "This page is added as a dedicated module to inspect a customer comprehensively: value, history, consent, interactions and next best action."}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#D7E8F9]">{isID ? "RESOLVED CUSTOMER" : "RESOLVED CUSTOMER"}</p>
            <p className="mt-2 text-2xl font-bold">{customer.name}</p>
            <p className="mt-1 text-sm text-[#D7E8F9]">{customer.id} · {customer.branch}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[#DFE8F0] bg-white p-5 shadow-[0_10px_26px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43]">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7D8EA4]">{item.title}</p>
                  <p className="mt-3 text-2xl font-bold text-[#0B2340] dark:text-white">{item.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tone}`}>
                  <Icon size={20} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.05fr_.95fr]">
        <article className="rounded-[26px] border border-[#DFE8F0] bg-white p-5 shadow-[0_12px_30px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43] sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B6FD4]">{isID ? "CUSTOMER SUMMARY" : "CUSTOMER SUMMARY"}</p>
              <h2 className="mt-2 text-xl font-bold text-[#0B2340] dark:text-white">{isID ? "Ringkasan identitas dan status" : "Identity and status summary"}</h2>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[.9fr_1.1fr]">
            <div className="rounded-2xl border border-[#E3EBF3] bg-[#F8FBFF] p-5 dark:border-[#244563] dark:bg-[#0E2238]">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF2FC] text-[#0B6FD4] dark:bg-[#173B5C] dark:text-white">
                <UserRound size={30} />
              </div>
              <h3 className="mt-4 text-xl font-bold text-[#0B2340] dark:text-white">{customer.name}</h3>
              <p className="mt-1 text-sm text-[#6F8196] dark:text-[#A8BBD0]">{customer.id}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  customer.segment,
                  customer.membership,
                  customer.consent,
                ].map((badge) => (
                  <span key={badge} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2340] shadow-sm dark:bg-[#102A43] dark:text-white">
                    {badge}
                  </span>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              {[
                [isID ? "Branch" : "Branch", customer.branch],
                [isID ? "Last purchase" : "Last purchase", customer.lastPurchase],
                [isID ? "Complaint" : "Complaint", customer.complaint],
                [isID ? "Recommended action" : "Recommended action", customer.nextAction],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E3EBF3] px-4 py-4 dark:border-[#244563]">
                  <p className="text-sm text-[#6F8196] dark:text-[#A8BBD0]">{label}</p>
                  <p className="text-sm font-semibold text-[#0B2340] dark:text-white">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="rounded-[26px] border border-[#DFE8F0] bg-white p-5 shadow-[0_12px_30px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43] sm:p-6">
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B6FD4]">{isID ? "CONSENT & RISK" : "CONSENT & RISK"}</p>
            <h2 className="mt-2 text-xl font-bold text-[#0B2340] dark:text-white">{isID ? "Kontrol aktivasi pelanggan" : "Customer activation controls"}</h2>
          </div>
          <div className="space-y-3">
            {interactions.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 rounded-2xl border border-[#E3EBF3] bg-[#FAFCFF] px-4 py-4 dark:border-[#244563] dark:bg-[#0E2238]">
                <p className="text-sm text-[#6F8196] dark:text-[#A8BBD0]">{label}</p>
                <p className="text-sm font-semibold text-[#0B2340] dark:text-white">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#DCEBDF] bg-[#EAF8F1] p-4 text-sm leading-6 text-[#1C6B52] dark:border-[#285044] dark:bg-[#13382E] dark:text-[#D4F3E7]">
            <ShieldCheck size={18} className="mt-1 shrink-0" />
            <p>
              {isID
                ? "Pelanggan memenuhi syarat aktivasi karena consent masih aktif dan tidak ada komplain terbuka."
                : "The customer remains actionable because consent is active and there is no open complaint."}
            </p>
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <article className="rounded-[26px] border border-[#DFE8F0] bg-white p-5 shadow-[0_12px_30px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43] sm:p-6">
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B6FD4]">{isID ? "CUSTOMER JOURNEY" : "CUSTOMER JOURNEY"}</p>
            <h2 className="mt-2 text-xl font-bold text-[#0B2340] dark:text-white">{isID ? "Linimasa pelanggan" : "Customer timeline"}</h2>
          </div>
          <div className="space-y-4">
            {journey.map((item, index) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="relative flex gap-4 rounded-2xl border border-[#E3EBF3] p-4 dark:border-[#244563]">
                  {index < journey.length - 1 && <div className="absolute left-[31px] top-14 h-[calc(100%-34px)] w-px bg-[#D8E4EF] dark:bg-[#2D4F72]" />}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2FC] text-[#0B6FD4] dark:bg-[#173B5C] dark:text-white">
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0B2340] dark:text-white">{item.title}</p>
                      <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#62748A] dark:bg-[#102A43] dark:text-[#A8BBD0]">{item.when}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#6F8196] dark:text-[#A8BBD0]">{item.note}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="rounded-[26px] border border-[#DFE8F0] bg-white p-5 shadow-[0_12px_30px_rgba(11,35,64,0.05)] dark:border-[#244563] dark:bg-[#102A43] sm:p-6">
          <div className="mb-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B6FD4]">{isID ? "RECOMMENDED PLAYBOOK" : "RECOMMENDED PLAYBOOK"}</p>
            <h2 className="mt-2 text-xl font-bold text-[#0B2340] dark:text-white">{isID ? "Langkah tindakan" : "Action playbook"}</h2>
          </div>
          <div className="space-y-3">
            {[
              [PhoneCall, isID ? "Hubungi lewat WhatsApp" : "Reach out via WhatsApp", isID ? "Kanal utama dengan probabilitas respons tertinggi." : "Primary channel with highest response probability."],
              [Mail, isID ? "Kirim follow-up email" : "Send email follow-up", isID ? "Gunakan offer reminder 48 jam setelah WA." : "Send an offer reminder 48 hours after WhatsApp."],
              [CalendarClock, isID ? "Pantau window 30 hari" : "Monitor 30-day window", isID ? "Evaluasi conversion window untuk atribusi hasil." : "Evaluate the conversion window for attribution."],
              [Clock3, isID ? "Review outcome" : "Review outcome", isID ? "Jika tidak merespons, pindahkan ke no-action / nurture queue." : "If the user does not respond, move to no-action / nurture queue."],
            ].map(([Icon, title, note]) => (
              <div key={title} className="rounded-2xl border border-[#E3EBF3] bg-[#FAFCFF] p-4 dark:border-[#244563] dark:bg-[#0E2238]">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EAF2FC] text-[#0B6FD4] dark:bg-[#173B5C] dark:text-white">
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0B2340] dark:text-white">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-[#6F8196] dark:text-[#A8BBD0]">{note}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </div>
    </LocalizedContent>
  );
}
