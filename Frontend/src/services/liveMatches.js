import { useEffect, useState } from 'react';
import { matchesService } from '../features/matches/services/matches.service';

/**
 * One shared poll for LIVE matches (every 30 s), used by the live bar under
 * the navbar and the homepage live map, so the site makes a single request.
 */
const POLL_MS = 30000;
const extract = (res) =>
  Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : Array.isArray(res?.data?.data) ? res.data.data : [];

let current = [];
let timer = null;
const subscribers = new Set();

function load() {
  matchesService
    .getAll()
    .then((res) => {
      current = extract(res).filter((m) => m && m.status === 'LIVE');
      subscribers.forEach((fn) => fn(current));
    })
    .catch(() => {});
}

export function useLiveMatches() {
  const [live, setLive] = useState(current);
  useEffect(() => {
    subscribers.add(setLive);
    if (!timer) {
      load();
      timer = setInterval(load, POLL_MS);
    } else {
      setLive(current);
    }
    return () => {
      subscribers.delete(setLive);
      if (subscribers.size === 0) {
        clearInterval(timer);
        timer = null;
      }
    };
  }, []);
  return live;
}
