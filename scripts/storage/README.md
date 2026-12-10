# Browser storage repair

Recovery snapshots move from localStorage to the IndexedDB database `study-local-recovery-v1`. The legacy key is released only after the destination transaction commits. Main learning records, notes, task moves, completion dates, login tokens and unrelated browser keys are preserved. Keep the most recent five recovery snapshots, serialized to avoid concurrent overwrite.

Primary saves return a success flag and retry the latest pending write after migration. A persistent notice distinguishes quota exhaustion from other storage errors. Cloud status does not claim local persistence after failure, and edits made while saving a recovery snapshot are merged before applying cloud results.

Build: run `python build.py`. The final storage installer updates the application and cache versions without editing the source archive or the task plan.

Browser regression test: set `STUDY_TEST_BACKUP` to a private JSON backup outside this repository, then run `node scripts/storage/test.cjs`. The browser uses an isolated profile; cloud responses are mocked. Never commit a private backup or its test screenshot.

Validated: near-full recovery migration; latest-write retry; five-snapshot persistence; failed migration preserving originals; blocked browser storage; mobile check-in/note reload; recovery download; edits during mocked cloud merge. Historical schedule-specific tests already fail on the current main baseline; plan and progress assets are byte-identical to that baseline.
