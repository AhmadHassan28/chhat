# Chhat — build plan (prompts in order)

| Waqt | Prompts | Status |
|---|---|---|
| Sat 10 AM – 2 PM | 0 Setup, 1 Data layer + demo, 2 Drying engine + tests | 0 ✅ 1 ✅ 2 ✅ |
| Sat 2 – 5 PM | 3 Aaj screen, 4 Personas | 3 ✅ 4 ✅ |
| Sat 5 – 8 PM | 5 Deadline planner, 6 Share | 5 ✅ 6 ✅ |
| Sat 8 PM – 12 AM | 7 Hafta/Razai/Khidki/Dupatta/Dhoop/fun, 8 Pakistan map + deploy → **FEATURE FREEZE** | 7 ✅ 8 ✅ · deploy ✅ |
| Sun 10 AM – 1 PM | 9 Landing + Science, 10 Feedback + accuracy | 9 ✅ 10 ✅ |
| Sun 1 – 3 PM | Rooftop test + Prompt 11 Replay (only if time) | 11 ✅ |
| Sun 3 – 7 PM | 12 Final QA + phone tests | 12 ✅ (cloud) · phone tests baaqi |
| Sat–Sun (extra) | Design: scroll story, 3D rooftop (three.js), exploded view of the card | ✅ live |
| Sun 7 – 8 PM | Submit ✅ | |

Full prompt texts: see the original plan. Each prompt maps to sections of CLAUDE.md.

## Sunday rooftop test
1. Hang a kurta, a towel (mota) and jeans. Screenshot the app's estimate.
2. Check every hour, note when dry.
3. Fill `src/data/rooftop-tests.json` → Science page table.
4. If the gap is big: "Adjust fabric constants in drying.js using these real results, keep tests green."
