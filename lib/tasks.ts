// 画面とAPIの両方から使うタスクの定義（サーバー専用の処理は置かない）

export type TaskKind = "buy" | "do";

export type Task = {
  id: number;
  title: string;
  kind: TaskKind;
  dueDate: string | null; // YYYY-MM-DD
  assignees: string[];
  notes: string;
  done: boolean;
};

export type TaskInput = Omit<Task, "id" | "done">;

export const TASK_KINDS: { value: TaskKind; label: string; icon: string; bg: string; text: string }[] = [
  { value: "buy", label: "購入", icon: "🛒", bg: "#fff4e6", text: "#c2410c" },
  { value: "do", label: "実施", icon: "🔧", bg: "#e7f5ff", text: "#0369a1" },
];

export const ASSIGNEES: { name: string; color: string }[] = [
  { name: "よた", color: "#f97316" },
  { name: "たんぺ", color: "#8b5cf6" },
  { name: "マントウ", color: "#10b981" },
];

function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function parseTaskInput(body: unknown): { input: TaskInput } | { error: string } {
  const b = (body ?? {}) as Record<string, unknown>;

  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (!title) return { error: "タスク名を入力してください" };

  const kind = TASK_KINDS.find((k) => k.value === b.kind)?.value;
  if (!kind) return { error: "種類を選んでください" };

  const dueDate = b.dueDate || null;
  if (dueDate !== null && (typeof dueDate !== "string" || !isValidDate(dueDate))) {
    return { error: "期限の日付が正しくありません" };
  }

  const selected = Array.isArray(b.assignees) ? b.assignees : [];
  const assignees = ASSIGNEES.map((a) => a.name).filter((name) => selected.includes(name));
  const notes = typeof b.notes === "string" ? b.notes.trim() : "";

  return { input: { title, kind, dueDate, assignees, notes } };
}
