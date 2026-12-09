import { useCallback, useEffect, useState } from "react";

/**
 * A message that clears itself after `durationMs`. Showing a new message
 * restarts the timer; `persistent` messages (e.g. errors) stay until replaced.
 */
export function useFlashMessage<T>(durationMs = 5000) {
  const [message, setMessage] = useState<{ value: T; persistent: boolean } | null>(null);

  useEffect(() => {
    if (!message || message.persistent) return;
    const timer = setTimeout(() => setMessage(null), durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs]);

  const show = useCallback(
    (value: T, { persistent = false } = {}) => setMessage({ value, persistent }),
    [],
  );
  const clear = useCallback(() => setMessage(null), []);
  return { message: message?.value ?? null, show, clear };
}
