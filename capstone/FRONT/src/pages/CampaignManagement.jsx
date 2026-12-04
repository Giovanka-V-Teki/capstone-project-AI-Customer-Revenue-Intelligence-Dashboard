import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Megaphone,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import ModuleIntro from "../components/ModuleIntro";
import { ApiState } from "../components/ApiData";
import useApi from "../hooks/useApi";
import {
  loadCampaignDrafts,
  saveCampaignDrafts,
} from "../data/campaignDrafts";

const EMPTY_VALUE = "Data Not Available";
const channels = ["WhatsApp", "Email", "Push Notification"];
const wizardSteps = [
  "Campaign Information",
  "Audience Selection",
  "Channel Selection",
  "Offer & Content",
  "Schedule & Review",
  "Save Campaign",
];
function createEmptyForm() {
  return {
    name: "",
    objective: "",
    type: "",
    description: "",
    segment: "",
    membershipTier: "",
    rfmSegment: "",
    lifecycleStage: "",
    churnRisk: "",
    clvMinimum: "",
    clvMaximum: "",
    branch: "",
    channels: [],
    offerName: "",
    product: "",
    offerDescription: "",
    messageContent: "",
    startDate: "",
    endDate: "",
    scheduleTime: "",
  };
}

function getAudienceErrors(form, isID) {
  const errors = {};
  if (!form.segment.trim()) {
    errors.segment = isID ? "Isi customer segment." : "Enter a customer segment.";
  }
  const minimum = form.clvMinimum === "" ? null : Number(form.clvMinimum);
  const maximum = form.clvMaximum === "" ? null : Number(form.clvMaximum);
  if (minimum !== null && (!Number.isFinite(minimum) || minimum < 0)) {
    errors.clvMinimum = isID
      ? "Customer CLV minimum harus bernilai 0 atau lebih."
      : "Customer CLV minimum must be 0 or greater.";
  }
  if (maximum !== null && (!Number.isFinite(maximum) || maximum < 0)) {
    errors.clvMaximum = isID
      ? "Customer CLV maximum harus bernilai 0 atau lebih."
      : "Customer CLV maximum must be 0 or greater.";
  }
  if (minimum !== null && maximum !== null && minimum > maximum) {
    errors.clvMaximum = isID
      ? "Customer CLV maximum tidak boleh lebih kecil dari minimum."
      : "Customer CLV maximum cannot be lower than the minimum.";
  }
  return errors;
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Unknown browser storage error.";
}

function PageHeader({ language, title, description, actions }) {
  return (
    <ModuleIntro
      language={language}
      eyebrow="MARKETING INTELLIGENCE"
      title={title}
      description={description}
      actions={actions}
    />
  );
}

function readStoredCampaigns() {
  try {
    return { campaigns: loadCampaignDrafts(), error: "" };
  } catch (error) {
    return { campaigns: [], error: getErrorMessage(error) };
  }
}

function Field({ label, children, error }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-[#52677F]">
        {label}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-[#B42318]">{error}</span>}
    </label>
  );
}

function CampaignNotice({ language, title, detail, tone = "info" }) {
  const isID = language === "Bahasa Indonesia";
  const warning = tone === "warning";
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border p-4 ${
        warning
          ? "border-[#F1D6A8] bg-[#FFF8EF]"
          : "border-[#C7D8E8] bg-[#EDF4FA]"
      }`}
    >
      {warning ? (
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#946116]" />
      ) : (
        <Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
      )}
      <div>
        <p className="text-sm font-semibold text-[#011D3F]">{title}</p>
        <p className="mt-1 text-xs leading-5 text-[#52677F]">
          {isID ? detail.id : detail.en}
        </p>
      </div>
    </div>
  );
}

function TextInput({ value, onChange, type = "text", min, placeholder }) {
  return (
    <input
      type={type}
      min={min}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#172033] outline-none focus:border-[#0868B2] focus:ring-2 focus:ring-[#0868B2]/10"
    />
  );
}

function WizardProgress({ step, language }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {wizardSteps.map((label, index) => {
        const complete = index < step;
        const active = index === step;
        return (
          <li
            key={label}
            className={`flex min-h-14 items-center gap-2 rounded-lg border px-3 py-2 ${
              active
                ? "border-[#1455A0] bg-[#EAF2FF] text-[#0B3B78]"
                : complete
                  ? "border-[#CDE5D8] bg-[#F0F9F4] text-[#16805D]"
                  : "border-[#E3E8EF] bg-white text-[#8290A1]"
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold">
              {complete ? <Check size={15} /> : index + 1}
            </span>
            <span className="text-xs font-semibold">
              {isID ? `Langkah ${index + 1}` : `Step ${index + 1}`}
              <span className="mt-0.5 block text-[11px] font-medium">
                {label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ReviewValue({ label, value }) {
  return (
    <div className="rounded-lg bg-[#F7F9FC] p-3">
      <p className="text-xs text-[#8290A1]">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-[#172033]">
        {value || EMPTY_VALUE}
      </p>
    </div>
  );
}

function CampaignWizard({ language, onCancel, onSave }) {
  const isID = language === "Bahasa Indonesia";
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(createEmptyForm);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");

  const update = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));

  const validateStep = () => {
    const nextErrors = {};
    if (step === 0) {
      if (!form.name.trim()) {
        nextErrors.name = isID ? "Nama campaign wajib diisi." : "Campaign name is required.";
      }
      if (!form.objective) {
        nextErrors.objective = isID ? "Pilih campaign objective." : "Select a campaign objective.";
      }
      if (!form.type.trim()) {
        nextErrors.type = isID ? "Campaign type wajib diisi." : "Campaign type is required.";
      }
    }
    if (step === 1) {
      Object.assign(nextErrors, getAudienceErrors(form, isID));
    }
    if (step === 2 && form.channels.length === 0) {
      nextErrors.channels = isID ? "Pilih minimal satu channel." : "Select at least one channel.";
    }
    if (step === 3) {
      if (!form.offerName.trim()) {
        nextErrors.offerName = isID ? "Offer Name wajib diisi." : "Offer Name is required.";
      }
      if (!form.messageContent.trim()) {
        nextErrors.messageContent = isID ? "Message Content wajib diisi." : "Message Content is required.";
      }
    }
    if (step === 4) {
      if (!form.startDate) {
        nextErrors.startDate = isID ? "Pilih Start Date." : "Select a Start Date.";
      }
      if (!form.endDate) {
        nextErrors.endDate = isID ? "Pilih End Date." : "Select an End Date.";
      }
      if (form.startDate && form.endDate && form.endDate < form.startDate) {
        nextErrors.endDate = isID
          ? "End Date tidak boleh sebelum Start Date."
          : "End Date cannot be earlier than Start Date.";
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateAll = () => {
    const requiredByStep = [
      () => {
        const messages = {};
        if (!form.name.trim()) messages.name = isID ? "Nama campaign wajib diisi." : "Campaign name is required.";
        if (!form.objective) messages.objective = isID ? "Pilih campaign objective." : "Select a campaign objective.";
        if (!form.type.trim()) messages.type = isID ? "Campaign type wajib diisi." : "Campaign type is required.";
        return messages;
      },
      () => getAudienceErrors(form, isID),
      () => form.channels.length === 0 ? { channels: isID ? "Pilih minimal satu channel." : "Select at least one channel." } : {},
      () => {
        const messages = {};
        if (!form.offerName.trim()) messages.offerName = isID ? "Offer Name wajib diisi." : "Offer Name is required.";
        if (!form.messageContent.trim()) messages.messageContent = isID ? "Message Content wajib diisi." : "Message Content is required.";
        return messages;
      },
      () => {
        const messages = {};
        if (!form.startDate) messages.startDate = isID ? "Pilih Start Date." : "Select a Start Date.";
        if (!form.endDate) messages.endDate = isID ? "Pilih End Date." : "Select an End Date.";
        if (form.startDate && form.endDate && form.endDate < form.startDate) {
          messages.endDate = isID ? "End Date tidak boleh sebelum Start Date." : "End Date cannot be earlier than Start Date.";
        }
        return messages;
      },
    ];
    for (let index = 0; index < requiredByStep.length; index += 1) {
      const stepErrors = requiredByStep[index]();
      if (Object.keys(stepErrors).length) {
        setStep(index);
        setErrors(stepErrors);
        return false;
      }
    }
    return true;
  };

  const toggleChannel = (channel) => {
    update(
      "channels",
      form.channels.includes(channel)
        ? form.channels.filter((item) => item !== channel)
        : [...form.channels, channel],
    );
    setErrors((current) => ({ ...current, channels: "" }));
  };

  const handleSave = (status) => {
    if (!validateAll()) return;
    setSaveError("");
    onSave(form, status, (message) => {
      if (message) setSaveError(message);
    });
  };

  const renderStep = () => {
    if (step === 0) {
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Campaign Name" error={errors.name}>
            <TextInput value={form.name} onChange={(value) => update("name", value)} />
          </Field>
          <Field label="Campaign Objective" error={errors.objective}>
            <select value={form.objective} onChange={(event) => update("objective", event.target.value)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="">{isID ? "Pilih objective" : "Select an objective"}</option>
              {["Acquisition", "Engagement", "Retention", "Renewal", "Reactivation", "Win-back"].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Campaign Type" error={errors.type}>
            <TextInput value={form.type} onChange={(value) => update("type", value)} placeholder={isID ? "Masukkan campaign type" : "Enter a campaign type"} />
          </Field>
          <Field label="Campaign Description">
            <textarea value={form.description} onChange={(event) => update("description", event.target.value)} rows={3} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]" />
          </Field>
        </div>
      );
    }
    if (step === 1) {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Select Customer Segment" error={errors.segment}>
              <TextInput value={form.segment} onChange={(value) => update("segment", value)} placeholder={isID ? "Masukkan segment yang tersedia" : "Enter a known customer segment"} />
            </Field>
            <Field label="Membership Tier">
              <TextInput value={form.membershipTier} onChange={(value) => update("membershipTier", value)} />
            </Field>
            <Field label="RFM Segment">
              <TextInput value={form.rfmSegment} onChange={(value) => update("rfmSegment", value)} />
            </Field>
            <Field label="Lifecycle Stage">
              <TextInput value={form.lifecycleStage} onChange={(value) => update("lifecycleStage", value)} />
            </Field>
            <Field label="Churn Risk">
              <select value={form.churnRisk} onChange={(event) => update("churnRisk", event.target.value)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
                <option value="">{isID ? "Semua" : "Any"}</option>
                {["Low", "Medium", "High"].map((risk) => <option key={risk} value={risk}>{risk}</option>)}
              </select>
            </Field>
            <Field label="Branch">
              <TextInput value={form.branch} onChange={(value) => update("branch", value)} />
            </Field>
            <Field label="Customer CLV Range — Minimum (Rp)" error={errors.clvMinimum}>
              <TextInput type="number" min="0" value={form.clvMinimum} onChange={(value) => update("clvMinimum", value)} />
            </Field>
            <Field label="Customer CLV Range — Maximum (Rp)" error={errors.clvMaximum}>
              <TextInput type="number" min="0" value={form.clvMaximum} onChange={(value) => update("clvMaximum", value)} />
            </Field>
          </div>
          <div className="rounded-lg border border-[#E3E8EF] bg-[#F7F9FC] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">Estimated Audience Size</p>
            <p className="mt-2 text-lg font-semibold text-[#011D3F]">{EMPTY_VALUE}</p>
            <p className="mt-1 text-xs text-[#8290A1]">
              {isID
                ? "Jumlah target tidak dapat dihitung sebelum tabel pelanggan terhubung. Tidak ada daftar penerima yang dibuat."
                : "Audience size cannot be calculated until customer tables are connected. No recipient list is created."}
            </p>
          </div>
        </div>
      );
    }
    if (step === 2) {
      return (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-[#52677F]">
              {isID ? "Pilih channel komunikasi" : "Select communication channels"}
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {channels.map((channel) => (
                <label key={channel} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 ${form.channels.includes(channel) ? "border-[#1455A0] bg-[#EAF2FF]" : "border-[#E3E8EF] bg-white"}`}>
                  <input type="checkbox" checked={form.channels.includes(channel)} onChange={() => toggleChannel(channel)} />
                  <span className="font-semibold text-[#172033]">{channel}</span>
                </label>
              ))}
            </div>
            {errors.channels && <p className="mt-2 text-xs text-[#B42318]">{errors.channels}</p>}
          </fieldset>
          <CampaignNotice
            language={language}
            tone="warning"
            title={isID ? "Consent belum dapat divalidasi" : "Consent cannot be validated yet"}
            detail={{
              id: "customer_consents belum terhubung. Pemilihan channel ini hanya tersimpan sebagai rancangan; tidak ada pelanggan yang dimasukkan ke target atau dihubungi.",
              en: "customer_consents is not connected. These channel choices are saved as planning data only; no customers are added to an audience or contacted.",
            }}
          />
        </div>
      );
    }
    if (step === 3) {
      return (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div className="space-y-4">
            <Field label="Offer Name" error={errors.offerName}>
              <TextInput value={form.offerName} onChange={(value) => update("offerName", value)} />
            </Field>
            <Field label="Product Selection">
              <TextInput value={form.product} onChange={(value) => update("product", value)} placeholder={isID ? "Masukkan nama produk" : "Enter a product name"} />
            </Field>
            <Field label="Offer Description">
              <textarea value={form.offerDescription} onChange={(event) => update("offerDescription", event.target.value)} rows={3} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]" />
            </Field>
            <Field label="Message Content" error={errors.messageContent}>
              <textarea value={form.messageContent} onChange={(event) => update("messageContent", event.target.value)} rows={5} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]" />
            </Field>
          </div>
          <section className="rounded-xl border border-[#D8E6F2] bg-[#F7FAFE] p-5">
            <p className="text-xs font-bold tracking-widest text-[#0868B2]">CAMPAIGN PREVIEW</p>
            <h3 className="mt-3 text-lg font-semibold text-[#011D3F]">{form.offerName || EMPTY_VALUE}</h3>
            <p className="mt-2 text-sm text-[#52677F]">{form.offerDescription || EMPTY_VALUE}</p>
            <div className="mt-5 rounded-lg border border-[#E3E8EF] bg-white p-4">
              <p className="text-xs font-semibold text-[#8290A1]">{form.product || EMPTY_VALUE}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#172033]">
                {form.messageContent || (isID ? "Message Content akan muncul di sini." : "Message Content will appear here.")}
              </p>
            </div>
          </section>
        </div>
      );
    }
    if (step === 4) {
      return (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Start Date" error={errors.startDate}>
              <TextInput type="date" value={form.startDate} onChange={(value) => update("startDate", value)} />
            </Field>
            <Field label="End Date" error={errors.endDate}>
              <TextInput type="date" value={form.endDate} onChange={(value) => update("endDate", value)} />
            </Field>
            <Field label="Campaign Schedule">
              <TextInput type="time" value={form.scheduleTime} onChange={(value) => update("scheduleTime", value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ReviewValue label="Audience Summary" value={form.segment} />
            <ReviewValue label="Estimated Audience Size" value={EMPTY_VALUE} />
            <ReviewValue label="Channel Summary" value={form.channels.join(", ")} />
            <ReviewValue label="Campaign Schedule" value={`${form.startDate || EMPTY_VALUE} – ${form.endDate || EMPTY_VALUE}${form.scheduleTime ? ` · ${form.scheduleTime}` : ""}`} />
          </div>
          <CampaignNotice
            language={language}
            tone="warning"
            title={isID ? "Validasi belum dijalankan" : "Validations have not run"}
            detail={{
              id: "Consent Validation dan Contact Frequency Validation berstatus Data Not Available karena customer_consents dan data kontak belum tersambung. Penyimpanan demo tidak mengirim pesan.",
              en: "Consent Validation and Contact Frequency Validation are Data Not Available because customer_consents and contact data are not connected. Demo storage does not send messages.",
            }}
          />
        </div>
      );
    }
    return (
      <div className="space-y-5">
        <p className="text-sm leading-6 text-[#52677F]">
          {isID
            ? "Periksa kembali ringkasan. Simpanan dan persetujuan di bawah ini disimulasikan di browser dan tidak mengirim campaign."
            : "Review the summary. Saving and approval below are simulated in this browser and do not send a campaign."}
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ReviewValue label="Campaign Name" value={form.name} />
          <ReviewValue label="Campaign Objective" value={form.objective} />
          <ReviewValue label="Campaign Type" value={form.type} />
          <ReviewValue label="Target Audience" value={form.segment} />
          <ReviewValue label="Channel" value={form.channels.join(", ")} />
          <ReviewValue label="Offer Name" value={form.offerName} />
          <ReviewValue label="Campaign Schedule" value={`${form.startDate} – ${form.endDate}`} />
          <ReviewValue label="Estimated Audience Size" value={EMPTY_VALUE} />
          <ReviewValue label="Consent Validation" value={EMPTY_VALUE} />
          <ReviewValue label="Contact Frequency Validation" value={EMPTY_VALUE} />
        </div>
        {saveError && <p role="alert" className="text-sm font-medium text-[#B42318]">{saveError}</p>}
        <CampaignNotice
          language={language}
          title={isID ? "Simulasi browser" : "Browser simulation"}
          detail={{
            id: "Save as Draft menyimpan record lokal. Submit for Approval hanya memberi status simulasi Pending Approval; belum ada approval backend, pengiriman, atau perubahan campaign_history.",
            en: "Save as Draft stores a local record. Submit for Approval only sets a simulated Pending Approval status; there is no backend approval, delivery, or campaign_history change.",
          }}
        />
      </div>
    );
  };

  return (
    <section className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm sm:p-6">
      <WizardProgress step={step} language={language} />
      <div className="border-b border-[#E3E8EF] pb-4">
        <p className="text-xs font-bold tracking-widest text-[#0868B2]">
          {isID
            ? `LANGKAH ${step + 1} DARI ${wizardSteps.length}`
            : `STEP ${step + 1} OF ${wizardSteps.length}`}
        </p>
        <h2 className="mt-2 text-xl font-semibold text-[#011D3F]">{wizardSteps[step]}</h2>
      </div>
      {renderStep()}
      <div className="flex flex-wrap justify-between gap-3 border-t border-[#E3E8EF] pt-4">
        <button type="button" onClick={step === 0 ? onCancel : () => { setStep((current) => current - 1); setErrors({}); }} className="inline-flex items-center gap-2 rounded-md border border-[#DCE3EC] px-4 py-2.5 text-sm font-semibold text-[#52677F]">
          <ArrowLeft size={16} /> {step === 0 ? (isID ? "Batal" : "Cancel") : (isID ? "Kembali" : "Back")}
        </button>
        {step < wizardSteps.length - 1 ? (
          <button type="button" onClick={() => { if (validateStep()) setStep((current) => current + 1); }} className="inline-flex items-center gap-2 rounded-md bg-[#0B3B78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1455A0]">
            {isID ? "Lanjut" : "Continue"} <ArrowRight size={16} />
          </button>
        ) : (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => handleSave("Draft (Browser Demo)")} className="rounded-md border border-[#1455A0] px-4 py-2.5 text-sm font-semibold text-[#1455A0]">
              {isID ? "Simpan sebagai Draft" : "Save as Draft"}
            </button>
            <button type="button" onClick={() => handleSave("Pending Approval (Browser Demo)")} className="rounded-md bg-[#0B3B78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1455A0]">
              {isID ? "Ajukan untuk Approval" : "Submit for Approval"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function CampaignDetails({ campaign, language, onClose }) {
  const isID = language === "Bahasa Indonesia";
  const summary = [
    ["Campaign Type", campaign.type],
    ["Campaign Objective", campaign.objective],
    ["Target Audience", campaign.audience.segment],
    ["Channel", campaign.channels.join(", ")],
    ["Campaign Date", `${campaign.startDate} – ${campaign.endDate}`],
    ["Campaign Status", campaign.status],
    ["Offer Name", campaign.offerName],
    ["Product", campaign.product],
    ["Exposure", EMPTY_VALUE],
    ["Response", EMPTY_VALUE],
    ["Conversion", EMPTY_VALUE],
    ["Approval / delivery", isID ? "Simulasi browser saja; belum dikirim." : "Browser simulation only; not sent."],
  ];
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#011D3F]/55 p-4" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="campaign-detail-heading" className="my-auto max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E8EF] pb-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#0868B2]">CAMPAIGN DETAIL · BROWSER DEMO</p>
            <h2 id="campaign-detail-heading" className="mt-2 text-2xl font-semibold text-[#011D3F]">{campaign.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={isID ? "Tutup detail campaign" : "Close campaign details"} className="rounded-md border border-[#DCE3EC] p-2"><X size={19} /></button>
        </div>
        <dl className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {summary.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-[#F7F9FC] p-4">
              <dt className="text-xs text-[#8290A1]">{label}</dt>
              <dd className="mt-1 break-words text-sm font-semibold text-[#172033]">{value || EMPTY_VALUE}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4 text-sm leading-6 text-[#52677F]">
          {isID
            ? "Campaign ini tersimpan di browser demo, bukan di campaign_history. Tidak ada pesan yang dikirim."
            : "This campaign is stored in the browser demo, not campaign_history. No messages were sent."}
        </p>
      </section>
    </div>
  );
}

function CampaignList({ drafts, language }) {
  const isID = language === "Bahasa Indonesia";
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [channelFilter, setChannelFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const pageSize = 10;
  const history = useApi("/api/marketing/campaign-history", {
    search: debouncedQuery,
    start_date: startDate,
    end_date: endDate,
    campaign_type: typeFilter === "All" ? "" : typeFilter,
    channel: channelFilter === "All" ? "" : channelFilter,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const items = history.data?.items || [];
  const total = history.data?.total || 0;
  const filterOptions = history.data?.filter_options || {
    campaign_types: [],
    channels: [],
  };
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedQuery(query.trim()),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <CampaignNotice
        language={language}
        title={isID ? "Sumber Campaign List" : "Campaign List data sources"}
        detail={{
          id: "Daftar di bawah dimuat dari campaign_history dan diringkas per nama serta tipe campaign. Database tidak menyimpan campaign_id, status approval, objective, atau snapshot audience; metrik yang tidak ada tidak dibuat-buat.",
          en: "The list below is loaded from campaign_history and grouped by campaign name and type. The database has no campaign_id, approval status, objective, or audience snapshot; missing fields are not fabricated.",
        }}
      />
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-4 shadow-sm">
        <h2 className="font-semibold text-[#011D3F]">
          {isID ? "Riwayat Campaign dari DuckDB" : "Campaign History from DuckDB"}
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <label className="relative">
            <span className="sr-only">{isID ? "Cari campaign" : "Search campaign"}</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]" />
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder={isID ? "Cari campaign..." : "Search campaigns..."} className="w-full rounded-md border border-[#DCE3EC] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]" />
          </label>
          <label>
            <span className="sr-only">Campaign Type</span>
            <select value={typeFilter} onChange={updateFilter(setTypeFilter)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="All">{isID ? "Semua campaign type" : "All campaign types"}</option>
              {filterOptions.campaign_types.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Channel</span>
            <select value={channelFilter} onChange={updateFilter(setChannelFilter)} className="w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm">
              <option value="All">{isID ? "Semua channel" : "All channels"}</option>
              {filterOptions.channels.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs text-[#8290A1]">{isID ? "Tanggal mulai" : "Start date"}</span>
            <input type="date" value={startDate} max={endDate || undefined} onChange={updateFilter(setStartDate)} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
          <label>
            <span className="mb-1 block text-xs text-[#8290A1]">{isID ? "Tanggal selesai" : "End date"}</span>
            <input type="date" value={endDate} min={startDate || undefined} onChange={updateFilter(setEndDate)} className="w-full rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm" />
          </label>
        </div>
        <ApiState
          loading={history.loading}
          error={history.error}
          empty={!history.loading && !history.error && items.length === 0}
          retry={history.retry}
          language={language}
        />
        {!history.loading && !history.error && items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
                <tr>
                  <th className="px-4 py-3">{isID ? "Nama campaign" : "Campaign name"}</th>
                  <th className="px-4 py-3">{isID ? "Tipe" : "Type"}</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">{isID ? "Exposure pertama" : "First exposure"}</th>
                  <th className="px-4 py-3">{isID ? "Exposure terakhir" : "Last exposure"}</th>
                  <th className="px-4 py-3">{isID ? "Pelanggan unik" : "Unique customers"}</th>
                  <th className="px-4 py-3">{isID ? "Exposure" : "Exposures"}</th>
                  <th className="px-4 py-3">{isID ? "Respons" : "Responses"}</th>
                  <th className="px-4 py-3">{isID ? "Konversi" : "Conversions"}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((campaign) => (
                  <tr key={`${campaign.campaign_name}:${campaign.campaign_type}`} className="border-t border-[#E3E8EF]">
                    <td className="px-4 py-3 font-semibold text-[#173D68]">{campaign.campaign_name}</td>
                    <td className="px-4 py-3">{campaign.campaign_type}</td>
                    <td className="px-4 py-3">{campaign.channels || EMPTY_VALUE}</td>
                    <td className="px-4 py-3">{campaign.first_exposure_date || EMPTY_VALUE}</td>
                    <td className="px-4 py-3">{campaign.last_exposure_date || EMPTY_VALUE}</td>
                    <td className="px-4 py-3">{campaign.unique_customers_reached}</td>
                    <td className="px-4 py-3">{campaign.exposure_count}</td>
                    <td className="px-4 py-3">{campaign.response_events}</td>
                    <td className="px-4 py-3">{campaign.conversion_events}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
          <p className="text-xs text-[#8290A1]">{total} {isID ? "ringkasan campaign" : "campaign summaries"}</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={currentPage <= 1 || history.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
            <span className="text-xs text-[#52677F]">{currentPage} / {totalPages}</span>
            <button type="button" aria-label="Next page" disabled={currentPage >= totalPages || history.loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-[#011D3F]">
            {isID ? "Draft baru (Browser Demo)" : "New browser-demo drafts"}
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#8290A1]">
            {isID
              ? "Draft disimpan lokal di browser dan tidak menjadi bagian dari riwayat campaign DuckDB."
              : "Drafts are stored locally in this browser and are not part of DuckDB campaign history."}
          </p>
        </div>
        {drafts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
                <tr>
                  <th className="px-4 py-3">{isID ? "Nama campaign" : "Campaign name"}</th>
                  <th className="px-4 py-3">{isID ? "Tipe" : "Type"}</th>
                  <th className="px-4 py-3">{isID ? "Status simulasi" : "Simulated status"}</th>
                  <th className="px-4 py-3">{isID ? "Tanggal mulai" : "Start date"}</th>
                  <th className="px-4 py-3">{isID ? "Detail" : "Details"}</th>
                </tr>
              </thead>
              <tbody>
                {drafts.map((draft) => (
                  <tr key={draft.id} className="border-t border-[#E3E8EF]">
                    <td className="px-4 py-3 font-semibold text-[#173D68]">{draft.name}</td>
                    <td className="px-4 py-3">{draft.type}</td>
                    <td className="px-4 py-3">{draft.status}</td>
                    <td className="px-4 py-3">{draft.startDate || EMPTY_VALUE}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelected(draft)} className="font-semibold text-[#0868B2] hover:underline">
                        {isID ? "Lihat detail" : "View details"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#8290A1]">
            {isID ? "Belum ada draft campaign di browser ini." : "No campaign drafts saved in this browser."}
          </p>
        )}
      </section>
      {selected && <CampaignDetails campaign={selected} language={language} onClose={() => setSelected(null)} />}
    </div>
  );
}

function CampaignReport({ language }) {
  const isID = language === "Bahasa Indonesia";
  const labels = [
    ["Total Exposure", Megaphone],
    ["Total Responses", ShieldCheck],
    ["Total Conversions", Check],
    ["Response Rate", Info],
    ["Conversion Rate", Info],
  ];
  const panels = [
    "Performance by Channel",
    "Performance by Audience",
    "Campaign Trend",
  ];
  return (
    <div className="space-y-5">
      <CampaignNotice
        language={language}
        title={EMPTY_VALUE}
        detail={{
          id: "Report memerlukan hasil delivery dan outcome aktual. Draft lokal dan status pending approval simulasi tidak dihitung sebagai exposure, response, atau conversion.",
          en: "Reports require actual delivery and outcome data. Local drafts and simulated pending approvals are not counted as exposure, responses, or conversions.",
        }}
      />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {labels.map(([label, Icon]) => (
          <article key={label} className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</p>
              <Icon size={18} className="shrink-0 text-[#0868B2]" />
            </div>
            <p className="mt-5 text-lg font-semibold text-[#011D3F]">{EMPTY_VALUE}</p>
          </article>
        ))}
      </section>
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {panels.map((title) => (
          <article key={title} className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-[#011D3F]">{title}</h2>
            <div className="mt-4 flex min-h-36 items-center justify-center rounded-lg border border-dashed border-[#DCE3EC] bg-[#FAFBFD] p-4 text-center">
              <p className="text-sm font-semibold text-[#8290A1]">
                {isID ? "Data Not Available" : "Data Not Available"}
              </p>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

export default function CampaignManagement({ language = "English" }) {
  const isID = language === "Bahasa Indonesia";
  const [activeTab, setActiveTab] = useState("list");
  const [stored, setStored] = useState(readStoredCampaigns);
  const [notice, setNotice] = useState("");

  const save = (form, status, reportError) => {
    const newCampaign = {
      id: `DEMO-${Date.now()}`,
      name: form.name.trim(),
      objective: form.objective,
      type: form.type.trim(),
      description: form.description.trim(),
      audience: {
        segment: form.segment.trim(),
        membershipTier: form.membershipTier.trim(),
        rfmSegment: form.rfmSegment.trim(),
        lifecycleStage: form.lifecycleStage.trim(),
        churnRisk: form.churnRisk,
        clvMinimum: form.clvMinimum,
        clvMaximum: form.clvMaximum,
        branch: form.branch.trim(),
      },
      channels: [...form.channels],
      offerName: form.offerName.trim(),
      product: form.product.trim(),
      offerDescription: form.offerDescription.trim(),
      messageContent: form.messageContent.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      scheduleTime: form.scheduleTime,
      status,
      source: "Browser Demo",
      createdAt: new Date().toISOString(),
    };
    const campaigns = [newCampaign, ...stored.campaigns];
    try {
      saveCampaignDrafts(campaigns);
      setStored({ campaigns, error: "" });
      setNotice(
        status.startsWith("Draft")
          ? isID
            ? "Campaign tersimpan sebagai Draft di browser demo."
            : "Campaign saved as a Draft in the browser demo."
          : isID
            ? "Status Pending Approval disimpan sebagai simulasi browser; campaign belum disetujui atau dikirim."
            : "Pending Approval was saved as a browser simulation; the campaign has not been approved or sent.",
      );
      setActiveTab("list");
    } catch (error) {
      reportError(
        isID
          ? `Campaign tidak tersimpan di browser: ${getErrorMessage(error)}`
          : `Campaign was not saved in this browser: ${getErrorMessage(error)}`,
      );
    }
  };

  const tabs = [
    ["list", "Campaign List"],
    ["create", "Create Campaign"],
    ["report", "Campaign Report"],
  ];
  return (
    <div className="space-y-6">
      <PageHeader
          language={language}
          title="Campaign Management"
          description={{
            id: "Kelola rancangan campaign, tinjau riwayat yang tersedia, dan baca report aktual.",
            en: "Manage campaign plans, review available history, and view actual campaign reports.",
          }}
          actions={<button
          type="button"
          onClick={() => { setActiveTab("create"); setNotice(""); }}
          className="inline-flex items-center gap-2 rounded-md bg-[#0B3B78] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1455A0]"
        >
          <Plus size={17} /> Create Campaign
        </button>}
      />
      <CampaignNotice
        language={language}
        title={isID ? "Data architecture — usulan, belum diterapkan" : "Data architecture — proposal, not applied"}
        detail={{
          id: "campaign_history dipertahankan sebagai riwayat. Setelah schema backend diverifikasi, pisahkan campaign_records (campaign_id, name, type, status, audience_criteria, channels, offer, schedule), campaign_approvals (campaign_id, approval_status, reviewer, reviewed_at), dan campaign_audience_snapshot (campaign_id, customer_id, consent_state, eligibility_state). Tidak ada perubahan database pada versi frontend ini.",
          en: "Keep campaign_history as read-only history. After backend schema review, separate campaign_records (campaign_id, name, type, status, audience_criteria, channels, offer, schedule), campaign_approvals (campaign_id, approval_status, reviewer, reviewed_at), and campaign_audience_snapshot (campaign_id, customer_id, consent_state, eligibility_state). This frontend version makes no database changes.",
        }}
      />
      {stored.error && (
        <p role="alert" className="rounded-lg border border-[#F1CACA] bg-[#FFF4F4] p-4 text-sm text-[#9F2D2D]">
          {isID ? "Data campaign browser tidak dapat dibaca:" : "Browser campaign data could not be read:"} {stored.error}
        </p>
      )}
      {notice && (
        <div role="status" className="rounded-lg border border-[#CDE5D8] bg-[#F0F9F4] p-4 text-sm text-[#176B4D]">
          {notice}
        </div>
      )}
      <nav className="flex flex-wrap gap-2 border-b border-[#DCE3EC]" aria-label="Campaign Management sections">
        {tabs.map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => { setActiveTab(id); setNotice(""); }}
            aria-current={activeTab === id ? "page" : undefined}
            className={`rounded-t-lg border-b-2 px-4 py-3 text-sm font-semibold ${
              activeTab === id
                ? "border-[#1455A0] bg-[#EAF2FF] text-[#0B3B78]"
                : "border-transparent text-[#5A6B80] hover:bg-white"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
      {activeTab === "list" && (
        <CampaignList drafts={stored.campaigns} language={language} />
      )}
      {activeTab === "create" && (
        <CampaignWizard
          language={language}
          onCancel={() => setActiveTab("list")}
          onSave={save}
        />
      )}
      {activeTab === "report" && <CampaignReport language={language} />}
    </div>
  );
}
