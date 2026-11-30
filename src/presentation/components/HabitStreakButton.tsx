import type { PlantType } from "../../domain/habits/models";
import { cn } from "../../lib/cn";
import { AnimatedPlant, plantStageForStreak, plantStageLabel } from "./AnimatedPlant";

interface HabitStreakButtonProps {
  readonly habitName: string;
  readonly plantType?: PlantType;
  readonly streak: number;
  readonly cadence: "day" | "week";
  readonly className?: string;
  readonly onActivate?: () => void;
  readonly activationLabel?: string;
  readonly pressed?: boolean;
}

export function HabitStreakButton({
  habitName,
  plantType = "oak",
  streak,
  cadence,
  className,
  onActivate,
  activationLabel,
  pressed,
}: HabitStreakButtonProps) {
  const unit = streak === 1 ? cadence : `${cadence}s`;
  const growthLabel = plantStageLabel(plantStageForStreak(streak));
  const streakLabel = `${habitName}: ${streak} ${unit} streak, ${growthLabel.toLowerCase()} ${plantType} tree`;
  const content = (
    <span className="flex h-[37px] items-end gap-0.5" aria-hidden="true">
      <AnimatedPlant plantType={plantType} streak={streak} size={37} />
      <span className="mb-[3px] min-w-3 text-center text-xs font-bold leading-none tabular-nums">{streak}</span>
    </span>
  );
  const sharedClassName = cn(
    "grid h-10 shrink-0 place-items-center rounded-full px-1 text-ink-600",
    className,
  );

  if (onActivate) {
    return (
      <button
        className={cn(sharedClassName, "transition hover:bg-leaf-50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf-500")}
        type="button"
        onClick={onActivate}
        aria-label={`${activationLabel ?? `Toggle ${habitName}`}. ${streakLabel}`}
        aria-pressed={pressed}
        data-haptic={pressed ? "soft" : "complete"}
        title={`${streak} ${unit} streak`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={sharedClassName}
      role="img"
      aria-label={streakLabel}
      title={`${streak} ${unit} streak`}
    >
      {content}
    </div>
  );
}
