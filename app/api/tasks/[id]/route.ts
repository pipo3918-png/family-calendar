import { NextRequest, NextResponse } from "next/server";
import getDb from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseTaskInput } from "@/lib/tasks";

type Context = { params: Promise<{ id: string }> };

function respond(changes: number) {
  if (changes === 0) return NextResponse.json({ error: "タスクが見つかりません" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest, { params }: Context) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const parsed = parseTaskInput(await req.json());
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { title, kind, dueDate, assignees, notes } = parsed.input;
  const result = getDb().prepare(
    "UPDATE tasks SET title=?, kind=?, due_date=?, assignees=?, notes=?, updated_at=datetime('now') WHERE id=?"
  ).run(title, kind, dueDate, assignees.join(",") || null, notes || null, Number(id));

  return respond(result.changes);
}

// 完了・未完了の切り替え
export async function PATCH(req: NextRequest, { params }: Context) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { done } = await req.json();
  if (typeof done !== "boolean") return NextResponse.json({ error: "完了状態が正しくありません" }, { status: 400 });

  const result = getDb().prepare(
    "UPDATE tasks SET done=?, updated_at=datetime('now') WHERE id=?"
  ).run(done ? 1 : 0, Number(id));

  return respond(result.changes);
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  return respond(getDb().prepare("DELETE FROM tasks WHERE id = ?").run(Number(id)).changes);
}
