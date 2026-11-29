"use client";

import { Check, ChevronRight, EllipsisVertical, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { CATEGORY_PALETTE } from "@/lib/colors";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore, type ListId } from "@/store/app-store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "../ui/menu";

export function CategoryRow({
  category,
  listId,
  total,
  done,
  collapsed,
  onAddTask,
  isDragging,
  overlay,
  setNodeRef,
  style,
  handleProps,
}: {
  category: Category;
  listId: ListId;
  total: number;
  done: number;
  collapsed?: boolean;
  onAddTask?: () => void;
  isDragging?: boolean;
  overlay?: boolean;
  setNodeRef?: (el: HTMLElement | null) => void;
  style?: React.CSSProperties;
  handleProps?: Record<string, unknown>;
}) {
  const toggleCollapsed = useAppStore((s) => s.toggleCollapsed);
  const [renaming, setRenaming] = React.useState(false);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative mt-3 flex h-10 touch-manipulation items-center gap-2 rounded-xl pr-1.5 pl-1 outline-none select-none first:mt-0",
        "transition-colors hover:bg-surface-2/70 focus-visible:bg-surface-2",
        isDragging && "opacity-40",
        overlay && "mt-0 cursor-grabbing bg-surface shadow-lift ring-1 ring-border",
      )}
      {...handleProps}
    >
      <button
        type="button"
        onClick={() => toggleCollapsed(`${listId}:${category.id}`)}
        onPointerDown={(e) => e.stopPropagation()}
        className="grid size-7 cursor-pointer place-items-center rounded-md text-subtle hover:text-foreground"
        aria-label={collapsed ? `Déplier ${category.name}` : `Replier ${category.name}`}
        aria-expanded={!collapsed}
      >
        <ChevronRight className={cn("size-4 transition-transform", !collapsed && "rotate-90")} />
      </button>
      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} aria-hidden />
      {renaming ? (
        <RenameInput category={category} onDone={() => setRenaming(false)} />
      ) : (
        <span className="min-w-0 truncate text-[13.5px] font-semibold tracking-tight" style={{ color: category.color }}>
          {category.name}
        </span>
      )}
      <span className="ml-1 rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-muted tabular-nums">
        {listId === "day" ? `${done}/${total}` : total}
      </span>
      <span className="flex-1" />
      {!overlay ? (
        <div className="flex items-center opacity-100 transition-opacity has-[[data-state=open]]:opacity-100 lg:opacity-0 lg:group-hover:opacity-100">
          {onAddTask ? (
            <button
              type="button"
              onClick={onAddTask}
              onPointerDown={(e) => e.stopPropagation()}
              className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-border/60 hover:text-foreground"
              aria-label={`Ajouter une tâche dans ${category.name}`}
            >
              <Plus className="size-4" />
            </button>
          ) : null}
          <CategoryMenu category={category} onRename={() => setRenaming(true)} />
        </div>
      ) : null}
    </div>
  );
}

function RenameInput({ category, onDone }: { category: Category; onDone: () => void }) {
  const updateCategory = useAppStore((s) => s.updateCategory);
  const [value, setValue] = React.useState(category.name);
  const commit = () => {
    const name = value.trim();
    if (name && name !== category.name) updateCategory(category.id, { name });
    onDone();
  };
  return (
    <input
      autoFocus
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit();
        if (e.key === "Escape") onDone();
      }}
      maxLength={80}
      className="h-7 min-w-0 flex-1 rounded-md border border-accent bg-surface px-2 text-[13.5px] font-semibold outline-none"
      aria-label="Nom de la catégorie"
    />
  );
}

function CategoryMenu({ category, onRename }: { category: Category; onRename: () => void }) {
  const deleteCategory = useAppStore((s) => s.deleteCategory);
  const [colorOpen, setColorOpen] = React.useState(false);

  return (
    <Popover open={colorOpen} onOpenChange={setColorOpen}>
      <DropdownMenu>
        <PopoverAnchor asChild>
          <DropdownMenuTrigger
            onPointerDown={(e) => e.stopPropagation()}
            className="grid size-8 cursor-pointer place-items-center rounded-lg text-subtle hover:bg-border/60 hover:text-foreground"
            aria-label={`Actions pour la catégorie ${category.name}`}
          >
            <EllipsisVertical className="size-4" />
          </DropdownMenuTrigger>
        </PopoverAnchor>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={onRename}>
            <Pencil /> Renommer
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTimeout(() => setColorOpen(true), 0)}>
            <Palette /> Changer la couleur
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={() => deleteCategory(category.id)}>
            <Trash2 /> Supprimer la catégorie
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <PopoverContent align="end" className="w-56">
        <ColorPicker category={category} onPicked={() => setColorOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export function ColorPicker({ category, onPicked }: { category: Category; onPicked?: () => void }) {
  const updateCategory = useAppStore((s) => s.updateCategory);
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted">Couleur de « {category.name} »</p>
      <div className="grid grid-cols-6 gap-1.5">
        {CATEGORY_PALETTE.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => {
              updateCategory(category.id, { color });
              onPicked?.();
            }}
            className="grid size-7 cursor-pointer place-items-center rounded-full ring-offset-2 ring-offset-surface transition-transform hover:scale-110"
            style={{ backgroundColor: color }}
            aria-label={`Couleur ${color}`}
          >
            {category.color.toLowerCase() === color ? <Check className="size-3.5 text-white" /> : null}
          </button>
        ))}
      </div>
      <label className="mt-3 flex cursor-pointer items-center justify-between rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted">
        Couleur personnalisée
        <input
          type="color"
          value={category.color}
          onChange={(e) => updateCategory(category.id, { color: e.target.value })}
          className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
        />
      </label>
    </div>
  );
}
