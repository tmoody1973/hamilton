# Benchmark: requirements (Dec 3, 2026)

Show impact, not only mechanism. Same task sets, several systems, many seeded runs, crashes injected on purpose.

1. THE benchmark SHALL compare four systems on identical seeded task sets: (A) plain first-come-first-served queue with no checkpoints; (B) a queue with restart recovery and no priority, a model of what `docs/crew-check.md` says Kiro Crew does, labeled as a model; (C) HAMILTON; (D) HAMILTON with `start_step` keys.
2. Each run SHALL include routine and urgent tasks, multi-tick steps (so a long step delays a switch), side-effect steps, crashes at random points including between a side effect and its save, and rate-limit refusals.
3. THE benchmark SHALL measure: urgent-task delay (arrival to done, and arrival to start), repeated step executions, double side effects, total step executions (a stand-in for tokens, named as such), wasted calls during rate limits, and whether every task finished.
4. THE benchmark SHALL use the real HAMILTON engine for C and D, report medians and 90th percentiles over all seeds, and be reproducible from a seed.
5. THE report SHALL state what the benchmark does not show: real agents, real rate limits, real Kiro Crew.
