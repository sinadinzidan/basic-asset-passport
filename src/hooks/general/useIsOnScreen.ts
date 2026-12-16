import { createContext, useContext, useEffect, useState, type RefObject } from 'react';

export type ObserveVisibility = (
  element: Element,
  rootMargin: string,
  onVisible: () => void,
) => () => void;

function observeVisibility(element: Element, rootMargin: string, onVisible: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) onVisible();
    },
    { rootMargin },
  );

  observer.observe(element);

  return () => observer.disconnect();
}

const defaultDeps: { observeVisibility: ObserveVisibility } = { observeVisibility };

export type UseIsOnScreenContextType = typeof defaultDeps;
export const UseIsOnScreenContext = createContext<UseIsOnScreenContextType>(defaultDeps);

export function useIsOnScreen(reference: RefObject<Element | null>, rootMargin: string): boolean {
  const { observeVisibility } = useContext(UseIsOnScreenContext);
  const [isOnScreen, setIsOnScreen] = useState(false);

  useEffect(() => {
    const element = reference.current;

    if (isOnScreen || !element) return undefined;

    return observeVisibility(element, rootMargin, () => setIsOnScreen(true));
  }, [isOnScreen, observeVisibility, reference, rootMargin]);

  return isOnScreen;
}
