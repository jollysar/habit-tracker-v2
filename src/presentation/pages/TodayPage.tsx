import { useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { TodayDashboard } from "../../application/today/buildTodayDashboard";
import type { TodayHabit, Weekday, WeeklyGoal } from "../../domain/habits/models";
import { cn } from "../../lib/cn";
import { AnimatedPlant } from "../components/AnimatedPlant";
import { HabitEmptyState } from "../components/HabitEmptyState";
import { HabitRow } from "../components/HabitRow";
import { HomeDatePicker } from "../components/HomeDatePicker";
import { ProgressRing } from "../components/ProgressRing";
import { WeeklyHabitRow } from "../components/WeeklyHabitRow";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { handleRovingTabKey } from "../hooks/rovingTabs";
import { useHorizontalDateSwipe } from "../hooks/useHorizontalDateSwipe";
import { moveHabitId } from "../hooks/reorderHabitIds";
import { addDaysToLocalDateKey } from "../../application/dates/localDate";
import { startOfLocalWeek } from "../../application/scheduling/habitScheduling";

type HomeView = "daily" | "weekly";
const homeViews: readonly HomeView[] = ["daily", "weekly"];

interface TodayPageProps {
  readonly dashboard: TodayDashboard;
  readonly weekDateLabel: string;
  readonly weeklyHabits: readonly TodayHabit[];
  readonly weeklyGoals: readonly WeeklyGoal[];
  readonly weeklyCompletionPercentage: number;
  readonly completedWeeklyGoals: number;
  readonly selectedDate: string;
  readonly localDate: string;
  readonly weekStartsOn: Extract<Weekday, "mon" | "sun">;
  readonly onSelectDate: (date: string) => void;
  readonly onReturnToToday: () => void;
  readonly onAddHabit: () => void;
  readonly onEditHabit: (habitId: string) => void;
  readonly onToggleHabit: (habitId: string) => void;
  readonly onSkipHabit: (habitId: string) => void;
  readonly onResetHabit: (habitId: string) => void;
  readonly onDeleteHabit: (habitId: string) => void;
  readonly onLogProgress: (habitId: string) => void;
  readonly onSaveWeeklyValue: (habitId: string, value: number) => void;
  readonly onReorderHabits: (orderedHabitIds: readonly string[]) => void;
}

export function TodayPage({
  dashboard,
  weekDateLabel,
  weeklyHabits,
  weeklyGoals,
  weeklyCompletionPercentage,
  completedWeeklyGoals,
  selectedDate,
  localDate,
  weekStartsOn,
  onSelectDate,
  onReturnToToday,
  onAddHabit,
  onEditHabit,
  onToggleHabit,
  onSkipHabit,
  onResetHabit,
  onDeleteHabit,
  onLogProgress,
  onSaveWeeklyValue,
  onReorderHabits,
}: TodayPageProps) {
  const [activeView, setActiveView] = useState<HomeView>("daily");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const dateTransitionInProgress = useRef(false);
  const [dailyOrder, setDailyOrder] = useState<readonly string[]>([]);
  const [weeklyOrder, setWeeklyOrder] = useState<readonly string[]>([]);
  const draggingHabitId = useRef<string | undefined>(undefined);
  const draggingLane = useRef<HomeView | undefined>(undefined);
  const dailyOrderRef = useRef<readonly string[]>([]);
  const weeklyOrderRef = useRef<readonly string[]>([]);

  const isDailyView = activeView === "daily";
  const isToday = selectedDate === localDate;
  const isCurrentWeek = startOfLocalWeek(selectedDate, weekStartsOn)
    === startOfLocalWeek(localDate, weekStartsOn);
  const isCurrentPeriod = isDailyView ? isToday : isCurrentWeek;
  const allHabits = useMemo(
    () => dashboard.sections.flatMap((section) => section.habits),
    [dashboard.sections],
  );
  const remainingWeeklyGoals = Math.max(0, weeklyGoals.length - completedWeeklyGoals);

  useEffect(() => {
    if (draggingLane.current === "daily") return;
    setDailyOrder((current) => {
      const ids = allHabits.map((habit) => habit.id);
      const retained = current.filter((id) => ids.includes(id));
      const added = ids.filter((id) => !retained.includes(id));
      const next = [...retained, ...added];
      if (next.length === current.length && next.every((id, index) => id === current[index])) {
        dailyOrderRef.current = current;
        return current;
      }
      dailyOrderRef.current = next;
      return next;
    });
  }, [allHabits]);

  useEffect(() => {
    if (draggingLane.current === "weekly") return;
    setWeeklyOrder((current) => {
      const ids = weeklyHabits.map((habit) => habit.id);
      const retained = current.filter((id) => ids.includes(id));
      const added = ids.filter((id) => !retained.includes(id));
      const next = [...retained, ...added];
      if (next.length === current.length && next.every((id, index) => id === current[index])) {
        weeklyOrderRef.current = current;
        return current;
      }
      weeklyOrderRef.current = next;
      return next;
    });
  }, [weeklyHabits]);

  const orderedDailyHabits = useMemo(() => {
    const positions = new Map(dailyOrder.map((id, index) => [id, index]));
    return [...allHabits].sort((a, b) => (positions.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (positions.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  }, [allHabits, dailyOrder]);
  const orderedWeeklyHabits = useMemo(() => {
    const positions = new Map(weeklyOrder.map((id, index) => [id, index]));
    return [...weeklyHabits].sort((a, b) => (positions.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (positions.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  }, [weeklyHabits, weeklyOrder]);

  const startReordering = (habitId: string, lane: HomeView) => {
    draggingHabitId.current = habitId;
    draggingLane.current = lane;
  };

  const moveReorderingHabit = (point: { readonly x: number; readonly y: number }) => {
    const movingId = draggingHabitId.current;
    const lane = draggingLane.current;
    if (!movingId || !lane) return;
    const target = document.elementFromPoint(point.x, point.y)?.closest<HTMLElement>("[data-habit-id]");
    const targetId = target?.dataset.habitId;
    if (!targetId) return;
    if (lane === "daily") {
      setDailyOrder((current) => {
        const next = moveHabitId(current, movingId, targetId);
        dailyOrderRef.current = next;
        return next;
      });
    } else {
      setWeeklyOrder((current) => {
        const next = moveHabitId(current, movingId, targetId);
        weeklyOrderRef.current = next;
        return next;
      });
    }
  };

  const finishReordering = () => {
    const lane = draggingLane.current;
    draggingHabitId.current = undefined;
    draggingLane.current = undefined;
    if (lane === "daily") onReorderHabits(dailyOrderRef.current);
    if (lane === "weekly") onReorderHabits(weeklyOrderRef.current);
  };

  const changeDateWithTransition = async (direction: "previous" | "next") => {
    if (dateTransitionInProgress.current) return;
    const interval = isDailyView ? 1 : 7;
    const offset = direction === "previous" ? -interval : interval;
    let candidate = addDaysToLocalDateKey(selectedDate, offset);
    if (direction === "next" && candidate > localDate) {
      if (selectedDate >= localDate) {
        pageRef.current?.style.removeProperty("transform");
        pageRef.current?.style.removeProperty("opacity");
        pageRef.current?.style.removeProperty("will-change");
        return;
      }
      candidate = localDate;
    }

    setDatePickerOpen(false);
    const page = pageRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!page || reducedMotion || typeof page.animate !== "function") {
      if (page) {
        page.style.transform = "";
        page.style.opacity = "";
        page.style.willChange = "";
      }
      onSelectDate(candidate);
      return;
    }

    dateTransitionInProgress.current = true;
    const exitDistance = Math.min(144, Math.max(118, window.innerWidth * 0.3));
    const entryDistance = Math.min(72, Math.max(52, window.innerWidth * 0.15));
    const outgoingX = direction === "previous" ? exitDistance : -exitDistance;
    const incomingX = direction === "previous" ? -entryDistance : entryDistance;
    const startingTransform = page.style.transform || "translate3d(0, 0, 0)";
    const startingOpacity = page.style.opacity ? Number(page.style.opacity) : 1;
    page.style.transform = "";
    page.style.opacity = "";
    page.style.willChange = "transform, opacity";
    let dateChanged = false;

    try {
      await page.animate(
        [
          { transform: startingTransform, opacity: startingOpacity },
          { transform: `translate3d(${outgoingX}px, 0, 0)`, opacity: 0.86 },
        ],
        { duration: 90, easing: "cubic-bezier(0.3, 0, 0.8, 0.15)", fill: "forwards" },
      ).finished;

      dateChanged = true;
      onSelectDate(candidate);
      await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

      await page.animate(
        [
          { transform: `translate3d(${incomingX}px, 0, 0)`, opacity: 0.86 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        { duration: 180, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" },
      ).finished;
    } catch {
      if (!dateChanged) onSelectDate(candidate);
    } finally {
      page.getAnimations().forEach((animation) => animation.cancel());
      page.style.transform = "";
      page.style.opacity = "";
      page.style.willChange = "";
      dateTransitionInProgress.current = false;
    }
  };

  const settleSwipePreview = () => {
    const page = pageRef.current;
    if (!page || !page.style.transform || dateTransitionInProgress.current) return;
    const startingTransform = page.style.transform;
    const startingOpacity = page.style.opacity ? Number(page.style.opacity) : 1;
    page.style.transform = "";
    page.style.opacity = "";
    const animation = page.animate(
      [
        { transform: startingTransform, opacity: startingOpacity },
        { transform: "translate3d(0, 0, 0)", opacity: 1 },
      ],
      { duration: 125, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
    void animation.finished.catch(() => undefined).finally(() => {
      animation.cancel();
      page.style.willChange = "";
    });
  };

  const swipeHandlers = useHorizontalDateSwipe(
    (direction) => { void changeDateWithTransition(direction); },
    (horizontalDistance) => {
      const page = pageRef.current;
      if (!page || dateTransitionInProgress.current) return;
      const travel = Math.max(-112, Math.min(112, horizontalDistance * 0.72));
      page.style.willChange = "transform, opacity";
      page.style.transform = `translate3d(${travel}px, 0, 0)`;
      page.style.opacity = String(1 - Math.min(0.08, Math.abs(travel) / 1_400));
    },
    settleSwipePreview,
  );

  const renderHabit = (habit: TodayHabit) => (
    <HabitRow
      key={habit.id}
      habit={habit}
      onToggle={() => onToggleHabit(habit.id)}
      onEdit={() => onEditHabit(habit.id)}
      onSkip={() => onSkipHabit(habit.id)}
      onReset={() => onResetHabit(habit.id)}
      onDelete={() => onDeleteHabit(habit.id)}
      onLogProgress={() => onLogProgress(habit.id)}
      onReorderStart={() => startReordering(habit.id, "daily")}
      onReorderMove={moveReorderingHabit}
      onReorderEnd={finishReordering}
    />
  );

  return (
    <div
      ref={pageRef}
      className="app-content-page mx-auto max-w-[1440px] touch-pan-y px-5 pb-4 pt-[calc(max(0px,env(safe-area-inset-top,0px)-0.25rem)+0.5rem)] sm:px-8 sm:py-9 xl:px-12"
      {...swipeHandlers}
    >
      <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="relative flex min-h-11 items-center">
            {isCurrentPeriod && (
              <AnimatedPlant plantType="oak" stage={4} size={44} className="shrink-0 lg:hidden" />
            )}
            <div className={cn(
              "min-w-0",
              isCurrentPeriod
                ? "pointer-events-none absolute inset-x-0 flex justify-center lg:pointer-events-auto lg:static lg:mr-auto lg:block"
                : "mr-auto max-w-[calc(100%-3.5rem)]",
            )}>
              <h1 className={cn(
                "pointer-events-auto font-bold tracking-[-0.035em] sm:text-3xl",
                isCurrentPeriod ? "text-[1.9rem]" : "text-[1.05rem]",
              )}>
              <button
                className="whitespace-nowrap rounded-full px-2.5 py-1 text-left text-ink-950 transition hover:bg-leaf-50 focus:outline-none focus:ring-2 focus:ring-leaf-500"
                type="button"
                onClick={() => setDatePickerOpen((open) => !open)}
                title="Choose a date"
                aria-expanded={datePickerOpen}
                aria-haspopup="dialog"
                aria-controls={datePickerOpen ? "home-date-picker" : undefined}
                data-home-date-trigger
              >
                {isDailyView && isToday
                  ? "Today"
                  : isDailyView
                    ? dashboard.dateLabel
                    : isCurrentWeek
                      ? "This week"
                      : weekDateLabel}
              </button>
              </h1>
              {datePickerOpen && (
                <HomeDatePicker
                  selectedDate={selectedDate}
                  maxDate={localDate}
                  weekStartsOn={weekStartsOn}
                  onSelect={(date) => {
                    onSelectDate(date);
                    setDatePickerOpen(false);
                  }}
                  onClose={() => setDatePickerOpen(false)}
                />
              )}
            </div>
            <div className="ml-auto lg:hidden">
              <ProgressRing
                percentage={isDailyView ? dashboard.completionPercentage : weeklyCompletionPercentage}
                minimal
              />
            </div>
          </div>
          <div className="mt-2 hidden flex-wrap items-center gap-2 lg:flex">
            <p className="text-sm text-ink-600">
              {isDailyView
                ? dashboard.remainingCount === 0
                  ? "Everything is complete. Nicely done."
                  : `${dashboard.remainingCount} habits left — keep the day moving.`
                : remainingWeeklyGoals === 0
                  ? "Every weekly goal is at target. Nicely done."
                  : `${remainingWeeklyGoals} weekly ${remainingWeeklyGoals === 1 ? "goal" : "goals"} still in progress.`}
            </p>
            {!isToday && (
              <button
                className="text-xs font-bold text-leaf-700 underline decoration-leaf-300 underline-offset-4"
                type="button"
                onClick={onReturnToToday}
              >
                {isDailyView ? "Return to today" : "Return to this week"}
              </button>
            )}
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-2 lg:flex lg:pt-1">
          <Button className="h-[60px] px-6 text-base" onClick={onAddHabit} aria-keyshortcuts="Meta+N Control+N">
            <Plus size={17} strokeWidth={2.5} aria-hidden="true" />
            Add habit
            <kbd className="ml-1 rounded-full bg-white/15 px-1.5 py-0.5 font-sans text-[10px]">⌘N</kbd>
          </Button>
        </div>
      </header>

      <div className="section-switcher mt-4 inline-flex w-full rounded-full p-1 sm:mt-7 sm:w-auto" role="tablist" aria-label="Home habit view">
        {([['daily', 'Today’s habits'], ['weekly', 'Weekly habits']] as const).map(([view, label]) => (
          <button
            key={view}
            className={cn(
              "flex-1 rounded-full px-5 py-2 text-sm font-semibold transition sm:flex-none",
              activeView === view
                ? "text-ink-950"
                : "text-ink-600 hover:bg-surface/60 hover:text-ink-950",
            )}
            type="button"
            role="tab"
            aria-selected={activeView === view}
            tabIndex={activeView === view ? 0 : -1}
            onKeyDown={(event) => handleRovingTabKey(
              event,
              homeViews,
              activeView,
              (nextView) => {
                setActiveView(nextView);
                setDatePickerOpen(false);
              },
            )}
            onClick={() => {
              setActiveView(view);
              setDatePickerOpen(false);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3 max-w-[1040px] sm:mt-5">
        <div className="min-w-0 space-y-6">
          <Card className="hidden overflow-hidden lg:block">
            <div className="flex items-center gap-4 p-4 sm:p-5">
              <ProgressRing percentage={isDailyView ? dashboard.completionPercentage : weeklyCompletionPercentage} compact />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-400">
                  {isDailyView ? "Daily progress" : "Weekly progress"}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <strong className="text-2xl font-bold tracking-[-0.04em]">
                    {isDailyView ? dashboard.completedCount : completedWeeklyGoals}
                  </strong>
                  <span className="text-xs text-ink-600">
                    of {isDailyView ? dashboard.scheduledCount : weeklyGoals.length} {isDailyView ? "complete" : "at target"}
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {isDailyView ? (
            <section aria-label="Today’s habits" role="tabpanel">
              {orderedDailyHabits.length === 0 ? (
                <HabitEmptyState onAddHabit={onAddHabit} />
              ) : (
                <div className="space-y-2">
                  {orderedDailyHabits.map((habit) => (
                    <Card key={habit.id} className="habit-card overflow-visible rounded-[1.75rem]">
                      {renderHabit(habit)}
                    </Card>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section aria-label="Weekly habits" role="tabpanel">
              {weeklyHabits.length === 0 ? (
                <HabitEmptyState onAddHabit={onAddHabit} />
              ) : (
                <div className="space-y-2">
                  {orderedWeeklyHabits.map((habit) => {
                  const goal = weeklyGoals.find((candidate) => candidate.id === habit.id);
                  return goal ? (
                    <Card key={habit.id} className="habit-card overflow-visible rounded-[1.75rem]">
                      <WeeklyHabitRow
                        habit={habit}
                        goal={goal}
                        onSaveValue={(value) => onSaveWeeklyValue(habit.id, value)}
                        onEdit={() => onEditHabit(habit.id)}
                        onDelete={() => onDeleteHabit(habit.id)}
                        onReorderStart={() => startReordering(habit.id, "weekly")}
                        onReorderMove={moveReorderingHabit}
                        onReorderEnd={finishReordering}
                      />
                    </Card>
                  ) : null;
                  })}
                </div>
              )}
            </section>
          )}
        </div>

      </div>
    </div>
  );
}
