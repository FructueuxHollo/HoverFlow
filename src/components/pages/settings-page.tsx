"use client";

import { Cloud, HardDrive, LogOut, Monitor, Moon, Plus, Sun, Trash2, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { DAY_START_HOURS, dayStartLabel } from "@/lib/dates";
import { OBSERVATION_DAYS } from "@/lib/load";
import { useMounted } from "@/lib/use-mounted";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAppStore } from "@/store/app-store";
import { useDisplayStore } from "@/store/display-store";
import { useFirstName } from "@/store/use-greeting";
import { ColorPicker } from "../tasks/category-row";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger, Switch } from "../ui/menu";
import { Segmented } from "../ui/segmented";

export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const mode = useAppStore((s) => s.mode);
  const account = useAppStore((s) => s.account);
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const showTaskDetails = useDisplayStore((s) => s.showTaskDetails);
  const setShowTaskDetails = useDisplayStore((s) => s.setShowTaskDetails);

  return (
    <main className="scroll-thin flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-4 pt-6 pb-28 sm:px-8 lg:pt-10">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">Paramètres</h1>

        <Section title="Compte">
          {mode === "cloud" ? (
            <Row
              icon={<Cloud className="size-4" />}
              title={account?.email ?? "Compte"}
              description="Tes tâches sont synchronisées entre tous tes appareils."
            >
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await getSupabaseBrowserClient().auth.signOut();
                  window.location.replace("/login");
                }}
              >
                <LogOut /> Se déconnecter
              </Button>
            </Row>
          ) : (
            <Row
              icon={<HardDrive className="size-4" />}
              title="Mode local"
              description="Les données restent dans ce navigateur. Configure Supabase (voir README) pour créer un compte et synchroniser PC et mobile."
            />
          )}
          <FirstNameRow />
        </Section>

        <Section title="Rythme">
          <Row
            title="Début de journée"
            description={
              settings.dayStartHour === 0
                ? "Ta journée va de minuit à minuit."
                : settings.dayStartHour >= 18
                  ? `Lève-tôt : dès ${settings.dayStartHour}h, ta to-do passe au lendemain et les tâches non faites y sont reportées.`
                  : `Couche-tard : jusqu'à ${settings.dayStartHour - 1}h59, tu restes sur la veille ; le report et le récap attendent ${settings.dayStartHour}h.`
            }
          >
            <select
              value={settings.dayStartHour}
              onChange={(e) => updateSettings({ dayStartHour: Number(e.target.value) })}
              aria-label="Début de journée"
              className="h-9 shrink-0 cursor-pointer rounded-lg border border-border bg-surface px-2.5 text-sm font-medium outline-none hover:border-border-strong focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              {DAY_START_HOURS.map((hour) => (
                <option key={hour} value={hour}>
                  {dayStartLabel(hour)}
                </option>
              ))}
            </select>
          </Row>
        </Section>

        <Section title="Intelligence">
          <Row
            title="Suggestions de charge"
            description={`Après ${OBSERVATION_DAYS} jours d'observation, HoverFlow compare ta to-do à ce que tu accomplis habituellement et propose d'ajouter des tâches du chantier ou d'en reporter.`}
          >
            <Switch
              checked={settings.suggestionsEnabled}
              onCheckedChange={(suggestionsEnabled) => updateSettings({ suggestionsEnabled })}
              aria-label="Suggestions de charge"
            />
          </Row>
          <Row
            title="Récap du matin"
            description="À la première ouverture de la journée, affiche le bilan de la veille."
          >
            <Switch
              checked={settings.dailyRecapEnabled}
              onCheckedChange={(dailyRecapEnabled) => updateSettings({ dailyRecapEnabled })}
              aria-label="Récap du matin"
            />
          </Row>
        </Section>

        <Section title="Affichage">
          <Row
            title="Détails sous les tâches"
            description="Affiche la fréquence de répétition et l'indicateur de note sous chaque tâche. Réglage propre à cet appareil."
          >
            <Switch
              checked={showTaskDetails}
              onCheckedChange={setShowTaskDetails}
              aria-label="Détails sous les tâches"
            />
          </Row>
          <Row
            title="Panneaux latéraux"
            description="Replie le menu avec [ et masque le chantier avec ], ou via les boutons en haut de chaque panneau."
          />
          <div className="p-4">
            <Segmented
              value={mounted ? (theme ?? "system") : "system"}
              onChange={setTheme}
              ariaLabel="Thème"
              options={[
                {
                  value: "light",
                  label: (
                    <>
                      <Sun /> Clair
                    </>
                  ),
                },
                {
                  value: "dark",
                  label: (
                    <>
                      <Moon /> Sombre
                    </>
                  ),
                },
                {
                  value: "system",
                  label: (
                    <>
                      <Monitor /> Système
                    </>
                  ),
                },
              ]}
            />
          </div>
        </Section>

        <CategoriesSection />
      </div>
    </main>
  );
}

function FirstNameRow() {
  const firstName = useFirstName();
  const setFirstName = useAppStore((s) => s.setFirstName);
  const [value, setValue] = React.useState(firstName ?? "");
  const changed = value.trim() !== (firstName ?? "");

  return (
    <form
      className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (changed) void setFirstName(value);
      }}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
        <UserRound className="size-4" />
      </span>
      <label htmlFor="first-name" className="min-w-0 flex-1">
        <span className="block text-sm font-medium">Prénom</span>
        <span className="mt-0.5 block text-[13px] text-muted">Pour te saluer selon le moment de la journée.</span>
      </label>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <Input
          id="first-name"
          value={value}
          maxLength={60}
          autoComplete="given-name"
          onChange={(e) => setValue(e.target.value)}
          placeholder="Ton prénom"
          className="sm:w-44"
        />
        <Button type="submit" variant="secondary" disabled={!changed}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="px-1 text-xs font-semibold tracking-wide text-subtle uppercase">{title}</h2>
      <div className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface shadow-soft">
        {children}
      </div>
    </section>
  );
}

function Row({
  icon,
  title,
  description,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    // Wraps the control under the text on narrow screens instead of squeezing the description.
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      {icon ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">{icon}</span>
      ) : null}
      <div className="min-w-[min(100%,15rem)] flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        {description ? <p className="mt-0.5 text-[13px] text-muted">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

function CategoriesSection() {
  const categories = useAppStore((s) => s.categories);
  const tasks = useAppStore((s) => s.tasks);
  const { createCategory, updateCategory, deleteCategory } = useAppStore.getState();
  const [name, setName] = React.useState("");
  const sorted = Object.values(categories).sort((a, b) => a.position - b.position);
  const counts = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const t of Object.values(tasks))
      if (t.categoryId && !t.completedOn) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + 1);
    return map;
  }, [tasks]);

  return (
    <Section title="Catégories">
      {sorted.map((c) => (
        <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
          <Popover>
            <PopoverTrigger
              className="size-6 shrink-0 cursor-pointer rounded-full ring-2 ring-surface ring-offset-1 ring-offset-border"
              style={{ backgroundColor: c.color }}
              aria-label={`Changer la couleur de ${c.name}`}
            />
            <PopoverContent className="w-56">
              <ColorPicker category={c} />
            </PopoverContent>
          </Popover>
          <input
            defaultValue={c.name}
            maxLength={80}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v && v !== c.name) updateCategory(c.id, { name: v });
              else e.target.value = c.name;
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="h-8 min-w-0 flex-1 rounded-md bg-transparent px-1.5 text-sm font-medium outline-none hover:bg-surface-2 focus:bg-surface-2"
            aria-label={`Nom de la catégorie ${c.name}`}
          />
          <span className="text-xs text-subtle tabular-nums">{counts.get(c.id) ?? 0} tâche(s)</span>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Supprimer ${c.name}`}
            onClick={() => deleteCategory(c.id)}
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <form
        className="flex items-center gap-2 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) createCategory(name);
          setName("");
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nouvelle catégorie" maxLength={80} />
        <Button type="submit" variant="secondary" disabled={!name.trim()}>
          <Plus /> Ajouter
        </Button>
      </form>
      <p className="px-4 pb-3 text-xs text-muted">
        Supprimer une catégorie ne supprime pas ses tâches : elles deviennent indépendantes. Une couleur est attribuée
        automatiquement à chaque nouvelle catégorie.
      </p>
    </Section>
  );
}
