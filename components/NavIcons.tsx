import Link from "next/link";

const NAV_ITEMS = [
  { href: "/calendar", label: "カレンダー", icon: "📅" },
  { href: "/tasks", label: "タスク", icon: "✅" },
  { href: "/report", label: "レポート", icon: "📊" },
] as const;

export default function NavIcons({ current }: { current: (typeof NAV_ITEMS)[number]["href"] }) {
  return (
    <nav className="flex items-center gap-1.5" aria-label="画面の切り替え">
      {NAV_ITEMS.map(({ href, label, icon }) => {
        const active = href === current;
        return (
          <Link
            key={href}
            href={href}
            title={label}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={`w-10 h-10 flex items-center justify-center rounded-full text-lg leading-none transition-colors ${
              active ? "bg-gradient-to-r from-sky-500 to-teal-400 shadow-sm" : "bg-sky-50 hover:bg-sky-100"
            }`}
          >
            <span aria-hidden="true">{icon}</span>
          </Link>
        );
      })}
    </nav>
  );
}
