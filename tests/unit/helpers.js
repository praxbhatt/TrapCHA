// A clock the tests move by hand.
export function fakeTime() {
  let t = 1000;
  let nextId = 1;
  const jobs = new Map();
  return {
    now: () => t,
    timers: {
      set(fn, ms) {
        jobs.set(nextId, { fn, at: t + ms });
        return nextId++;
      },
      clear: (id) => jobs.delete(id),
    },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        const due = [...jobs].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
        if (!due) break;
        jobs.delete(due[0]);
        t = Math.max(t, due[1].at);
        due[1].fn();
      }
      t = end;
    },
    get waiting() {
      return jobs.size;
    },
  };
}
