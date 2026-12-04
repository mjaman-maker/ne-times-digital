import { useState } from "react";
import { collection, getCount, query, where } from "firebase/firestore/lite";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { useConfirm, useToast } from "@/components/ui";
import { friendlyError } from "@/lib/errors";
import { useSite } from "@/contexts/SiteContext";
import { deleteCategory, saveCategory } from "@/lib/data/content";
import { db } from "@/lib/firebase";
import { slugify } from "@/lib/format";
import { clearAsyncCache } from "@/lib/useAsync";
import type { Category } from "@/types";
import {
  btnPrimary,
  btnSecondary,
  Card,
  Field,
  iconBtn,
  inputCls,
  PageHeader,
  TableWrap,
  td,
  th,
  Toggle,
} from "./kit";

export function CmsCategories() {
  const { categories } = useSite();
  return <CategoriesForm key={JSON.stringify(categories)} categories={categories} />;
}

function CategoriesForm({ categories }: { categories: Category[] }) {
  const { reload } = useSite();
  const toast = useToast();
  const confirm = useConfirm();
  const [rows, setRows] = useState<Category[]>(categories);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ name: "", description: "" });

  const update = (id: string, patch: Partial<Category>) =>
    setRows((r) => r.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const move = (index: number, dir: -1 | 1) => {
    const next = [...rows];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setRows(next.map((c, i) => ({ ...c, order: i + 1 })));
  };

  const saveAll = async () => {
    setBusy(true);
    try {
      await Promise.all(rows.map((c, i) => saveCategory({ ...c, order: i + 1 })));
      clearAsyncCache();
      reload();
      toast("Categories saved.");
    } catch (err) {
      toast(friendlyError(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = slugify(draft.name);
    if (!id) return;
    if (rows.some((c) => c.id === id)) {
      toast("A category with that name already exists.", "error");
      return;
    }
    const cat: Category = {
      id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      order: rows.length + 1,
      inNav: true,
      onHome: false,
    };
    try {
      await saveCategory(cat);
      setRows((r) => [...r, cat]);
      setDraft({ name: "", description: "" });
      clearAsyncCache();
      reload();
      toast(`Added “${cat.name}”.`);
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  const remove = async (c: Category) => {
    const used = (
      await getCount(query(collection(db, "stories"), where("category", "==", c.id)))
    ).data().count;
    if (used > 0) {
      toast(`“${c.name}” has ${used} stories. Move them to another category first.`, "error");
      return;
    }
    if (!(await confirm({ title: `Delete “${c.name}”?`, confirmLabel: "Delete", danger: true })))
      return;
    try {
      await deleteCategory(c.id);
      setRows((r) => r.filter((x) => x.id !== c.id));
      clearAsyncCache();
      reload();
    } catch (err) {
      toast(friendlyError(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Sections of the site. Order controls the menu and the homepage."
        actions={
          <button className={btnPrimary} onClick={saveAll} disabled={busy}>
            <Save size={16} /> Save changes
          </button>
        }
      />
      <TableWrap>
        <thead>
          <tr>
            <th className={th}>Order</th>
            <th className={th}>Name</th>
            <th className={`${th} hidden md:table-cell`}>Description</th>
            <th className={th}>In menu</th>
            <th className={th}>On homepage</th>
            <th className={th} />
          </tr>
        </thead>
        <tbody>
          {rows.map((c, i) => (
            <tr key={c.id}>
              <td className={`${td} whitespace-nowrap`}>
                <button
                  className={iconBtn}
                  onClick={() => move(i, -1)}
                  aria-label="Move up"
                  disabled={i === 0}
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  className={iconBtn}
                  onClick={() => move(i, 1)}
                  aria-label="Move down"
                  disabled={i === rows.length - 1}
                >
                  <ArrowDown size={15} />
                </button>
              </td>
              <td className={td}>
                <input
                  value={c.name}
                  onChange={(e) => update(c.id, { name: e.target.value })}
                  className={inputCls}
                  aria-label="Name"
                />
                <div className="text-[11px] text-muted-foreground mt-1">/category/{c.id}</div>
              </td>
              <td className={`${td} hidden md:table-cell`}>
                <input
                  value={c.description}
                  onChange={(e) => update(c.id, { description: e.target.value })}
                  className={inputCls}
                  aria-label="Description"
                />
              </td>
              <td className={td}>
                <Toggle checked={c.inNav} onChange={(v) => update(c.id, { inNav: v })} label="" />
              </td>
              <td className={td}>
                <Toggle checked={c.onHome} onChange={(v) => update(c.id, { onHome: v })} label="" />
              </td>
              <td className={`${td} text-right`}>
                <button
                  className={`${iconBtn} hover:!text-breaking`}
                  onClick={() => remove(c)}
                  aria-label={`Delete ${c.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <Card title="Add a category" className="mt-6 max-w-2xl">
        <form onSubmit={add} className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end">
          <Field label="Name" htmlFor="new-cat">
            <input
              id="new-cat"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className={inputCls}
              placeholder="e.g. Business"
            />
          </Field>
          <Field label="Description" htmlFor="new-cat-desc">
            <input
              id="new-cat-desc"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
              className={inputCls}
            />
          </Field>
          <button className={btnSecondary}>
            <Plus size={16} /> Add
          </button>
        </form>
      </Card>
    </>
  );
}
