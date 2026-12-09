# 1. Executive Summary

## 1.1 Project Overview

Two plain-text endpoints on one Node.js process: `GET /good-evening` answers `200` with `Content-Type: text/plain` and the 12-byte body `Good evening`, while `GET /hello-world` keeps answering `Hello world` on port 3000. It runs on Node's built-in `http` module — no dependency, framework, manifest or configuration — and a five-case `node:test` suite proves the response contract and the preserved route over a real socket. Its audience is developers and automated checks needing a deterministic, byte-exact greeting.

## 1.2 Completion Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion — 57% Complete
    "Completed Work (14h)" : 14
    "Remaining Work (10.5h)" : 10.5
```

Completion is hours-based, covering the agreed scope plus the path to production: **14 h completed of 24.5 h total = 57% complete**. All eight requested capabilities are delivered and verified (2.1); the 10.5 h remaining is production readiness (2.2).

| Metric | Hours |
|---|---|
| Total Hours | 24.5 |
| Completed Hours (Baseline: Human with agentic-assist) | 14 |
| Remaining Hours | 10.5 |

## 1.3 Key Accomplishments

- `GET /good-evening` answers `200`, `text/plain` and exactly the 12-byte body (`server.js:11-15`).
- `GET /hello-world` stays at `200` / `text/plain` / `Hello world`, pinned by its own test.
- Every unmatched path and non-`GET` method reaches one shared `404 Not Found`.
- Five acceptance tests pass under both documented commands: `# tests 5 / # pass 5 / # fail 0`.
- The module exports an unbound `http.Server`, so tests bind an ephemeral loopback port, never 3000.
- Zero dependencies, no manifest, two pure file additions; `README.md` and `test_api.py` byte-unchanged.

## 1.4 Critical Unresolved Issues

All eight requested capabilities are delivered and verified — **0 of 8** open. **7 of 7** production-readiness items remain open; none blocks the endpoints.

| Issue | Impact | Owner | ETA |
|---|---|---|---|
| Acceptance coverage gap — the shared 404's status and body are pinned by no test (1) | A regression in the fallback passes the suite silently | Repository owner | Before first release gate |
| Acceptance coverage gap — non-`GET` method discipline is pinned by no test (1) | A method-handling regression passes the suite | Repository owner | Before first release gate |
| Acceptance coverage gap — the port-3000 startup path is pinned by no test (1) | A broken startup path is caught only by a manual run | Repository owner | Before first release gate |
| Acceptance coverage gap — response-pattern parity between the routes is asserted nowhere (1) | Branch drift is undetectable by the suite | Repository owner | Before first release gate |
| `README.md` documents a Python fixture whose package and manifest exist in no commit (1) | Anyone following the documented install, run or test steps fails on the first run | Repository owner | Before first release gate |
| The Node 22+ floor is recorded nowhere in the repository (1) | A host below Node 22 fails the suite with no explanatory message | Release engineer | Before deployment |
| No startup-failure or liveness signal; an occupied port exits on an unhandled `EADDRINUSE` (1) | Deployment cannot confirm liveness, and a busy port gives no operator-facing message | Release engineer | Before deployment |

## 1.5 Access Issues

No access issues identified: no credential, third-party service or network egress is involved, and runtime, ports and repository were all available.

## 1.6 Recommended Next Steps

1. [High] Close the four acceptance-suite blind spots — the shared 404, non-`GET` discipline, the port-3000 startup path and header-set parity (3 h).
2. [High] Reconcile `README.md` with the checkout, restoring the documented fixtures or correcting the path (3 h).
3. [Medium] Record and enforce the Node 22+ runtime floor where an operator sees it (1 h).
4. [Medium] Give a busy port one operator-facing message and a non-zero exit (1.5 h).
5. [Low] Add a startup confirmation and a liveness signal for deployment checks (2 h).

# 2. Project Hours Breakdown

## 2.1 Completed Work Detail

| Component | Hours | Description |
|---|---|---|
| HTTP routing surface and response contract | 3.5 | One `requestHandler(req, res)` in `server.js` holding the exact-match `GET /good-evening` branch (`server.js:11-15`), the shared terminal 404 default (`server.js:17-18`), `node:http` as the only framework, `PORT = 3000` as a literal, and branch parity by construction — the two branches differ only in the path and body literals. Delivers the route definition, handler, response pattern, registration order and framework requirements. |
| Frozen `/hello-world` reference route | 1.0 | The reference branch authored at the stated contract and subsequently never edited (`server.js:6-10`): `200`, `text/plain`, `Hello world`, no trailing newline. Delivers the preserved-route requirement. |
| Server lifecycle, module export and direct-run startup | 2.0 | `http.createServer(requestHandler)` constructed at module scope, `if (require.main === module) { server.listen(PORT); }`, three-key export `{ server, requestHandler, PORT }`, silent startup (`server.js:21-27`). Delivers the startup and export requirements. |
| Acceptance suite | 3.0 | `test/good-evening.test.js` — five `node:test` cases on `node:assert/strict`, one `before` binding `listen(0, '127.0.0.1')` and reading `server.address().port`, one `after` calling `closeAllConnections()` then `close()`, twelve exact-equality assertions covering status, exact body, exact content type, the preserved route and a listening server with both routes. |
| Behavioural verification of the running service | 3.5 | The service driven over the wire: both routes' status, header set and byte-exact bodies; the 404 default across unmatched paths and every non-`GET` method; URL variants, concurrency and stability; direct-run startup on the literal port with silent streams; handler reuse from a second server. |
| Delivery hygiene and scope discipline | 1.0 | Two pure file additions (75 insertions, 0 deletions), the reference files left byte-identical, and no manifest, configuration, CI, container, lint or documentation file introduced. |
| **Total** | **14** | |

## 2.2 Remaining Work Detail

| Category | Hours | Priority |
|---|---|---|
| Automated coverage for the four behaviours no test exercises — the shared 404's status and body, non-`GET` method discipline, the port-3000 startup path, and header-set parity between the routes | 3.0 | High |
| Repository documentation reconciliation — `README.md:12-22` documents `pip install -r requirements.txt`, `uvicorn app.main:app` and `pytest -q` for a package and manifest that exist in no commit | 3.0 | High |
| Runtime floor recorded and enforced — the Node 22+ requirement appears nowhere in the repository, so a host below Node 22 fails at `require('node:test')` or the first global `fetch` without explanation | 1.0 | Medium |
| Startup failure handling — an occupied port exits with an unhandled `EADDRINUSE` and no operator-facing message | 1.5 | Medium |
| Operational visibility — a startup confirmation and a liveness signal so a deployment can be checked without curling a business route | 2.0 | Low |
| **Total** | **10.5** | |

# 3. Test Results

Every figure below was produced by running the suite on the checked-out tree at `c196038` with Node `v22.23.5`.

| Area / Category | Framework | Tests | Passed | Failed | Coverage | What This Proves |
|---|---|---|---|---|---|---|
| `GET /good-evening` response contract — status, exact body, exact content type (`test/good-evening.test.js:17-31`) | `node:test` + `node:assert/strict` | 3 | 3 | 0 | `server.js` 81.48% line / 71.43% branch / 100% functions; suite file 100% | The new route answers `200` with `Content-Type: text/plain` and exactly the 12-byte body `Good evening` over a real socket, and the header assertion is paired with a status assertion so it cannot pass on a fallback response |
| Preserved `GET /hello-world` contract (`test/good-evening.test.js:33-38`) | `node:test` + `node:assert/strict` | 1 | 1 | 0 | same run | The reference route still answers `200`, `text/plain` and `Hello world`, and the test fails if any one of the three changes |
| Startup — exported server listening with both routes registered (`test/good-evening.test.js:40-48`) | `node:test` + `node:assert/strict` | 1 | 1 | 0 | same run | The module's export binds on an ephemeral loopback port and both branches answer, so the module wiring and dispatch chain are proven rather than assumed |
| **Total** | | **5** | **5** | **0** | `server.js` 81.48% line / 71.43% branch; all files 93.33% line / 88.24% branch | |

Both documented command forms were executed and both are green with identical counts and exit code 0: `node --test test/good-evening.test.js` (`# tests 5 / # suites 0 / # pass 5 / # fail 0`, ~126 ms) and bare `node --test` (`# tests 5 / # pass 5 / # fail 0`, ~142 ms). The suite binds an ephemeral loopback port, so it passes whether or not a server holds port 3000. No other automated test exists in the repository, and no coverage threshold is configured — the percentages are informational.

**Not Covered**

- **The shared 404 default (`server.js:17-18`).** No test asserts its status or body; a change to the 404 body leaves the suite green. Before release, a human should assert that an unmatched path answers `404` with the body `Not Found`.
- **Non-`GET` method discipline.** No test sends `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` or `HEAD`; each should be verified to reach the same shared 404 as an unmatched path, on both routes.
- **The port-3000 direct-run startup path (`server.js:23-25`).** The suite binds an ephemeral port by design and never enters the `require.main === module` guard — these are two of the lines coverage reports as unexecuted. A human should start `node server.js` and run both acceptance curls.
- **Response-pattern parity.** No test compares the two routes' header sets, header order or response idiom, so a divergence between the branches would not be caught; both header dumps should be compared once the `Date` line is normalised.
- **The Python fixture suite (`test_api.py`).** It cannot run in this checkout — it imports `app.main` and `fastapi`, neither of which exists in any commit — so it was not executed and contributes nothing to the results above.

# 4. Runtime Validation & UI Verification

- ✅ **`GET /good-evening`** — answers `200`, `Content-Type: text/plain` with no `; charset=` suffix, and exactly the 12-byte body `Good evening`; framing is `Transfer-Encoding: chunked` with no `Content-Length`. Confirmed over `curl` on the literal port and in a real headless Chrome, where `document.contentType` reported `text/plain`.
- ✅ **`GET /hello-world`** — answers `200`, `text/plain` and exactly the 11-byte body `Hello world`; its header set is identical to the new route's once the `Date` line is normalised.
- ✅ **Shared 404 default** — an unmatched path, `POST /good-evening` and `HEAD /good-evening` each answer `404` with the 9-byte body `Not Found`; Chrome renders that body as a plain-text document rather than substituting a browser error page.
- ✅ **Direct-run startup** — `node server.js` binds the literal port 3000, stays up, and writes nothing to stdout or stderr across a full session of requests.
- ✅ **Module import and handler reuse** — `require('./server')` yields `{ server, requestHandler, PORT }` with `server.listening === false` and binds nothing; a second `http.createServer(requestHandler)` on an ephemeral port answers both routes and the 404 with no wiring change.
- ✅ **Browser view** — every response is served and rendered as an unstyled plain-text document, with no subresource requests and zero console errors on the two `200` paths.
- ⚠ **Busy-port startup** — with port 3000 already held, `node server.js` exits `1` on an unhandled `'error'` event with a Node stack trace on stderr; no message names the collision or what an operator should do about it.
- ❌ **Never exercised at runtime** — there is no authentication, persistence, outbound integration or configuration surface to exercise, because none exists by design. The Python fixture was never run: `test_api.py` imports an `app.main` package and a `requirements.txt` that its own README names, and neither exists in any commit, so no runtime state for it could be reached.

# 5. Compliance & Quality Review

## 5.1 Compliance Matrix

| # | Deliverable | Benchmark | Verified Status | Evidence |
|---|---|---|---|---|
| 1 | `GET /good-evening` route definition | Exact method-and-path matching — no prefix, regex or decoded match | ✅ PASS | `server.js:11`; every URL variant falls to the shared 404 |
| 2 | Handler response contract | `200`, `Content-Type: text/plain` with no charset, byte-exact 12-byte body, no trailing newline | ✅ PASS | `server.js:12-13`; body measured at 12 bytes over the wire |
| 3 | Response-pattern parity with the reference route | Same handler signature and response sequence; the two branches differ only in the path and body literals | ✅ PASS | `server.js:6-10` versus `:11-15`, identical after substituting the two literals |
| 4 | Route registration and shared fallback | New branch registered second, before a single shared 404 that is never duplicated | ✅ PASS | `server.js:6 → :11 → :17-18`; one `writeHead(404)` in the file |
| 5 | Framework and dependency discipline | One framework (`node:http`), zero dependencies, no manifest | ✅ PASS | `server.js:1,21`; no `package.json`, lock file or `node_modules` in the tree |
| 6 | Preserved `GET /hello-world` contract | `200`, `text/plain`, `Hello world`, pinned by a test that fails on any of the three | ✅ PASS | `server.js:6-10`; `test/good-evening.test.js:33-38` |
| 7 | Acceptance suite | Five `node:test` cases, one runner, exact-equality assertions only, ephemeral loopback bind with clean teardown | ✅ PASS | `test/good-evening.test.js:1-48`; `# tests 5 / # pass 5 / # fail 0` |
| 8 | Server lifecycle and export | Server constructed at module scope and exported unbound; `listen` only under the direct-run guard; three-key export | ✅ PASS | `server.js:21-27`; import probe shows `listening === false` and three keys |
| 9 | Startup on the contract port | Literal port 3000, no environment variable, config file or flag; startup silent | ✅ PASS | `server.js:3,23-25`; direct run bound 3000 with 0 bytes on both streams |
| 10 | Scope discipline | Two pure file additions, reference files byte-identical, no manifest, config, CI, container, lint or documentation file | ✅ PASS | 75 insertions, 0 deletions, `A`/`A` name status; references unchanged |
| 11 | Static hygiene | Syntax-clean, no comments, no tabs or trailing whitespace, no `console`, `process.env` or `process.argv`, no `try`/`catch` | ✅ PASS | `node --check` exit 0 on both files; greps return 0 for each pattern |
| 12 | Security posture of the delivered surface | No request data read beyond method and URL; constant responses; no secret, no injection or reflection sink; no error disclosure | ✅ PASS | `server.js:5-18`; only `req.method` and `req.url`, compared with `===`; bodies are literals |

## 5.2 AAP & Rule Divergences and Gaps

Five divergences were identified; none blocks release. Two are sanctioned by the decisions that shaped the deliverable, one concerns delivery form, and two follow from the specified idiom itself.

| What the AAP/Rule Required | What Was Delivered Instead | Why It Diverged | Impact | Remediation |
|---|---|---|---|---|
| Use the same testing framework as the existing tests — the checkout's only suite is pytest (`test_api.py:1-4`) | `node:test` with `node:assert/strict` for the new suite (`test/good-evening.test.js:1-2`) | pytest cannot drive a Node process; the plan records the substitution and names the runner the runtime provides | Two test frameworks now coexist, and neither can exercise the other's subject | None — sanctioned; the substitution is the only workable one |
| Preserve the existing `GET /hello-world` behaviour exactly | The server and the `/hello-world` route were authored at the stated contract and frozen from that point (`server.js:6-10`) | No JavaScript file and no `/hello-world` route existed in any commit, so there was no implementation to preserve | "Preserved" means unchanged since creation, not unchanged against a predecessor that can be diffed | None in this repository — sanctioned; nothing here held a prior implementation to change |
| The acceptance evidence expects the two planned files to appear as untracked additions | They arrive as the branch's two committed additions (`a9f65af` for `server.js`, `1962c85` for the test file) | The work is delivered as commits rather than left in the working tree | The form of the repository-state check differs; its substance holds — two additions, no modification, references byte-identical, no manifest | None — confirm from the two-addition diff rather than `git status` |
| Each test asserts one fact | Test 3 asserts status and content type together (`test/good-evening.test.js:29-30`); test 4 asserts status, content type and body (`:35-37`) | The shared 404 sends the same `text/plain`, so a header-only assertion passes on a routing miss; the `/hello-world` test pairs all three and its content type must be pinned by that same test | Stronger discrimination than one fact per test; the suite remains five cases | None — sanctioned by the specified idiom |
| The terminal 404 written as one inline statement pair | Two source lines, separated from the `/good-evening` branch by one blank line (`server.js:16-18`) | The `writeHead`-then-`end` idiom is fixed and the two branches must be character-identical, so the terminal pair takes the same two-line form (`server.js:7-8`) | None — the response is byte-identical either way | None — sanctioned by the specified idiom |

**Preserving `GET /hello-world` when no such route existed.** The request treated `/hello-world` as a live endpoint whose behaviour had to survive untouched and instructed that it not be refactored. The checkout held only `README.md` and `test_api.py` — a two-file Python fixture whose own application package is absent from every commit — and no JavaScript at all. The route was therefore written once at exactly the stated contract and has not been edited since: `server.js:6-10` is byte-identical to its original commit, and `test/good-evening.test.js:33-38` fails if the status, content type or body changes. A reader should treat `/hello-world` as code owned by this delivery, with no earlier version to compare against; there is nothing to reconcile and no action to take.

**Two test frameworks in one repository.** The instruction to reuse the existing test framework could not be honoured: the repository's only suite is pytest, and pytest cannot drive a Node process. The new suite uses `node:test` because it needs no dependency and no manifest. The consequence is that the repository now documents two unrelated stacks — a Python fixture whose tests cannot run here, and a Node service whose tests do. Reconciling that is the documentation task in Section 2.2; the choice of runner itself needs no revisiting.

# 6. Risk Assessment

| Risk | Category | Severity | Probability | Mitigation | Status |
|---|---|---|---|---|---|
| Acceptance-suite blind spots: the shared 404's status and body, non-`GET` method discipline, the port-3000 startup path and header-set parity are exercised by no test, so a regression there passes green | Technical | Medium | Medium | Automate the four behaviours (Section 2.2, first item); coverage today is 81.48% line / 71.43% branch with `server.js:16-18` and `:23-25` unexecuted | Open |
| Branch parity is a source property, not an enforced one: nothing mechanically prevents a future edit from diverging `/good-evening` from the frozen `/hello-world` shape, and no assertion compares header sets or the response idiom | Technical | Medium | Low | Add the header-set comparison; today the guards are the frozen shape and the test pinning `/hello-world` | Open |
| Repository documentation points at artifacts that exist in no commit: `README.md:12-22` instructs `pip install -r requirements.txt`, `uvicorn app.main:app` on port 8000 and `pytest -q`, all of which fail in this checkout | Operational | Medium | High | Restore the documented fixtures or correct the README (Section 2.2, second item); it is the repository's first impression for any new operator | Open |
| The Node 22+ floor appears nowhere in the repository, so a host below Node 22 fails at `require('node:test')` or the first global `fetch` with no explanatory message | Operational | Medium | Medium | Record the floor where an operator sees it and pin the runtime in the deployment image (Section 2.2, third item) | Open |
| Startup is silent and there is no liveness signal: an occupied port exits `1` on an unhandled `'error'` event with a stack trace, and a deployment cannot check the process without curling a business route | Operational | Medium | Medium | Operator-facing busy-port handling plus a startup or health signal (Section 2.2, last two items) | Open |
| The listener binds all interfaces (`listen(3000)` takes no host argument) and the routes are anonymous with no CORS and no hardening headers | Security | Low | Low | Acceptable for a public constant greeting with nothing behind it; pass an explicit loopback host if that is the intent, and set the hardening header set before any route carries data | Accepted with caveat |
| The port is a host-global literal (3000) and the process runs unsignalled with no supervisor, so two instances cannot share a host and a crash is not restarted | Operational | Low | Medium | Treat the literal port as part of the endpoint contract; document it for deployment and run the process under a supervisor | Accepted with caveat |
| Exact `req.url` equality means every non-canonical target — query string, trailing slash, case variant, percent-encoding, absolute-form from a forward proxy — returns 404, so behind a plain-HTTP proxy both routes would appear missing | Integration | Low | Low | Document the exact-match contract; normalise only if a forward proxy is introduced, which is a contract change | Accepted with caveat |

# 7. Visual Project Status

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Hours Breakdown
    "Completed Work (14h)" : 14
    "Remaining Work (10.5h)" : 10.5
```

**Remaining hours by category** (each row is a Section 2.2 category, and the rows sum to the 10.5 h above).

| Category | Hours | Share of remaining |
|---|---|---|
| Automated coverage for four unexercised behaviours | 3.0 | 29% |
| Repository documentation reconciliation | 3.0 | 29% |
| Operational visibility | 2.0 | 19% |
| Startup failure handling | 1.5 | 14% |
| Runtime floor recorded and enforced | 1.0 | 9% |
| **Total** | **10.5** | **100%** |

**Priority distribution of the remaining work.**

| Priority | Items | Hours |
|---|---|---|
| High | 2 | 6.0 |
| Medium | 2 | 2.5 |
| Low | 1 | 2.0 |
| **Total** | **5** | **10.5** |

**Capability status at a glance.** All eight requested capabilities are delivered and verified — the route, its response contract, response-pattern parity, registration order and shared fallback, the framework and dependency discipline, the preserved `/hello-world` contract, the acceptance suite, and the server lifecycle and startup. What remains is production readiness rather than feature work: the acceptance suite leaves four behaviours unguarded, the repository's own documentation describes a stack that cannot run here, and the service offers no runtime floor, startup-failure message or liveness signal.

# 8. Summary & Recommendations

The delivered change is small, complete and proven where it counts. One request listener answers two exact-match routes and one shared fallback: `GET /good-evening` returns `200` with `Content-Type: text/plain` and exactly the 12-byte body `Good evening`, `GET /hello-world` still returns `200` with `Hello world`, and every other path or method reaches a single `404 Not Found`. It runs on Node's built-in `http` module with no dependency, manifest or configuration, and a five-case `node:test` suite pins the response contract and the preserved route over a real socket. Both documented test commands pass with `# tests 5 / # pass 5 / # fail 0`, the suite's imports resolve to built-ins only, and `node server.js` binds the literal port 3000 silently and stays up.

The eight requested capabilities are all present and verified, which is why the completed share of the work accounts for 14 of the 24.5 hours in scope — 57% complete on an hours basis. Everything still outstanding is production readiness rather than feature work. Four behaviours the suite never exercises — the shared 404's status and body, non-`GET` method discipline, the port-3000 startup path and header-set parity — are the places a future edit could regress without a red test; coverage stands at 81.48% line and 71.43% branch precisely because those two regions are unexecuted. Alongside them sit three environment concerns: the repository's own README documents a Python stack that cannot run in this checkout, the Node 22+ runtime requirement is recorded nowhere inside it, and a busy port produces a stack trace rather than an operator-facing message.

The critical path to production is short and sequential. First, close the coverage gap so the release gate can rely on the suite alone; second, make the repository's documentation truthful, because every new operator meets it before any code; third, record and enforce the runtime floor and give a busy port a plain message and a non-zero exit; finally, add a startup or liveness signal so a deployment can be checked without curling a business route. The first two together are 6 of the 10.5 remaining hours and remove the only two ways a fresh reader or a future change can be misled.

| Measure | Value |
|---|---|
| AAP-scoped completion | 57% (14 h of 24.5 h) |
| Requested capabilities delivered and verified | 8 of 8 |
| Acceptance tests | 5 tests, 5 passed, 0 failed |
| Line / branch coverage on `server.js` | 81.48% / 71.43% |
| Production-readiness items open | 7 |
| Runtime dependencies | 0 |

Production readiness: the two endpoints are ready to run under the contract they implement — anonymous, stateless, constant-response and dependency-free, with runtime behaviour confirmed across both routes, the fallback, method and URL variants, and browser rendering. Readiness for an operated deployment is not yet there: the release gate should not depend on a suite that leaves four behaviours unguarded, and an operator should not have to discover the runtime requirement or a busy-port failure from a stack trace. Closing the five remaining items completes the path.

# 9. Development Guide

Every command below was run at the repository root on the delivered tree and produced the stated result.

## 9.1 System Prerequisites

- **Node.js 22 or later** — required for the `node:test` hooks and the global `fetch` the suite uses; the tree was verified on Node `v22.23.5`, and `npm` is present but not needed.
- No other runtime, database, service, container engine or credential is required. No environment variable, secret or configuration file is read by any file in the project.
- Any Linux, macOS or Windows host that runs Node 22 will work; the suite binds an ephemeral loopback port, so no firewall change is needed.

## 9.2 Environment Setup and Dependency Installation

There is nothing to install. The project has no `package.json`, no lock file, no `node_modules` and no `requirements.txt`; both run commands and the test suite use Node built-ins only.

```bash
cd /path/to/repository        # the checkout root that holds server.js
node --version                # expect v22.23.5 or another v22+ release
```

Do not run `npm install`, and do not add a manifest, lock file, `.env`, CI workflow or `server.js` stub — the project is designed to run without them.

## 9.3 Syntax Check

```bash
node --check server.js                    # exit 0, prints nothing
node --check test/good-evening.test.js    # exit 0, prints nothing
```

No build or compile step exists; these two commands are the whole static gate.

## 9.4 Running the Test Suite

```bash
# The acceptance suite alone
node --test test/good-evening.test.js

# Whole-package discovery (recommended gate: it discovers test/*.test.js)
node --test
```

Both print `ok 1` through `ok 5` and end with `# tests 5 / # suites 0 / # pass 5 / # fail 0` and exit code 0. They are equivalent on the current tree; use the bare form as the gate so a future test file is picked up automatically.

```bash
# Informational coverage (no threshold is configured)
node --test --experimental-test-coverage test/good-evening.test.js
# server.js 81.48% line / 71.43% branch / 100% functions; uncovered 16-18 and 24-25
```

Do **not** use `node --test test/`: on Node 22 the directory is treated as a file and the run fails with `Error: Cannot find module …/test`, `code: 'MODULE_NOT_FOUND'`, exit code 1.

## 9.5 Starting the Service

```bash
node server.js
```

The process binds the literal port 3000 and prints nothing on stdout or stderr — silence is the expected success signal. Leave it running in one terminal and issue the checks below from another; stop it with `Ctrl+C`.

If port 3000 is already held, the process exits 1 with `Error: listen EADDRINUSE: address already in use :::3000`. Do not kill another process to free the port; bind your own instead:

```bash
# Bind the exported server on your own loopback port (replace 30570 with a free port)
node -e 'require("./server").server.listen(30570, "127.0.0.1")'
```

## 9.6 Verification Steps and Example Usage

With `node server.js` running on port 3000:

```bash
# Status
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/good-evening        # 200

# Body, and its exact byte length (12 — a 13 means a trailing newline crept in)
curl -s http://localhost:3000/good-evening                                          # Good evening
curl -s http://localhost:3000/good-evening | wc -c                                  # 12

# Content type, read from a GET (never with -I, see 9.7)
curl -s -D - -o /dev/null http://localhost:3000/good-evening | grep -i '^content-type:'
# Content-Type: text/plain

# The preserved route
curl -s http://localhost:3000/hello-world                                           # Hello world
curl -s http://localhost:3000/hello-world | wc -c                                   # 11

# The shared fallback
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/does-not-exist        # 404
curl -s -o /dev/null -w '%{http_code}\n' -X POST http://localhost:3000/good-evening  # 404
```

Exact response headers on both `200` routes: `Content-Type`, `Date`, `Connection`, `Keep-Alive`, `Transfer-Encoding: chunked`. There is deliberately no `Content-Length`, no `Server`, no `X-Powered-By` and no `Cache-Control`; clients that need a length must read the chunked stream, which `curl` and `fetch` both do transparently.

To use the handler from your own code, require the module — importing it binds nothing:

```bash
node -e 'const { server, requestHandler, PORT } = require("./server");
console.log(PORT, server.listening, requestHandler.length);   // 3000 false 2'
```

## 9.7 Troubleshooting

| Symptom | Cause | Resolution |
|---|---|---|
| `Error: listen EADDRINUSE … :::3000`, exit 1 | Another process holds the host-global port 3000 | Bind your own port with the `node -e` form in 9.5; never kill another process to free it |
| `curl -I http://localhost:3000/good-evening` returns 404 | `-I` sends `HEAD`, and only `GET` is matched by design | Read headers from a GET: `curl -s -D - -o /dev/null …` |
| A path with a query string or trailing slash returns 404 | `req.url` is compared with exact equality, so `/good-evening?x=1` and `/good-evening/` do not match | Request the bare path `/good-evening` |
| Body length is 13 instead of 12 | A trailing newline was added to `res.end('Good evening')` | Keep the literal exactly `Good evening`, no newline |
| `Content-Type` shows `text/plain; charset=utf-8` | The header value was changed away from the contract | Set exactly `{ 'Content-Type': 'text/plain' }` |
| `Error: Cannot find module …/test`, exit 1 | `node --test test/` was used | Use `node --test` or `node --test test/good-evening.test.js` |
| The suite hangs and never finishes | The `after` hook is missing or not awaited, so keep-alive sockets hold the runner open | Keep `closeAllConnections()` followed by `await new Promise((resolve) => server.close(resolve))` |
| `require('node:test')` or `fetch` is undefined | The host runs a Node release below 22 | Install Node 22 or later |
| `pytest -q` or `uvicorn app.main:app` fails | `README.md` documents a Python fixture whose `app` package and `requirements.txt` exist in no commit | Not part of this service; see Section 2.2 for the documentation task |

# 10. Appendices

## A. Command Reference

| Purpose | Command | Expected result |
|---|---|---|
| Check the runtime version | `node --version` | `v22.23.5` (any v22+) |
| Syntax-check the server | `node --check server.js` | exit 0, no output |
| Syntax-check the suite | `node --check test/good-evening.test.js` | exit 0, no output |
| Run the acceptance suite | `node --test test/good-evening.test.js` | `# tests 5 / # pass 5 / # fail 0`, exit 0 |
| Run the release gate | `node --test` | identical counts, exit 0 |
| Coverage (informational) | `node --test --experimental-test-coverage test/good-evening.test.js` | `server.js` 81.48% line / 71.43% branch |
| Start the service on the contract port | `node server.js` | silent, listening on 3000 |
| Start on your own loopback port | `node -e 'require("./server").server.listen(30570, "127.0.0.1")'` | silent, listening on 30570 |
| Status of a route | `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/good-evening` | `200` |
| Exact body length | `curl -s http://localhost:3000/good-evening \| wc -c` | `12` |
| Content type from a GET | `curl -s -D - -o /dev/null http://localhost:3000/good-evening \| grep -i '^content-type:'` | `Content-Type: text/plain` |
| Inspect the module export | `node -e 'console.log(Object.keys(require("./server")))'` | `[ 'server', 'requestHandler', 'PORT' ]` |

## B. Port Reference

| Port | Used by | Notes |
|---|---|---|
| 3000 | `server.js` — `const PORT = 3000;` (`server.js:3`), bound only under the direct-run guard | The endpoint contract; a host-global literal with no override. Must be free for the manual acceptance checks |
| Ephemeral (`0`) | The acceptance suite's `before` hook, bound on `127.0.0.1` | Chosen by the OS and read from `server.address().port`; the suite never contacts 3000 and can run beside a server that holds it |
| 8000 | Documented in `README.md:18` for the unrelated Python fixture's `/docs` page | Not used by any code in this project; nothing binds it |

## C. Key File Locations

| Path | Role |
|---|---|
| `server.js` | The whole HTTP surface: `PORT` (`:3`), `requestHandler` (`:5-19`) with the `/hello-world` branch (`:6-10`), the `/good-evening` branch (`:11-15`) and the shared 404 default (`:16-18`), server construction (`:21`), the direct-run guard (`:23-25`) and the export (`:27`) |
| `test/good-evening.test.js` | The acceptance suite: three requires (`:1-3`), the `before`/`after` bootstrap (`:7-15`) and five tests (`:17-48`) |
| `README.md` | Pre-existing documentation for the Python fixture; documents port 8000 and a no-deploy rule; unchanged by this work |
| `test_api.py` | Pre-existing pytest suite importing `fastapi.testclient` and an `app.main` package absent from every commit; unchanged and not executed |

## D. Technology Versions

| Component | Version | Source of the requirement |
|---|---|---|
| Node.js | `v22.23.5` verified; **22 or later required** | `node:test` is stable from Node 20 and global `fetch` from Node 21, so 22 is the oldest line needing no flag; `closeAllConnections()` exists from Node 18.2 |
| `node:http` | Built-in | The server and routing framework (`server.js:1`) |
| `node:test` / `node:assert/strict` | Built-in | The only test runner and assertion library (`test/good-evening.test.js:1-2`) |
| Runtime dependencies | None | No manifest, lock file or `node_modules` exists |
| Python fixture | Not runnable in this checkout | `test_api.py` imports a package that exists in no commit |

## E. Environment Variable Reference

No environment variable, secret or configuration value is read by any file in the project. The port is a source literal (`server.js:3`), the content type and both bodies are literals, and nothing reads `process.env` or `process.argv`: `PORT=4000 node server.js` still binds 3000.

## F. Glossary

| Term | Meaning here |
|---|---|
| Shared 404 default | The single terminal pair in the request listener (`server.js:17-18`) that answers every unmatched path and every non-`GET` method, never duplicated per route |
| Branch parity | The two route branches being character-identical apart from the path literals and the body literals (`server.js:6-10` versus `:11-15`) |
| Frozen reference route | `GET /hello-world`, written once at its stated contract and not edited afterwards (`server.js:6-10`) |
| Direct-run guard | `if (require.main === module) { server.listen(PORT); }` — the only place a port is bound, so importing the module binds nothing |
| Ephemeral bind | `server.listen(0, '127.0.0.1')` in the suite, with the port read back from `server.address().port`, so tests never contend for 3000 |
| Byte-exact body | A response body compared with strict equality, so a single trailing newline (13 bytes instead of 12) fails |
| Chunked framing | `Transfer-Encoding: chunked` with no `Content-Length`, which Node produces for a `writeHead`-then-`end` response; byte-identical across both routes |
