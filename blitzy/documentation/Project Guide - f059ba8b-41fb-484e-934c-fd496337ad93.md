# 1. Executive Summary

## 1.1 Project Overview

The request was to replace the entire content of the repository's root `README.md` with the single line `NEW PRODUCT TEST`, and to change nothing else. The repository holds two tracked files — `README.md` and `test_api.py` — and no manifest, build configuration, linter, CI workflow or application package. The work was one in-place documentation rewrite, plus proof that every other byte in the tree stayed as it was. Its readers are the repository's maintainers, and its correctness is a property of bytes rather than of runtime behaviour.

## 1.2 Completion Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion — 90% Complete
    "Completed Work (9h)" : 9
    "Remaining Work (1h)" : 1
```

| Metric | Value |
|---|---|
| Total Hours | 10 |
| Completed Hours (Baseline: Human with agentic-assist) | 9 |
| Remaining Hours | 1 |
| Completion | 90% — 9.0 ÷ (9.0 + 1.0) × 100 |

All nineteen requirements in scope are delivered and verified. The single remaining hour is the release step: merging commit `d4425cf` into `Wulf_dec09_lin` and re-running the acceptance checks on the merged result.

## 1.3 Key Accomplishments

- ✅ `README.md` holds exactly the required 17 bytes — `NEW PRODUCT TEST` plus one line feed, no BOM, no CR, no decoration.
- ✅ The former 1140-byte, 31-line README is gone entirely: one insertion, 31 deletions.
- ✅ Commit `d4425cf` changes one path; `test_api.py` is byte-identical at 743 bytes.
- ✅ The repository gained no path — no manifest, CI workflow, cache, virtual environment or backup.
- ✅ Both tracked files remain at mode 100644, with nothing created, deleted, renamed or re-cased.
- ✅ The bytes on disk are the committed bytes: `git hash-object README.md` equals the `HEAD` blob.
- ✅ 37 byte- and boundary-level checks pass; the content check rejects all 15 malformed variants tested against it.
- ✅ A clean clone of the delivered commit reproduces the same bytes, hashes and clean tree.

## 1.4 Critical Unresolved Issues

No requirement in scope remains open: 0 of 2. Three accepted caveats remain, each a consequence of what the request specified rather than a gap in it.

| Issue | Impact | Owner | ETA |
|---|---|---|---|
| The repository's test suite cannot be collected — `test_api.py:2` imports `app.main`, a package that appears in no commit | No executable verification exists for the code; any future change to the test module has no safety net | Repository owner | Before the next change to `test_api.py` |
| `README.md` is unguarded — no test, linter or CI job reads it | A future edit that keeps 17 bytes but changes their meaning would pass every available check | Repository owner | With the next authorised change |
| The install, run and test instructions the former README carried now exist only in git history (commits `55b28c2`, `6206151`) | A new reader has no entry point in the tree | Repository owner | With the next documentation change |

## 1.5 Access Issues

No access issues identified. Every check ran locally with no external service, credential or network dependency, and the seven environment secrets supplied to this project are consumed by nothing in the repository.

## 1.6 Recommended Next Steps

1. **[High]** Merge `d4425cf` into `Wulf_dec09_lin` and re-run both acceptance commands on the merged commit.
2. **[High]** Confirm the merged tree still holds two paths, with `README.md` at 17 bytes and `test_api.py` at its baseline hash.
3. **[Medium]** Decide whether to add an automated guard for `README.md`; it needs a new path this request did not permit.
4. **[Medium]** Decide the disposition of `test_api.py`: supply the `app` package, retire the module, or keep it as a fixture.
5. **[Low]** Re-author the install, run and test instructions as a separate document.

# 2. Project Hours Breakdown

## 2.1 Completed Work Detail

| Component | Hours | Description |
|---|---|---|
| README content replacement and byte-level verification | 3 | In-place truncating rewrite holding exactly the 17-byte literal; verified by byte map (`od`), size, line and word counts, encoding and BOM checks, whitespace census, decoration sweep and former-prose sweeps (`README.md:1`). Diff confirmed at one insertion and 31 deletions. |
| Change-set containment verification | 2 | Per-path blob and hash comparison against base commit `6206151`, tracked-inventory diff, mode and letter-case checks, create/delete/rename/move filters, residue and artifact sweeps, and a clean working tree with and without ignored paths (`test_api.py`). |
| Repository and scope analysis | 1.5 | Two-file inventory, search for any alternate README path, tree-wide search for a consumer of `README.md`, and confirmation that the `app` package and `requirements.txt` appear in no commit. |
| Environment isolation and suite baseline | 1.5 | Byte-exact toolchain kept entirely outside the checkout — bytecode prefix, pytest base temp directory and cache provider all redirected — so the repository gained no path; established the suite's collection result as the documented baseline. |
| Delivery verification and reproduction | 1 | Both acceptance commands, the on-disk-versus-committed-blob equality check, and a clean clone of the delivered commit made outside the checkout that reproduced the bytes, the hashes and the clean tree. |
| **Total** | **9** | Matches Completed Hours in Section 1.2. |

## 2.2 Remaining Work Detail

| Category | Hours | Priority |
|---|---|---|
| Path to production — merge commit `d4425cf` into `Wulf_dec09_lin` and re-run both acceptance checks on the merged commit | 0.5 | High |
| Path to production — post-merge confirmation on the target branch that the tree holds two paths, `README.md` at 17 bytes and `test_api.py` at its baseline hash | 0.5 | High |
| **Total** | **1** | Matches Remaining Hours in Section 1.2. |

No requirement in scope carries remaining hours, because none is partly delivered. The three open caveats in Section 1.4 are decisions rather than implementation: each would require a new path or a change to `test_api.py`, both of which this request explicitly forbade, so they are not counted here and are carried in Sections 6 and 8 instead.

# 3. Test Results

Every figure below comes from checks executed against this checkout. 37 byte- and boundary-level checks were run in total and all 37 passed; the repository's own test suite was also run, and its result is stated below exactly as it behaved.

| Area / Category | Framework | Tests | Passed | Failed | Coverage | What This Proves |
|---|---|---|---|---|---|---|
| README content bytes | shell byte checks (`cmp`, `wc`, `od`) | 6 | 6 | 0 | n/a | The file sits at its own path and holds exactly the required 17 bytes on one line, with no leading whitespace |
| Encoding and decoration | shell (`od`, `tr`, `grep`) | 7 | 7 | 0 | n/a | ASCII within UTF-8, no BOM, no CR, one trailing line feed, exactly two single spaces, no markup of any kind |
| Former content removal | `grep` sweeps, in the file and tree-wide | 2 | 2 | 0 | n/a | Nothing of the 1140-byte, 31-line prose survives anywhere in the tree |
| Committed-blob identity | `git hash-object`, `git cat-file` | 2 | 2 | 0 | n/a | The bytes on disk are the bytes in commit `d4425cf`, and that blob is 17 bytes |
| Change-set containment | git plumbing plus `md5sum` | 10 | 10 | 0 | n/a | One path changed; `test_api.py` byte-identical; the two-path inventory preserved, both files at mode 100644 |
| Manifest, CI and artifact sweep | `find` plus 29 existence probes | 9 | 9 | 0 | n/a | The repository gained no path — no manifest, lockfile, CI workflow, cache, virtual environment, backup or log |
| End-to-end reproduction | `git clone` outside the checkout, same checks | 1 | 1 | 0 | n/a | A clean clone of the delivered commit reproduces the 17 bytes, both file hashes and a clean working tree |
| Repository test suite | pytest 9.2.0 | 0 collected (1 module, 3 test functions) | 0 | 0 tests (1 collection error) | No coverage tool configured in the repository | Nothing is proven by this row: collection stops at `test_api.py:2` on `ModuleNotFoundError: No module named 'app'`, so no test in the repository has ever executed |

The suite run gave, exactly as observed: exit status 2, `1 error during collection`, `ERROR test_api.py`, and `--collect-only` confirming `no tests collected, 1 error`. The module defines three test functions — `test_health_endpoint`, `test_owner_can_create_and_list_project` and `test_missing_token_is_rejected` — none of which is reached.

**Not Covered**

- **Nothing in the repository asserts the content of `README.md`.** The delivered bytes were verified once, by hand-run checks; no test, linter or CI job reads the file, so a later edit would not be caught.
- **All three test functions in `test_api.py` are unexecuted.** They import an application package that appears in no commit, so the suite cannot collect in any environment built from this repository.
- **The HTTP surface the tests describe has never been exercised:** `GET /health`, `POST /projects`, `GET /projects`, and the 401 returned for a missing bearer token. No implementation of any of these routes exists in the tree.
- **Start-up and serving are unverified.** `python -m uvicorn app.main:app` exits 1 with `ModuleNotFoundError: No module named 'app'`; there is no application to start.
- **No coverage measurement and no security or dependency scan exists**, because the repository configures neither, and no dependency is declared.
- **A human should test, before release:** the byte-exact content command, the boundary commands, and — if the application package is ever supplied — the three test functions above, which are the only executable description of the intended service behaviour.

# 4. Runtime Validation & UI Verification

- ✅ **File content delivery** — the file was read back and compared with the required literal: no output, exit 0, and 17 bytes.
- ✅ **Committed state** — the bytes on disk equal the `HEAD` blob of `d4425cf`, and the commit carries exactly one path.
- ✅ **Working tree cleanliness** — `git status --porcelain --untracked-files=all` empty before and after every check, and also with `--ignored`.
- ✅ **Hashes of the untouched file** — `test_api.py` at 743 bytes and md5 `539fbb0be59c2a09e2882dc92066f2eb` on disk and in the commit.
- ✅ **Clean-clone reproduction** — a clone of the delivered commit, made outside the checkout, reproduced the 17 bytes, both hashes and a clean tree.
- ✅ **Check isolation** — bytecode, temporary and cache locations were kept outside the checkout, and the tree still holds exactly two files.
- ❌ **Application start-up** — never achieved: `python -m uvicorn app.main:app` exits 1 with `ModuleNotFoundError: No module named 'app'`.
- ❌ **HTTP routes** — `GET /health`, `POST /projects`, `GET /projects` and the 401 for a missing bearer token were never exercised; nothing in the tree implements them.
- ❌ **Rendered documentation page** — never served; with no application package there is no FastAPI surface to open.
- ⚠ **Automatic guard on the delivered file** — absent, so the content is verified but not protected against a later edit.

Nothing was exercised at runtime beyond the file system and git, because the delivered change has no runtime behaviour: it is 17 bytes of static text that the repository never reads, renders, serves or executes. No server was started, no port was bound and no browser surface was opened. The application the tests describe is not runnable in this repository at all — the `app` package it imports appears in no commit, before or after this change — so its start-up, its routes and its generated documentation page remain unverified and are recorded as open items in Section 1.4.

# 5. Compliance & Quality Review

## 5.1 Compliance Matrix

| # | Deliverable | Requirement | Status | Progress |
|---|---|---|---|---|
| 1 | File content | Root `README.md` reads `NEW PRODUCT TEST` as its entire content | ✅ Pass | 100% |
| 2 | Byte length | Exactly 17 bytes: 16 characters plus one trailing line feed | ✅ Pass | 100% |
| 3 | Encoding | UTF-8 without BOM, no CR byte, exactly one trailing newline | ✅ Pass | 100% |
| 4 | Presentation | No Markdown or shell syntax, no heading marker, quotes, colon, period or blank line; three upper-case words, single-spaced | ✅ Pass | 100% |
| 5 | Replacement completeness | The former 1140-byte, 31-line prose is removed wholesale — not appended, prepended or headed | ✅ Pass | 100% |
| 6 | Untouched code file | `test_api.py` byte-identical at 743 bytes and md5 `539fbb0be59c2a09e2882dc92066f2eb` | ✅ Pass | 100% |
| 7 | Change-set boundary | One path changed; nothing created, deleted, renamed, moved or re-cased | ✅ Pass | 100% |
| 8 | Tree integrity | Two tracked paths and mode 100644 preserved on both files | ✅ Pass | 100% |
| 9 | No new configured path | No dependency, manifest, lockfile, CI workflow, build file or generated document | ✅ Pass | 100% |
| 10 | No residue | No cache, log, backup or temporary artifact; working tree clean with and without ignored paths | ✅ Pass | 100% |
| 11 | Absent subsystem | The `app` package and `requirements.txt` remain absent, as required, and appear in no commit | ✅ Pass | 100% |
| 12 | Content quality and security | No technical claim remains to fall stale; no secret, no executable surface, no input path | ✅ Pass | 100% |

## 5.2 AAP & Rule Divergences and Gaps

No divergences from the agreed scope or the user's rules were identified.

| What the Plan or Rule Required | What Was Delivered Instead | Why It Diverged | Impact | Remediation |
|---|---|---|---|---|
| — | — | — | — | None required |

The basis for that conclusion is that every requirement in scope is satisfied as written and no user-specified rule exists for the work to depart from: no rule text accompanied the request, and no rule artefact exists in the tree. Two outcomes could read as departures but are the opposite of them. The removal of all former README prose is precisely what "file content to read `NEW PRODUCT TEST`" requires, since the phrase predicates the whole content. Leaving `test_api.py` uncollectable is likewise required: the request forbids changing the code, and the work was confined to `README.md`, so supplying the imported `app` package would have been a second change to the repository. No design decision was taken that the agreed plan had not sanctioned, and no requirement was set aside in favour of a different outcome.

# 6. Risk Assessment

| Risk | Category | Severity | Probability | Mitigation | Status |
|---|---|---|---|---|---|
| `README.md` is unguarded: no test, linter or CI job reads it, so an edit that keeps 17 bytes while changing their meaning passes every available check | Technical | Medium | Medium | Add a content assertion or a CI job when a new path is authorised; until then re-run the byte comparison after any edit to the file | Open |
| The test suite cannot collect — `test_api.py:2` imports `app.main`, which appears in no commit — so no executable check protects the code or the surface it describes | Technical | High | High | Supply the `app` package and a requirements manifest under a separate change, or retire the module deliberately | Open |
| Byte-exactness depends on line-ending normalisation staying off; there is no `.gitattributes` today, and a future attributes file or a Windows checkout with `autocrlf=true` would change the working-tree bytes | Technical | Low | Low | Keep normalisation disabled, or commit an attributes file under a new authorisation | Monitor |
| No manifest or version pin exists, so reproducing the toolchain that was used (Python 3.13, pytest 9.2, FastAPI 0.168) relies on knowledge held outside the repository | Technical | Low | Medium | Add a pinned manifest if the suite is ever to run | Accepted |
| The install, run and test instructions now exist only in git history; the tree cannot onboard a reader | Operational | Medium | Certain | Re-author operator documentation as a separate document; it cannot live in `README.md` | Accepted |
| Nothing in the repository can be started, served or deployed, so no runtime behaviour can be validated before or after a change | Operational | Medium | Certain | Treat changes here as content-only and deploy nothing from this repository | Accepted |
| The old README text may be referenced outside the repository — bookmarks or wiki links to the documented run commands — in a way the tree cannot reveal | Integration | Low | Low | Announce the content change to readers who relied on the previous text | Accepted |
| Absence of any automated check that could detect tampering with the delivered file | Security | Low | Low | The guard described in the first row covers this risk as well; the file itself carries no input, execution path or secret | Accepted |

# 7. Visual Project Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Hours Breakdown
    "Completed Work (9h)" : 9
    "Remaining Work (1h)" : 1
```

| View | Value |
|---|---|
| Completed hours | 9 of 10 |
| Remaining hours | 1 of 10 |
| Completion | 90% |
| Requirements in scope delivered and verified | 19 of 19 |
| Requirements in scope still open | 0 of 2 requirement areas (content, containment) |
| Code and boundary checks passed | 37 of 37 |
| Repository tests executed | 0 — collection blocked at `test_api.py:2` |

| Remaining Work by Category | Hours | Priority |
|---|---|---|
| Path to production — merge and re-run acceptance checks | 0.5 | High |
| Path to production — post-merge confirmation on the target branch | 0.5 | High |
| **Total remaining** | **1** | — |

The distribution is concentrated by design: the delivered change is a single documentation literal, so the completed hours sit almost entirely in verification rather than implementation, and the only work still outstanding is moving the commit onto the target branch and confirming the result there.

# 8. Summary & Recommendations

The repository's root `README.md` now reads `NEW PRODUCT TEST` and nothing else: 17 bytes, one trailing line feed, UTF-8 without BOM, no decoration. Every other byte in the tree is what it was before the change. Commit `d4425cf` touches one path, replaces 31 lines with one, and leaves `test_api.py` byte-identical at 743 bytes and md5 `539fbb0be59c2a09e2882dc92066f2eb`. The repository gained no file at all — no manifest, lockfile, CI workflow, cache, virtual environment or backup — and its tracked inventory is still the same two files at mode 100644. The change is therefore 90% complete: 9 of 10 hours delivered, with 1 hour of release work outstanding.

What was exercised to prove it is byte- and boundary-shaped, which is the only shape this deliverable has. 37 checks were run against the tree and all 37 passed: the content was compared against the required literal, the byte map and encoding were read, the absence of decoration and of every former prose token was swept for both in the file and tree-wide, the on-disk bytes were matched against the committed blob, the change set was compared path by path against base commit `6206151`, and a clean clone of the delivered commit made outside the checkout reproduced the same bytes, the same hashes and the same clean working tree. The content check is discriminating rather than permissive: it rejected all 15 malformed variants it was tested against, including the ambiguous ones that share the same 17-byte length, an appended copy of the old prose, a doubled trailing newline and a look-alike non-ASCII character.

Three things are not covered, and each follows directly from what the request specified. The repository's test suite cannot collect — `test_api.py:2` imports `app.main`, a package that appears in no commit — so the three test functions it defines have never run and the HTTP routes they describe have never been exercised. Nothing in the repository asserts the content of `README.md`, so the delivered bytes are verified once but not protected afterwards. And the install, run and test instructions the former README carried now exist only in git history, which is exactly what replacing the file's whole content required, but leaves a new reader without an entry point.

The critical path to production is short and administrative: merge `d4425cf` into `Wulf_dec09_lin`, re-run the two acceptance commands on the merged commit, and confirm on the target branch that the tree still holds two paths with `README.md` at 17 bytes and `test_api.py` at its baseline hash. That is the 1 remaining hour. Success is measured by four figures — 17 bytes, one changed path, two tracked files, and a clean working tree — all of which already hold on the delivered commit.

Production readiness, in the sense of a deployable service, does not apply: this repository holds no runnable application and nothing in it should be deployed. Readiness for its actual purpose — a repository whose README carries the label the owner asked for, with nothing else disturbed — is complete pending the merge. The follow-on work worth scheduling is the guard on the file, the disposition of the uncollectable test module, and separate operator documentation; each needs a decision and a new authorisation, because this request allowed no other change and no new path.

# 9. Development Guide

## 9.1 System Prerequisites

- **Python 3.13** — the checks were run with 3.13.18. This is the only language runtime the repository needs.
- **pytest 9.2.0** available to that interpreter, together with **FastAPI 0.168.1**, **Starlette 1.10.0**, **Pydantic 2.14.4**, **httpx 0.29.0** and **uvicorn 0.58.0** — the libraries `test_api.py` imports, whether or not the module can currently be collected.
- **git**, plus coreutils for `md5sum`, `cmp`, `wc` and `od`.
- No Node.js, database, message broker or container runtime is used. No network access is needed and no service must be running.

## 9.2 Environment Setup

Run everything from the repository root. Keep all scratch output outside the checkout, because the repository must not gain a path.

```bash
# from the repository root
export SCRATCH="$(mktemp -d)"          # outside the checkout
export PYTHONDONTWRITEBYTECODE=1       # no __pycache__ in the tree
export PYTHONPYCACHEPREFIX="$SCRATCH/pycache"
```

Also pass `-p no:cacheprovider` to pytest and `--basetemp="$SCRATCH/temp"`, and never create a virtual environment inside the checkout — any of those would add a path the repository is required not to have.

## 9.3 Dependency Installation

There is nothing to install from this repository: it holds no manifest, lockfile or requirements file, and the `requirements.txt` the former README named does not exist in any commit. Provide the toolchain from your own environment and confirm it:

```bash
python -V                                            # Python 3.13.x
python -m pytest --version                           # pytest 9.2.0
python -c "import fastapi, starlette, pydantic, httpx, uvicorn; print('ok')"
```

## 9.4 Application Startup

There is no application to start. `test_api.py` imports `app.main`, and the `app` package appears in no commit:

```bash
python -m uvicorn app.main:app
```

The command exits 1 with `ModuleNotFoundError: No module named 'app'`. That is the expected state of this repository, not a setup fault — nothing in the tree binds a port or serves a route today. If the package is supplied later, `python -m uvicorn app.main:app --port 8000` would serve `GET /health`, `POST /projects` and `GET /projects` as the tests describe them, with generated documentation at `/docs`.

## 9.5 Verification Steps

Each command below was run against the delivered tree; the comment states the result it must produce.

```bash
printf 'NEW PRODUCT TEST\n' | cmp - README.md    # no output, exit 0
wc -c < README.md                                # 17
od -An -tx1 README.md                            # 4e 45 57 ... 54 45 53 54, then 0a
git cat-file -s HEAD:README.md                   # 17
git hash-object README.md                        # equals git rev-parse HEAD:README.md
git show --pretty=format: --name-only HEAD       # README.md, and nothing else
md5sum test_api.py                               # 539fbb0be59c2a09e2882dc92066f2eb
git diff 6206151 HEAD --quiet -- test_api.py; echo $?   # 0
git status --porcelain --untracked-files=all     # empty
```

## 9.6 Example Usage

Running the repository's test suite exactly as isolated above:

```bash
PYTHONDONTWRITEBYTECODE=1 PYTHONPYCACHEPREFIX="$SCRATCH/pycache" \
  python -m pytest test_api.py -q -p no:cacheprovider --basetemp="$SCRATCH/temp"
echo "exit=$?"
```

Observed result: `1 error during collection`, `ERROR test_api.py`, `1 error in 0.46s`, `exit=2`. Adding `--collect-only` prints `no tests collected, 1 error`. Nothing is written into the checkout by either run.

Reading the delivered file, including its line endings and trailing whitespace:

```bash
cat -A README.md      # NEW PRODUCT TEST$
```

## 9.7 Troubleshooting

| Symptom | Cause | Resolution |
|---|---|---|
| `ModuleNotFoundError: No module named 'app'` when collecting or starting the application | The `app` package appears in no commit | Expected in this repository; do not create it to make a run pass unless the change in hand authorises it |
| `no tests collected, 1 error` | Collection fails at `test_api.py:2` before any test function is reached | Same as above; the three test functions cannot run |
| `cmp` differs at byte 1 | A BOM, heading marker or leading blank line was introduced | Rewrite the file: `printf 'NEW PRODUCT TEST\n' > README.md` |
| `cmp` reports `EOF on - after byte 17`, or differs at byte 17 | Two trailing newlines, a trailing space, a tab or CRLF endings | Rewrite as above and keep the single line feed |
| `wc -c` reports 18 or 20 instead of 17 | Trailing whitespace, CRLF conversion of the whole file, or a BOM | Rewrite as above; keep the file plain ASCII with one LF |
| `git status` shows untracked paths after a run | Bytecode, pytest cache or temp files were written inside the checkout | Remove them and re-run with `PYTHONDONTWRITEBYTECODE=1`, `PYTHONPYCACHEPREFIX`, `-p no:cacheprovider` and `--basetemp` outside the tree |
| `md5sum test_api.py` does not match the baseline | The code file was edited | Restore it: `git checkout 6206151 -- test_api.py` |

# 10. Appendices

## A. Command Reference

| Purpose | Command |
|---|---|
| Compare the file against the required literal | `printf 'NEW PRODUCT TEST\n' \| cmp - README.md` |
| Confirm the byte length | `wc -c < README.md` |
| Inspect the exact bytes | `od -An -tx1 README.md` |
| Show line endings and trailing whitespace | `cat -A README.md` |
| Read the size of the committed blob | `git cat-file -s HEAD:README.md` |
| Prove the disk bytes are the committed bytes | `git hash-object README.md` and `git rev-parse HEAD:README.md` |
| List the paths a commit changes | `git show --pretty=format: --name-only HEAD` |
| Show the change against the base commit | `git diff --numstat 6206151 HEAD` |
| Confirm the code file is untouched | `git diff 6206151 HEAD --quiet -- test_api.py; echo $?` |
| Hash the code file | `md5sum test_api.py` |
| Confirm nothing untracked remains | `git status --porcelain --untracked-files=all` |
| Run the suite without writing into the tree | `PYTHONDONTWRITEBYTECODE=1 PYTHONPYCACHEPREFIX="$SCRATCH/pycache" python -m pytest test_api.py -q -p no:cacheprovider --basetemp="$SCRATCH/temp"` |

## B. Port Reference

| Port | Used by | State |
|---|---|---|
| 8000 | The port the former README documented for `uvicorn app.main:app` | Nothing binds it; there is no application in the repository |
| — | Any other port | No service, database or broker is configured or used |

## C. Key File Locations

| Path | Role |
|---|---|
| `README.md` | The only documentation file; holds the 17-byte label `NEW PRODUCT TEST` (commit `d4425cf`) |
| `test_api.py` | The only code file; three pytest functions over a FastAPI test client, 743 bytes, md5 `539fbb0be59c2a09e2882dc92066f2eb`, last modified by commit `6206151` |
| `app/main.py`, `requirements.txt` | Referenced by `test_api.py` and by the former README, but present in no commit — absent by design |
| `.git/` | Repository metadata only; no other directory of repository content exists |

## D. Technology Versions

| Technology | Version | Note |
|---|---|---|
| Python | 3.13.18 | The interpreter the checks were run with |
| pytest | 9.2.0 | Runs the suite; collection currently fails |
| FastAPI | 0.168.1 | Imported by `test_api.py`, not installed by the repository |
| Starlette | 1.10.0 | Transitive dependency of FastAPI |
| Pydantic | 2.14.4 | Transitive dependency of FastAPI |
| httpx | 0.29.0 | Required by the FastAPI test client |
| uvicorn | 0.58.0 | ASGI server named by the former README |
| git | Any current release | Used for every boundary check |

## E. Environment Variable Reference

The repository reads no environment variable, and nothing in the tree references one. Seven secrets are supplied to this project — `API_KEY`, `DB_URL`, `broken_vpn`, `cert64`, `json64`, `reg64`, `structured` — and are consumed by nothing here; none is needed to run the checks, and none should be required to work on the repository.

## F. Developer Tools Guide

- **Isolation flags.** `PYTHONDONTWRITEBYTECODE=1` stops `__pycache__` appearing; `PYTHONPYCACHEPREFIX` moves any bytecode elsewhere; `-p no:cacheprovider` stops pytest writing `.pytest_cache`; `--basetemp` keeps temporary files out of the default location inside the checkout. All four matter here because the repository must gain no path.
- **Byte comparison.** `cmp` is the decisive tool for this deliverable: it reports the first differing byte, so a BOM, a heading marker, a doubled newline or a look-alike character is located immediately. `wc -c` alone is not sufficient — a variant of the same length still differs.
- **Hash comparison.** `git hash-object README.md` against `git rev-parse HEAD:README.md` proves the working copy and the committed blob agree; `md5sum` gives the same continuity signal for the untouched code file.

## G. Glossary

| Term | Meaning |
|---|---|
| Literal | The exact required content: `NEW PRODUCT TEST` followed by a single line feed |
| Line feed (LF) | The single `0x0a` byte that terminates the file's only line |
| BOM | A byte-order mark; absent here, which is why the first bytes are `4e 45 57` |
| CRLF | Windows line ending (`0d 0a`); would make the file 18 bytes and fail the comparison |
| Blob | The object git stores for a file's contents; `HEAD:README.md` is this repository's 17-byte blob |
| Collection error | pytest failing to import a test module, so no test runs; caused here by the absent `app` package |
| Tracked path | A file recorded in the index; this repository has exactly two |
| Change set | The set of paths a commit modifies; here, only `README.md` |
| Baseline commit | `6206151`, the commit the delivered change is measured against |
