# Cloudberry V2 release gate

Do not merge until the following have been verified against a test profile, never by modifying the real student's records.

- [ ] Sign in as parent; student write operations denied by Firestore.
- [ ] Sign in as student; parent-only controls inaccessible.
- [ ] Government lesson belongs to Social Studies; switch every tab and verify it disappears elsewhere.
- [ ] Previous school day, today, next school day and arbitrary date selection work; weekend navigation skips Saturday/Sunday.
- [ ] No cloud data, offline state, and permission failure must not be displayed as zero completed work.
- [ ] Parent dashboard shows the actual server save timestamp; submitted answer details are read-only.
- [ ] Compare prior math attempts, BJU answers, TGATB completion, art and science records before and after upgrade.
- [ ] Verify Dec 14–18 curriculum against actual completion and textbook sources; do not repeat completed BJU stories.
- [ ] Verify assessment submit, delayed retakes, and sync between iPad and Samsung.
- [ ] Install home-screen shortcut; verify login and updates.
- [ ] Test narrow phone viewport and tablet viewport.

## Scope still pending
Dedicated installable parent app, native Android widget, complete modular curriculum refactor, end-to-end automation, daily reports and verified deployment. No production data migration or deletion is authorized by this branch.
