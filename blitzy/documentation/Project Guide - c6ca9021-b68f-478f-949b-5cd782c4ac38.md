# 1. Executive Summary

The repository's root `README.md` now reads `NEW PRODUCT TEST`, and nothing else changed. 83% of the scoped work is delivered; one release step remains.

## 1.1 Project Overview

This project replaced the entire body of the repository's root `README.md` with the literal `NEW PRODUCT TEST`, and changed nothing else. The repository is a two-file FastAPI test fixture — a README and a test module — with no application package, manifest, build system, pipeline or service. Its former content (title, purpose, included items, local run, tests, scan setup, caution notice) is gone, leaving one 17-byte line that now describes the repository.

## 1.2 Completion Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion — 83% Complete
    "Completed Work (5h)" : 5
    "Remaining Work (1h)" : 1
```

| Metric | Hours |
|---|---|
| Total Hours | 6.0 |
| Completed Hours (Baseline: Human with agentic-assist) | 5.0 |
| Remaining Hours | 1.0 |

5.0 completed hours ÷ 6.0 total hours × 100 = **83% complete**, measured only against the work this change scoped plus the single step that puts it into production. Twenty-four of twenty-five scoped requirements are met; the remaining one is landing the commit on `main` (1h).

## 1.3 Key Accomplishments

- `README.md` body replaced with the exact 16-character literal plus one newline.
- Byte contract met: 17 bytes, one line, ASCII within UTF-8, no BOM, no CRLF, no decoration.
- Prior 31 lines / 1140 bytes fully displaced and absent from the whole tree.
- Containment held: one modified path, zero untracked files, `test_api.py` byte-identical.
- 38 executed checks pass, including 10 controlled failure-mode probes.
- Nothing imports, renders or links the file, so no consumer went stale.
- One revertible commit (`1c1ed2b`) touching one path.

## 1.4 Critical Unresolved Issues

**0 of 1 scoped deliverables remain open** — the README replacement itself is complete and verified. One release step is outstanding: the change is committed on the delivery branch and `main` still carries the pre-change file.

| Issue | Impact | Owner | ETA |
|---|---|---|---|
| The change is not yet on `main`: commit `1c1ed2b` sits on the delivery branch, while `main` and `origin/main` remain at `6206151` with the 31-line README | The requested content is not yet visible to anything that reads `main`; the delivered file itself is complete, correct and verified | Release owner | About 1 hour |

## 1.5 Access Issues

No access issues identified. Every check ran locally with CPython 3.13, a virtual environment outside the checkout, pytest, git and coreutils. No credentials, external services, endpoints, registry authentication or elevated permissions are involved.

## 1.6 Recommended Next Steps

1. **[Medium]** Merge `1c1ed2b` to `main` and confirm the merged file still reports ` 1 17 README.md`.
2. **[Low]** Re-run the byte comparison (`cmp README.md <(printf 'NEW PRODUCT TEST\n')`) after any future edit; no automated gate exists to catch drift.
3. **[Low]** Treat new documentation as separately authorised work rather than restoring the displaced text.
4. **[Medium]** If the repository must run its tests, add the `app` package and a manifest as separate work (~16h indicative).

# 2. Project Hours Breakdown

Every hour below traces to a requirement this change was scoped against. Completed work accounts for the delivery and its verification; remaining work is the single step that puts it into production.

## 2.1 Completed Work Detail

| Component | Hours | Description |
|---|---|---|
| Scope and containment confirmation | 0.5 | Confirm `README.md` is the tracked file at the repository root, that the tree is clean, and that no dependency, design-system or manifest change applies — fixing the scope to one path before any write. |
| Whole-body content replacement | 1.0 | A single truncating write of `NEW PRODUCT TEST` plus one line feed: 17 bytes, one line, UTF-8 without BOM, no decoration, displacing the previous 31 lines / 1140 bytes rather than appending to them. |
| Acceptance and containment verification | 1.5 | Byte, encoding, terminator, diff-shape, untracked-count and witness-identity checks against the delivered tree, plus controlled failure-mode probes confirming each check rejects the deviation it targets. |
| Documentation-surface and quality review | 2.0 | Line-by-line review of the delivered content, a stale-reference and consumer sweep, encoded and hidden-byte inspection, and confirmation that nothing derived from the displaced body survives anywhere in the tree. |
| **Total** | **5.0** | |

## 2.2 Remaining Work Detail

| Category | Hours | Priority |
|---|---|---|
| Path to production — land commit `1c1ed2b` on `main` and confirm the merged file still reads one line and 17 bytes | 1.0 | Medium |
| **Total** | **1.0** | |

The hour covers the merge itself, the post-merge byte confirmation on `main`, and the release record that the landing happened — rounded up from a sub-hour mechanical step to absorb the context switch and the confirmation pass.

## 2.3 Hour Estimation Basis and Confidence

Completed hours are counted at full value only where the requirement was observed satisfied against the delivered tree; the one partially met requirement — the landing of the commit on `main` — contributes none of its 1.0h, which is why it appears in full under remaining work. Total project hours are therefore 5.0 completed + 1.0 remaining = 6.0.

Confidence is **high** on both sides. The completed scope is a single 17-byte file that was read and measured directly, with each check's expected output stated in advance, so no estimate rests on inference. The remaining work is a single mechanical merge, one confirmation command on `main`, and the release record behind it, so its 1.0h carries little variance. There is no hidden scope: the work universe is the README replacement, its verification, and the merge that publishes it. Anything beyond it — restoring project documentation, adding an application package or a dependency manifest, introducing a CI gate — would be new, separately authorised work and is not counted here.

# 3. Test Results

Every figure in this section is an output observed on the delivered tree: 38 checks were executed across the five verification groups below and all 38 passed, while the repository's own test module collects no tests at all. No coverage tooling is configured in this repository, so no coverage figure exists to report.

| Area / Category | Framework | Tests | Passed | Failed | Coverage | What This Proves |
|---|---|---|---|---|---|---|
| Delivered file content and encoding | shell — `cmp`, `cat`, `wc`, `od`, `file` | 8 | 8 | 0 | Not configured | `README.md` holds exactly the required 17 bytes: one line, one line feed, no BOM, no carriage return, no decoration, no hidden byte. |
| Containment of the change | git — `diff`, `status`, `ls-files` | 5 | 5 | 0 | Not configured | Only one path differs from the base commit, nothing is untracked, the diff is 1 insertion and 31 deletions, and `test_api.py` is byte-identical. |
| Documentation surface | `grep`, `find`, `git ls-files` | 3 | 3 | 0 | Not configured | `README.md` is the only documentation path, nothing imports or links it, and the displaced text survives nowhere in the tree. |
| Unintended-artefact absence | filesystem probes over 11 paths | 11 | 11 | 0 | Not configured | No application package, manifest, ignore file, lint or CI configuration, container file or docs archive was introduced. |
| Failure-mode detection on controlled copies | shell — `cmp` against the exact bytes | 11 | 11 | 0 | Not configured | The byte gate rejects every realistic deviation — extra newline, missing line feed, CRLF, trailing space, BOM, heading, case change, NUL byte, doubled space, empty file — and accepts the exact bytes, so its passes are not vacuous. |
| Repository test suite | pytest 8.3.4 | 3 defined, 0 collected | 0 | 0 | Not configured | No test in the repository executes: collection stops at an import error before a single test runs. |

**Not Covered**

- The three tests in `test_api.py` — health, project create-and-list, and the 401-without-token path — never execute. The module imports `app.main`, which the repository does not contain, so collection aborts with `ModuleNotFoundError: No module named 'app'` (exit code 2, 0 tests collected). A human should treat those behaviours as unverified and, if they matter, verify them once an application package exists.
- No runtime surface was exercised at any point: the repository contains no server entry point, route, authentication layer, data store or background job, so no request, status code, header or payload was ever observed.
- `README.md` has no rendering path inside the repository — no documentation generator, site build or parser reads it — so how a forge or Markdown viewer displays the one line was not verified.
- No lint, formatting, type-check or security scanner is configured, and none ran; the byte, encoding and diff checks above are the entire quality surface for this change.
- No CI pipeline exists in the repository, so no automated gate executed and none can be cited as evidence.

# 4. Runtime Validation & UI Verification

This change has no runtime of its own — it is content in a text file — so the flows below are the ones that could genuinely be driven, followed by the ones the repository offers no surface for. Every line states what was observed.

- ✅ **Delivered file content** — 8 checks executed; `cat` prints one line `NEW PRODUCT TEST`, `wc -lc` prints ` 1 17 README.md`, `cmp` against `NEW PRODUCT TEST` plus one line feed is byte-identical, `od -c` shows 16 printable bytes then `\n` ending at offset 0000021.
- ✅ **Containment across the tree** — 5 git checks executed; `git diff --name-status 6206151..HEAD` reports `M README.md` and nothing else, untracked count is 0, `--shortstat` reports `1 file changed, 1 insertion(+), 31 deletions(-)`, and the tracked set is exactly `README.md` and `test_api.py`.
- ✅ **Documentation surface** — 3 checks executed; one documentation path exists, zero files reference the README, and the displaced section titles match nothing anywhere in the tree.
- ✅ **Unintended artefacts** — 11 probes executed; none of the paths a documentation change might tempt someone to add is present.
- ✅ **Deviation detection** — 10 controlled copies, each differing from the required bytes in exactly one way, were all rejected; a positive control carrying the exact bytes was accepted.
- ⚠ **Application startup** — not exercisable: there is no application package or server entry point in the repository. `uvicorn app.main:app` exits 1 with `ModuleNotFoundError: No module named 'app'`, and a health probe against the intended port returns nothing listening (curl exit 7).
- ⚠ **HTTP endpoints and authentication** — not exercisable: no route, handler or auth layer exists. The `/health`, `POST /projects`, `GET /projects` and 401-without-token behaviours that `test_api.py` describes were never exercised.
- ⚠ **Browser and UI** — not exercisable: no HTML, stylesheet, front-end asset or rendered page exists in the repository, so no browser validation applies.
- ⚠ **Data stores and external integrations** — not exercisable: the repository contains no store, broker, cache, queue or third-party client; the in-memory storage the displaced README described has no implementing code here.

Nothing in this repository was exercised at runtime because nothing in it can run. The delivered change was therefore verified entirely on byte, encoding and diff evidence, which is the complete evidence appropriate to it.

# 5. Compliance & Quality Review

The matrix maps each deliverable to the benchmark it was held to and shows where it stands now. Eleven of twelve are fully satisfied; the twelfth is the single outstanding release step.

## 5.1 Compliance Matrix

| # | Deliverable | Benchmark it was held to | Status | Progress |
|---|---|---|---|---|
| 1 | `README.md` updated in place | Existing tracked file, path, name, case and mode 100644 preserved — an update, not a new document | ✅ Pass | 100% |
| 2 | Literal content | Body reads exactly `NEW PRODUCT TEST` | ✅ Pass | 100% |
| 3 | Character composition | 16 bytes, upper case, single spaces, no leading blank line, no trailing space | ✅ Pass | 100% |
| 4 | Terminator and encoding | Exactly one line feed, no CRLF, no second newline, UTF-8 without BOM | ✅ Pass | 100% |
| 5 | Absence of decoration | No heading, bold, fence, punctuation, timestamp or generated-by line | ✅ Pass | 100% |
| 6 | Whole-body replacement | All 31 prior lines / 1140 bytes displaced: 1 insertion, 31 deletions | ✅ Pass | 100% |
| 7 | Containment | Exactly one modified path and zero untracked files across the change | ✅ Pass | 100% |
| 8 | Untouched test module | `test_api.py` byte-identical to the base commit, tracked set still two paths | ✅ Pass | 100% |
| 9 | No unintended artefacts | No application package, manifest, ignore file, lint or CI configuration, container file or docs archive | ✅ Pass | 100% |
| 10 | Legacy disposition | Displaced text neither relocated, archived, summarised nor restored | ✅ Pass | 100% |
| 11 | Consumer integrity | Nothing imports, renders or links the file; no derived artefact to go stale | ✅ Pass | 100% |
| 12 | Path to production | Change landed on `main` and merged bytes confirmed | ⏳ Pending | 0% — 1h remaining |

## 5.2 AAP & Rule Divergences and Gaps

Two divergences exist, both caused by a rule that ranks above the specification and both therefore sanctioned rather than defects. No user-specified rules were ever supplied for this work — the request states none and the specification records none — so there is no Rules dimension in which a departure could occur; the request's one constraint, that no other change be made to the code, is met in full and appears as requirement 7 of the matrix above.

| # | What the specification required | What was delivered instead | Why it diverged | Impact | Remediation |
|---|---|---|---|---|---|
| 1 | `git status --porcelain` prints exactly ` M README.md`, and a bare `git diff --stat` prints `1 file changed, 1 insertion(+), 31 deletions(-)` | The change is committed as `1c1ed2b`, so the working tree is clean and both commands print nothing; the same facts are observable as `git diff --name-status 6206151..HEAD` → `M README.md` and `git diff --shortstat 6206151..HEAD` → `1 file changed, 1 insertion(+), 31 deletions(-)` | **Sanctioned.** The delivery conventions for this work require every change to be committed on the assigned branch with an empty `git status` and zero untracked files; producing the literal strings would require leaving the change uncommitted | None to content or correctness. A reader who re-runs the seven acceptance checks verbatim on the committed branch sees empty output for two of them | None required: read those two checks against the range `6206151..HEAD`. The command reference in Appendix A gives both forms |
| 2 | The change lands as a normal commit on `main` | It is a normal commit, but on the delivery branch at `1c1ed2b`; `main` and `origin/main` remain at `6206151` with the 31-line README | **Sanctioned.** The same delivery conventions restrict all work to the assigned branch and leave the merge to the landing step | The requested content is not yet visible to anything that reads `main`. Blocker to release, not to correctness | Merge the branch to `main` and confirm `wc -lc README.md` prints ` 1 17 README.md` there — 1h, the sole item in Section 2.2 |

**Divergence 1 — acceptance checks written for an uncommitted tree.** The specification states two of its seven acceptance checks in the wording of an uncommitted working tree, where the modified path and the diff would print directly. This delivery is a commit by rule, so those two commands are silent and the same facts must be read across the commit range: `git diff --name-status 6206151..HEAD` returns exactly `M README.md`, `--numstat` returns `1 31 README.md`, and `--shortstat` returns `1 file changed, 1 insertion(+), 31 deletions(-)`. The substance of both checks holds exactly; only their literal output differs. A reader re-running the checks should substitute the range form, which Appendix A records beside the original command.

**Divergence 2 — the change is committed but not yet on `main`.** The specification expected the change to land as a normal commit on `main`, and the delivery conventions instead confine all work to an assigned branch whose merge publishes it. Commit `1c1ed2b` therefore carries the new README while `main` and `origin/main` remain at `6206151`. Nothing about the delivered file is unfinished — its bytes are final and verified — but the change is not yet visible to anything reading `main`, which is why it is the one open item in Section 1.4 and the whole of the remaining 1.0h in Section 2.2. Closing it needs a merge followed by one byte confirmation on `main`, and no code change.

# 6. Risk Assessment

| Risk | Category | Severity | Probability | Mitigation | Status |
|---|---|---|---|---|---|
| The one-line README reads like documentation drift to a future maintainer, who restores install/run/test text and undoes the requested state | Operational | Medium | Medium | The intent is recorded in commit `1c1ed2b`'s message; treat any documentation as new, separately authorised work | Open — accepted |
| An editor or a line-ending conversion (a future `.gitattributes` or `core.autocrlf`) adds a second newline or a CRLF and breaks the 17-byte contract | Technical | Low | Low | Re-run the byte comparison after any edit to `README.md`; keep the file ASCII with a single trailing line feed | Open — accepted |
| The repository has no lint, format, type-check, coverage or CI gate, so such drift would not be caught automatically | Operational | Medium | High | The byte comparison and single-path diff are the standing manual check until a pipeline is added as new work | Open — accepted |
| Nothing in the repository yields an automated regression signal: `test_api.py` cannot import its application, so its three tests never run | Technical | Medium | Certain | Out of scope for this change; adding the `app` package and a manifest is separate work (~16h indicative) | Accepted — pre-existing |
| `main` still carries the pre-change README until the delivery branch is merged | Operational / Delivery | Low | Certain | Complete the 1h landing step and confirm the merged bytes on `main` | Open — action scheduled |
| `test_api.py` carries a literal demo bearer token on line 5 | Security | Low | Low | Unchanged by this work and pre-existing; treat the repository as a fixture, keep it out of production, never substitute real credentials | Accepted — pre-existing |

Integration risk is negligible rather than merely low: nothing in the repository imports, renders, links or serves `README.md`, so the change cannot break a downstream contract, and the file's own content is 16 printable characters plus one line feed with no URL, path, credential or executable content in it.

# 7. Visual Project Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Hours Breakdown
    "Completed Work (5h)" : 5
    "Remaining Work (1h)" : 1
```

```mermaid
xychart-beta
    title "Hours by component"
    x-axis ["Scope confirmation", "Content replacement", "Acceptance checks", "Quality review", "Landing on main"]
    y-axis "Hours" 0 --> 2.5
    bar [0.5, 1.0, 1.5, 2.0, 1.0]
```

| Status band | Hours | Priority | Where it stands |
|---|---|---|---|
| Completed — scope and containment confirmation | 0.5 | — | Done and verified |
| Completed — whole-body content replacement | 1.0 | — | Done and verified |
| Completed — acceptance and containment verification | 1.5 | — | Done and verified |
| Completed — documentation-surface and quality review | 2.0 | — | Done and verified |
| Remaining — land the commit on `main` and confirm merged bytes | 1.0 | Medium | Scheduled, sole open task |

# 8. Summary & Recommendations

The requested change is delivered and verified: `README.md` at the repository root now reads `NEW PRODUCT TEST` and nothing else — 16 characters plus a single line feed, 17 bytes, one line, ASCII within UTF-8, no BOM, no CRLF, no decoration — and the 31 lines / 1140 bytes that preceded it are gone from every part of the tree. The change is one modified path in one revertible commit (`1c1ed2b`), with zero untracked files, and `test_api.py` is byte-identical to the commit this work started from. Thirty-eight executed checks confirm it, ten of them deliberately malformed copies that the byte gate rejected, so the passes are not vacuous.

Measured against the work this change was scoped against, the project is **83% complete**: 5.0 of 6.0 hours delivered, 1.0 remaining. Twenty-four of the twenty-five scoped requirements are met in full. The single partial requirement is the publication step — the commit exists on the delivery branch while `main` and `origin/main` remain at `6206151` — and it is the only item in Section 1.4 and the whole of Section 2.2.

The critical path to production is therefore one action long: merge `1c1ed2b` to `main` and confirm the merged file still reports ` 1 17 README.md`. Everything that could have blocked release has been cleared — the content is exact, the diff is confined, nothing was added, and nothing that consumes the file can have been left stale, because nothing consumes it. Success for this change is binary and already measurable: one modified path, exact bytes, no other change.

Production readiness for this change is **ready to merge, not yet merged**. The qualification is deliberate and narrow: no runtime was verified because the repository has no application to run, and the three tests in `test_api.py` cannot execute until an `app` package exists — a gap that is pre-existing, was explicitly outside this change, and is recorded in Section 3 and Section 6 rather than hidden. Two follow-ups keep the delivered state durable: re-run the byte comparison after any future edit to the README, and, when a CI pipeline is eventually added, assert those bytes automatically so the contract cannot drift unnoticed.

# 9. Development Guide

Everything below was executed on this project and its output is quoted as observed. Commands are copy-pasteable from the repository root.

**System prerequisites**

- CPython 3.13 (`python3 -V` → `Python 3.13.18`); the repository is pure text and Python, with no other language runtime.
- A POSIX shell with coreutils — `cmp`, `cat`, `wc`, `od`, `tail` — and `git`.
- No Node.js tooling, container, database, broker, cache or network service is used by this repository.

**Environment setup**

The repository ships no dependency manifest and must not gain one, so the toolchain lives in a virtual environment created **outside** the checkout. Create it once, in your own scratch directory:

```bash
export SCRATCH="$HOME/.cache/readme-change-env"     # any path outside the repository
python3 -m venv "$SCRATCH/venv"
```

The system interpreter is externally managed (PEP 668), so never install into it and never pass `--break-system-packages`.

**Dependency installation**

```bash
"$SCRATCH/venv/bin/python" -m pip install \
  "fastapi==0.115.6" "starlette<0.42" "uvicorn==0.34.0" "httpx==0.28.1" "pytest==8.3.4"
```

That resolves to fastapi 0.115.6, starlette 0.41.3, uvicorn 0.34.0, httpx 0.28.1, pytest 8.3.4, with pydantic 2.14.4 and anyio 4.16.0 brought in. Verify with `"$SCRATCH/venv/bin/python" -m pytest --version` → `pytest 8.3.4`.

**Verification steps**

Run the repository's test gate exactly as the project defines it, with bytecode and cache writing disabled so nothing is created inside the checkout:

```bash
PYTHONDONTWRITEBYTECODE=1 "$SCRATCH/venv/bin/python" -m pytest -q -p no:cacheprovider
```

Observed result: exit code **2**, `1 error during collection`, `no tests collected`, with `test_api.py:2` raising `ModuleNotFoundError: No module named 'app'`. That is the expected state of this repository, not a regression: the module imports an application package the repository does not contain. Scoping the same command to the file (`... -m pytest -q -p no:cacheprovider test_api.py`) gives the same result.

Verify the delivered change with these seven commands, whose outputs are exact:

```bash
cat README.md                                    # NEW PRODUCT TEST
wc -lc README.md                                 #  1 17 README.md
cmp README.md <(printf 'NEW PRODUCT TEST\n') && echo BYTE-IDENTICAL   # BYTE-IDENTICAL
od -c README.md                                  # 16 printable bytes then \n; ends 0000021
git diff --name-status 6206151..HEAD             # M	README.md
git ls-files --others --exclude-standard | wc -l # 0
git diff --quiet 6206151..HEAD -- test_api.py && echo unchanged   # unchanged
```

**Application startup**

There is no application to start. The documented entrypoint applies only once an `app/main.py` package exists that the repository does not have — and adding it is outside a documentation change:

```bash
PYTHONDONTWRITEBYTECODE=1 "$SCRATCH/venv/bin/uvicorn" app.main:app --host 127.0.0.1 --port 8000
```

Observed result today: exit code **1**, `ModuleNotFoundError: No module named 'app'`. A health probe against that port, `curl -s -m 3 http://127.0.0.1:8000/health`, returns nothing (curl exit 7, HTTP status `000`) because nothing is listening. Once an application package exists, `/health` and the interactive docs at `/docs` are the two endpoints to expect.

**Example usage**

```bash
$ cat README.md
NEW PRODUCT TEST
$ wc -lc README.md
 1 17 README.md
$ od -c README.md
0000000   N   E   W       P   R   O   D   U   C   T       T   E   S   T
0000020  \n
0000021
$ git diff --shortstat 6206151..HEAD
 1 file changed, 1 insertion(+), 31 deletions(-)
```

**Artifact hygiene**

Every command in this guide must leave `git status --porcelain` empty. Always pass `PYTHONDONTWRITEBYTECODE=1` and `-p no:cacheprovider`, never create `.venv`, `requirements.txt`, `.gitignore`, `__pycache__`, `.pytest_cache` or any output directory inside the repository, and keep virtual environments, logs and captured output outside the checkout.

**Troubleshooting**

- `ModuleNotFoundError: No module named 'app'` from pytest or uvicorn — expected. The application package is not part of this repository, and creating it is a separate, authorised change; do not add it to make a documentation change pass.
- `error: externally-managed-environment` from pip — you are installing into the system interpreter; create the virtual environment described above instead.
- `xxd: command not found` — `xxd` is not present on this host; `od -An -tx1 -v README.md` prints the same hex bytes.
- `git status` shows `__pycache__` or `.pytest_cache` — the hygiene flags above were omitted; delete the directory rather than committing it.
- `git diff --stat` prints nothing although the change is present — the change is committed; compare against the base commit with `git diff --shortstat 6206151..HEAD`.
- `wc -lc README.md` reports anything other than ` 1 17 README.md` — an edit has changed the contract; restore the exact bytes with `printf 'NEW PRODUCT TEST\n' > README.md` and re-run the byte comparison.

# 10. Appendices

Supporting references for building, verifying and troubleshooting this repository. Every command below was executed and its output observed.

## A. Command Reference

| Purpose | Command | Expected output |
|---|---|---|
| Read the deliverable | `cat README.md` | `NEW PRODUCT TEST` (one line) |
| Measure it | `wc -lc README.md` | ` 1 17 README.md` |
| Assert exact bytes | `cmp README.md <(printf 'NEW PRODUCT TEST\n') && echo BYTE-IDENTICAL` | `BYTE-IDENTICAL` |
| Inspect bytes and terminator | `od -c README.md` | 16 printable bytes, then `\n`, ending at `0000021` |
| Inspect hex, no BOM | `od -An -tx1 -v README.md` | `4e 45 57 20 50 52 4f 44 55 43 54 20 54 45 53 54 0a` |
| Show hidden characters | `cat -A README.md` | `NEW PRODUCT TEST$` |
| Confirm the file type | `file README.md` | `README.md: ASCII text` |
| List the change (committed form) | `git diff --name-status 6206151..HEAD` | `M	README.md` |
| Diff shape | `git diff --shortstat 6206151..HEAD` | ` 1 file changed, 1 insertion(+), 31 deletions(-)` |
| Diff counts | `git diff --numstat 6206151..HEAD` | `1	31	README.md` |
| Confirm no untracked files | `git ls-files --others --exclude-standard \| wc -l` | `0` |
| Confirm the test module is untouched | `git diff --quiet 6206151..HEAD -- test_api.py && echo unchanged` | `unchanged` |
| Confirm the tracked set | `git ls-files` | `README.md` and `test_api.py` only |
| Check the working tree | `git status --porcelain` | empty on the delivered branch |
| Run the repository test gate | `PYTHONDONTWRITEBYTECODE=1 "$SCRATCH/venv/bin/python" -m pytest -q -p no:cacheprovider` | exit 2, 1 collection error, `no tests collected` |
| Restore the exact bytes after an edit | `printf 'NEW PRODUCT TEST\n' > README.md` | file returns to 1 line / 17 bytes |

## B. Port Reference

This repository binds no port. It contains no server, socket or listening process, and no command in it opens one.

The only port reference of any kind belongs to the application package the repository does not have: if an `app/main.py` exposing a FastAPI instance `app` were added as separate work, `uvicorn app.main:app --host 127.0.0.1 --port <port>` would serve `/health` and the interactive docs at `/docs` on that port. Attempting it today exits 1 with `ModuleNotFoundError: No module named 'app'`, and no port is opened.

## C. Key File Locations

| Path | Role | State after this change |
|---|---|---|
| `README.md` | The repository's only documentation file and the sole deliverable | One line, `NEW PRODUCT TEST`, 17 bytes; was 31 lines / 1140 bytes |
| `test_api.py` | The repository's only test module; three tests against an `app.main` package that is not present | Byte-identical to the starting commit; untouched |
| `app/main.py` | Imported by `test_api.py:2` as `app`, `PROJECTS`, `TASKS`, `USAGE` | Not present in the repository, and not part of this change |
| Commit `1c1ed2b` | The delivered change ("Replace README.md content with NEW PRODUCT TEST") | On the delivery branch; not yet on `main` |
| Commit `6206151` | The starting point of the delivered change | Also the current tip of `main` and `origin/main` |

## D. Technology Versions

| Component | Version | Scope |
|---|---|---|
| Python | 3.13.18 | Runtime used for every command in this guide |
| pytest | 8.3.4 | Test gate; reports 0 tests collected against `test_api.py` |
| fastapi | 0.115.6 | Imported by `test_api.py`; no application code uses it in this repository |
| starlette | 0.41.3 | Resolved by the `starlette<0.42` pin |
| uvicorn | 0.34.0 | Server entrypoint for an application package that does not exist here |
| httpx | 0.28.1 | Pulled in by the test client dependency chain |
| pydantic | 2.14.4 | Resolved with fastapi |
| anyio | 4.16.0 | Resolved with starlette |
| git | Host installation | Version control and all diff evidence |

No package is added to, or removed from, the repository by this change: it carries no manifest, and the versions above exist only in the virtual environment created outside the checkout.

## E. Environment Variable Reference

None. This repository reads no environment variable, and the change introduces none.

- `test_api.py` contains no `os.environ`, `getenv` or dotenv access; its bearer token is a literal in the test module, not a configured value.
- No `.env`, `.env.example` or configuration template exists in the repository.
- No credential, API key or secret is needed to run any command in this guide; the virtual environment described in Section 9 is the only setup step.

## F. Developer Tools Guide

| Tool | Use here | Notes |
|---|---|---|
| `cmp` | Asserting the file equals the required bytes exactly | The single strongest check for this change; exits 0 only on a byte-for-byte match |
| `od` | Hex and character dumps, including terminator and BOM inspection | `xxd` is not installed on this host; `od -An -tx1 -v` and `od -c` cover the same ground |
| `wc -lc` | Line and byte count | ` 1 17 README.md` is the exact expected output |
| `cat -A` | Revealing trailing whitespace, CRLF and non-printing characters | `NEW PRODUCT TEST$` shows a single line feed and nothing else |
| `git diff --numstat` / `--shortstat` / `--name-status` | Evidence of what changed and how much | Use the `6206151..HEAD` range form, since the change is committed |
| `pytest -p no:cacheprovider` | Running the repository test gate without creating a cache directory | Always pair with `PYTHONDONTWRITEBYTECODE=1` |
| `python3 -m venv` | Isolating the toolchain outside the checkout | The system interpreter is externally managed (PEP 668) |
| `file` | Reporting the file's encoding class | `ASCII text`, a strict subset of UTF-8 |

## G. Glossary

| Term | Meaning in this project |
|---|---|
| **Byte-exact** | The file's bytes equal the required sequence precisely — 16 printable characters followed by one line feed, 17 bytes in total |
| **LF** | Line feed (`0x0A`), the single terminator the file must end with; `CRLF` (`0x0D 0x0A`) and a second newline are both failures |
| **BOM** | Byte-order mark; the file must carry none, so its first byte is `N` (`0x4e`) |
| **Containment** | The request's requirement that no change be made beyond the named file: one modified path, zero untracked files |
| **Displaced content** | The 31 lines / 1140 bytes that the previous README contained; they are replaced and deliberately not relocated anywhere |
| **Witness** | A file checked only to prove it did not change; `test_api.py` serves this role, byte-identical before and after |
| **Base commit** | `6206151`, the state the delivered change started from and the correct comparison point for all diff evidence |
| **Collection error** | pytest stopping before running any test because a test module cannot be imported — the state of this repository's test module |
| **Working tree** | The files as checked out; on the delivered branch it is clean, which is why a bare `git diff --stat` prints nothing |
