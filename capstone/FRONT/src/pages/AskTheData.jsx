import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Database,
  ShieldCheck,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import ModuleIntro from "../components/ModuleIntro";
import LocalizedContent from "../i18n/LocalizedContent";
import { askDataQuestion } from "../services/api";
import {
  formatCount,
  formatCurrency,
  formatPercent,
} from "../utils/format";

const marketingSuggestions = [
  {
    id: "Tipe campaign mana yang memiliki response rate tertinggi?",
    en: "Which campaign type has the highest response rate?",
  },
  {
    id: "Channel mana yang menghasilkan conversion terbanyak?",
    en: "Which channel generated the most conversions?",
  },
  {
    id: "Berapa jumlah pelanggan pada setiap segmen?",
    en: "How many customers are in each segment?",
  },
  {
    id: "Berapa pelanggan yang memberikan respons terhadap campaign?",
    en: "How many customers responded to a campaign?",
  },
  {
    id: "Berapa total revenue campaign?",
    en: "What is the total campaign revenue?",
  },
];

const crmSuggestions = [
  {
    id: "Berapa pelanggan dengan prediksi churn = 1?",
    en: "How many customers have a stored churn prediction of 1?",
  },
  {
    id: "Berapa rata-rata CLV yang tersimpan?",
    en: "What is the average stored CLV?",
  },
  {
    id: "Berapa jumlah pelanggan pada setiap segmen?",
    en: "How many customers are in each segment?",
  },
  {
    id: "Berapa jumlah seluruh pelanggan?",
    en: "How many customers are in the database?",
  },
];

const salesSuggestions = [
  {
    id: "Produk apa yang menghasilkan subtotal penjualan terbesar?",
    en: "Which product has the highest item sales subtotal?",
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
    id: "Berapa total revenue transaksi selesai?",
    en: "What is the total completed transaction revenue?",
  },
];

const productSuggestions = [
  {
    id: "Produk apa yang memiliki penjualan tertinggi?",
    en: "Which products have the highest sales?",
  },
  {
    id: "Produk apa yang paling sering dibeli bersamaan?",
    en: "Which products are most frequently purchased together?",
  },
  {
    id: "Kategori produk mana yang menghasilkan penjualan tertinggi?",
    en: "Which product category has the highest sales?",
  },
];

function formatResultValue(value, valueFormat) {
  if (valueFormat === "currency") return formatCurrency(value);
  if (valueFormat === "count") return formatCount(value);
  if (valueFormat === "percent") return formatPercent(value);
  if (valueFormat === "number" && Number.isFinite(Number(value))) {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 2,
    }).format(Number(value));
  }
  return value === null || value === undefined ? "Data Not Available" : String(value);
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
            : [];
  const introduction = isID
    ? role === "Marketing"
        ? "Ajukan pertanyaan tentang campaign, audiens, channel, dan performa pemasaran."
      : role === "CRM"
          ? "Ajukan pertanyaan tentang segmentasi, prediksi churn, CLV tersimpan, dan membership."
        : role === "Sales"
            ? "Tanyakan tentang transaksi, revenue, produk, dan performa cabang."
          : role === "Product"
              ? "Tanyakan tentang penjualan produk, kategori, dan produk yang dibeli bersama."
            : "Ajukan pertanyaan tentang data pelanggan dan metrik yang tersedia."
    : role === "Marketing"
        ? "Ask about campaigns, audiences, channels, and marketing performance."
      : role === "CRM"
          ? "Ask about segmentation, stored churn predictions, CLV, and membership."
        : role === "Sales"
            ? "Ask about transactions, revenue, products, and branch performance."
          : role === "Product"
              ? "Ask about product sales, categories, and observed product co-purchases."
            : "Ask about customer data and the verified metrics available.";

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef(null);
  const bottomRef = useRef(null);
  const activeRequestRef = useRef(null);
  const requestNumberRef = useRef(0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, loading]);

  useEffect(
    () => () => {
      activeRequestRef.current?.abort();
    },
    [],
  );

  const ask = async (value = question) => {
    const text = value.trim();

    if (!text || loading) return;

    setMessages((old) => [...old, { role: "user", text }]);
    setQuestion("");
    setLoading(true);
    const requestNumber = ++requestNumberRef.current;
    const controller = new AbortController();
    activeRequestRef.current = controller;

    try {
      const response = await askDataQuestion(text, controller.signal);
      if (requestNumber !== requestNumberRef.current) return;
      const result = response.data;
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text: isID ? result.answer_id : result.answer_en,
          source: result.source_tables.join(", "),
          result,
        },
      ]);
    } catch (error) {
      if (error.name === "AbortError" || requestNumber !== requestNumberRef.current) {
        return;
      }
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text: error.message || (isID ? "Permintaan gagal." : "The request failed."),
          source: isID ? "API V-TEKI" : "V-TEKI API",
        },
      ]);
    } finally {
      if (requestNumber === requestNumberRef.current) {
        activeRequestRef.current = null;
        setLoading(false);
      }
    }
  };

  const reset = () => {
    requestNumberRef.current += 1;
    activeRequestRef.current?.abort();
    activeRequestRef.current = null;
    setMessages([]);
    setQuestion("");
    setLoading(false);
    inputRef.current?.focus();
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

      <div className="flex items-start gap-4 rounded-2xl border border-[#C7D8E8] bg-[#EDF4FA] p-5">
        <ShieldCheck size={24} className="mt-1 shrink-0 text-[#0868B2]" />

        <div>
          <p className="font-bold text-[#0B2340]">
            {isID
              ? "Jawaban diambil dari database DuckDB."
              : "Answers are retrieved from the DuckDB database."}
          </p>

          <p className="mt-1 text-sm leading-7 text-[#52677F] sm:text-base">
            {isID
              ? "Asisten hanya menjalankan analitik baca-saja yang sudah didukung. Metrik tanpa definisi tervalidasi akan dijelaskan sebagai belum tersedia."
              : "The assistant only runs supported read-only analytics. Metrics without validated definitions are explicitly reported as unavailable."}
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
                Ask the Data
              </h2>

              <p className="text-sm text-[#71839A]">
                Bahasa Indonesia / English
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded-full border border-[#B8E1CA] bg-[#EFFAF3] px-4 py-2 text-sm font-semibold text-[#187247]">
            ● {isID ? "Mode baca-saja" : "Read-only mode"}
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

                        {message.result && (
                          <div className="mt-4 space-y-4">
                            {message.result.metrics.length > 0 && (
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {message.result.metrics.map((metric) => (
                                  <div
                                    key={metric.label_en}
                                    className="rounded-xl border border-[#E3EAF1] bg-[#FBFDFF] p-4"
                                  >
                                    <p className="text-xs font-semibold text-[#71839A]">
                                      {isID ? metric.label_id : metric.label_en}
                                    </p>
                                    <p className="mt-2 break-words text-base font-bold text-[#0B2340]">
                                      {formatResultValue(metric.value, metric.format)}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                            {message.result.rows.length > 0 && (
                              <div className="overflow-x-auto rounded-xl border border-[#E3EAF1]">
                                <table className="w-full min-w-[440px] text-left text-sm">
                                  <thead className="bg-[#F7F9FC] text-xs font-semibold text-[#52677F]">
                                    <tr>
                                      {message.result.columns.map((column) => (
                                        <th key={column.key} className="px-3 py-2">
                                          {isID ? column.label_id : column.label_en}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {message.result.rows.map((row, rowIndex) => (
                                      <tr key={rowIndex} className="border-t border-[#E3EAF1]">
                                        {message.result.columns.map((column) => (
                                          <td key={column.key} className="px-3 py-2">
                                            {formatResultValue(row[column.key], column.format)}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                            {message.result.note_id && (
                              <p className="text-xs leading-5 text-[#71839A]">
                                {isID ? message.result.note_id : message.result.note_en}
                              </p>
                            )}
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
