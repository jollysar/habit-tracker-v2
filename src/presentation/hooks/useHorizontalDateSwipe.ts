import { useEffect, useRef, type MouseEventHandler, type TouchEventHandler } from "react";

type SwipeDirection = "previous" | "next";

interface TouchPoint {
  readonly x: number;
  readonly y: number;
}

const SWIPE_THRESHOLD = 44;
const HORIZONTAL_BIAS = 1.25;
const INTERACTIVE_SELECTOR = "input, select, textarea, [role='dialog'], [role='menu']";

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
): {
  readonly onTouchStart: TouchEventHandler<HTMLDivElement>;
  readonly onTouchMove: TouchEventHandler<HTMLDivElement>;
  readonly onTouchEnd: TouchEventHandler<HTMLDivElement>;
  readonly onTouchCancel: TouchEventHandler<HTMLDivElement>;
  readonly onClickCapture: MouseEventHandler<HTMLDivElement>;
} {
  const touchStart = useRef<TouchPoint | undefined>(undefined);
  const childGestureClaimed = useRef(false);
  const suppressNextClick = useRef(false);
  const clickSuppressionTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const brieflySuppressClick = () => {
    suppressNextClick.current = true;
    if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
    clickSuppressionTimer.current = setTimeout(() => {
      suppressNextClick.current = false;
    }, 450);
  };

  useEffect(() => () => {
    if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
  }, []);

  const onTouchStart: TouchEventHandler<HTMLDivElement> = (event) => {
    const target = event.target as HTMLElement;
    if (target.closest(INTERACTIVE_SELECTOR)) {
      touchStart.current = undefined;
      childGestureClaimed.current = false;
      return;
    }
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : undefined;
    childGestureClaimed.current = false;
  };

  const onTouchMove: TouchEventHandler<HTMLDivElement> = (event) => {
    const start = touchStart.current;
    const touch = event.touches[0];
    if (!start || !touch) return;
    if (event.defaultPrevented) {
      if (!childGestureClaimed.current) onCancel?.();
      childGestureClaimed.current = true;
      return;
    }
    const horizontalDistance = touch.clientX - start.x;
    const verticalDistance = touch.clientY - start.y;
    if (Math.abs(horizontalDistance) < 6) return;
    if (Math.abs(horizontalDistance) < Math.abs(verticalDistance) * 1.1) return;
    if (event.cancelable) event.preventDefault();
    onProgress?.(horizontalDistance);
  };

  const onTouchEnd: TouchEventHandler<HTMLDivElement> = (event) => {
    const start = touchStart.current;
    touchStart.current = undefined;
    const wasClaimed = childGestureClaimed.current;
    childGestureClaimed.current = false;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const direction = horizontalSwipeDirection(start, { x: touch.clientX, y: touch.clientY });
    if (direction && shouldHandleDateSwipe(direction, wasClaimed)) {
      brieflySuppressClick();
      onSwipe(direction);
    } else {
      onCancel?.();
    }
  };

  const onTouchCancel: TouchEventHandler<HTMLDivElement> = () => {
    touchStart.current = undefined;
    childGestureClaimed.current = false;
    onCancel?.();
  };

  const onClickCapture: MouseEventHandler<HTMLDivElement> = (event) => {
    if (!suppressNextClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressNextClick.current = false;
    if (clickSuppressionTimer.current) clearTimeout(clickSuppressionTimer.current);
  };

  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, onClickCapture };
}
