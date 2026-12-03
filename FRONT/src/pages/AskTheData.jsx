import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Database,
  ShieldCheck,
  RotateCcw,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import ModuleIntro from "../components/ModuleIntro";
import LocalizedContent from "../i18n/LocalizedContent";

const sharedSuggestions = [
  "Siapa 10 pelanggan paling berisiko churn?",
  "Berapa banyak pelanggan yang eligible untuk renewal?",
  "Mengapa pelanggan tidak mendapatkan tindakan?",
  "Siapa pelanggan dengan nilai CLV tertinggi?",
  "Berapa jumlah pelanggan yang consent marketing-nya dicabut?",
];

const marketingSuggestions = [
  {
    id: "Campaign mana yang memiliki response rate tertinggi?",
    en: "Which campaign has the highest response rate?",
  },
  {
    id: "Channel mana yang menghasilkan conversion terbanyak?",
    en: "Which channel generated the most conversions?",
  },
  {
    id: "Segmentasi pelanggan mana yang cocok untuk campaign?",
    en: "Which customer segment is suitable for a campaign?",
  },
  {
    id: "Berapa pelanggan yang memberikan respons terhadap campaign?",
    en: "How many customers responded to a campaign?",
  },
  {
    id: "Produk apa yang berpotensi ditawarkan melalui campaign?",
    en: "Which products could be offered through a campaign?",
  },
];

const crmSuggestions = [
  {
    id: "Berapa pelanggan yang memiliki risiko churn tinggi?",
    en: "How many customers have high churn risk?",
  },
  {
    id: "Segmen pelanggan mana yang memiliki CLV tertinggi?",
    en: "Which customer segment has the highest CLV?",
  },
  {
    id: "Berapa pelanggan yang berpotensi melakukan renewal?",
    en: "How many customers are potential renewal opportunities?",
  },
  {
    id: "Segmen mana yang memiliki tingkat retensi terbaik?",
    en: "Which segment has the strongest retention rate?",
  },
  {
    id: "Siapa pelanggan yang membutuhkan tindakan prioritas?",
    en: "Which customers need priority action?",
  },
];

const salesSuggestions = [
  {
    id: "Produk apa yang menghasilkan pendapatan terbesar?",
    en: "Which products generate the highest revenue?",
  },
  {
    id: "Cabang mana yang memiliki transaksi tertinggi?",
    en: "Which branch has the most transactions?",
  },
  {
    id: "Berapa rata-rata nilai transaksi?",
    en: "What is the average transaction value?",
  },
  {
    id: "Pelanggan mana yang memiliki peluang pembelian?",
    en: "Which customers have purchase opportunities?",
  },
  {
    id: "Produk apa yang sering dibeli bersamaan?",
    en: "Which products are frequently purchased together?",
  },
  {
    id: "Berapa estimasi pendapatan jika conversion meningkat?",
    en: "What is the estimated revenue if conversion increases?",
  },
];

const productSuggestions = [
  {
    id: "Produk apa yang menghasilkan pendapatan terbesar?",
    en: "Which products generate the highest revenue?",
  },
  {
    id: "Produk apa yang paling sering dibeli bersamaan?",
    en: "Which products are most frequently purchased together?",
  },
  {
    id: "Produk apa yang memiliki penjualan tertinggi?",
    en: "Which products have the highest sales?",
  },
  {
    id: "Produk apa yang paling banyak dibeli pelanggan loyal?",
    en: "Which products are most purchased by loyal customers?",
  },
  {
    id: "Cabang mana yang memiliki penjualan produk tertinggi?",
    en: "Which branch has the highest product sales?",
  },
  {
    id: "Produk apa yang memiliki peluang cross-selling?",
    en: "Which products have cross-selling opportunities?",
  },
];

function answerFor(language, role) {
  const isID = language === "Bahasa Indonesia";
  return {
    text: isID
      ? `Ask the Data masih berupa prototipe dan tidak menjalankan query ke database. Endpoint dashboard ${role || "yang dipilih"} hanya tersedia untuk metrik yang sudah didukung; pertanyaan ini tidak menghasilkan data aktual.`
      : `Ask the Data is still a prototype and does not run database queries. Dashboard endpoints for ${role || "the selected role"} are available only for supported metrics; this question does not return actual data.`,
    source: "Ask the Data query endpoint unavailable",
    sql: null,
  };
}

export default function AskTheData({
  language = "Bahasa Indonesia",
  role,
}) {
  const isID = language === "Bahasa Indonesia";
  const suggestions =
    role === "Marketing"
      ? marketingSuggestions.map((item) => (isID ? item.id : item.en))
      : role === "CRM"
        ? crmSuggestions.map((item) => (isID ? item.id : item.en))
        : role === "Sales"
          ? salesSuggestions.map((item) => (isID ? item.id : item.en))
          : role === "Product"
            ? productSuggestions.map((item) => (isID ? item.id : item.en))
            : sharedSuggestions;
  const introduction = isID
    ? role === "Marketing"
      ? "Ajukan pertanyaan tentang campaign, audiens, channel, dan penawaran pemasaran."
      : role === "CRM"
        ? "Ajukan pertanyaan tentang segmentasi, lifecycle, churn, CLV, renewal, dan tindakan pelanggan."
        : role === "Sales"
          ? "Tanyakan tentang transaksi, revenue, produk, cabang, dan peluang pembelian pelanggan."
          : role === "Product"
            ? "Tanyakan tentang penjualan produk, katalog, product affinity, dan product eligibility."
            : "Ajukan pertanyaan tentang pelanggan. Ask the Data masih berupa prototipe dan belum menjalankan query database."
    : role === "Marketing"
      ? "Ask about campaigns, audiences, channels, and marketing offers."
      : role === "CRM"
        ? "Ask about segmentation, lifecycle, churn, CLV, renewal, and customer actions."
        : role === "Sales"
          ? "Ask about transactions, revenue, products, branches, and customer purchase opportunities."
          : role === "Product"
            ? "Ask about product sales, the catalogue, product affinity, and product eligibility."
            : "Ask questions about customers. Ask the Data is still a prototype and does not run database queries.";

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(-1);

  const inputRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  const ask = (value = question) => {
    const text = value.trim();

    if (!text || loading) return;

    setMessages((old) => [...old, { role: "user", text }]);

    setQuestion("");
    setLoading(true);

    // Keep the prototype interaction, but never present it as a database result.
    window.setTimeout(() => {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          ...answerFor(language, role),
        },
      ]);

      setLoading(false);
    }, 450);
  };

  const reset = () => {
    setMessages([]);
    setQuestion("");
    setLoading(false);
    inputRef.current?.focus();
  };

  const copySQL = async (sql, index) => {
    try {
      await navigator.clipboard.writeText(sql);
      setCopied(index);
      window.setTimeout(() => setCopied(-1), 1500);
    } catch {
      setCopied(-1);
    }
  };

  return (
    <LocalizedContent language={language}>
    <div className="ask-data-page w-full min-w-0 space-y-6">
      <ModuleIntro
        language={language}
        eyebrow={`${role || "Customer & Revenue"} INTELLIGENCE`}
        title="Ask the Data"
        description={introduction}
        actions={messages.length > 0 && (
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6EF] bg-white px-4 py-3 text-sm font-semibold text-[#38536E] hover:bg-[#F2F7FC]"
          >
            <RotateCcw size={17} />
            {isID ? "Percakapan baru" : "New conversation"}
          </button>
        )}
      />

      {/* INFORMATION */}
      <div className="flex items-start gap-4 rounded-2xl border border-[#C7D8E8] bg-[#EDF4FA] p-5">
        <ShieldCheck size={24} className="mt-1 shrink-0 text-[#0868B2]" />

        <div>
          <p className="font-bold text-[#0B2340]">
            {isID
              ? "Ask the Data masih berupa prototipe."
              : "Ask the Data is still a prototype."}
          </p>

          <p className="mt-1 text-sm leading-7 text-[#52677F] sm:text-base">
            {isID
              ? "Pesan yang dihasilkan tidak menjalankan query dan bukan hasil database aktual. Gunakan dashboard role untuk metrik yang sudah didukung; KPI yang belum disetujui tetap unavailable."
              : "Generated messages do not run queries and are not actual database results. Use the role dashboard for supported metrics; unapproved KPIs remain unavailable."}
          </p>
        </div>
      </div>

      {/* CHAT PANEL */}
      <section className="flex min-h-[620px] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DCE6EF] bg-white shadow-[0_8px_28px_rgba(11,35,64,0.06)] sm:min-h-[680px]">
        {/* CHAT HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5ECF3] bg-[#FBFDFF] p-5 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF2FC] text-[#0868B2]">
              <Database size={23} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#0B2340] sm:text-xl">
                Customer Data Assistant
              </h2>

              <p className="text-sm text-[#71839A]">
                Bahasa Indonesia / English
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[#F1D6A8] bg-[#FFF8EF] px-4 py-2 text-sm font-semibold text-[#946116]">
            ● Frontend Demo
          </span>
        </div>

        {/* CHAT CONTENT */}
        <div className="flex min-h-[420px] w-full min-w-0 flex-1 flex-col p-4 sm:min-h-[480px] sm:p-7 lg:p-8">
          {messages.length === 0 ? (
            <div className="my-auto w-full space-y-8 py-6">
              {/* WELCOME */}
              <div className="text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[#EAF2FC] text-[#0868B2]">
                  <Bot size={38} />
                </div>

                <h2 className="mt-5 text-2xl font-bold text-[#0B2340] sm:text-3xl">
                  {isID
                    ? "Apa yang ingin kamu ketahui?"
                    : "What would you like to know?"}
                </h2>

                <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-[#71839A] sm:text-lg">
                        {isID
                          ? role === "Marketing"
                            ? "Ajukan pertanyaan tentang pemasaran atau pilih pertanyaan yang tersedia."
                            : role === "Sales"
                              ? "Tanyakan tentang penjualan atau pilih pertanyaan yang tersedia."
                              : role === "Product"
                                ? "Tanyakan tentang produk atau pilih pertanyaan yang tersedia."
                            : "Tanyakan sesuatu mengenai basis pelanggan atau pilih pertanyaan yang tersedia."
                          : role === "Marketing"
                            ? "Ask a marketing question or select one of the suggestions."
                            : role === "Sales"
                              ? "Ask a sales question or select one of the suggestions."
                              : role === "Product"
                                ? "Ask a product question or select one of the suggestions."
                            : "Ask something about your customer base or select a suggested question."}
                </p>
              </div>

              {/* SUGGESTIONS */}
              <div>
                <div className="mb-4 flex items-center gap-2 text-base font-bold text-[#38536E]">
                  <Sparkles size={19} className="text-[#0B6FD4]" />
                  {isID ? "Contoh pertanyaan" : "Suggested questions"}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {suggestions.map((item) => (
                    <button
                      key={item}
                      onClick={() => ask(item)}
                      className="group flex min-h-[76px] w-full min-w-0 items-center justify-between gap-4 rounded-xl border border-[#DCE6EF] bg-white p-4 text-left text-base font-medium leading-7 text-[#38536E] transition hover:border-[#86B7E8] hover:bg-[#F5F9FE] hover:text-[#0868B2]"
                    >
                      <span className="min-w-0 flex-1 whitespace-normal break-words">
                        {item}
                      </span>

                      <span className="shrink-0 text-lg text-[#86A4C0] group-hover:text-[#0868B2]">
                        →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* MESSAGE LIST */
            <div className="w-full space-y-8">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex w-full min-w-0 items-start gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`min-w-0 ${
                      message.role === "user"
                        ? "max-w-[88%] rounded-3xl bg-[#F0F2F5] px-5 py-4 text-[#173D68] sm:max-w-[80%]"
                        : "max-w-full py-2 text-[#334B63]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-base leading-8 sm:text-lg">
                      {message.text}
                    </p>

                    {message.role === "assistant" && (
                      <>
                        <div className="mt-5 border-t border-[#E3EAF1] pt-4 text-sm leading-7 text-[#71839A]">
                          <strong className="text-[#38536E]">
                            {isID ? "Sumber:" : "Source:"}
                          </strong>{" "}
                          {message.source}
                        </div>

                        {message.sql && (
                          <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE6EF] bg-[#F4F7FA]">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE6EF] px-4 py-3">
                              <span className="text-sm font-bold text-[#52677F]">
                                SQL — CONTOH, BELUM DIJALANKAN
                              </span>

                              <button
                                onClick={() => copySQL(message.sql, index)}
                                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#0868B2] hover:bg-[#E7F0F8]"
                              >
                                {copied === index ? (
                                  <Check size={16} />
                                ) : (
                                  <Copy size={16} />
                                )}

                                {copied === index ? "Tersalin" : "Salin SQL"}
                              </button>
                            </div>

                            <pre className="max-w-full overflow-x-auto whitespace-pre p-5 text-sm leading-7 text-[#334B63]">
                              {message.sql}
                            </pre>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex w-full items-center gap-3 text-base text-[#71839A]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#0B6FD4]" />
                    {isID ? "Menyiapkan jawaban..." : "Preparing answer..."}
                  </span>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* INPUT AREA */}
        <div className="border-t border-[#E5ECF3] bg-[#FBFDFF] p-4 sm:p-6">
          {messages.length > 0 && (
            <div className="mb-5 w-full">
              <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[#38536E]">
                <Sparkles size={17} className="text-[#0B6FD4]" />
                {isID ? "Pertanyaan rekomendasi" : "Suggested questions"}
              </p>
              <div className="flex w-full flex-wrap gap-2">
                {suggestions.slice(0, 3).map((item) => (
                  <button
                    key={item}
                    onClick={() => ask(item)}
                    className="rounded-full border border-[#CFE1F2] bg-white px-4 py-2 text-left text-sm text-[#38536E] transition hover:border-[#0B6FD4] hover:bg-[#F0F7FF] hover:text-[#0868B2]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label
            htmlFor="chat-question"
            className="mb-2 block w-full text-sm font-bold text-[#0B4F8A]"
          >
            {isID ? "Tulis pertanyaan di sini" : "Type your question here"}
          </label>
          <div className="w-full">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask();
              }}
              className="flex w-full min-w-0 items-center gap-2 rounded-2xl border-2 border-[#A9CCED] bg-white p-2 shadow-[0_6px_18px_rgba(11,111,212,0.08)] transition focus-within:border-[#0B6FD4] focus-within:ring-4 focus-within:ring-[#0B6FD4]/10"
            >
              <input
                id="chat-question"
                ref={inputRef}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  isID
                    ? role === "Marketing"
                      ? "Tulis pertanyaan tentang pemasaran..."
                      : role === "Sales"
                        ? "Tulis pertanyaan tentang transaksi atau revenue..."
                        : role === "Product"
                          ? "Tulis pertanyaan tentang produk atau penjualan..."
                        : "Tulis pertanyaan tentang pelanggan..."
                    : role === "Marketing"
                      ? "Ask a marketing question..."
                      : role === "Sales"
                        ? "Ask about sales, transactions, or revenue..."
                        : role === "Product"
                          ? "Ask about products or product sales..."
                        : "Ask a question about customers..."
                }
                className="h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-base text-[#173D68] outline-none placeholder:text-[#7E91A5] focus:ring-0 sm:h-14 sm:px-4 sm:text-lg"
              />

              <button
                type="submit"
                disabled={!question.trim() || loading}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B6FD4] px-4 text-base font-bold text-white transition hover:bg-[#095DB2] disabled:cursor-not-allowed disabled:bg-[#AAB8C6] sm:h-14 sm:px-7"
              >
                <Send size={18} />
                {isID ? "Tanya" : "Ask"}
              </button>
            </form>

          </div>
        </div>
      </section>
    </div>
    </LocalizedContent>
  );
}
