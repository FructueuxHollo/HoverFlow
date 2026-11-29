"use client";

import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import * as React from "react";
import { createPortal } from "react-dom";
import type { ListId, Neighbor } from "@/store/app-store";

export const INDENT = 24;

export interface FlatNode {
  /** dnd id: `t:<taskId>` for tasks, `<list>:c:<categoryId>` for category headers. */
  id: string;
  kind: "task" | "category";
  entityId: string;
  /** Category of a nested task. */
  parentId: string | null;
  depth: 0 | 1;
  listId: ListId;
  collapsed?: boolean;
  /** Lists (other than its own) this node may be dragged into. */
  canMoveTo?: ListId[];
}

export interface TreeDrop {
  node: FlatNode;
  fromList: ListId;
  toList: ListId;
  parentId: string | null;
  before: Neighbor;
  after: Neighbor;
}

type Lists = Partial<Record<ListId, FlatNode[]>>;

interface Projection {
  depth: 0 | 1;
  parentId: string | null;
}

interface TreeDndContextValue {
  lists: Lists;
  activeId: string | null;
  projection: Projection | null;
}

const TreeDndContext = React.createContext<TreeDndContextValue>({ lists: {}, activeId: null, projection: null });
export const useTreeDnd = () => React.useContext(TreeDndContext);

const EMPTY: FlatNode[] = [];
const containerId = (listId: ListId) => `list:${listId}`;
const isContainer = (id: UniqueIdentifier) => String(id).startsWith("list:");

function findList(lists: Lists, id: string): ListId | null {
  for (const [listId, nodes] of Object.entries(lists) as [ListId, FlatNode[]][]) {
    if (nodes.some((n) => n.id === id)) return listId;
  }
  return null;
}

/** Where a dragged node would land, given its horizontal offset (like an outliner). */
function getProjection(items: FlatNode[], activeId: string, overId: string, offsetX: number): Projection | null {
  const activeIndex = items.findIndex((n) => n.id === activeId);
  const overIndex = items.findIndex((n) => n.id === overId);
  if (activeIndex < 0 || overIndex < 0) return null;
  const moved = arrayMove(items, activeIndex, overIndex);
  const active = moved[overIndex];
  if (active.kind === "category") return { depth: 0, parentId: null };

  const prev = moved[overIndex - 1];
  const next = moved[overIndex + 1];
  const wanted = active.depth + Math.round(offsetX / INDENT);
  const maxDepth = !prev ? 0 : prev.kind === "category" ? 1 : prev.depth;
  let minDepth = next?.depth === 1 && next.kind === "task" ? 1 : 0;
  if (prev?.kind === "category" && !prev.collapsed) minDepth = 1;
  const depth = Math.min(maxDepth, Math.max(minDepth, wanted)) as 0 | 1;
  const parentId = depth === 1 && prev ? (prev.kind === "category" ? prev.entityId : prev.parentId) : null;
  return { depth, parentId };
}

function neighborsAround(items: FlatNode[], index: number, depth: 0 | 1, parentId: string | null) {
  const matches = (n: FlatNode) =>
    depth === 0 ? n.depth === 0 : n.depth === 1 && n.kind === "task" && n.parentId === parentId;
  const toNeighbor = (n: FlatNode | undefined): Neighbor => (n ? { kind: n.kind, id: n.entityId } : null);
  let before: FlatNode | undefined;
  let after: FlatNode | undefined;
  for (let i = index - 1; i >= 0; i--) {
    if (matches(items[i])) {
      before = items[i];
      break;
    }
    if (depth === 1 && items[i].kind === "category") break;
  }
  for (let i = index + 1; i < items.length; i++) {
    if (matches(items[i])) {
      after = items[i];
      break;
    }
    if (depth === 1 && (items[i].kind === "category" || items[i].depth === 0)) break;
  }
  return { before: toNeighbor(before), after: toNeighbor(after) };
}

export function TreeDndProvider({
  lists: baseLists,
  onDrop,
  renderOverlay,
  children,
}: {
  lists: Lists;
  onDrop: (drop: TreeDrop) => void;
  renderOverlay: (node: FlatNode) => React.ReactNode;
  children: React.ReactNode;
}) {
  const [working, setWorking] = React.useState<Lists | null>(null);
  /** The node being dragged, as it was when the drag started. */
  const [origin, setOrigin] = React.useState<FlatNode | null>(null);
  const [overId, setOverId] = React.useState<string | null>(null);
  const [offsetX, setOffsetX] = React.useState(0);
  const workingRef = React.useRef<Lists | null>(null);
  const activeId = origin?.id ?? null;

  React.useLayoutEffect(() => {
    workingRef.current = working;
  }, [working]);

  React.useEffect(() => {
    if (!activeId) return;
    document.body.style.cursor = "grabbing";
    return () => {
      document.body.style.cursor = "";
    };
  }, [activeId]);

  const lists = working ?? baseLists;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** Stays inside the list under the pointer; outside of any list, stays in the current one. */
  const collisionDetection: CollisionDetection = React.useCallback((args) => {
    const current = workingRef.current ?? {};
    const hit = pointerWithin(args).find((c) => isContainer(c.id));
    const listId = hit ? (String(hit.id).slice(5) as ListId) : findList(current, String(args.active.id));
    if (!listId) return closestCenter(args);
    const candidates = args.droppableContainers.filter((c) => !isContainer(c.id) && c.data.current?.listId === listId);
    const result = closestCenter({ ...args, droppableContainers: candidates });
    if (result.length) return result;
    const container = args.droppableContainers.find((c) => c.id === containerId(listId));
    return container ? [{ id: container.id, data: { droppableContainer: container, value: 0 } }] : [];
  }, []);

  const reset = () => {
    setWorking(null);
    workingRef.current = null;
    setOrigin(null);
    setOverId(null);
    setOffsetX(0);
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    const id = String(active.id);
    const listId = findList(baseLists, id);
    if (!listId) return;
    const node = baseLists[listId]!.find((n) => n.id === id)!;
    const next: Lists = { ...baseLists };
    if (node.kind === "category") {
      // Children travel with their category.
      next[listId] = baseLists[listId]!.filter(
        (n) => !(n.kind === "task" && n.depth === 1 && n.parentId === node.entityId),
      );
    }
    setWorking(next);
    workingRef.current = next;
    setOrigin(node);
    setOverId(id);
  };

  const handleDragMove = ({ delta }: DragMoveEvent) => setOffsetX(delta.x);

  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !working) return;
    const id = String(active.id);
    const fromList = findList(working, id);
    const toList = (over.data.current?.listId as ListId | undefined) ?? null;
    if (fromList && toList && fromList !== toList) {
      const node = working[fromList]!.find((n) => n.id === id)!;
      if (node.kind !== "task" || !origin?.canMoveTo?.concat(origin.listId).includes(toList)) {
        setOverId(String(over.id));
        return;
      }
      const target = [...(working[toList] ?? [])];
      let index = target.length;
      if (!isContainer(over.id)) {
        const overIndex = target.findIndex((n) => n.id === over.id);
        const below =
          active.rect.current.translated && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length;
      }
      target.splice(index, 0, { ...node, listId: toList });
      const next = { ...working, [fromList]: working[fromList]!.filter((n) => n.id !== id), [toList]: target };
      workingRef.current = next;
      setWorking(next);
    }
    setOverId(String(over.id));
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const start = origin;
    const current = working;
    reset();
    if (!start || !current) return;
    const id = String(active.id);
    const listId = findList(current, id);
    if (!listId) return;
    const items = current[listId]!;
    const activeIndex = items.findIndex((n) => n.id === id);
    let overIndex = over && !isContainer(over.id) ? items.findIndex((n) => n.id === over.id) : -1;
    if (overIndex < 0) overIndex = activeIndex;

    const projection = getProjection(items, id, items[overIndex].id, offsetX) ?? { depth: 0, parentId: null };
    const moved = arrayMove(items, activeIndex, overIndex);
    let { depth, parentId } = projection;
    let { before, after } = neighborsAround(moved, overIndex, depth, parentId);

    // Moving to another list without a header for the task's category: keep the category.
    const crossed = listId !== start.listId;
    if (
      crossed &&
      depth === 0 &&
      start.parentId &&
      !items.some((n) => n.kind === "category" && n.entityId === start.parentId)
    ) {
      depth = 1;
      parentId = start.parentId;
      before = null;
      after = null;
    }

    const unchanged = !crossed && activeIndex === overIndex && depth === start.depth && parentId === start.parentId;
    if (unchanged) return;

    onDrop({
      node: start,
      fromList: start.listId,
      toList: listId,
      parentId: start.kind === "task" ? parentId : null,
      before,
      after,
    });
  };

  const projection =
    activeId && overId && !isContainer(overId)
      ? getProjection(lists[findList(lists, activeId) ?? "day"] ?? [], activeId, overId, offsetX)
      : null;
  const activeNode = activeId
    ? (Object.values(lists)
        .flat()
        .find((n) => n?.id === activeId) ?? origin)
    : null;

  return (
    <TreeDndContext.Provider value={{ lists, activeId, projection }}>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={handleDragStart}
        onDragMove={handleDragMove}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={reset}
        accessibility={{
          screenReaderInstructions: {
            draggable:
              "Appuie sur espace pour saisir l'élément, les flèches pour le déplacer, espace pour le déposer, Échap pour annuler.",
          },
        }}
      >
        {children}
        {typeof document !== "undefined" &&
          createPortal(
            <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" }}>
              {activeNode ? renderOverlay(activeNode) : null}
            </DragOverlay>,
            document.body,
          )}
      </DndContext>
    </TreeDndContext.Provider>
  );
}

export interface SortableRenderProps {
  node: FlatNode;
  depth: 0 | 1;
  isDragging: boolean;
  setNodeRef: (el: HTMLElement | null) => void;
  style: React.CSSProperties;
  handleProps: Record<string, unknown>;
}

function SortableNode({
  node,
  depth,
  render,
}: {
  node: FlatNode;
  depth: 0 | 1;
  render: (p: SortableRenderProps) => React.ReactNode;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: node.id,
    data: { listId: node.listId },
  });
  return render({
    node,
    depth,
    isDragging,
    setNodeRef,
    style: { transform: CSS.Translate.toString(transform), transition },
    handleProps: { ...attributes, ...listeners },
  });
}

/** A sortable, two-level list (categories → tasks) that is also a drop zone. */
export function SortableTreeList({
  listId,
  render,
  empty,
  className,
}: {
  listId: ListId;
  render: (p: SortableRenderProps) => React.ReactNode;
  empty?: React.ReactNode;
  className?: string;
}) {
  const { lists, activeId, projection } = useTreeDnd();
  const items = lists[listId] ?? EMPTY;
  const { setNodeRef, isOver } = useDroppable({ id: containerId(listId), data: { listId } });
  const ids = React.useMemo(() => items.map((n) => n.id), [items]);

  return (
    <div ref={setNodeRef} className={className} data-over={isOver || undefined}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {items.map((node) => (
          <SortableNode
            key={node.id}
            node={node}
            depth={node.id === activeId && projection ? projection.depth : node.depth}
            render={render}
          />
        ))}
      </SortableContext>
      {items.length === 0 ? empty : null}
    </div>
  );
}
