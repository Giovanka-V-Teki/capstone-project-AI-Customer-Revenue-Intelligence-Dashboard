import Customer360Directory from "./Customer360Directory";

export default function Customer360({
  language = "English",
  role = "Marketing",
  isDemo = false,
}) {
  return (
    <Customer360Directory
      language={language}
      role={role}
      isDemo={isDemo}
    />
  );
}
