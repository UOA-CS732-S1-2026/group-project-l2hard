const now = () => Date.now();

export const createAgentTrace = ({ plan = null } = {}) => {
  const startedAt = now();
  const events = [];

  return {
    traceId: `trace_${startedAt}_${Math.random().toString(36).slice(2, 8)}`,
    startedAt,
    plan,
    events,
    mark(name, payload = {}) {
      events.push({ name, at: now(), elapsedMs: now() - startedAt, payload });
    },
    finish(payload = {}) {
      const finishedAt = now();
      return {
        traceId: this.traceId,
        startedAt,
        finishedAt,
        totalMs: finishedAt - startedAt,
        plan: this.plan,
        events,
        ...payload,
      };
    },
  };
};
