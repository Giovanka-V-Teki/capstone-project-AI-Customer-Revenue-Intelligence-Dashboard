export default function ModuleIntro({
  language,
  eyebrow,
  title,
  description,
  actions,
  className = "",
}) {
  const resolvedDescription =
    typeof description === "string"
      ? description
      : language === "Bahasa Indonesia"
        ? description.id
        : description.en;

  return (
    <header
      className={`flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#D5E5F4] bg-gradient-to-r from-[#EAF3FC] to-[#F8FBFF] px-5 py-4 shadow-sm sm:px-7 sm:py-5 ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-xs font-bold tracking-widest text-[#1976C9]">
          {eyebrow}
        </p>
        <h1 className="text-3xl font-semibold text-[#102A43]">{title}</h1>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-[#52677F]">
          {resolvedDescription}
        </p>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
