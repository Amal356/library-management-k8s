import { useCallback, useEffect, useRef, useState } from 'react';

// Runs an async function when `deps` change and ignores answers that arrive too late
export default function useRequest(run, deps) {
  const [state, setState] = useState({ data: null, error: null });
  const latest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const action = useCallback(run, deps);

  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const data = await action();
      if (ticket === latest.current) setState({ data, error: null });
    } catch (error) {
      if (ticket === latest.current) setState((previous) => ({ ...previous, error }));
    }
  }, [action]);

  useEffect(() => {
    reload();
    return () => { latest.current += 1; };
  }, [reload]);

  return { ...state, reload };
}
