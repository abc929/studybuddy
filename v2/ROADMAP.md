# Cloudberry Academy OS — approved V2 roadmap
Approved December 11, 2026. Existing production remains untouched pending release checks.

P0: reliable daily plan, authenticated parent dashboard, verified sync timestamp, date navigation, no cross-tab content leakage, preserve historical records.
P1: private Curriculum Studio (camera/PDF upload, exact question extraction and review, immutable lesson versions, answer-key isolation, search and reuse); annual pacing guide; school day modes (regular, condensed with math/TGATB, co-op, independent, catch-up, holiday); parent grading inbox and explicit overrides with audit history; report-a-problem and ask-Mom workflows.
P2: guided adaptive teaching, fresh retakes with cooldown, vocabulary review, materials list, offline drafts and safe sync, daily activity timeline, student feedback, optional effort-based rewards.
P3: portfolio and report card export, automated UI and curriculum regression checks, weekday end-of-school report, Sunday–Thursday readiness check, Friday summary, Sunday curriculum preview; no Saturday notifications; optional native Android widget.

Architecture: separate student, parent, curriculum interfaces; shared authenticated data; no private records or textbook scans in public repository. Parent write capabilities require explicit authorization rules and separate audited records, never bypass existing Firestore rules. Unknown data remains unknown. No actual report or grade should be inferred from lack of submissions. Test with synthetic accounts before production deployment.
