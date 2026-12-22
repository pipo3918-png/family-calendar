"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavIcons from "@/components/NavIcons";
import { ASSIGNEES, TASK_KINDS, type Task, type TaskInput, type TaskKind } from "@/lib/tasks";

type ModalState = { mode: "closed" } | { mode: "create" } | { mode: "edit"; id: number };

const EMPTY_FORM: TaskInput = { title: "", kind: "do", dueDate: null, assignees: [], notes: "" };
const NETWORK_ERROR = "通信できませんでした。もう一度お試しください";

const inputCls =
  "w-full border-2 rounded-xl px-3 py-2 text-sm font-medium focus:outline-none transition-colors border-sky-100 focus:border-sky-400 text-gray-800 placeholder-gray-300";
const labelCls = "block text-xs font-bold uppercase tracking-widest mb-1.5 text-sky-500";

function todayStr(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fmtDue(date: string, today: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const weekday = "日月火水木金土"[new Date(y, m - 1, d).getDay()];
  const year = date.slice(0, 4) === today.slice(0, 4) ? "" : `${y}/`;
  return `${year}${m}/${d}(${weekday})`;
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition-colors ${
        active ? "bg-sky-500 border-sky-500 text-white" : "bg-white border-sky-100 text-gray-500 hover:border-sky-300"
      }`}
    >
      {children}
    </button>
  );
}

function TaskRow({ task, today, onToggle, onOpen }: { task: Task; today: string; onToggle: () => void; onOpen: () => void }) {
  const kind = TASK_KINDS.find((k) => k.value === task.kind);
  const overdue = !task.done && task.dueDate !== null && task.dueDate < today;
  return (
    <li className="flex items-start bg-white rounded-2xl border border-sky-100 shadow-sm">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={`${task.title}を完了にする`}
        onClick={onToggle}
        className="p-3.5 shrink-0"
      >
        <span
          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-black text-white ${
            task.done ? "bg-teal-400 border-teal-400" : "border-sky-200"
          }`}
        >
          {task.done ? "✓" : ""}
        </span>
      </button>
      <button type="button" onClick={onOpen} className="flex-1 min-w-0 text-left py-3.5 pr-4">
        <span className={`block text-sm font-bold break-words ${task.done ? "text-gray-400 line-through" : "text-gray-800"}`}>
          {task.title}
        </span>
        <span className={`flex flex-wrap items-center gap-2 mt-1.5 text-xs font-bold ${task.done ? "opacity-50" : ""}`}>
          {kind && (
            <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor: kind.bg, color: kind.text }}>
              {kind.icon} {kind.label}
            </span>
          )}
          {task.dueDate && (
            <span className={overdue ? "text-red-600" : "text-gray-500"}>
              {fmtDue(task.dueDate, today)}
              {overdue ? " 期限切れ" : task.dueDate === today ? " 今日" : ""}
            </span>
          )}
          {ASSIGNEES.filter((a) => task.assignees.includes(a.name)).map((a) => (
            <span key={a.name} className="px-2 py-0.5 rounded-full" style={{ backgroundColor: a.color + "20", color: a.color }}>
              {a.name}
            </span>
          ))}
        </span>
      </button>
    </li>
  );
}

export default function TasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [kindFilter, setKindFilter] = useState<TaskKind | null>(null);
  const [assigneeFilter, setAssigneeFilter] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ mode: "closed" });
  const [form, setForm] = useState<TaskInput>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // 成功ならnull、失敗なら表示用のメッセージを返す
  const request = useCallback(async (url: string, method: string, body?: unknown): Promise<string | null> => {
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.ok) return null;
      if (res.status === 401) router.replace("/login");
      const data = await res.json().catch(() => null);
      return data?.error ?? "保存できませんでした";
    } catch {
      return NETWORK_ERROR;
    }
  }, [router]);

  const loadTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks");
      if (res.status === 401) { router.replace("/login"); return; }
      if (!res.ok) { setPageError("タスクを読み込めませんでした"); return; }
      setTasks(await res.json());
    } catch {
      setPageError(NETWORK_ERROR);
    }
  }, [router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 状態の更新は通信の完了後
    loadTasks();
  }, [loadTasks]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError("");
    setModal({ mode: "create" });
  }

  function openEdit({ id, title, kind, dueDate, assignees, notes }: Task) {
    setForm({ title, kind, dueDate, assignees, notes });
    setFormError("");
    setModal({ mode: "edit", id });
  }

  const close = () => setModal({ mode: "closed" });

  async function toggleDone(task: Task) {
    setPageError("");
    const setDone = (done: boolean) =>
      setTasks((prev) => prev && prev.map((t) => (t.id === task.id ? { ...t, done } : t)));
    setDone(!task.done);
    const error = await request(`/api/tasks/${task.id}`, "PATCH", { done: !task.done });
    if (error) { setDone(task.done); setPageError(error); }
  }

  async function submit(url: string, method: string, body?: unknown) {
    if (isSaving) return;
    setFormError("");
    setIsSaving(true);
    const error = await request(url, method, body);
    setIsSaving(false);
    if (error) { setFormError(error); return; }
    close();
    setPageError("");
    loadTasks();
  }

  function handleSave() {
    if (!form.title.trim()) { setFormError("タスク名を入力してください"); return; }
    if (modal.mode === "edit") submit(`/api/tasks/${modal.id}`, "PUT", form);
    else submit("/api/tasks", "POST", form);
  }

  function handleDelete() {
    if (modal.mode !== "edit" || !confirm("このタスクを削除しますか？")) return;
    submit(`/api/tasks/${modal.id}`, "DELETE");
  }

  const today = todayStr();
  const visible = (tasks ?? []).filter(
    (t) => (!kindFilter || t.kind === kindFilter) && (!assigneeFilter || t.assignees.includes(assigneeFilter))
  );
  const open = visible.filter((t) => !t.done);
  const done = visible.filter((t) => t.done);
  const renderRow = (t: Task) => (
    <TaskRow key={t.id} task={t} today={today} onToggle={() => toggleDone(t)} onOpen={() => openEdit(t)} />
  );

  return (
    <div className="flex flex-col min-h-screen" style={{ background: "var(--background)" }}>
      <header className="bg-white/80 backdrop-blur border-b border-sky-100 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl select-none">🌿</span>
          <span className="font-black tracking-tight text-sky-700 text-base">
            wapicoco <span className="text-sky-400 font-light hidden sm:inline">calendar</span>
          </span>
        </div>
        <NavIcons current="/tasks" />
      </header>

      <main className="flex-1 px-4 pt-5 pb-28 max-w-2xl mx-auto w-full">
        <h1 className="text-xl font-black text-sky-800 tracking-tight mb-4">タスク</h1>

        <div className="space-y-2 mb-5">
          <div className="flex flex-wrap gap-2" role="group" aria-label="種類で絞り込み">
            <FilterChip active={!kindFilter} onClick={() => setKindFilter(null)}>すべて</FilterChip>
            {TASK_KINDS.map((k) => (
              <FilterChip key={k.value} active={kindFilter === k.value} onClick={() => setKindFilter(k.value)}>
                {k.icon} {k.label}
              </FilterChip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="担当者で絞り込み">
            <FilterChip active={!assigneeFilter} onClick={() => setAssigneeFilter(null)}>全員</FilterChip>
            {ASSIGNEES.map((a) => (
              <FilterChip key={a.name} active={assigneeFilter === a.name} onClick={() => setAssigneeFilter(a.name)}>
                {a.name}
              </FilterChip>
            ))}
          </div>
        </div>

        {pageError && (
          <p role="alert" className="bg-red-50 border border-red-100 text-red-600 text-sm font-medium rounded-xl px-4 py-2.5 mb-4">{pageError}</p>
        )}

        {tasks === null ? (
          !pageError && <p className="text-center py-20 text-gray-400 text-sm">読み込み中...</p>
        ) : (
          <>
            {open.length > 0 ? (
              <ul className="space-y-2">{open.map(renderRow)}</ul>
            ) : (
              <p className="text-center py-12 text-gray-400 text-sm font-medium">
                {kindFilter || assigneeFilter ? "条件に合う未完了のタスクはありません" : "未完了のタスクはありません"}
              </p>
            )}
            {done.length > 0 && (
              <details className="mt-6">
                <summary className="cursor-pointer text-sm font-bold text-gray-500 py-2">完了済み（{done.length}）</summary>
                <ul className="space-y-2 mt-2">{done.map(renderRow)}</ul>
              </details>
            )}
          </>
        )}
      </main>

      <button
        type="button"
        onClick={openCreate}
        aria-label="タスクを追加"
        title="タスクを追加"
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-sky-500 to-teal-400 text-white rounded-full shadow-lg shadow-sky-200 flex items-center justify-center text-3xl leading-none z-40 active:scale-95 transition-transform"
      >
        ＋
      </button>

      {modal.mode !== "closed" && (
        <div
          className="fixed inset-0 bg-sky-950/30 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 sm:px-4 sm:py-6"
          onClick={close}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-modal-title"
            className="bg-white w-full sm:max-w-sm sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-sky-500 to-teal-400 px-6 py-4 shrink-0 flex items-center justify-between">
              <h2 id="task-modal-title" className="text-white font-bold text-base">
                {modal.mode === "create" ? "✦ タスクを追加" : "✦ タスクを編集"}
              </h2>
              <button type="button" onClick={close} aria-label="閉じる" className="text-white/70 hover:text-white text-xl leading-none">×</button>
            </div>
            {formError && (
              <p role="alert" className="bg-red-50 border-b border-red-100 px-6 py-2.5 shrink-0 text-red-500 text-sm font-medium">{formError}</p>
            )}

            <div className="px-6 py-5 space-y-5 overflow-y-auto">
              <div>
                <label htmlFor="task-title" className={labelCls}>タスク名</label>
                <input
                  id="task-title" type="text" value={form.title} placeholder="例：おむつを買う"
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div role="group" aria-label="種類">
                <p className={labelCls}>種類</p>
                <div className="grid grid-cols-2 gap-2">
                  {TASK_KINDS.map((k) => {
                    const selected = form.kind === k.value;
                    return (
                      <button
                        key={k.value} type="button" aria-pressed={selected}
                        onClick={() => setForm({ ...form, kind: k.value })}
                        className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${
                          selected ? "" : "bg-white border-gray-100 text-gray-400 hover:border-gray-200"
                        }`}
                        style={selected ? { backgroundColor: k.bg, borderColor: k.text, color: k.text } : {}}
                      >
                        {k.icon} {k.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="task-due" className={labelCls}>期限</label>
                <div className="flex items-center gap-2">
                  <input
                    id="task-due" type="date" value={form.dueDate ?? ""}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value || null })}
                    className={inputCls}
                  />
                  {form.dueDate && (
                    <button type="button" onClick={() => setForm({ ...form, dueDate: null })} className="shrink-0 text-xs font-semibold text-gray-500 px-2 py-2">
                      期限なし
                    </button>
                  )}
                </div>
              </div>

              <div role="group" aria-label="担当者">
                <p className={labelCls}>担当者</p>
                <div className="flex flex-wrap gap-2">
                  {ASSIGNEES.map((a) => {
                    const selected = form.assignees.includes(a.name);
                    return (
                      <button
                        key={a.name} type="button" aria-pressed={selected}
                        onClick={() => setForm({
                          ...form,
                          assignees: selected ? form.assignees.filter((n) => n !== a.name) : [...form.assignees, a.name],
                        })}
                        className={`px-3 py-2 rounded-xl border-2 text-sm font-bold transition-colors ${
                          selected ? "" : "bg-white border-gray-100 text-gray-400 hover:border-gray-200"
                        }`}
                        style={selected ? { backgroundColor: a.color + "20", borderColor: a.color, color: a.color } : {}}
                      >
                        {a.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="task-notes" className={labelCls}>メモ</label>
                <textarea
                  id="task-notes" rows={3} value={form.notes} placeholder="個数、お店、手順など..."
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className={`${inputCls} resize-none`}
                />
              </div>
            </div>

            <div className="px-4 pb-6 pt-3 flex gap-2 shrink-0 border-t border-gray-50">
              <button type="button" onClick={close} className="flex-1 border-2 border-gray-100 text-gray-500 rounded-xl py-3.5 text-sm font-semibold active:bg-gray-100 transition-colors">
                キャンセル
              </button>
              {modal.mode === "edit" && (
                <button type="button" onClick={handleDelete} disabled={isSaving} className="border-2 border-red-100 text-red-400 rounded-xl px-4 py-3.5 text-sm font-semibold active:bg-red-50 transition-colors disabled:opacity-50">
                  削除
                </button>
              )}
              <button type="button" onClick={handleSave} disabled={isSaving} className="flex-1 bg-gradient-to-r from-sky-500 to-teal-400 text-white rounded-xl py-3.5 text-sm font-bold active:opacity-80 transition-opacity shadow-md shadow-sky-100 disabled:opacity-50">
                {isSaving ? "保存中…" : "保存"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
