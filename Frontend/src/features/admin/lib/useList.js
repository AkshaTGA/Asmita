import { useCallback, useEffect, useState } from 'react';
import { unwrap } from './api';

// Loads a list once (used for dropdown options such as sports, teams, venues).
export default function useList(loader) {
  const [items, setItems] = useState([]);
  const reload = useCallback(async () => {
    try {
      const data = unwrap(await loader(), []);
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setItems([]);
    }
  }, [loader]);
  useEffect(() => {
    reload();
  }, [reload]);
  return [items, reload];
}
