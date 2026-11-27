import { useState, useEffect } from "react";

const readWidth = () => (typeof window !== "undefined" ? window.innerWidth : 1280);

/**
 * Tracks viewport width and derives shared responsive flags across the app.
 */
export function useViewport() {
  const [width, setWidth] = useState(readWidth);

  useEffect(() => {
    let timerId = null;
    const sync = () => setWidth(readWidth());
    const onOrientation = () => {
      clearTimeout(timerId);
      timerId = setTimeout(sync, 150);
    };
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", onOrientation);
    return () => {
      clearTimeout(timerId);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", onOrientation);
    };
  }, []);

  return {
    width,
    isCompact: width < 480,
    isMobile: width <= 768,
    isWide: width >= 1024,
  };
}
