import { useState } from "react";
import ModuleIntro from "../components/ModuleIntro";
import { ApiState } from "../components/ApiData";
import useApi from "../hooks/useApi";
import {
  ArrowLeft,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { formatCount, formatCurrency } from "../utils/format";

const EMPTY_VALUE = "Data Not Available";
const INPUT_CLASS =
  "w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#52677F]";

const directoryFields = [
  ["customer_id", "Customer ID"],
  ["customer_name", "Customer Name"],
  ["membership_tier", "Membership Tier"],
  ["last_transaction_branch", "Last Transaction Branch"],
  ["churn_pred", "Churn Prediction Class"],
  ["churn_prob", "Stored Churn Probability"],
  ["stored_clv", "Stored CLV"],
  ["last_transaction_date", "Last Transaction"],
];

const sortFields = [
  ["customer_name", "Customer Name A–Z"],
  ["stored_clv", "Stored CLV"],
  ["historical_spending", "Historical Spending"],
  ["last_transaction_date", "Last Transaction"],
  ["churn_prob", "Stored Churn Probability"],
];

function display(value, formatter) {
  if (value === null || value === undefined || value === "") return EMPTY_VALUE;
  if (formatter) return formatter(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function Unavailable({ language, message }) {
  const isID = language === "Bahasa Indonesia";
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4">
      <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#0868B2]" />
      <div>
        <p className="font-semibold text-[#011D3F]">{EMPTY_VALUE}</p>
        <p className="mt-1 text-sm leading-6 text-[#52677F]">
          {isID ? message.id : message.en}
        </p>
      </div>
    </div>
  );
}

function DetailCard({ title, children }) {
  return (
    <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold text-[#011D3F]">{title}</h2>
      {children}
    </section>
  );
}

function DataGrid({ items }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg bg-[#F7F9FC] p-4">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#718198]">
            {label}
          </dt>
          <dd className="mt-2 break-words text-sm font-semibold text-[#172033]">
            {display(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ActivityTable({ title, fields, rows, emptyMessage }) {
  return (
    <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-[#011D3F]">{title}</h3>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
            <tr>
              {fields.map(([, label]) => (
                <th key={label} className="px-4 py-3">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.length ? rows.map((row, index) => (
              <tr key={row.transaction_id || row.ticket_id || `${row.interaction_type || row.membership_tier || row.product_id || "row"}-${index}`} className="border-t border-[#E3E8EF]">
                {fields.map(([key, , formatter]) => (
                  <td key={key} className="px-4 py-3">
                    {display(row[key], formatter)}
                  </td>
                ))}
              </tr>
            )) : (
              <tr>
                <td colSpan={fields.length} className="px-4 py-8 text-center text-[#8290A1]">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CustomerPrivatePanel({ customerId, language }) {
  const isID = language === "Bahasa Indonesia";
  const privateData = useApi(`/api/crm/customers/${encodeURIComponent(customerId)}/private`);
  const data = privateData.data || {};
  const profile = data.profile?.[0] || {};
  const consent = data.consents?.[0] || {};
  return (
    <>
      <ApiState
        loading={privateData.loading}
        error={privateData.error}
        retry={privateData.retry}
        language={language}
      />
      <DetailCard title={isID ? "Data Kontak & Privasi CRM" : "CRM Contact & Privacy Data"}>
        <DataGrid
          items={[
            ["Email", profile.email],
            ["Phone", profile.phone],
            ["Birth Date", profile.birth_date],
            ["Gender", profile.gender],
            ["City", profile.city],
            ["Email Consent", consent.consent_email],
            ["SMS Consent", consent.consent_sms],
            ["WhatsApp Consent", consent.consent_whatsapp],
            ["Push Consent", consent.consent_push],
            ["Personalization Consent", consent.consent_personalization],
          ]}
        />
      </DetailCard>
      <ActivityTable
        title={isID ? "Riwayat Keluhan (khusus CRM)" : "Complaint History (CRM only)"}
        fields={[
          ["opened_date", "Opened"],
          ["category", "Category"],
          ["status", "Status"],
          ["priority", "Priority"],
          ["resolved_date", "Resolved"],
        ]}
        rows={data.complaints}
        emptyMessage={isID ? "Tidak ada catatan keluhan." : "No complaint records."}
      />
      <ActivityTable
        title={isID ? "Identitas Sumber CRM" : "CRM Source Identities"}
        fields={[
          ["source_system", "Source System"],
          ["source_id", "Source ID"],
          ["registered_at", "Registered"],
        ]}
        rows={data.source_identities}
        emptyMessage={isID ? "Tidak ada identitas sumber." : "No source identities."}
      />
    </>
  );
}

function Customer360Detail({ customer, language, role, isDemo, onBack, onClose }) {
  const isID = language === "Bahasa Indonesia";
  const customerId = customer.customer_id;
  const prefix = `/api/crm/customers/${encodeURIComponent(customerId)}`;
  const detail = useApi(prefix);
  const [transactionOffset, setTransactionOffset] = useState(0);
  const [interactionOffset, setInteractionOffset] = useState(0);
  const transactionLimit = 20;
  const interactionLimit = 50;
  const transactions = useApi(`${prefix}/transactions`, {
    limit: transactionLimit,
    offset: transactionOffset,
  });
  const memberships = useApi(`${prefix}/membership-history`);
  const products = useApi(`${prefix}/products`);
  const interactions = useApi(`${prefix}/interactions`, {
    limit: interactionLimit,
    offset: interactionOffset,
  });
  const profile = detail.data?.profile || {};
  const intelligence = detail.data?.intelligence || {};
  const transactionRows = transactions.data?.items || [];
  const interactionRows = interactions.data?.items || [];
  const transactionCount = transactions.data?.total || 0;
  const interactionCount = interactions.data?.total || 0;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#1455A0]"
      >
        <ArrowLeft size={17} />
        {isID ? "Kembali ke Customer Directory" : "Back to Customer Directory"}
      </button>
      <ModuleIntro
        language={language}
        eyebrow="CUSTOMER 360"
        title={profile.customer_name || customer.customer_name || EMPTY_VALUE}
        description={{
          id: `ID ${customerId} · Data mengikuti batas akses role ${role}.`,
          en: `ID ${customerId} · Data follows the ${role} role access boundary.`,
        }}
        actions={
          <button type="button" onClick={onClose} aria-label={isID ? "Tutup detail" : "Close details"} className="rounded-lg border border-[#DCE3EC] bg-white p-2 text-[#52677F]">
            <X size={19} />
          </button>
        }
      />
      <ApiState
        loading={detail.loading || transactions.loading || memberships.loading || products.loading || interactions.loading}
        error={detail.error || transactions.error || memberships.error || products.error || interactions.error}
        retry={() => { detail.retry(); transactions.retry(); memberships.retry(); products.retry(); interactions.retry(); }}
        language={language}
      />
      <DetailCard title="Customer Profile">
        <DataGrid
          items={[
            ["Customer Name", profile.customer_name],
            ["Customer ID", profile.customer_id],
            ["Membership Tier", profile.membership_tier],
            ["Membership Status", profile.membership_status],
            ["Customer Since", profile.customer_since],
            ["Last Transaction Branch", profile.last_transaction_branch],
            ["Completed Transactions", profile.completed_transactions],
            ["Historical Spending", profile.historical_spending == null ? null : formatCurrency(profile.historical_spending)],
            ["Average Transaction Value", profile.average_transaction_value == null ? null : formatCurrency(profile.average_transaction_value)],
            ["Last Transaction", profile.last_transaction_date],
          ]}
        />
      </DetailCard>

      <DetailCard title="Customer Intelligence">
        <DataGrid
          items={[
            ["Stored CLV", profile.stored_clv == null ? null : formatCurrency(profile.stored_clv)],
            ["Revenue Contribution", profile.revenue_contribution == null ? null : `${(Number(profile.revenue_contribution) * 100).toFixed(2)}%`],
            ["Stored Recency", profile.stored_recency == null ? null : `${formatCount(profile.stored_recency)} days`],
            ["Stored Frequency", profile.stored_frequency == null ? null : formatCount(profile.stored_frequency)],
            ["Stored Monetary", profile.stored_monetary == null ? null : formatCurrency(profile.stored_monetary)],
            ["Stored Churn Prediction", profile.churn_pred],
            ["Stored Churn Probability", profile.churn_prob == null ? null : `${(Number(profile.churn_prob) * 100).toFixed(2)}%`],
            ["RFM Segments", intelligence.rfm_segments?.reason],
            ["Lifecycle Stage", intelligence.customer_lifecycle?.reason],
          ]}
        />
      </DetailCard>

      <DetailCard title="Customer Activity">
        <div className="space-y-5">
          <ActivityTable
            title={isID ? "Riwayat Transaksi" : "Transaction History"}
            fields={[
              ["transaction_date", "Date"],
              ["transaction_id", "Transaction ID"],
              ["branch_name", "Branch"],
              ["transaction_status", "Status"],
              ["number_of_items", "Items"],
              ["final_amount", "Final Amount", formatCurrency],
            ]}
            rows={transactionRows}
            emptyMessage={isID ? "Tidak ada transaksi." : "No transactions."}
          />
          <div className="flex justify-end gap-2">
            <button type="button" disabled={transactionOffset === 0 || transactions.loading} onClick={() => setTransactionOffset((value) => Math.max(0, value - transactionLimit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Sebelumnya" : "Previous"}</button>
            <button type="button" disabled={transactionOffset + transactionRows.length >= transactionCount || transactions.loading} onClick={() => setTransactionOffset((value) => value + transactionLimit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Berikutnya" : "Next"}</button>
          </div>
          <ActivityTable
            title={isID ? "Produk yang Dibeli (bukan rekomendasi)" : "Purchased Products (not recommendations)"}
            fields={[
              ["product_name", "Product"],
              ["category", "Category"],
              ["quantity_purchased", "Quantity", formatCount],
              ["total_spending", "Item Subtotal", formatCurrency],
              ["last_purchased", "Last Purchased"],
            ]}
            rows={products.data}
            emptyMessage={isID ? "Tidak ada pembelian produk yang selesai." : "No completed product purchases."}
          />
          <ActivityTable
            title={isID ? "Riwayat Membership" : "Membership History"}
            fields={[
              ["membership_tier", "Tier"],
              ["membership_start", "Start Date"],
              ["membership_end", "End Date"],
              ["is_current", "Current"],
              ["change_reason", "Change Reason"],
            ]}
            rows={memberships.data}
            emptyMessage={isID ? "Tidak ada riwayat membership." : "No membership history."}
          />
          <ActivityTable
            title={isID ? "Campaign & Interaksi Digital" : "Campaign & Digital Interactions"}
            fields={[
              ["interaction_type", "Type"],
              ["interaction_date", "Date"],
              ["activity", "Activity"],
              ["channel", "Channel"],
              ["responded", "Responded"],
              ["converted", "Converted"],
            ]}
            rows={interactionRows}
            emptyMessage={isID ? "Tidak ada interaksi tercatat." : "No recorded interactions."}
          />
          <div className="flex justify-end gap-2">
            <button type="button" disabled={interactionOffset === 0 || interactions.loading} onClick={() => setInteractionOffset((value) => Math.max(0, value - interactionLimit))} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Sebelumnya" : "Previous"}</button>
            <button type="button" disabled={interactionOffset + interactionRows.length >= interactionCount || interactions.loading} onClick={() => setInteractionOffset((value) => value + interactionLimit)} className="rounded-md border border-[#DCE3EC] px-3 py-2 text-xs disabled:opacity-40">{isID ? "Berikutnya" : "Next"}</button>
          </div>
        </div>
      </DetailCard>
      {role === "CRM" && !isDemo && <CustomerPrivatePanel customerId={customerId} language={language} />}
      <Unavailable
        language={language}
        message={{
          id: "Renewal, eligibility, lifecycle, RFM segment, dan action recommendation tidak diturunkan tanpa definisi bisnis yang disetujui.",
          en: "Renewal, eligibility, lifecycle, RFM segments, and action recommendations are not inferred without approved business definitions.",
        }}
      />
      <DataGrid
        items={[
          ["Renewal Eligibility", intelligence.renewal_eligibility?.reason],
          ["Product Eligibility", intelligence.product_eligibility?.reason],
          ["Recommended Action", intelligence.recommended_action?.reason],
        ]}
      />
    </div>
  );
}

export default function Customer360Directory({
  language = "English",
  role = "Marketing",
  isDemo = false,
}) {
  const isID = language === "Bahasa Indonesia";
  const [query, setQuery] = useState("");
  const [membershipTier, setMembershipTier] = useState("");
  const [branchId, setBranchId] = useState("");
  const [churnPrediction, setChurnPrediction] = useState("");
  const [sortKey, setSortKey] = useState("customer_name");
  const [sortAscending, setSortAscending] = useState(true);
  const [page, setPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const pageSize = 10;
  const directory = useApi("/api/crm/customers", {
    search: query,
    membership_tier: membershipTier,
    branch_id: branchId,
    churn_pred: churnPrediction === "" ? undefined : Number(churnPrediction),
    sort_by: sortKey,
    sort_order: sortAscending ? "asc" : "desc",
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  const rows = directory.data?.items || [];
  const options = directory.data?.filter_options || {};
  const total = directory.data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (selectedCustomer) {
    return (
      <Customer360Detail
        customer={selectedCustomer}
        language={language}
        role={role}
        isDemo={isDemo}
        onBack={() => setSelectedCustomer(null)}
        onClose={() => setSelectedCustomer(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <ModuleIntro
        language={language}
        eyebrow="CUSTOMER INTELLIGENCE"
        title="Customers"
        description={{
          id: "Cari, filter, dan buka Customer 360. Semua role melihat identitas dan ringkasan non-kontak; data kontak, consent, dan keluhan dibatasi untuk CRM.",
          en: "Search, filter, and open Customer 360. All roles see identities and non-contact summaries; contact, consent, and complaint data are restricted to CRM.",
        }}
      />
      <ApiState
        loading={directory.loading}
        error={directory.error}
        retry={directory.retry}
        language={language}
      />
      <section className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <label className="relative xl:col-span-1">
            <span className="sr-only">{isID ? "Cari pelanggan" : "Search customer"}</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]" />
            <input
              type="search"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder={isID ? "Cari Customer..." : "Search Customer..."}
              className="w-full rounded-md border border-[#DCE3EC] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"
            />
          </label>
          <label>
            <span className="sr-only">{isID ? "Membership" : "Membership"}</span>
            <select value={membershipTier} onChange={(event) => { setMembershipTier(event.target.value); setPage(1); }} className={INPUT_CLASS}>
              <option value="">{isID ? "Semua Membership" : "All Membership Tiers"}</option>
              {(options.membership_tiers || []).map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "Cabang transaksi terakhir" : "Last transaction branch"}</span>
            <select value={branchId} onChange={(event) => { setBranchId(event.target.value); setPage(1); }} className={INPUT_CLASS}>
              <option value="">{isID ? "Semua Cabang" : "All Branches"}</option>
              {(options.branches || []).map((branch) => <option key={branch.branch_id} value={branch.branch_id}>{branch.branch_name}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "Kelas prediksi churn" : "Churn prediction class"}</span>
            <select value={churnPrediction} onChange={(event) => { setChurnPrediction(event.target.value); setPage(1); }} className={INPUT_CLASS}>
              <option value="">{isID ? "Semua Kelas Prediksi Churn" : "All Churn Prediction Classes"}</option>
              {(options.churn_classes || []).map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "Lifecycle (belum disetujui)" : "Lifecycle (not approved)"}</span>
            <select disabled value="" title={directory.data?.unavailable_filters?.lifecycle_stage || ""} className={INPUT_CLASS}>
              <option value="">{isID ? "Lifecycle — belum disetujui" : "Lifecycle — not approved"}</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "RFM (belum tersedia)" : "RFM (unavailable)"}</span>
            <select disabled value="" title={directory.data?.unavailable_filters?.rfm_segment || ""} className={INPUT_CLASS}>
              <option value="">{isID ? "RFM — belum tersedia" : "RFM — unavailable"}</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{isID ? "Urutkan pelanggan" : "Sort customers"}</span>
            <select value={sortKey} onChange={(event) => { setSortKey(event.target.value); setPage(1); }} className={INPUT_CLASS}>
              {sortFields.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setSortAscending((current) => !current)}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-[#DCE3EC] px-3 py-2.5 text-sm font-semibold text-[#52677F]"
          >
            <ArrowUpDown size={15} />
            {sortAscending ? (isID ? "Urutan naik" : "Ascending") : (isID ? "Urutan turun" : "Descending")}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-[#F7F9FC] text-xs font-semibold uppercase tracking-wide text-[#5A6B80]">
              <tr>{directoryFields.map(([, label]) => <th key={label} className="px-4 py-3">{label}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((customer) => (
                <tr key={customer.customer_id} className="border-t border-[#E3E8EF] hover:bg-[#F8FAFC]">
                  {directoryFields.map(([field]) => (
                    <td key={field} className="px-4 py-3">
                      {field === "customer_name" ? (
                        <button type="button" onClick={() => setSelectedCustomer(customer)} className="font-semibold text-[#0868B2] hover:underline">
                          {customer.customer_name}
                        </button>
                      ) : field === "stored_clv" ? formatCurrency(customer[field])
                        : field === "churn_prob" ? customer[field] == null ? EMPTY_VALUE : `${(Number(customer[field]) * 100).toFixed(2)}%`
                          : field === "completed_transactions" ? formatCount(customer[field])
                            : display(customer[field])}
                    </td>
                  ))}
                </tr>
              ))}
              {!rows.length && !directory.loading && (
                <tr>
                  <td colSpan={directoryFields.length} className="px-4 py-12 text-center text-[#8290A1]">
                    {isID ? "Tidak ada customer record untuk filter ini." : "No customer records match these filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E8EF] pt-3">
          <p className="text-xs text-[#8290A1]">{formatCount(total)} {isID ? "pelanggan" : "customers"}</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1 || directory.loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronLeft size={16} /></button>
            <span className="text-xs text-[#52677F]">{page} / {totalPages}</span>
            <button type="button" aria-label="Next page" disabled={page >= totalPages || directory.loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="rounded-md border border-[#DCE3EC] p-2 disabled:opacity-40"><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
      <p className="text-xs leading-5 text-[#8290A1]">
        {isID
          ? "Sumber: crm_customers, transactions, branches, dataset_churn_predicted, hasil_clv_per_pelanggan, transaction_items, membership_history, campaign_history, dan digital_interactions. Churn ditampilkan sebagai output model tersimpan, bukan risk band."
          : "Sources: crm_customers, transactions, branches, dataset_churn_predicted, hasil_clv_per_pelanggan, transaction_items, membership_history, campaign_history, and digital_interactions. Churn is shown as the stored model output, not a risk band."}
      </p>
    </div>
  );
}
