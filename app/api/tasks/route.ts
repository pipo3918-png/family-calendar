import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseTaskInput, type Task, type TaskKind } from "@/lib/tasks";

type TaskRow = {
  id: number;
  title: string;
  kind: TaskKind;
  due_date: string | null;
  assignees: string | null;
  notes: string | null;
  done: number;
};

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 期限が近い順、期限なしは最後
  const rows = getDb().prepare(`
    SELECT id, title, kind, due_date, assignees, notes, done
    FROM tasks
    ORDER BY due_date IS NULL, due_date, id
  `).all() as TaskRow[];

  const tasks: Task[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    kind: r.kind,
    dueDate: r.due_date,
    assignees: r.assignees ? r.assignees.split(",") : [],
    notes: r.notes ?? "",
    done: r.done === 1,
  }));

  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = parseTaskInput(await req.json());
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { title, kind, dueDate, assignees, notes } = parsed.input;
  const result = getDb().prepare(
    "INSERT INTO tasks (title, kind, due_date, assignees, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(title, kind, dueDate, assignees.join(",") || null, notes || null, session.userId);

  return NextResponse.json({ id: result.lastInsertRowid });
}
