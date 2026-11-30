import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 닫힐 때 애니메이션이 끝난 뒤 onClose를 부른다.
 * '동작 줄이기' 설정이면 바로 닫는다.
 */
export function useAnimatedClose(onClose: () => void, duration = 240) {
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const requestClose = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClose();
      return;
    }
    setClosing(true);
    timer.current = setTimeout(onClose, duration);
  }, [onClose, duration]);

  return [closing, requestClose] as const;
}
