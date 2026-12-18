import { useEffect, useState } from "react";

/** Shows loading skeletons briefly whenever `key` changes, as a real API call would. */
export function useDemoLoading(key: string, ms = 450): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return loading;
}
