# Side effects: requirements (Dec 3, 2026)

An outside review pointed out the "pending-step window": an agent does something that changes the outside world (a refund, an email, a deploy), then crashes before it saves. The next session redoes it. "A step marked done never runs again" is true, but it does not cover this.

1. WHEN an agent calls `start_step` for a step of a task it holds THE SYSTEM SHALL record that the step started and return an idempotency key that is the same for every attempt of that step of that task.
2. IF the step is already saved THEN `start_step` SHALL say so, and SHALL NOT hand out a key, so the agent skips it.
3. WHEN the step is saved THE SYSTEM SHALL clear its start record.
4. WHEN a task with a started-but-unsaved step is handed out again (`next_task`, `where_was_i`) THE SYSTEM SHALL say which step may have run and give its key, so the agent can retry safely with the same key or check first.
5. A start record SHALL survive a restart of HAMILTON itself.
6. Property: for any crash point (before the outside call, between the outside call and the save, after the save), when the outside service honors idempotency keys, each side-effect step takes effect exactly once.
7. THE SYSTEM SHALL say plainly that this protection only works when the outside service honors idempotency keys (Stripe-style), and that HAMILTON is not durable execution.
