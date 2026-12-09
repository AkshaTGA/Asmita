import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * Tracks multi-item selection by `id` and prunes IDs that no longer exist in `items`.
 */
export default function useSelection(items) {
  const [selected, setSelected] = useState(() => new Set());

  const validIds = useMemo(() => new Set((items || []).map((item) => item.id)), [items]);

  useEffect(() => {
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set([...prev].filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [validIds]);

  const toggle = useCallback((id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleMany = useCallback((subsetIds, checked) => {
    setSelected((prev) => {
      const next = new Set(prev);
      subsetIds.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  }, []);

  const clear = useCallback(() => setSelected(new Set()), []);

  const selectedIds = useMemo(() => [...selected], [selected]);

  return { selected, selectedIds, count: selected.size, toggle, toggleMany, clear };
}
