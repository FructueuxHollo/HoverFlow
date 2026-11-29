"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import * as React from "react";
import type { ISODate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { useUIStore } from "@/store/ui-store";

/**
 * Splits "Appeler le plombier #Maison" into a title and a category name.
 * The category is matched case-insensitively, or created.
 */
function parseQuickAdd(raw: string): { title: string; categoryName: string | null } {
  const match = raw.match(/(?:^|\s)#([^\s#][^#]*?)\s*$/);
  if (!match) return { title: raw.trim(), categoryName: null };
  return { title: raw.slice(0, match.index).trim(), categoryName: match[1].trim() };
}

export function QuickAdd({
  plannedDate,
  placeholder,
  className,
  inputRef,
}: {
  /** Day to put the task on; null puts it in the Chantier. */
  plannedDate: ISODate | null;
  placeholder: string;
  className?: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [value, setValue] = React.useState("");
  const openEditor = useUIStore((s) => s.openEditor);

  const submit = () => {
    const { title, categoryName } = parseQuickAdd(value);
    if (!title) return;
    const { categories, createCategory, createTask } = useAppStore.getState();
    let categoryId: string | null = null;
    if (categoryName) {
      const existing = Object.values(categories).find((c) => c.name.toLowerCase() === categoryName.toLowerCase());
      categoryId = existing ? existing.id : createCategory(categoryName).id;
    }
    createTask({ title, categoryId, plannedDate });
    setValue("");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className={cn(
        "group flex h-11 items-center gap-2 rounded-xl border border-dashed border-border-strong bg-transparent px-3 transition-colors focus-within:border-solid focus-within:border-accent focus-within:bg-surface focus-within:shadow-soft",
        className,
      )}
    >
      <Plus className="size-4 shrink-0 text-subtle group-focus-within:text-accent" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        maxLength={500}
        enterKeyHint="done"
        className="h-full min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-subtle"
        aria-label={placeholder}
      />
      <button
        type="button"
        onClick={() => {
          openEditor(null, { kind: "oneoff", plannedDate, title: parseQuickAdd(value).title });
          setValue("");
        }}
        className="grid size-7 cursor-pointer place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-foreground"
        aria-label="Plus d'options"
        title="Plus d'options (récurrence, catégorie, date…)"
      >
        <SlidersHorizontal className="size-3.5" />
      </button>
    </form>
  );
}
