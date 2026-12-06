import { useEffect, useRef } from "react";

type SwipeDirection = "previous" | "next";
type SwipeAxis = "pending" | "horizontal" | "vertical";

interface TouchPoint {
  readonly x: number;
  readonly y: number;
}
const SWIPE_THRESHOLD = 36;
const AXIS_LOCK_DISTANCE = 8;
const HORIZONTAL_BIAS = 1.15;
const INTERACTIVE_SELECTOR = [
  "input",
  "select",
  "textarea",
  "[role='dialog']",
  "[role='menu']",
  "[data-date-swipe='ignore']",
  ".mobile-dialog-layer",
].join(", ");

export function horizontalSwipeDirection(
  start: TouchPoint,
  end: TouchPoint,
): SwipeDirection | undefined {
  const horizontalDistance = end.x - start.x;
  const verticalDistance = end.y - start.y;
  if (Math.abs(horizontalDistance) < SWIPE_THRESHOLD) return undefined;
  if (Math.abs(horizontalDistance) < Math.abs(verticalDistance) * HORIZONTAL_BIAS) return undefined;
  return horizontalDistance > 0 ? "previous" : "next";
}
export function shouldHandleDateSwipe(
  _direction: SwipeDirection,
  childGestureClaimed: boolean,
): boolean {
  return !childGestureClaimed;
}

export function useHorizontalDateSwipe(
  onSwipe: (direction: SwipeDirection) => void,
  onProgress?: (horizontalDistance: number) => void,
  onCancel?: () => void,
  enabled = true,
): void {
  const onSwipeRef = useRef(onSwipe);
  const onProgressRef = useRef(onProgress);
  const onCancelRef = useRef(onCancel);
  const suppressNextClick = useRef(false);
  const clickSuppressionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  onSwipeRef.current = onSwipe;
  onProgressRef.current = onProgress;
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!enabled) return;

    let touchStart: TouchPoint | undefined;
    let axis: SwipeAxis = "pending";
    let childGestureClaimed = false;
    let previewActive = false;
    let progressFrame = 0;
    let pendingDistance = 0;

    const cancelProgressFrame = () => {
      if (progressFrame !== 0) window.cancelAnimationFrame(progressFrame);
      progressFrame = 0;
    };

    const cancelPreview = () => {
      cancelProgressFrame();
      if (!previewActive) return;
      previewActive = false;
      onCancelRef.current?.();
    };

    const scheduleProgress = (distance: number) => {
      pendingDistance = distance;
      previewActive = true;
      if (progressFrame !== 0) return;
      progressFrame = window.requestAnimationFrame(() => {
        progressFrame = 0;
        onProgressRef.current?.(pendingDistance);
      });
    };

    const resetGesture = () => {
      touchStart = undefined;
      axis = "pending";
      childGestureClaimed = false;
    };

    const brieflySuppressClick = () => {
      suppressNextClick.current = true;
      if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
      clickSuppressionTimer.current = setTimeout(() => {
        suppressNextClick.current = false;
      }, 400);
    };

    const handleTouchStart = (event: TouchEvent) => {
      cancelPreview();
      resetGesture();
      const target = event.target;
      if (!(target instanceof Element) || target.closest(INTERACTIVE_SELECTOR)) return;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const start = touchStart;
      const touch = event.touches[0];
      if (!start || !touch || event.touches.length !== 1) return;

      if (event.defaultPrevented) {
        childGestureClaimed = true;
        cancelPreview();
        return;
      }

      const horizontalDistance = touch.clientX - start.x;
      const verticalDistance = touch.clientY - start.y;
      if (axis === "pending") {
        if (Math.max(Math.abs(horizontalDistance), Math.abs(verticalDistance)) < AXIS_LOCK_DISTANCE) return;
        axis = Math.abs(horizontalDistance) > Math.abs(verticalDistance) * HORIZONTAL_BIAS
          ? "horizontal"
          : "vertical";
        if (axis === "vertical") {
          cancelPreview();
          return;
        }
      }

      if (axis !== "horizontal") return;
      if (event.cancelable) event.preventDefault();
      scheduleProgress(horizontalDistance);
    };

    const handleTouchEnd = (event: TouchEvent) => {
      const start = touchStart;
      const wasClaimed = childGestureClaimed;
      const completedAxis = axis;
      const touch = event.changedTouches[0];
      resetGesture();
      cancelProgressFrame();

      if (!start || !touch || completedAxis !== "horizontal") {
        cancelPreview();
        return;
      }

      const direction = horizontalSwipeDirection(start, {
        x: touch.clientX,
        y: touch.clientY,
      });
      if (direction && shouldHandleDateSwipe(direction, wasClaimed)) {
        previewActive = false;
        brieflySuppressClick();
        onSwipeRef.current(direction);
        return;
      }
      cancelPreview();
    };

    const handleTouchCancel = () => {
      resetGesture();
      cancelPreview();
    };

    const handleClick = (event: MouseEvent) => {
      if (!suppressNextClick.current) return;
      event.preventDefault();
      event.stopPropagation();
      suppressNextClick.current = false;
      if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
    };

    document.addEventListener("touchstart", handleTouchStart, { passive: true });
    document.addEventListener("touchmove", handleTouchMove, { passive: false });
    document.addEventListener("touchend", handleTouchEnd, { passive: true });
    document.addEventListener("touchcancel", handleTouchCancel, { passive: true });
    document.addEventListener("click", handleClick, true);

    return () => {
      cancelProgressFrame();
      if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
      document.removeEventListener("touchcancel", handleTouchCancel);
      document.removeEventListener("click", handleClick, true);
    };
  }, [enabled]);
}
