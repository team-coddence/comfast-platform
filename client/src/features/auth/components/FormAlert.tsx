export function FormAlert({ message, tone = "error" }: { message?: string | null; tone?: "error" | "success" }) {
  if (!message) return null;
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-md px-3 py-2 text-[13px] ${tone === "error" ? "bg-red-50 text-red-700" : "bg-[#e6f4ea] text-[#047857]"}`}>
      {message}
    </p>
  );
}
