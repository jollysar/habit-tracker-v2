import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { Archive, ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import { validateHabitConfiguration } from "../../application/habits/validateHabitConfiguration";
import type {
  HabitCategory,
  HabitReminder,
  HabitSchedule,
  HabitType,
  PlantType,
  ScheduleType,
  TimeOfDay,
  TodayHabit,
  Weekday,
} from "../../domain/habits/models";
import { cn } from "../../lib/cn";
import { useDialogFocus } from "../hooks/useDialogFocus";
import { AnimatedPlant, plantChoices } from "./AnimatedPlant";
import { Button } from "./ui/Button";

export interface HabitDraft {
  readonly name: string;
  readonly description?: string;
  readonly type: HabitType;
  readonly timeOfDay: TimeOfDay;
  readonly targetValue?: number;
  readonly targetUnit?: string;
  readonly categoryId?: string;
  readonly icon?: string;
  readonly colour?: string;
  readonly plantType: PlantType;
  readonly startDate: string;
  readonly schedule: HabitSchedule;
  readonly reminder: Omit<HabitReminder, "habitId"> | null;
}

interface HabitDialogProps {
  readonly open: boolean;
  readonly habit?: TodayHabit;
  readonly categories: readonly HabitCategory[];
  readonly defaultStartDate: string;
  readonly defaultCadence?: "daily" | "weekly";
  readonly reminder?: HabitReminder;
  readonly onClose: () => void;
  readonly onSave: (habit: HabitDraft) => void;
  readonly onArchive?: () => void;
}

const weekdays: ReadonlyArray<{ id: Weekday; label: string }> = [
  { id: "mon", label: "M" },
  { id: "tue", label: "T" },
  { id: "wed", label: "W" },
  { id: "thu", label: "T" },
  { id: "fri", label: "F" },
  { id: "sat", label: "S" },
  { id: "sun", label: "S" },
];

const colours = ["#73bd8c", "#62a5d8", "#9c7bd8", "#d99a63", "#d86f7f", "#7c8b9b"];
const icons = ["check", "heart", "book", "activity", "droplet", "sparkles"];

const inputClass =
  "mt-1.5 h-11 w-full rounded-full bg-surface-muted px-4 text-base text-ink-950 outline-none transition focus:bg-surface-raised focus:ring-2 focus:ring-leaf-500 sm:h-10 sm:text-sm";

const scheduleOptions = [
  ["daily", "Every day", "A daily check-in"],
  ["specific_days", "Specific days", "Choose weekdays"],
  ["weekly_frequency", "Times per week", "Flexible days"],
  ["weekly_target", "Weekly target", "Quantity or duration"],
] as const;

export function HabitDialog({
  open,
  habit,
  categories,
  defaultStartDate,
  defaultCadence = "daily",
  reminder,
  onClose,
  onSave,
  onArchive,
}: HabitDialogProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const advancedSectionRef = useRef<HTMLElement>(null);
  const dialogRef = useDialogFocus<HTMLElement>(open, onClose);
  const [creationCadence, setCreationCadence] = useState<"daily" | "weekly">(defaultCadence);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<HabitType>("binary");
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("anytime");
  const [targetValue, setTargetValue] = useState("1");
  const [targetUnit, setTargetUnit] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [scheduleType, setScheduleType] = useState<ScheduleType>("daily");
  const [daysOfWeek, setDaysOfWeek] = useState<readonly Weekday[]>([
    "mon",
    "wed",
    "fri",
  ]);
  const [weeklyAmount, setWeeklyAmount] = useState("3");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [icon, setIcon] = useState("check");
  const [colour, setColour] = useState(colours[0]);
  const [plantType, setPlantType] = useState<PlantType>("oak");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("09:00");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const cadence = habit
      ? habit.schedule?.type === "weekly_frequency" || habit.schedule?.type === "weekly_target"
        ? "weekly"
        : "daily"
      : defaultCadence;
    setCreationCadence(cadence);
    setName(habit?.name ?? "");
    setDescription(habit?.description ?? "");
    setType(habit?.type ?? "binary");
    setTimeOfDay(habit?.timeOfDay ?? "anytime");
    setTargetValue(String(habit?.targetValue ?? 1));
    setTargetUnit(habit?.targetUnit ?? "");
    setCategoryId(habit?.categoryId ?? "");
    setScheduleType(habit?.schedule?.type ?? (cadence === "weekly" ? "weekly_frequency" : "daily"));
    setDaysOfWeek(habit?.schedule?.daysOfWeek ?? ["mon", "wed", "fri"]);
    setWeeklyAmount(
      String(
        habit?.schedule?.type === "weekly_target"
          ? habit.schedule.targetValue ?? 1
          : habit?.schedule?.targetCount ?? 3,
      ),
    );
    setStartDate(habit?.startDate ?? defaultStartDate);
    setIcon(habit?.icon ?? "check");
    setColour(habit?.colour ?? colours[0]);
    setPlantType(habit?.plantType ?? "oak");
    setAdvancedOpen(Boolean(habit?.description || habit?.icon || habit?.colour));
    setReminderEnabled(reminder?.enabled ?? false);
    setReminderTime(reminder?.time ?? "09:00");
    setError("");
  }, [defaultCadence, defaultStartDate, habit, open, reminder]);

  useEffect(() => {
    if (!open) return;
    if (!window.matchMedia("(min-width: 640px)").matches) return;
    const focusFrame = window.requestAnimationFrame(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(focusFrame);
  }, [habit, open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const scrollTop = window.scrollY;
    const previousRootOverflow = root.style.overflow;
    const previousRootOverscroll = root.style.overscrollBehavior;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    const previousPosition = document.body.style.position;
    const previousTop = document.body.style.top;
    const previousLeft = document.body.style.left;
    const previousRight = document.body.style.right;
    const previousWidth = document.body.style.width;
    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.style.position = "fixed";
    document.body.style.top = `${-scrollTop}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    return () => {
      root.style.overflow = previousRootOverflow;
      root.style.overscrollBehavior = previousRootOverscroll;
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
      document.body.style.position = previousPosition;
      document.body.style.top = previousTop;
      document.body.style.left = previousLeft;
      document.body.style.right = previousRight;
      document.body.style.width = previousWidth;
      if (scrollTop > 0) {
        window.scrollTo({ top: scrollTop, left: 0, behavior: "auto" });
      }
    };
  }, [open]);

  if (!open) return null;

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const toggleWeekday = (weekday: Weekday) => {
    setDaysOfWeek((current) =>
      current.includes(weekday)
        ? current.filter((day) => day !== weekday)
        : weekdays.map(({ id }) => id).filter(
            (day) => current.includes(day) || day === weekday,
          ),
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanName = name.trim();
    const numericTarget = Number(targetValue);
    const numericWeeklyAmount = Number(weeklyAmount);
    const validationError = validateHabitConfiguration({
      name,
      description,
      type,
      targetValue: numericTarget,
      targetUnit,
      scheduleType,
      daysOfWeek,
      weeklyAmount: numericWeeklyAmount,
      startDate,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    const cleanUnit = type === "binary" ? undefined : targetUnit.trim();
    onSave({
      name: cleanName,
      description: description.trim() || undefined,
      type,
      timeOfDay,
      targetValue: type === "binary" ? undefined : numericTarget,
      targetUnit: cleanUnit,
      categoryId: categoryId || undefined,
      icon,
      colour,
      plantType,
      startDate,
      schedule: {
        type: scheduleType,
        daysOfWeek: scheduleType === "specific_days" ? daysOfWeek : undefined,
        targetCount:
          scheduleType === "weekly_frequency" ? numericWeeklyAmount : undefined,
        targetValue:
          scheduleType === "weekly_target" ? numericWeeklyAmount : undefined,
        targetUnit: scheduleType === "weekly_target" ? cleanUnit : undefined,
        effectiveFrom: startDate,
      },
      reminder: reminderEnabled ? { enabled: true, time: reminderTime } : null,
    });
  };

  const visibleScheduleOptions = habit
    ? scheduleOptions
    : scheduleOptions.filter(([id]) => creationCadence === "daily"
      ? id === "daily" || id === "specific_days"
      : id === "weekly_frequency");
  return (
    <div
      className={cn(
        "mobile-dialog-layer fixed inset-0 z-[90] flex h-[100dvh] w-screen max-w-full items-end justify-center overflow-hidden overscroll-none bg-ink-950/45 backdrop-blur-[2px] sm:grid sm:place-items-center sm:p-4",
        "mobile-app-screen",
      )}
      role="presentation"
      onMouseDown={handleBackdrop}
    >
      <section
        ref={dialogRef}
        className="habit-editor-screen fluid-scroll max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] w-full max-w-2xl overflow-hidden overscroll-none rounded-t-[2rem] bg-surface px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 shadow-2xl sm:max-h-[calc(100vh-2rem)] sm:overflow-y-auto sm:overscroll-contain sm:rounded-3xl sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-dialog-title"
        aria-describedby={error ? "habit-dialog-error" : undefined}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="habit-dialog-title" className="text-xl font-bold tracking-[-0.03em]">
              {habit
                ? "Edit habit"
                : "Add habit"}
            </h2>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close habit dialog">
            <X size={18} aria-hidden="true" />
          </Button>
        </div>

        <form className="habit-editor-form fluid-scroll mt-5 flex min-h-0 w-full min-w-0 flex-1 touch-pan-y flex-col gap-5 overflow-x-hidden overflow-y-auto overscroll-contain sm:overflow-visible" onSubmit={handleSubmit}>
          {!habit && (
            <fieldset>
              <legend className="sr-only">Habit cadence</legend>
              <div className="section-switcher grid grid-cols-2 rounded-full p-1" role="tablist" aria-label="Habit cadence">
                {(["daily", "weekly"] as const).map((cadence) => (
                  <button
                    key={cadence}
                    className={cn(
                      "rounded-full px-4 py-2.5 text-sm font-semibold capitalize transition",
                      creationCadence === cadence
                        ? "text-ink-950"
                        : "text-ink-600 hover:bg-surface/60 hover:text-ink-950",
                    )}
                    type="button"
                    role="tab"
                    aria-selected={creationCadence === cadence}
                    onClick={() => {
                      setCreationCadence(cadence);
                      if (cadence === "daily") {
                        setScheduleType("daily");
                      } else {
                        setScheduleType("weekly_frequency");
                        setWeeklyAmount((current) => current || "1");
                      }
                    }}
                  >
                    {cadence}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <label className="block">
            <span className="sr-only">Habit name</span>
            <input
              ref={nameInputRef}
              required
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? "habit-dialog-error" : undefined}
              className={inputClass}
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.currentTarget.value)}
              placeholder="Name your habit"
            />
          </label>

          <fieldset>
            <legend className="sr-only">Choose your streak tree</legend>
            <div id="habit-tree-options" className="grid grid-cols-3 gap-1.5 rounded-[1.75rem] bg-surface-muted p-1.5">
              {plantChoices.map((plant) => (
                <button
                  key={plant.id}
                  className={cn(
                    "flex min-w-0 flex-col items-center justify-center gap-1 rounded-[1.35rem] px-2 py-2.5 text-center transition",
                    plantType === plant.id
                      ? "bg-leaf-100 text-ink-950 shadow-sm"
                      : "text-ink-600 hover:bg-leaf-50 hover:text-ink-950",
                  )}
                  type="button"
                  onClick={() => setPlantType(plant.id)}
                  aria-pressed={plantType === plant.id}
                  aria-label={`Choose ${plant.label}`}
                >
                  <AnimatedPlant plantType={plant.id} stage={4} size={44} className="shrink-0" />
                  <span className="max-w-full truncate text-xs font-semibold">{plant.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          {habit && (
            <label className="block text-xs font-semibold text-ink-600">
              Type
              <select className={inputClass} value={type} onChange={(event) => setType(event.currentTarget.value as HabitType)}>
                <option value="binary">Simple check-off</option>
                <option value="quantity">Quantity</option>
                <option value="duration">Duration</option>
              </select>
            </label>
          )}

          <div className="grid min-h-14 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[1.5rem] bg-surface-muted py-2.5 pl-4 pr-3">
            <label className="min-w-0 text-left text-sm font-semibold" htmlFor="habit-reminder-enabled">
              Reminder
            </label>
            <input
              className={cn(
                "h-10 w-[7.2rem] rounded-full bg-surface-raised px-3 text-center text-sm font-semibold text-ink-950 outline-none transition duration-200 focus:ring-2 focus:ring-leaf-500",
                !reminderEnabled && "pointer-events-none select-none opacity-45 blur-[3px]",
              )}
              type="time"
              value={reminderTime}
              disabled={!reminderEnabled}
              aria-label="Reminder time"
              onChange={(event) => setReminderTime(event.currentTarget.value)}
            />
            <label className="relative inline-flex h-7 w-12 shrink-0 items-center" htmlFor="habit-reminder-enabled">
              <input
                id="habit-reminder-enabled"
                className="peer sr-only"
                type="checkbox"
                checked={reminderEnabled}
                aria-label="Enable reminder"
                onChange={(event) => setReminderEnabled(event.currentTarget.checked)}
              />
              <span className="absolute inset-0 rounded-full bg-line transition-colors peer-checked:bg-leaf-500 peer-focus-visible:ring-2 peer-focus-visible:ring-leaf-500 peer-focus-visible:ring-offset-2" aria-hidden="true" />
              <span className="relative ml-1 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5" aria-hidden="true" />
              <span className="sr-only">Enable reminder</span>
            </label>
          </div>

          {type !== "binary" && (
            <div className="soft-panel grid grid-cols-2 gap-4 rounded-3xl p-4">
              <label className="block text-xs font-semibold text-ink-600">
                Habit target
                <input
                  className={inputClass}
                  type="number"
                  min="0.01"
                  step="any"
                  value={targetValue}
                  onChange={(event) => setTargetValue(event.currentTarget.value)}
                />
              </label>
              <label className="block text-xs font-semibold text-ink-600">
                Unit
                <input
                  className={inputClass}
                  value={targetUnit}
                  onChange={(event) => setTargetUnit(event.currentTarget.value)}
                  placeholder={type === "duration" ? "minutes" : "pages"}
                />
              </label>
            </div>
          )}

          <fieldset>
            <legend className="text-xs font-semibold text-ink-600">Schedule</legend>
            <div key={creationCadence} className="cadence-options-reveal mt-2 grid gap-2 sm:grid-cols-2">
              {visibleScheduleOptions.map(([id, label, help]) => (
                <button
                  key={id}
                  className={cn(
                    "rounded-2xl p-3 text-left transition",
                    scheduleType === id
                      ? "bg-leaf-100 ring-2 ring-leaf-500"
                      : "bg-surface-muted hover:bg-leaf-50",
                  )}
                  type="button"
                  onClick={() => setScheduleType(id)}
                  aria-pressed={scheduleType === id}
                >
                  <span className="block text-sm font-semibold">{label}</span>
                  {habit && <span className="mt-0.5 block text-xs text-ink-400">{help}</span>}
                </button>
              ))}
            </div>
          </fieldset>

          {scheduleType === "specific_days" && (
            <fieldset>
              <legend className="text-xs font-semibold text-ink-600">Days of the week</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {weekdays.map((weekday) => (
                  <button
                    key={weekday.id}
                    className={cn(
                      "grid size-9 place-items-center rounded-full text-xs font-bold transition",
                      daysOfWeek.includes(weekday.id)
                        ? "bg-ink-950 text-surface"
                        : "bg-surface-muted text-ink-600 hover:bg-leaf-50",
                    )}
                    type="button"
                    onClick={() => toggleWeekday(weekday.id)}
                    aria-pressed={daysOfWeek.includes(weekday.id)}
                    aria-label={weekday.id}
                  >
                    {weekday.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {(scheduleType === "weekly_frequency" || scheduleType === "weekly_target") && (
            <label className="flex max-w-sm items-center justify-between gap-8 text-xs font-semibold text-ink-600">
              <span>{scheduleType === "weekly_frequency" ? "Times per week" : `Weekly ${targetUnit.trim() || "target"}`}</span>
              <input
                className="h-11 w-28 rounded-full bg-surface-muted px-3 text-center text-base text-ink-950 outline-none transition focus:bg-surface-raised focus:ring-2 focus:ring-leaf-500 sm:h-10 sm:text-sm"
                type="number"
                min="1"
                max={scheduleType === "weekly_frequency" ? 7 : undefined}
                step="any"
                value={weeklyAmount}
                onChange={(event) => setWeeklyAmount(event.currentTarget.value)}
              />
            </label>
          )}

          <section ref={advancedSectionRef} className="soft-panel shrink-0 overflow-hidden rounded-[1.75rem]">
            <button
              className="flex min-h-14 w-full items-center justify-between px-4 py-3 text-sm font-semibold text-ink-600"
              type="button"
              onClick={() => {
                setAdvancedOpen((current) => {
                  const next = !current;
                  if (next) {
                    window.requestAnimationFrame(() => {
                      const advancedSection = advancedSectionRef.current;
                      if (typeof advancedSection?.scrollIntoView === "function") {
                        advancedSection.scrollIntoView({ block: "nearest", behavior: "smooth" });
                      }
                    });
                  }
                  return next;
                });
              }}
              aria-expanded={advancedOpen}
              aria-controls="habit-advanced-details"
            >
              <span className="flex items-center gap-2.5"><SlidersHorizontal size={17} aria-hidden="true" />Advanced details</span>
              {advancedOpen ? <ChevronUp size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}
            </button>

            {advancedOpen && (
            <div id="habit-advanced-details" className="cadence-options-reveal space-y-4 border-t border-line px-4 pb-4 pt-4">
              <label className="block text-xs font-semibold text-ink-600">
                Category <span className="font-normal text-ink-400">(optional)</span>
                <select className={inputClass} value={categoryId} onChange={(event) => setCategoryId(event.currentTarget.value)}>
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-ink-600">
                Description <span className="font-normal text-ink-400">(optional)</span>
                <textarea
                  className="mt-1.5 min-h-20 w-full resize-y rounded-3xl bg-surface-raised px-4 py-3 text-base text-ink-950 outline-none transition focus:ring-2 focus:ring-leaf-500 sm:text-sm"
                  value={description}
                  maxLength={240}
                  onChange={(event) => setDescription(event.currentTarget.value)}
                  placeholder="Why this habit matters"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-ink-600">
                  Icon
                  <select className={inputClass} value={icon} onChange={(event) => setIcon(event.currentTarget.value)}>
                    {icons.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-semibold text-ink-600">
                  Start date
                  <input
                    className={inputClass}
                    type="date"
                    value={startDate}
                    disabled={Boolean(habit)}
                    onChange={(event) => setStartDate(event.currentTarget.value)}
                  />
                  {habit && (
                    <span className="mt-1.5 block font-normal leading-4 text-ink-400">
                      Locked after creation to protect historical records.
                    </span>
                  )}
                </label>
              </div>
              <fieldset>
                <legend className="text-xs font-semibold text-ink-600">Colour</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {colours.map((option) => (
                    <button
                      key={option}
                      className={cn(
                        "size-8 rounded-full border-2 border-surface shadow-sm ring-offset-2",
                        colour === option && "ring-2 ring-ink-600",
                      )}
                      style={{ backgroundColor: option }}
                      type="button"
                      onClick={() => setColour(option)}
                      aria-label={`Use colour ${option}`}
                      aria-pressed={colour === option}
                    />
                  ))}
                </div>
              </fieldset>
            </div>
            )}
          </section>

          {error && <p id="habit-dialog-error" className="text-sm font-medium text-red-600" role="alert">{error}</p>}

          <div className={cn(
            "habit-dialog-actions sticky bottom-0 z-20 -mx-1 mt-auto grid gap-3 bg-surface/95 pb-1 pt-4 backdrop-blur-xl",
            habit && onArchive ? "grid-cols-2" : "grid-cols-1",
          )}>
            {habit && onArchive && (
              <Button
                className="h-12 min-w-0 border border-red-200 bg-red-50 px-3 text-red-700 shadow-none hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-950/55"
                variant="secondary"
                onClick={onArchive}
                data-haptic="warning"
              >
                <Archive size={16} aria-hidden="true" />
                Archive habit
              </Button>
            )}
            <Button className="h-12 min-w-0 px-3" type="submit">
              {habit ? "Save changes" : "Create habit"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
