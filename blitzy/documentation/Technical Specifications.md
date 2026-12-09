# Technical Specification

# 1. Introduction

## 1.1 Executive Summary

The repository holds the **Proactive Insights Demo API**, described in `README.md` as "A compact FastAPI service designed as a test fixture for repository-level proactive insights." Its purpose is QA scaffolding rather than product delivery: a small, self-contained codebase whose weaknesses are deliberately planted so that an automated proactive-insights scanner can be measured against known gaps.

The checkout contains exactly two files: `README.md` (31 lines) and `test_api.py` (26 lines, three collected tests). Both reference an application package `app` — the FastAPI `app` object plus the `PROJECTS`, `TASKS` and `USAGE` stores, all exported by module `app.main` — and the README's setup steps name a `requirements.txt`. Neither the package nor the manifest is present: `git log --all --diff-filter=A` shows that `README.md` and `test_api.py` are the only files ever committed, across two commits on the single branch `main`. This section therefore documents the system as those two artifacts define it: by declaration in the README and by executable contract in the test suite. Each claim below is scoped to that evidence.

### 1.1.1 Purpose and Overview

The fixture exists to be scanned. `README.md` states its purpose in one sentence and then enumerates the features a scanner is expected to find: a project/task API with "authentication-like bearer tokens and role checks", project and task workflows with team membership and "a simulated billing limit", a "deliberately small test suite" that covers a few happy paths, and no external database or service because "data is held in memory". The closing **Important** section confirms the intent: the in-memory storage, demo tokens and incomplete coverage "are for scanner evaluation only".

| Artifact | Role | Size | Evidence contributed |
|---|---|---|---|
| `README.md` | Purpose statement, capability inventory, operating instructions, disclaimer | 31 lines | Declares why the system exists, what it contains, how to run and test it, what must not be done with it |
| `test_api.py` | pytest suite, the only executable specification in the checkout | 26 lines, 3 tests | Fixes the request/response contract of three endpoints, the bearer-token header shape, and the names of the in-memory stores |
| `app` package (absent) | FastAPI application and the `PROJECTS`, `TASKS`, `USAGE` stores | not in checkout | Referenced by both files as `app.main`; its behaviour is observable only through the two artifacts above |
| `requirements.txt` (absent) | Dependency manifest | not in checkout | Named by the README install step; no dependency versions are declared anywhere in the repository |

Two of the four artifacts are missing from the working tree, so the service's internal design — routing, dependency injection, validation models, role enforcement — cannot be read from source. What can be read is the contract the tests assert and the capability list the README publishes, and that is the boundary of the detail in this document.

### 1.1.2 Core Business Problem

The system addresses a QA problem, not an end-user business problem: how to verify that a repository-level proactive-insights scanner reports the defects it claims to detect, without paying for a large real codebase or provisioning any infrastructure.

`README.md` supplies the recipe for that verification by planting four classes of known gap in a single small service:

- **Non-production authentication** — "authentication-like bearer tokens and role checks", with a demo credential such as `Bearer owner-token` (`test_api.py`, L5).
- **Untested business workflows** — task workflows, team membership and the billing limit are advertised as present, yet no test in `test_api.py` exercises any of them; the README calls the suite "deliberately small" and says it leaves "important workflows and non-functional behaviours untested".
- **Absent non-functional verification** — no performance, availability, or security assertion appears in either file.
- **Non-durable storage** — all state lives in process memory, so it vanishes on restart and cannot be inspected out of band.

Because these gaps are enumerated in advance, a scanner's findings can be scored against a known answer key. The secondary problem the repository poses is incidental but real: with the `app` package absent, anyone analysing the service must reconstruct its behaviour from a 26-line test suite and a 31-line README.

### 1.1.3 Stakeholders and Users

| Stakeholder | Interest in the system | Evidence |
|---|---|---|
| Scanner evaluation maintainers | Run a proactive-insights scan over the repository root on branch `main` with no environment configured, then compare findings against the planted gaps | `README.md` "Suggested scan setup" and "Important" sections |
| QA and test engineers | Own and extend the shallow pytest suite; rely on `TestClient` and `setup_function` to reset in-memory state between tests | `test_api.py` L1–5, L8–11 |
| API consumers: project owners and team members | Call the project and task endpoints with bearer tokens; only the `owner` role is evidenced, and only for project creation and listing | `test_api.py` L5, L18–22; `README.md` "What is included" |
| Developers running the service locally | Create a virtual environment, install dependencies, start `uvicorn app.main:app --reload`, and explore the generated docs at `http://127.0.0.1:8000/docs` | `README.md` "Run locally" |

The third row is the only consumer-facing audience, and its weight should be read carefully: the `owner` role and the project-creation workflow are the only caller behaviours any artifact actually demonstrates. Team membership, additional roles, and task assignment are named in the README but have no test, no documented payload, and no visible implementation, so their consumers are described by declaration only.

### 1.1.4 Expected Business Impact and Value Proposition

The value proposition is evaluation confidence at near-zero operating cost, and `README.md` explicitly disclaims any commercial or customer-facing value: the project is "a synthetic QA fixture, not a production application" that must not be deployed or used with real credentials.

- **Zero provisioning** — no external database or service is required, so a scan or a test run needs nothing beyond a Python environment, removing infrastructure cost and setup flakiness from the evaluation loop.
- **Deterministic, isolated state** — `setup_function` clears `PROJECTS` and `TASKS` and resets `USAGE["used"]` to `0` before every test, so repeated runs start from identical conditions.
- **A known answer key** — the four planted gaps above are documented in advance, converting an open-ended scanner result into a measurable pass/fail comparison.
- **A contract without a server** — `TestClient(app)` drives the real ASGI application in process, so the full routing, authentication and serialization path is exercised with no listening socket.
- **Self-documenting surface** — FastAPI's generated documentation at `/docs` gives reviewers an interactive view of whatever endpoints the absent package exposes.

The corresponding limits are equally explicit. The fixture produces no revenue, serves no external customers, stores nothing durably, and protects nothing: its tokens are demo strings, its data is process-local, and its test suite deliberately omits the workflows a real service would have to prove.


## 1.2 System Overview

The system is a single-process FastAPI service with no durable storage, no external service dependency, and one consumer-facing workstream: managing projects and their tasks under bearer-token role checks. Around that service sit the two artifacts that define it — an operator README and a three-test pytest suite.

### 1.2.1 Project Context

#### Business Context and Market Positioning

The repository defines no market, no customer segment, and no commercial model. `README.md` positions the project solely as tooling: "A compact FastAPI service designed as a test fixture for repository-level proactive insights", and its closing section states that it is "a synthetic QA fixture, not a production application". Its competitive position is therefore internal to a QA workflow — it competes with nothing; it substitutes for a large real-world codebase that would otherwise be needed to exercise a proactive-insights scanner.

The domain vocabulary it models is generic software-delivery work tracking: projects, tasks, team membership and a usage-based billing limit. That choice of domain is what makes the fixture useful, because those concepts appear in nearly every real repository a scanner will meet.

#### Current System Limitations

No predecessor system is described anywhere in the repository, so there is no migration context. The limitations that matter are the fixture's own, and the README presents them as deliberate:

| Limitation | Effect | Source |
|---|---|---|
| Implementation package absent from the checkout | Routing, dependency injection, validation models and role enforcement cannot be read from source; behaviour is known only through three tests | `get_source_folder_contents("")` lists `README.md` and `test_api.py` only; `git log --all --diff-filter=A` |
| Dependency manifest absent | Versions of FastAPI, uvicorn and pytest are unpinned and unobservable; the README install step cannot succeed in this checkout | `README.md` "Run locally"; no `requirements.txt` in tree |
| In-memory storage | All state is lost on process restart and is invisible outside the process; `setup_function` mutates the shared `PROJECTS`, `TASKS` and `USAGE` singletons directly | `test_api.py` L1–2, L8–11; `README.md` "What is included" |
| Authentication-like tokens | Bearer tokens are demo strings such as `owner-token`, not credentials; the README calls the scheme "authentication-like" | `test_api.py` L5; `README.md` |
| Deliberately shallow tests | Three tests cover one health probe, one owner happy path, and one missing-token rejection; task workflows, team membership, role-based denial, invalid tokens, validation errors and billing enforcement are untested | `test_api.py`; `README.md` "What is included" |
| No non-functional verification | No latency, throughput, availability, or security assertion exists in either file | search of both files for SLA, latency, version, license returns no matches |

#### Integration with the Enterprise Landscape

Integration is intentionally nil. `README.md` states "No external database or service is required" and instructs a scanner to "not configure an environment; this fixture is self-contained". The service therefore has no identity provider, no message broker, no persistence tier, and no upstream or downstream system. Its only integration surfaces are HTTP/JSON on the FastAPI application and the in-process ASGI transport that the tests use in place of a network call. Nothing in either file references an enterprise system, an internal package index, or a deployment target.

### 1.2.2 High-Level Description

#### Primary System Capabilities

`README.md` advertises four capability groups, of which only the first and part of the third are demonstrated by a test:

| Capability | Declared scope | Test coverage |
|---|---|---|
| Health probe | `GET /health` returning exactly `{"status": "ok"}` | Covered — `test_health_endpoint`, `test_api.py` L14–15 |
| Project workflow | Create a project (`POST /projects` with `{"name": ...}`), list projects (`GET /projects`) | Covered for an owner caller — `test_owner_can_create_and_list_project`, L18–22 |
| Task workflow | Tasks belong to projects; tasks are held in a separate `TASKS` store | Not covered; no endpoint path, payload, or status code is evidenced |
| Access control | Bearer token in the `Authorization` header, with role checks; missing token yields `401` | Covered only for the absent-token case — `test_missing_token_is_rejected`, L25–26; roles other than `owner` are unevidenced |
| Team membership and billing limit | Membership records plus a "simulated billing limit" tracked by `USAGE["used"]` | Not covered; the counter is only reset, never asserted |

The observable HTTP contract is therefore narrow and exact:

- `GET /health` → `200` with body `{"status": "ok"}`.
- `POST /projects` with `{"name": "Release QA"}` and `Authorization: Bearer owner-token` → `200` with a body echoing `name` and containing an `id`.
- `GET /projects` with the same header → a JSON list whose previously created project appears at index `0` with the same `id`.
- `GET /projects` with no `Authorization` header → `401`.

#### Major System Components

Four components are visible, two of them only by reference. The application package, the store objects and the billing counter are named in `test_api.py` L1–2; the test client and the documentation surface come from the README's run instructions.

```mermaid
flowchart TD
    subgraph Present["Present in the checkout"]
        R["README.md<br/>purpose, capabilities, run/test/scan guidance"]
        T["test_api.py<br/>3 pytest tests + setup_function reset"]
    end
    subgraph Contract["Runtime contract (referenced; package absent)"]
        U["uvicorn server<br/>app.main:app"]
        A["FastAPI app object"]
        RT["Routes<br/>GET /health, POST /projects, GET /projects"]
        CL["Role check on Authorization<br/>Bearer owner-token"]
        WK["Task workflow, team membership,<br/>simulated billing limit"]
        ST["In-memory stores<br/>PROJECTS, TASKS, USAGE"]
    end
    subgraph External["Consumers"]
        C["HTTP client or reviewer<br/>browser at /docs"]
    end
    R -->|start command| U
    U --> A
    T -->|TestClient in-process| A
    C -->|HTTP/JSON| A
    A --> RT
    A --> CL
    RT --> ST
    WK -.->|declared in README only| ST
    CL -.->|enforced on project routes| RT
```

- **FastAPI application (`app.main`)** — the ASGI application object `app`, which carries the routes, the bearer-token check, and the project/task/billing behaviour. Absent from the checkout.
- **In-memory stores (`PROJECTS`, `TASKS`, `USAGE`)** — module-level singletons. `PROJECTS` and `TASKS` support `clear()`; `USAGE` supports item assignment on the key `"used"`. All three are shared across every request in the process, which is why the tests reset them instead of recreating the application.
- **Test harness (`test_api.py`)** — a module-level `TestClient(app)` plus an `OWNER` header mapping, giving in-process request execution with no server.
- **Operator documentation (`README.md`)** — the sole source for startup commands, the `/docs` URL, the scan configuration, and the prohibition on deployment.

#### Core Technical Approach

The approach is deliberately minimal so that a scanner sees a recognizable service without any operational complexity:

- **Framework** — FastAPI, exposed as `app` in `app.main` and served by uvicorn (`uvicorn app.main:app --reload`), with interactive documentation generated at `http://127.0.0.1:8000/docs`.
- **Transport** — HTTP with JSON bodies; every evidenced response body is JSON, including the health probe.
- **Authentication** — a bearer token parsed from the `Authorization` header, with role checks. The README's word "authentication-like" signals that the tokens are placeholders, and the only evidenced credential is `owner-token` for the `owner` role.
- **State** — plain process memory. No serialization layer, no cache, no database: the store objects are imported directly by the tests, so they are the single source of truth for request handling and for test resets alike.
- **Testing** — pytest invoked as `pytest -q`, driving the real ASGI application through `TestClient` so that routing, dependency injection, authentication and response serialization all execute in process without a socket.
- **Isolation** — per-test reset via pytest's `setup_function` hook, which clears `PROJECTS` and `TASKS` and zeroes `USAGE["used"]`.

### 1.2.3 Success Criteria

#### Measurable Objectives

The repository states its objectives as instructions and assertions rather than targets, and each is checkable:

| Objective | Pass condition | Source |
|---|---|---|
| Suite passes | `pytest -q` exits successfully | `README.md` "Run tests" |
| Service starts from a clean checkout | `pip install -r requirements.txt` then `uvicorn app.main:app --reload`, with documentation reachable at `/docs` | `README.md` "Run locally" |
| Fixture is scannable without setup | Scan the repository root, select branch `main`, configure no environment | `README.md` "Suggested scan setup" |
| Health probe is exact | `GET /health` body equals `{"status": "ok"}` | `test_api.py` L14–15 |
| Owner project round trip | `POST /projects` returns `200` with the submitted name; `GET /projects` then lists it at index `0` with the same `id` | L18–22 |
| Unauthenticated access is refused | `GET /projects` without `Authorization` returns `401` | L25–26 |

The first and third objectives cannot be met in this checkout as written, because `requirements.txt` and the `app` package are both absent; they describe the fixture's intended operating state rather than a state this working tree can reach.

#### Critical Success Factors

- **Self-containment** — no external database, service, or environment configuration may be introduced, since the scan setup depends on the fixture running with nothing provisioned.
- **Faithful state reset** — every test depends on `setup_function` having emptied both stores and zeroed usage; a test that leaves residue would break the index-`0` assertion in the project listing.
- **Real-stack testing** — requests must continue to traverse the actual ASGI application, not a stub, or the fixture stops exercising the routing and authentication paths it exists to exercise.
- **Preserved test gap** — the missing coverage of task workflows, membership, role denial and billing enforcement is the fixture's payload. Filling those gaps would change what a scan is being measured against.
- **Enforced non-production status** — the demo tokens and in-memory storage are only safe while the "do not deploy" instruction in the README is honoured.

#### Key Performance Indicators

No latency, throughput, availability, error-budget, or coverage-percentage target appears anywhere in the repository; a search of both files for SLA, latency, version and license terms returns no matches. The only measurable baselines available are structural:

| Indicator | Observed baseline | Target defined? | Evidence |
|---|---|---|---|
| Collected tests | 3 | None stated | `test_api.py` contains three `test_*` functions |
| Endpoints exercised by tests | 3 (`GET /health`, `POST /projects`, `GET /projects`) | None stated | `test_api.py` L14–26 |
| Advertised capabilities with no test | 3 of 5 capability groups (task workflow, team membership, billing limit) | None stated — the gap is intentional | `README.md` "What is included"; `test_api.py` |
| External runtime service dependencies | 0 | Must remain 0 for the scan setup to hold | `README.md` "What is included" and "Suggested scan setup" |
| Roles with any evidenced behaviour | 1 (`owner`) | None stated | `test_api.py` L5, L18–22 |


## 1.3 Scope

Scope is unusually easy to state for this repository, because `README.md` lists what the fixture contains and what must not be done with it, and `test_api.py` pins down which of those contents actually execute.

### 1.3.1 In-Scope

#### Core Features and Functionalities

**Must-have capabilities.** The README's four "What is included" bullets define the must-haves; the tests determine which of them are proven.

| Capability | Must-have content | Status evidenced |
|---|---|---|
| Health probe | `GET /health` → `200` with `{"status": "ok"}` | Proven by test |
| Project management | `POST /projects` creates a project from `{"name": ...}`; `GET /projects` lists projects | Proven by test for the owner caller |
| Access control | Bearer token in `Authorization`; role checks on protected routes; `401` when the header is missing | Proven only for the missing-token case |
| Task management | Tasks associated with projects, held in the `TASKS` store | Declared only |
| Team membership | Membership of users in projects | Declared only |
| Billing limit | A "simulated billing limit" tracked through `USAGE["used"]` | Declared; the counter is reset by tests but never asserted |

**Primary user workflows.** Only one workflow is fully specified end to end:

1. **Owner project round trip** — an `owner`-role caller sends `POST /projects` with `{"name": "Release QA"}` and `Authorization: Bearer owner-token`, receives `200` with an `id` and the echoed name, then reads `GET /projects` and finds that project at index `0` with the same `id` (`test_api.py` L18–22).
2. **Anonymous request refusal** — a caller that omits the `Authorization` header receives `401` from `GET /projects` (L25–26).
3. **Liveness check** — any caller reads `GET /health` and gets `{"status": "ok"}` (L14–15).

Workflows for creating, assigning, updating or completing tasks, for adding members, and for exhausting the billing limit are in scope as declared capabilities but have no evidenced request sequence, payload, or status code.

**Essential integrations.** The fixture has no external integration by design. Its complete integration surface:

| Integration | Direction | Mechanism | Evidence |
|---|---|---|---|
| API client | Inbound | HTTP + JSON against the FastAPI application; interactive docs at `/docs` | `README.md` "Run locally" |
| Test harness | In-process | `TestClient(app)` executing the ASGI application without a socket | `test_api.py` L1, L4 |
| Store access | Internal | Tests import `PROJECTS`, `TASKS`, `USAGE` from `app.main` and mutate them directly | `test_api.py` L2, L8–11 |

**Key technical requirements.** All requirements are inferred from the two present artifacts; none is versioned anywhere in the repository.

| Requirement | Detail | Evidence |
|---|---|---|
| Language runtime | Python, with `venv`-based isolation (`python -m venv .venv`; Windows activation path also given) | `README.md` "Run locally" |
| Libraries | FastAPI (application and `TestClient`), uvicorn (ASGI server), pytest (runner) | `README.md`; `test_api.py` L1 |
| Declared dependencies | `requirements.txt`, which does not exist in the checkout, so no pins are observable | `README.md` "Run locally" |
| Package layout | An importable `app` package at the repository root exposing `app.main:app`, `PROJECTS`, `TASKS`, `USAGE`; absent from the checkout | `test_api.py` L2; `README.md` |
| Storage | No database, no external service; state held in process memory | `README.md` "What is included" |
| Entry point | `uvicorn app.main:app --reload`, documentation at `http://127.0.0.1:8000/docs` | `README.md` "Run locally" |

#### Implementation Boundaries

**System boundaries.** The system is a single Python process: one FastAPI application, three in-memory stores, an HTTP/JSON inbound surface, and an in-process test harness. There is no persistence tier, no identity provider, no message broker, no background worker, no scheduled job, and no outbound network call in any artifact. Cross-process communication, restarts, and horizontal scaling are outside the boundary because all state dies with the process.

**User groups covered.** The only group with evidenced behaviour is the `owner` role, exercised on project creation and listing. Callers presenting no token are covered by a single `401` assertion. Team members described in the README are a declared group without any evidenced permission model, and no administrative, service-account, or read-only role appears in either file.

**Geographic and market coverage.** None. Neither file references a region, locale, currency, time zone, data-residency constraint, or customer segment. All identifiers and payload examples are ASCII English (`"Release QA"`, `owner-token`), and no market is defined.

**Data domains included.** The data the system holds is limited to the following, as far as the two artifacts reveal:

| Data domain | Store | Attributes evidenced | Coverage |
|---|---|---|---|
| Projects | `PROJECTS` | `id`, `name` | Creation and listing exercised by a test |
| Tasks | `TASKS` | None; associated with projects per `README.md` only | Store exists and is cleared by tests; no attribute or endpoint is evidenced |
| Team membership | Not named in `test_api.py`; described in `README.md` | None | Declared only |
| Usage / billing | `USAGE` | Key `used`, numeric, resettable to `0`; the enforced limit value is unknown | Counter reset by tests; no threshold, rejection, or response is evidenced |

### 1.3.2 Out-of-Scope

**Explicitly excluded by the project itself.** `README.md`'s closing section is unambiguous: this is "a synthetic QA fixture, not a production application", and its in-memory storage, demo tokens and incomplete coverage exist "for scanner evaluation only", with the direct instruction "Do not deploy it or use real credentials." Production operation, real credential handling, and any use of the demo tokens against non-synthetic data are therefore out of scope by written prohibition.

**Excluded from this document's evidence.** The `app` package and `requirements.txt` are not present in the checkout and, per `git log --all --diff-filter=A`, never have been. This document consequently does not specify the service's module decomposition, dependencies and their versions, request/response schemas beyond the three tested endpoints, error body formats, authentication internals, role-permission matrix, or the implementation of the billing limit. Those remain undocumented because they are unobservable, not because they are unimportant.

**Untested behaviour that the fixture intentionally leaves unverified.** Consistent with the README's description of the suite as "deliberately small", none of the following is verified by any artifact:

| Area | What is unverified |
|---|---|
| Task workflow | Every task endpoint, payload, and status code |
| Team membership | Adding, removing, or listing members; the effect of membership on access |
| Authorisation matrix | Non-owner roles, wrong-role tokens, invalid or malformed tokens, expiry — only the missing-header case is asserted, and only the status code, not the error body or challenge header |
| Billing limit | The limit value, the enforcement point, and the response when it is exceeded |
| Input validation | Behaviour on missing, malformed, or over-long `name` values; no `422` path is asserted |
| Non-functional behaviour | Latency, throughput, availability, concurrency, logging, telemetry, and security hardening |

**Integration points not covered.** No identity provider or SSO, no observability or telemetry exporter, no CI pipeline or deployment manifest, no package publishing or versioning, no persistence or migration tooling, and no upstream or downstream enterprise system appears in either file.

**Future phase considerations.** The repository defines no roadmap. Neither file mentions a future phase, backlog item, `TODO`, or `FIXME`; the only forward-looking statement is the prohibition on deployment. Any phased evolution of this fixture — for example restoring the absent `app` package so the documented startup and test commands can run — would be an addition to the project rather than a commitment recorded in it.

**Unsupported use cases.** Multi-tenant production traffic, durable record keeping, cross-restart continuity, data migration or export, reporting and analytics, fine-grained permission administration, and any user interface beyond FastAPI's generated `/docs` page are unsupported by the artifacts as they stand.


## 1.4 References

- `README.md` — the sole statement of purpose ("A compact FastAPI service designed as a test fixture for repository-level proactive insights"), the capability inventory (bearer tokens and role checks, project/task workflows, team membership, simulated billing limit, in-memory storage), the local run sequence including `uvicorn app.main:app --reload` and `/docs`, the `pytest -q` test command, the suggested scan setup (repository root, branch `main`, no environment), and the non-deployment disclaimer.
- `test_api.py` — the only executable specification: `TestClient(app)` usage, the `OWNER = {"Authorization": "Bearer owner-token"}` demo credential, `setup_function` clearing `PROJECTS` and `TASKS` and zeroing `USAGE["used"]`, and the three tests that fix the contracts of `GET /health`, `POST /projects`, `GET /projects`, and the `401` response for a missing token.
- Repository root (`` "") — contains exactly two files and no sub-folders, establishing that the `app` package and `requirements.txt` named by both files are absent from the checkout.
- Git metadata for branch `main` (commits `55b28c2` "Initial commit" and `6206151` "Add files via upload") — `git log --all --diff-filter=A` shows `README.md` and `test_api.py` are the only files ever added, confirming the implementation package has never existed in this repository.

No web sources were consulted; every statement in this section derives from the two repository files and the repository's git history.


# 2. Product Requirements

## 2.1 Feature Catalog

The catalog holds nine features. Each one traces to a declaration in `README.md` and/or an assertion in `test_api.py`; nothing is catalogued from inference alone. Two artifacts that both files reference and that would have carried the remaining detail — the `app` package (module `app.main`) and `requirements.txt` — are absent from the checkout and, per `git log --all --diff-filter=A`, have never been committed. The consequence runs through every entry below: a feature's *contract* can be read from the tests, but its *implementation* cannot be read at all.

### Status Vocabulary

The four status values are applied as follows, so that no entry overstates what the checkout can prove.

| Status | Meaning here | Features |
|---|---|---|
| Completed | The artifact that delivers the capability is present in the checkout | F-009 |
| Approved | Specified in `README.md` and/or pinned by a test assertion, but its implementation source is absent, so delivery is unverifiable in this checkout | F-001 – F-008 |
| In Development | Not used — no partially delivered capability is observable | none |
| Proposed | Not used — the repository records no roadmap, backlog, `TODO` or `FIXME` | none |

### Catalog Summary

| ID | Feature Name | Category | Priority |
|---|---|---|---|
| F-001 | Health Probe | Service Health | High |
| F-002 | Project Creation | Project Management | Critical |
| F-003 | Project Listing | Project Management | Critical |
| F-004 | Bearer-Token Authentication and Role Checks | Access Control | Critical |
| F-005 | Task Workflow | Task Management | High |
| F-006 | Team Membership | Collaboration | High |
| F-007 | Simulated Billing Limit | Billing and Usage | Medium |
| F-008 | In-Memory State Stores | Data and Persistence | Critical |
| F-009 | In-Process Test Harness and State Isolation | Test Infrastructure | High |

Priority reflects how load-bearing the capability is for the fixture's stated purpose — being scanned and executed as a small, self-contained service — not commercial importance, which `README.md` L30–31 expressly disclaims.

### 2.1.1 F-001 Health Probe

| Field | Value |
|---|---|
| Unique ID | F-001 |
| Feature Name | Health Probe |
| Feature Category | Service Health |
| Priority Level | High |
| Status | Approved |
| Evidence basis | Asserted — `test_api.py` L14–15 (`test_health_endpoint`); declared indirectly by the service being runnable per `README.md` L11–18 |
| Evidenced surface | `GET /health` |

**Overview.** A single unauthenticated endpoint reports service liveness. The only evidenced response is the JSON object `{"status": "ok"}`.

**Business Value.** It is the one check a scanner or reviewer can use to confirm the application object assembled and routed correctly before examining any workflow — the cheapest possible signal that the FastAPI app in `app.main` loaded.

**User Benefits.** Scanner-evaluation maintainers and developers get a credential-free probe that works against a restarted, empty process, and that asserts nothing about data or roles.

**Technical Context.** `test_health_endpoint` calls `client.get("/health")` through `TestClient(app)` and compares the entire decoded body with `{"status": "ok"}` (L14–15). The comparison is whole-body equality, so an added field would break the test. The assertion is on the body only; no status code is asserted for this route, and no headers are sent. Because the request carries no `Authorization` header — `test_api.py` L5 defines the credential separately and L15 does not pass it — the test also demonstrates the probe runs outside the bearer-token check that returns `401` on `GET /projects` (L25–26).

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | None. The probe must answer before any store or role logic is reachable. | `test_api.py` L14–15 |
| System Dependencies | The FastAPI application object `app` exported by `app.main`, imported at L2 and wrapped by `TestClient` at L4; uvicorn serves the same object per `README.md` L16 | `test_api.py` L1–2, L4 |
| External Dependencies | None — no database, service or environment configuration is required | `README.md` L9, L25–28 |
| Integration Requirements | HTTP `GET /health`; no request body, query string, header or credential is evidenced | `test_api.py` L15 |

### 2.1.2 F-002 Project Creation

| Field | Value |
|---|---|
| Unique ID | F-002 |
| Feature Name | Project Creation |
| Feature Category | Project Management |
| Priority Level | Critical |
| Status | Approved |
| Evidence basis | Asserted — `test_api.py` L19–21 (`test_owner_can_create_and_list_project`); declared — `README.md` L6–7 |
| Evidenced surface | `POST /projects` with a JSON body containing `name` |

**Overview.** An owner-role caller submits a project name and receives the created project, including a server-assigned `id`.

**Business Value.** Project creation is the first half of the fixture's only end-to-end demonstrated workflow; without it the project store has no writer and the suite has no state to observe.

**User Benefits.** A caller holding the demo owner credential can create a project in one request and immediately reference it by the returned `id`; test authors get a deterministic resource to assert against.

**Technical Context.** The test posts `{"name": "Release QA"}` with the `OWNER` header mapping (`{"Authorization": "Bearer owner-token"}`, L5) and asserts `status_code == 200` — a success code, notably not `201` (L19–20) — then asserts the response body echoes `name` at key `"name"` (L21). The body also carries an `id`, established indirectly: L22 compares that value with the `id` of the first element returned by a later listing. No other request or response field is evidenced. The project is held in the module-level `PROJECTS` container imported at L2, which `setup_function` empties before each test (L9).

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-004 (the demonstrated call carries an owner bearer credential) and F-008 (`PROJECTS` must exist and accept writes) | `test_api.py` L5, L9, L19 |
| System Dependencies | FastAPI app object `app`; `PROJECTS` store exported by `app.main`; JSON request-body parsing and response serialization supplied by FastAPI | `test_api.py` L1–2 |
| External Dependencies | None | `README.md` L9 |
| Integration Requirements | HTTP `POST /projects`, `Content-Type: application/json`, a `name` field, and an `Authorization: Bearer <token>` header | `test_api.py` L19 |

### 2.1.3 F-003 Project Listing

| Field | Value |
|---|---|
| Unique ID | F-003 |
| Feature Name | Project Listing |
| Feature Category | Project Management |
| Priority Level | Critical |
| Status | Approved |
| Evidence basis | Asserted — `test_api.py` L22 and L25–26; declared — `README.md` L6–7 |
| Evidenced surface | `GET /projects` |

**Overview.** An authenticated caller retrieves the projects held in the store as a JSON array. The same route is the fixture's demonstrated rejection point, returning `401` when no credential is presented.

**Business Value.** Listing is the read half of the project workflow and the only route where both an authorized and an unauthorized outcome are pinned, which makes it the fixture's proof that a bearer-token check actually guards a business route.

**User Benefits.** An owner can confirm a creation round trip in a single follow-up call; a scanner-evaluation run gets one route that exercises the authentication gate in both directions.

**Technical Context.** L22 performs `client.get("/projects", headers=OWNER)` and asserts the `id` of element `0` in the returned array equals the `id` from the create response — a JSON array of project objects is therefore established, and with `setup_function` having emptied `PROJECTS` beforehand (L9) the created project is the only candidate for that position. Because exactly one project exists at assertion time, index-0 placement does not by itself prove a newest-first ordering rule. L26 omits headers entirely and asserts `status_code == 401`; the error body and the `WWW-Authenticate` header are not asserted anywhere. No query parameters, pagination, filtering or sorting inputs are evidenced.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-002 (the assertion needs a created project), F-004 (the credentialed and uncredentialed outcomes both depend on the token check), F-008 (`PROJECTS` as the read source) | `test_api.py` L9, L19–22, L26 |
| System Dependencies | FastAPI app object `app`; `PROJECTS` store | `test_api.py` L1–2 |
| External Dependencies | None | `README.md` L9 |
| Integration Requirements | HTTP `GET /projects`; optional `Authorization: Bearer <token>` header whose absence yields `401` | `test_api.py` L22, L26 |

### 2.1.4 F-004 Bearer-Token Authentication and Role Checks

| Field | Value |
|---|---|
| Unique ID | F-004 |
| Feature Name | Bearer-Token Authentication and Role Checks |
| Feature Category | Access Control |
| Priority Level | Critical |
| Status | Approved |
| Evidence basis | Declared — `README.md` L6 ("authentication-like bearer tokens and role checks"); asserted for the missing-credential case only — `test_api.py` L5, L25–26 |
| Evidenced surface | `Authorization` header on project routes |

**Overview.** Protected routes require an `Authorization` header carrying a bearer token. The token is associated with a role, and the role is checked before the route proceeds. Exactly one credential is evidenced: `owner-token`, which the fixture treats as owner-role.

**Business Value.** The authorization gate is the fixture's central planted weakness: the README names it "authentication-like" rather than authenticated, the credential is a literal demo string, and the only asserted denial is the absent-header case. That combination is what gives a proactive-insights scan a known access-control finding to report.

**User Benefits.** Callers must present a token to reach project routes, and an anonymous request is refused with a client-side `401` rather than served. Test authors get a reusable header mapping (`OWNER`, L5) and a stable negative assertion (L26).

**Technical Context.** The header shape is fixed by `{"Authorization": "Bearer owner-token"}` (L5) — scheme and value separated by one space, capitalisation as written. `test_missing_token_is_rejected` issues `GET /projects` with no headers and asserts `401` (L25–26), which establishes both that a guard exists on that route and that a missing credential is classified as unauthenticated rather than forbidden. Nothing evidences a `403` path, a malformed-header path, a wrong-role path, token expiry, or any second role: a term search of both files returns no `403`, `admin`, or role name other than `owner`. Whether the check runs as middleware, a FastAPI dependency, or a decorator is not observable, because `app.main` is absent; §1.2.2 establishes only that `TestClient` requests traverse the same routing and authentication stack a served request would.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | None. The guard is cross-cutting and precedes the store access it protects. | `test_api.py` L25–26 |
| System Dependencies | FastAPI's request-header access and dependency-injection mechanism, inside the `app.main` module that is absent from the checkout | `test_api.py` L1–2 |
| External Dependencies | None — there is no identity provider, no token service and no key material in the repository; the token is a demo string | `README.md` L31; `test_api.py` L5 |
| Integration Requirements | `Authorization: Bearer <token>` on every protected route; a missing header must yield `401` | `test_api.py` L5, L26 |

### 2.1.5 F-005 Task Workflow

| Field | Value |
|---|---|
| Unique ID | F-005 |
| Feature Name | Task Workflow |
| Feature Category | Task Management |
| Priority Level | High |
| Status | Approved |
| Evidence basis | Declared — `README.md` L6–7 ("A small project/task API"; "Project and task workflows"); partially evidenced by the `TASKS` store import at `test_api.py` L2 and its reset at L10 |
| Evidenced surface | None. No task route, payload or status code appears in either file. |

**Overview.** The README presents the service as a project *and task* API with project and task workflows. Tasks have a dedicated in-memory container, `TASKS`, distinct from `PROJECTS`. Beyond the store's existence, nothing about the workflow is specified.

**Business Value.** Tasks are the second half of the domain the fixture models, and their complete absence from the test suite is a deliberate, documented gap (`README.md` L8) — the scanner is expected to notice an advertised workflow with no verification.

**User Benefits.** Callers who create projects are advertised a further workflow for work items inside them. The benefit is stated by the README only; no request sequence is documented, so the workflow's usability cannot be assessed from this checkout.

**Technical Context.** `TASKS` is imported from `app.main` at L2 and cleared at L10 by `setup_function`, which proves three things: the container exists in the module namespace, it is mutable per process, and it holds state that must be reset between tests. That the tests reset it without ever exercising a task endpoint is itself the evidence that the workflow is untested. The README groups "project and task workflows" in one bullet, which implies an association between tasks and projects, but no foreign-key field, route path, or response shape appears in either file, so the association stays an implication rather than a documented contract. Route naming, verbs, task status transitions, and assignment semantics are unknowns that this section must leave unstated rather than invent.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-008 (`TASKS` container); F-002 and F-003 by implication of the README's project-and-task phrasing, with no evidenced field-level link; F-004 for any route protection, unevidenced for task routes | `test_api.py` L2, L10; `README.md` L6–7 |
| System Dependencies | FastAPI app object `app`; `TASKS` store exported by `app.main` | `test_api.py` L1–2 |
| External Dependencies | None | `README.md` L9 |
| Integration Requirements | Undetermined. No integration point for tasks is evidenced. | `test_api.py` (no task route) |

### 2.1.6 F-006 Team Membership

| Field | Value |
|---|---|
| Unique ID | F-006 |
| Feature Name | Team Membership |
| Feature Category | Collaboration |
| Priority Level | High |
| Status | Approved |
| Evidence basis | Declared only — `README.md` L7 ("team membership"); no corresponding store, route or test appears in `test_api.py` |
| Evidenced surface | None |

**Overview.** The README lists team membership alongside the project and task workflows. No membership store, endpoint, payload or permission effect is evidenced.

**Business Value.** Membership is the hook on which the fixture hangs its second advertised access-control concern: a real service would tie role checks to membership records, and the fixture leaves that relationship entirely unverified. Its value to a scanner evaluation is precisely its silence.

**User Benefits.** The README's users — project owners and team members (§1.1.3) — are promised a way to associate people with projects. Because no route exists in evidence, no benefit can be described beyond the declaration.

**Technical Context.** Uniquely among the seven capabilities, membership leaves no trace in the test suite at all: `test_api.py` imports `app`, `PROJECTS`, `TASKS` and `USAGE` (L2) and no membership container, and a term search of both files finds "team membership" only in `README.md` L7. Whether membership data would live in its own store, inside project records, or not at all cannot be determined. This section consequently records the capability and its total lack of verification rather than specifying behaviour the repository does not contain.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-004 by inference only — membership without role checks would not affect access — and F-002 for a project to be a member of; neither link is evidenced | `README.md` L6–7 |
| System Dependencies | The absent `app.main` module; no membership store is named anywhere | `test_api.py` L2 |
| External Dependencies | None | `README.md` L9 |
| Integration Requirements | Undetermined. No integration point for membership is evidenced. | `README.md` L7 |

### 2.1.7 F-007 Simulated Billing Limit

| Field | Value |
|---|---|
| Unique ID | F-007 |
| Feature Name | Simulated Billing Limit |
| Feature Category | Billing and Usage |
| Priority Level | Medium |
| Status | Approved |
| Evidence basis | Declared — `README.md` L7 ("a simulated billing limit"); partially evidenced by `USAGE` at `test_api.py` L2 and the reset `USAGE["used"] = 0` at L11 |
| Evidenced surface | None. No billing route, threshold or rejection response is evidenced. |

**Overview.** A usage counter named `USAGE`, holding the numeric key `used`, stands in for metered billing and is paired with a simulated limit. The counter is mutable process state that the test suite resets before every test.

**Business Value.** Billing limits are a classic source of unrequested-scale defects — enforcement points, off-by-one boundaries, and error semantics when the limit trips. Advertising the limit while asserting nothing about it gives a scanner a third documented gap to find.

**User Benefits.** Callers are advertised a spending ceiling that protects them from runaway consumption. The ceiling's value, its enforcement point and the response when it trips are all unstated, so the benefit exists only in the README.

**Technical Context.** `USAGE` is imported from `app.main` (L2) and reset with item assignment on the key `"used"` (L11), which establishes that it is a mutable mapping whose `used` value is numeric — a count reset to `0`, not a timestamp or a nested structure. No test reads the counter after a request, so whether any request increments it is unproven; and no threshold, comparison, or limit-exceeded response appears in either file. A term search finds "limit" once, in `README.md` L7, and "quota" nowhere. Two useful negative facts follow: the counter cannot be inspected out of process because it lives in memory, and the limit's value is not configured anywhere in the checkout — no environment variable or settings file exists.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-008 (`USAGE` as process state). Any dependency on the project, task or membership workflows is unstated, even though the README groups the limit in the same bullet (L7). | `test_api.py` L2, L11 |
| System Dependencies | The absent `app.main` module; no configuration source for the limit value exists in the checkout | `test_api.py` L2 |
| External Dependencies | None — billing is explicitly "simulated", with no payment processor or metering service | `README.md` L7 |
| Integration Requirements | Undetermined. No endpoint exposes usage, and no header, quota identifier or metering hook is evidenced. | `README.md` L7 |

### 2.1.8 F-008 In-Memory State Stores

| Field | Value |
|---|---|
| Unique ID | F-008 |
| Feature Name | In-Memory State Stores |
| Feature Category | Data and Persistence |
| Priority Level | Critical |
| Status | Approved |
| Evidence basis | Declared — `README.md` L9 ("No external database or service is required; data is held in memory"); asserted — `test_api.py` L2, L8–11 |
| Evidenced surface | Module-level `PROJECTS`, `TASKS`, `USAGE` exported by `app.main` |

**Overview.** All state lives in three module-level objects inside the application package. They are the only data tier: no database, no file, no cache, no external service.

**Business Value.** Self-containment is what makes the fixture scannable and runnable with zero provisioning (`README.md` L25–28: scan the repository root, select `main`, "do not configure an environment; this fixture is self-contained"). It also creates the fixture's documented durability gap, since every record dies with the process.

**User Benefits.** Developers and CI runs need nothing beyond a Python environment, so the fixture cannot fail for environmental reasons; test authors can read and mutate state directly through the same objects the application uses.

**Technical Context.** Three containers are observable. `PROJECTS` and `TASKS` respond to `clear()` (L9–10), marking them as mutable collection types; `USAGE` responds to item assignment on the key `"used"` (L11), marking it as a mutable mapping. All three are imported by the test module, so they are the same objects the request handlers mutate — there is no serialization boundary and no per-request copy. The tests exploit exactly that: `setup_function` resets the singletons in place instead of rebuilding the application, which would be impossible against an external store. Storage is process-local and non-durable; nothing in either file describes eviction, concurrency control, or persistence.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | None. Every other feature depends on this one. | `test_api.py` L2, L8–11 |
| System Dependencies | Python process lifetime; the absent `app.main` module that defines the objects; no `requirements.txt` in the checkout names any storage library | `test_api.py` L2; `README.md` L15 |
| External Dependencies | None, by design | `README.md` L9, L25–28 |
| Integration Requirements | Import-level contract: `from app.main import PROJECTS, TASKS, USAGE` must resolve, and the objects must be mutable in the ways L9–11 assume | `test_api.py` L2, L8–11 |

### 2.1.9 F-009 In-Process Test Harness and State Isolation

| Field | Value |
|---|---|
| Unique ID | F-009 |
| Feature Name | In-Process Test Harness and State Isolation |
| Feature Category | Test Infrastructure |
| Priority Level | High |
| Status | Completed |
| Evidence basis | Present in the checkout — the whole of `test_api.py`; run instruction at `README.md` L20–23 |
| Evidenced surface | `pytest -q`; `TestClient(app)`; `setup_function` |

**Overview.** A three-test pytest module drives the real ASGI application in process and resets the in-memory stores before each test through pytest's per-function setup hook.

**Business Value.** This is the only executable specification of the service in the checkout, and the harness that keeps it deterministic. It is also a deliberate part of the product: `README.md` L8 advertises a suite that covers "a few happy paths while leaving important workflows and non-functional behaviours untested", so the harness's shallowness is a specified property, not an oversight.

**User Benefits.** A maintainer runs one command, `pytest -q` (`README.md` L22), and needs no server, no fixtures beyond the module-level client, and no cleanup between runs; every test starts from an empty project and task store and a zeroed usage counter.

**Technical Context.** `client = TestClient(app)` is created once at module level (L4) and shared by all three tests, so each request traverses the application's real routing, dependency injection, authentication and serialization stack without a socket. `setup_function` (L8–11) runs before each test and performs three in-place resets: `PROJECTS.clear()`, `TASKS.clear()`, `USAGE["used"] = 0`. Isolation is therefore in-process and per-function, not per-module: no state survives a test, and no test depends on another's residue — an isolation the index-0 assertion at L22 relies on. The three tests are `test_health_endpoint` (L14), `test_owner_can_create_and_list_project` (L18) and `test_missing_token_is_rejected` (L25). The suite cannot be executed in this checkout, because `app.main` and `requirements.txt` are both absent, so `pytest -q` fails at import time; the harness is complete as a file but not runnable as a checkout.

**Dependencies.**

| Type | Detail | Source |
|---|---|---|
| Prerequisite Features | F-001, F-002, F-003, F-004 and F-008 — the three tests assert against these, and the reset hook assumes F-008's objects are importable and mutable | `test_api.py` L1–2, L8–26 |
| System Dependencies | `pytest` as the runner (`README.md` L22); `fastapi.testclient.TestClient` (L1); the absent `app.main` module and `requirements.txt` manifest (`README.md` L15) | `test_api.py` L1–2; `README.md` L15, L22 |
| External Dependencies | None — no network listener, database or service is contacted | `test_api.py` L4 |
| Integration Requirements | Import-level contract `from app.main import app, PROJECTS, TASKS, USAGE`; the runner must invoke pytest's `setup_function` hook resolution in a module without test classes | `test_api.py` L2, L8 |


## 2.2 Functional Requirements Table

Requirement IDs follow `F-XXX-RQ-YYY`, where `XXX` is the feature number from §2.1 and `YYY` is sequential within that feature. Priorities use `Must-Have`, `Should-Have` and `Could-Have`; complexity uses `High`, `Medium` and `Low`.

Three conventions apply to every table below.

- **Acceptance criteria name their verification.** "Asserted" means `test_api.py` contains the quoted assertion and its line number is given. "Not asserted" means the requirement is entailed by a `README.md` declaration but no artifact verifies it; those rows are marked so a reader never mistakes a declaration for a proof.
- **Absent specifications are recorded as absent.** A term search of both files returns no match for latency, throughput, SLA, performance, version, license, validation, quota, `403`, `422`, `404` or `429`. Where a technical-specification cell says "none specified", that reflects the repository, not an omission in this document.
- **Unverifiable requirements stay in the catalog.** Dropping the unasserted requirements of F-005, F-006 and F-007 would hide exactly the gaps that `README.md` L8 advertises as intentional, so they are carried with `Not asserted` acceptance criteria instead.

### 2.2.1 F-001 Health Probe Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-001-RQ-001 | The service exposes a liveness route `GET /health` that answers without a credential. | `client.get("/health")` with no headers returns a body equal to `{"status": "ok"}` — asserted, `test_api.py` L14–15. The status code itself is not asserted. | Must-Have |
| F-001-RQ-002 | The health payload is exactly one key, `status`, valued `ok`; no additional field may be added. | Whole-body equality with `{"status": "ok"}` fails on any added, renamed or removed key — asserted, L15. | Must-Have |
| F-001-RQ-003 | The health route bypasses the bearer-token check applied to project routes. | The probe is issued with no `Authorization` header and must yield the success body rather than the `401` that L26 pins for `GET /projects` — asserted implicitly by L15. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-001-RQ-001 | Low | No body, query, header or credential; returns JSON `{"status": "ok"}`; no latency target specified | Reads and writes no store; publicly reachable by design |
| F-001-RQ-002 | Low | Response shape is fixed at one field | No validation applies; response is a constant, so no data requirement exists |
| F-001-RQ-003 | Low | Carries no credential | The exemption must stay confined to this route; only `GET /projects` is evidenced as protected (L26) |

### 2.2.2 F-002 Project Creation Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-002-RQ-001 | `POST /projects` accepts a JSON object carrying a `name` field and creates a project. | `POST /projects` with `{"name": "Release QA"}` and the owner header returns status `200` — asserted, `test_api.py` L19–20. `201` is not what the contract requires. | Must-Have |
| F-002-RQ-002 | The response echoes the created project's name. | `created.json()["name"] == "Release QA"` — asserted, L21. | Must-Have |
| F-002-RQ-003 | The service assigns a server-generated identifier, returned as `id`. | The create response exposes `["id"]`, and that value equals the `id` seen in the later listing — asserted, L22. The generation scheme and format are unasserted. | Must-Have |
| F-002-RQ-004 | The created project is written to the `PROJECTS` store and observed by a later request in the same process. | A `GET /projects` issued after the create returns the project — asserted, L22. | Must-Have |
| F-002-RQ-005 | Project creation requires an authenticated caller holding an owner-role credential. | Not asserted. The only create call in the suite carries `OWNER` (L19); no unauthenticated or wrong-role create is tested. | Should-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-002-RQ-001 | Low | Input `{"name": <string>}` plus `Authorization: Bearer owner-token`; output JSON object at status `200`; no performance criterion stated | No documented rule on duplicate names, name length, character set or empty names; no `422` path is asserted |
| F-002-RQ-002 | Low | Echo of the submitted `name` | No transformation rule evidenced (case, trimming) |
| F-002-RQ-003 | Medium | Emits `id` | Uniqueness across projects is implied by the round-trip comparison at L22 but never tested for collisions; format unknown |
| F-002-RQ-004 | Low | Writes one record to `PROJECTS`; process-lifetime only | Durable storage is explicitly excluded (`README.md` L9, L30–31) |
| F-002-RQ-005 | Medium | Would require the header F-004 defines | Not exercised; the authorization rule for writes is the least verified part of the project workflow |

### 2.2.3 F-003 Project Listing Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-003-RQ-001 | `GET /projects` returns the project collection as a JSON array of project objects. | `client.get("/projects", headers=OWNER).json()` is indexable at `[0]` and that element exposes `["id"]` — asserted, `test_api.py` L22. | Must-Have |
| F-003-RQ-002 | The most recently created project occupies the first position in the listing. | With exactly one project present, `json()[0]["id"]` equals the created `id` — asserted, L22. Ordering among two or more projects is not asserted. | Must-Have |
| F-003-RQ-003 | A listing request that omits the `Authorization` header is refused with `401`. | `client.get("/projects").status_code == 401` — asserted, L26. Response body and `WWW-Authenticate` header are not asserted. | Must-Have |
| F-003-RQ-004 | An empty store yields an empty JSON array rather than an error. | Not asserted; no test lists projects before creating one. | Should-Have |
| F-003-RQ-005 | The listing reflects state written by earlier requests in the same process. | The round trip at L19–L22 is the only evidence; no cross-process or restart continuity is possible with F-008's storage. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-003-RQ-001 | Low | Input `Authorization: Bearer owner-token`; output JSON array; no latency target specified | Reads every record in `PROJECTS`; no field-level projection is evidenced |
| F-003-RQ-002 | Low | Ordering by insertion or creation time, not specified beyond the single-element case | Relies on `setup_function` having emptied the store (L9), so the ordering assertion is only valid under per-test isolation |
| F-003-RQ-003 | Low | Missing header produces `401` | No body schema, no challenge header and no distinguishing error code is required by any artifact |
| F-003-RQ-004 | Low | Empty collection produces `[]` | Not exercised; whether the route returns `[]` or `null`/`404` is unknown |
| F-003-RQ-005 | Low | No input beyond the credential | Non-durable; the contract holds only within one process lifetime |

### 2.2.4 F-004 Bearer-Token Authentication and Role Checks Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-004-RQ-001 | Protected routes read the credential from the `Authorization` header in the form `Bearer <token>`. | The fixture's header mapping `{"Authorization": "Bearer owner-token"}` succeeds on both project routes — asserted, `test_api.py` L5, L19, L22. | Must-Have |
| F-004-RQ-002 | A protected route called without the `Authorization` header is rejected as unauthenticated with `401`. | `client.get("/projects").status_code == 401` — asserted, L25–26. | Must-Have |
| F-004-RQ-003 | The owner-role token authorises project creation and project listing. | Both project calls carry `OWNER` and produce the asserted results — asserted, L19–22. | Must-Have |
| F-004-RQ-004 | A request presenting an unrecognised, expired or malformed token is refused. | Not asserted; no invalid-token, wrong-scheme or empty-token case exists in the suite. Declared by "role checks" at `README.md` L6. | Should-Have |
| F-004-RQ-005 | An authenticated caller lacking the required role for an operation is refused with a role-denial response. | Not asserted; the string `403` appears nowhere in the repository, and no role other than `owner` is named. | Should-Have |
| F-004-RQ-006 | Only demo credentials may be used; no real secret, key or identity provider may be introduced. | `owner-token` is a literal in the test module (L5) and `README.md` L31 forbids deploying the fixture or using real credentials. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-004-RQ-001 | Medium | Input `Authorization: Bearer <token>`; output is route-specific | Scheme and token separated by a single space, capitalisation as written; whether parsing is case-insensitive is unknown because `app.main` is absent |
| F-004-RQ-002 | Low | Header absent produces `401` | Classified unauthenticated, not forbidden; the enforcement mechanism (dependency, middleware or decorator) is not observable |
| F-004-RQ-003 | Medium | Token `owner-token` maps to owner role | The token-to-role mapping table is the fixture's planted weakness: a literal string, no signing, no expiry |
| F-004-RQ-004 | Medium | Invalid credential should produce a client-error response | No status code, body or challenge header is specified anywhere |
| F-004-RQ-005 | High | Wrong-role credential should produce a denial | No permission matrix exists in either file, so role granularity is unspecified |
| F-004-RQ-006 | Low | No production credential path exists | Compliance posture is explicit: synthetic QA fixture, not production (`README.md` L30–31) |

### 2.2.5 F-005 Task Workflow Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-005-RQ-001 | Tasks are held in a dedicated in-memory container, `TASKS`, distinct from `PROJECTS`. | `TASKS` imports from `app.main` and accepts `clear()` — asserted, `test_api.py` L2, L10. | Must-Have |
| F-005-RQ-002 | The API exposes a task workflow within the project/task API the README declares. | Not asserted. Declared at `README.md` L6–7 with no route, payload, status code or field; not verifiable in this checkout. | Must-Have |
| F-005-RQ-003 | Task routes, once present, are governed by the same bearer-token and role checks as project routes. | Not asserted; the declaration "role checks" (`README.md` L6) does not name which routes it covers. | Should-Have |
| F-005-RQ-004 | Task state is discarded between test runs by the isolation hook. | `setup_function` clears `TASKS` before every test — asserted, L10. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-005-RQ-001 | Low | Import-level contract only; no HTTP surface evidenced | Container type is a mutable collection supporting `clear()`; whether it is keyed by project is unknown |
| F-005-RQ-002 | High | Undetermined | No task status model, assignment rule, or project link field is recorded |
| F-005-RQ-003 | High | Undetermined | Whether tasks inherit project membership is unstated |
| F-005-RQ-004 | Low | No input | The reset at L10 implies task records accumulate within a process, which is the only behavioural clue available |

### 2.2.6 F-006 Team Membership Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-006-RQ-001 | The API supports team membership as part of the project workflow. | Not asserted. Declared by name only at `README.md` L7; no store, route, payload or field is evidenced anywhere. | Must-Have |
| F-006-RQ-002 | Membership determines which callers may act on a project. | Not asserted and not stated; no role-to-membership rule is recorded, and the repository contains no membership test. | Could-Have |
| F-006-RQ-003 | Membership records, once introduced, are process-local like all other state. | Inferred from F-008 (`README.md` L9); no membership container is named in `test_api.py` L2, so this holds only as a consequence of the storage model. | Could-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-006-RQ-001 | High | Undetermined | No data model, no identifier and no lifecycle rule exists in evidence |
| F-006-RQ-002 | High | Undetermined | The absence of any membership-aware authorization is the fixture's unverifiable access-control area |
| F-006-RQ-003 | Low | No input | Follows from F-008; no separate verification is possible |

### 2.2.7 F-007 Simulated Billing Limit Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-007-RQ-001 | The service maintains a usage counter in `USAGE` under the key `used`, numeric and resettable to `0`. | `USAGE["used"] = 0` executes in `setup_function` — asserted, `test_api.py` L11; `USAGE` is imported at L2. | Must-Have |
| F-007-RQ-002 | Consumption is metered against a simulated billing limit. | Not asserted. Declared at `README.md` L7; no test reads `USAGE["used"]` after a request, so even the increment is unproven. | Should-Have |
| F-007-RQ-003 | A request that would exceed the limit is refused with a distinguishable error response. | Not asserted; the repository contains no limit value, threshold comparison, or `429`/`4xx` limit response. | Could-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-007-RQ-001 | Low | No input; mapping assignment on key `used` | Must be numeric, since the reset value is an integer literal; no observability outside the process |
| F-007-RQ-002 | Medium | Undetermined | The limit value is configured nowhere — no settings file or environment variable exists in the checkout |
| F-007-RQ-003 | High | Undetermined | Boundary behaviour (at-limit versus over-limit) and error semantics are entirely unspecified |

### 2.2.8 F-008 In-Memory State Stores Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-008-RQ-001 | `PROJECTS` and `TASKS` are module-level mutable containers exported by `app.main` and support `clear()`. | The import at L2 resolves and the calls at L9–10 succeed — asserted. | Must-Have |
| F-008-RQ-002 | `USAGE` is a module-level mutable mapping that supports item assignment on the key `used`. | `USAGE["used"] = 0` executes — asserted, L11. | Must-Have |
| F-008-RQ-003 | All state is process-local and non-durable; no external database, cache or service may be required. | Declared at `README.md` L9 and implied by the scan setup, which requires no configured environment (`README.md` L25–28). | Must-Have |
| F-008-RQ-004 | The containers the tests import are the same objects request handling mutates, with no copy or serialization boundary. | The suite resets the imported singletons instead of rebuilding the application, and the index-0 assertion at L22 depends on that reset having taken effect — asserted indirectly. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-008-RQ-001 | Low | Import path `app.main`; no HTTP surface | Container element type is not specified; `PROJECTS` holds project objects with `id` and `name` (L21–22) |
| F-008-RQ-002 | Low | Mutable mapping with a numeric `used` entry | No secondary keys are evidenced |
| F-008-RQ-003 | Low | No input | No persistence, migration, backup or export path exists; restart destroys all records |
| F-008-RQ-004 | Medium | Shared module-level objects across request handling and tests | No concurrency control, locking or isolation between simultaneous requests is evidenced |

### 2.2.9 F-009 In-Process Test Harness and State Isolation Requirements

| Requirement ID | Requirement Description | Acceptance Criteria | Priority |
|---|---|---|---|
| F-009-RQ-001 | The suite drives the real ASGI application in process, without a listening socket. | A module-level `client = TestClient(app)` serves every test — asserted, `test_api.py` L4. | Must-Have |
| F-009-RQ-002 | Application state is reset before every test function. | `setup_function` clears `PROJECTS` and `TASKS` and sets `USAGE["used"] = 0` — asserted, L8–11. | Must-Have |
| F-009-RQ-003 | The suite runs from a single command with no configuration. | `pytest -q` per `README.md` L22. Not executable in this checkout: `app.main` and `requirements.txt` are absent, so collection fails at import. | Must-Have |
| F-009-RQ-004 | Exactly three tests exist, covering the health probe, the owner project round trip and missing-token rejection. | Three `test_*` functions at L14, L18 and L25. | Must-Have |
| F-009-RQ-005 | The suite intentionally omits task, membership, billing, role-denial, input-validation and non-functional coverage. | No assertion in the module touches those areas; `README.md` L8 states the omission is deliberate. | Must-Have |

| Requirement ID | Complexity | Input to Output | Rules, Data, Security |
|---|---|---|---|
| F-009-RQ-001 | Low | Requests execute in process against `app` | No performance, load or concurrency assertion exists |
| F-009-RQ-002 | Low | Per-function reset of three singletons | Correct only while F-008-RQ-004 holds; a copy-on-read store would silently break isolation |
| F-009-RQ-003 | Low | Command `pytest -q` | No `pytest.ini`, `pyproject.toml` or `conftest.py` exists in the checkout |
| F-009-RQ-004 | Low | Three collected tests | Preserving exactly three is the fixture's answer key; extra tests would change what a scan is measured against |
| F-009-RQ-005 | Medium | No input | The gap is a specified property, not a defect to be repaired by this document |

### 2.2.10 Traceability Matrix

Every requirement in §2.2.1–§2.2.9 traced to its evidence, its verification state and the specification section that covers the surrounding behaviour.

| Feature | Requirements | Evidence | Related Sections |
|---|---|---|---|
| F-001 Health Probe | F-001-RQ-001 – RQ-003 (3) | `test_api.py` L14–15; `README.md` L11–18 | §1.2.2, §2.1.1, §2.3.5 |
| F-002 Project Creation | F-002-RQ-001 – RQ-005 (5) | `test_api.py` L19–21; `README.md` L6–7 | §1.3.1, §2.1.2, §2.3.1 |
| F-003 Project Listing | F-003-RQ-001 – RQ-005 (5) | `test_api.py` L22, L25–26 | §1.3.1, §2.1.3, §2.3.5 |
| F-004 Bearer-Token Authentication and Role Checks | F-004-RQ-001 – RQ-006 (6) | `test_api.py` L5, L19, L22, L25–26; `README.md` L6 | §1.2.3, §2.1.4, §2.4.4 |
| F-005 Task Workflow | F-005-RQ-001 – RQ-004 (4) | `test_api.py` L2, L10; `README.md` L6–7 | §1.3.2, §2.1.5 |
| F-006 Team Membership | F-006-RQ-001 – RQ-003 (3) | `README.md` L7 only | §1.3.2, §2.1.6 |
| F-007 Simulated Billing Limit | F-007-RQ-001 – RQ-003 (3) | `test_api.py` L2, L11; `README.md` L7 | §1.3.2, §2.1.7 |
| F-008 In-Memory State Stores | F-008-RQ-001 – RQ-004 (4) | `test_api.py` L2, L8–11; `README.md` L9, L25–28 | §1.2.2, §2.1.8 |
| F-009 In-Process Test Harness and State Isolation | F-009-RQ-001 – RQ-005 (5) | `test_api.py` L1–26; `README.md` L20–23 | §1.2.3, §2.1.9 |

Verification state by feature, showing how much of each contract the checkout can actually prove.

| Feature | Requirements | Asserted by `test_api.py` | Declared but unverified |
|---|---|---|---|
| F-001 | 3 | 3 | 0 |
| F-002 | 5 | 4 | 1 (F-002-RQ-005) |
| F-003 | 5 | 3 | 2 (F-003-RQ-004, RQ-005) |
| F-004 | 6 | 3 | 3 (F-004-RQ-004, RQ-005, and the posted-write guard implied by RQ-003) |
| F-005 | 4 | 2 | 2 (F-005-RQ-002, RQ-003) |
| F-006 | 3 | 0 | 3 |
| F-007 | 3 | 1 | 2 (F-007-RQ-002, RQ-003) |
| F-008 | 4 | 4 | 0 |
| F-009 | 5 | 4 | 1 (F-009-RQ-003, unexecutable in this checkout) |
| **Total** | **38** | **24** | **14** |

Process flowcharts for the evidenced request path are in §2.3.5; the dependency structure the requirements share is in §2.3.1.


## 2.3 Feature Relationships

Relationships below are limited to two kinds. **Evidenced** relationships are asserted in `test_api.py` or follow necessarily from its imports and resets. **Declared** relationships are stated in `README.md` without any executable trace. No third kind is used, so a dashed edge in §2.3.1 always means "the README says so and nothing verifies it".

### 2.3.1 Feature Dependency Map

Arrows point from a dependent feature to the feature it depends on.

```mermaid
flowchart TD
    subgraph EvidencedFeatures["Evidenced in test_api.py"]
        F001["F-001 Health Probe"]
        F002["F-002 Project Creation"]
        F003["F-003 Project Listing"]
        F004["F-004 Bearer-Token Auth and Role Checks"]
        F008["F-008 In-Memory State Stores"]
        F009["F-009 In-Process Test Harness"]
    end
    subgraph DeclaredFeatures["Declared in README.md only"]
        F005["F-005 Task Workflow"]
        F006["F-006 Team Membership"]
        F007["F-007 Simulated Billing Limit"]
    end
    F002 -->|"owner credential"| F004
    F003 -->|"owner credential plus 401 gate"| F004
    F002 -->|"writes PROJECTS"| F008
    F003 -->|"reads PROJECTS"| F008
    F009 -->|"asserts"| F001
    F009 -->|"asserts"| F002
    F009 -->|"asserts"| F003
    F009 -->|"asserts"| F004
    F009 -->|"resets"| F008
    F005 -.->|"TASKS container only"| F008
    F005 -.->|"no route or payload"| F002
    F006 -.->|"no store or interface"| F004
    F007 -.->|"USAGE counter only"| F008
```

| Relationship | Kind | Consequence |
|---|---|---|
| F-002, F-003 → F-004 | Evidenced | Neither project route is demonstrated without the owner header; the `401` at `test_api.py` L26 shows the gate is reached before the store |
| F-002, F-003 → F-008 | Evidenced | Both round-trip assertions pass only because `PROJECTS` retains the record between requests; `setup_function`'s `clear()` at L9 proves the store is the shared medium |
| F-001 → F-004 (exemption) | Evidenced | The probe answers without a credential while `GET /projects` returns `401`, so the guard is applied per route, not process-wide |
| F-009 → F-001, F-002, F-003, F-004, F-008 | Evidenced | The harness is the sole verifier of every other evidenced feature; removing it leaves the service unverified |
| F-005 → F-008 | Declared | Only `TASKS.clear()` (L10) shows the container exists; no task route, payload or project link is recorded |
| F-005 → F-002 | Declared | The README groups project and task workflows in one bullet (`README.md` L6–7); no field ties a task to a project |
| F-006 → F-004 | Declared | Membership is named in the same bullet as the role checks, but no membership-aware authorization exists in evidence |
| F-007 → F-008 | Declared plus partial evidence | `USAGE["used"]` is evidenced as mutable state; its link to any request or limit is not |
| F-006 and F-007 → each other, or to F-002 | Undetermined | The README lists membership and the billing limit together (`README.md` L7) but no artifact relates them |

### 2.3.2 Integration Points

Every integration point the checkout evidences or declares, with nothing inferred beyond the two files.

| Integration Point | Participants and Direction | Mechanism | Evidence |
|---|---|---|---|
| Health probe | Any caller → service | HTTP `GET /health`, no credential, JSON body `{"status": "ok"}` | `test_api.py` L14–15 |
| Project create | Owner-role caller → service | HTTP `POST /projects`, JSON body with `name`, `Authorization: Bearer owner-token` | `test_api.py` L19–21 |
| Project list | Owner-role caller → service | HTTP `GET /projects` with the same header, JSON array response | `test_api.py` L22 |
| Anonymous refusal | Caller without credential → service | HTTP `GET /projects` with no header, `401` response | `test_api.py` L25–26 |
| Interactive documentation | Reviewer browser → uvicorn server | Generated docs page on the served application | `README.md` L18 |
| Test harness transport | pytest → ASGI application | `TestClient(app)` executing in process with no listening socket | `test_api.py` L1, L4 |
| Store access | Test module → application state | Direct import of `PROJECTS`, `TASKS`, `USAGE` from `app.main`, then in-place mutation | `test_api.py` L2, L8–11 |
| Task workflow | Unspecified → service | Declared only; no route, verb, payload or status code recorded | `README.md` L6–7 |
| Team membership | Unspecified → service | Declared only; no interface recorded | `README.md` L7 |
| Billing limit | Unspecified → service | Declared only; no endpoint, header or threshold recorded | `README.md` L7 |

No outbound integration exists: the README states no external database or service is required (`README.md` L9) and instructs that no environment be configured (`README.md` L25–28). No identity provider, message broker, webhook, payment processor, telemetry exporter or CI integration appears in either file.

### 2.3.3 Shared Components

| Component | Features Served | Contract It Must Satisfy | Evidence |
|---|---|---|---|
| FastAPI application object `app` (module `app.main`) | F-001 – F-005, F-009 | Must expose the evidenced routes, apply the bearer-token check to project routes only, and be importable as `app.main:app` for uvicorn and `TestClient` | `test_api.py` L1–2, L4; `README.md` L16 |
| `PROJECTS` container | F-002, F-003, F-008, F-009 | Mutable, supports `clear()`, holds project objects exposing `id` and `name` | `test_api.py` L2, L9, L21–22 |
| `TASKS` container | F-005, F-008, F-009 | Mutable, supports `clear()` | `test_api.py` L2, L10 |
| `USAGE` mapping | F-007, F-008, F-009 | Mutable mapping with a numeric `used` entry assignable to `0` | `test_api.py` L2, L11 |
| `Authorization` bearer credential | F-002, F-003, F-004 | Values of the form `Bearer <token>`; `owner-token` must resolve to an owner role | `test_api.py` L5, L19, L22 |
| `TestClient` instance | F-001 – F-004, F-009 | One module-level client shared by every test, issuing requests against the real application | `test_api.py` L4 |
| `setup_function` reset hook | F-008, F-009, plus F-005 and F-007 through the containers they reset | Runs before every test function and leaves both stores empty and usage at zero | `test_api.py` L8–11 |

The two shared components furthest from any test are the largest unknowns: the credential-to-role mapping is exercised only for one literal token, and `TASKS` is reset without ever being read.

### 2.3.4 Common Services

| Common Service | Cross-Cutting Role | Features Relying On It | Evidence |
|---|---|---|---|
| Bearer-token validation and role check | Authenticates and authorizes requests before business logic runs | F-002, F-003 (F-004 is the service itself; F-005, F-006 are declared to rely on it) | `test_api.py` L5, L26; `README.md` L6 |
| In-memory state access | Single data tier for every workflow, with no serialization boundary | F-002, F-003, F-005, F-007, F-008, F-009 | `test_api.py` L2, L8–11; `README.md` L9 |
| FastAPI routing, body parsing and JSON serialization | Turns HTTP requests into handler calls and handler returns into JSON responses | F-001, F-002, F-003 | `test_api.py` L1, L15, L19–22 |
| ASGI server (uvicorn) | Serves the same application object outside the test harness | F-001 – F-004 in local operation, undetermined for F-005 – F-007 | `README.md` L16, L18 |
| pytest runner and per-function reset hook | Provides collection, the `setup_function` lifecycle and a single-command entry point | F-009 primarily; every asserted requirement of F-001 – F-004 and F-008 depends on it | `README.md` L22; `test_api.py` L8–11 |

No logging, metrics, tracing, rate-limiting, caching, queueing or scheduling service exists in either file, so none is claimed here.

### 2.3.5 Evidenced Request Path

The flowchart covers only routes and decisions an artifact pins. It is the process reference for the requirements in §2.2 and the integration points in §2.3.2; the task, membership and billing workflows have no evidenced path and are therefore absent rather than sketched.

```mermaid
flowchart TD
    Entry["Request arrives through TestClient or the uvicorn server"] --> PathChoice{"Requested path"}
    PathChoice -->|"GET /health"| HealthOK["Return JSON body with status equal to ok, no credential needed"]
    PathChoice -->|"GET /projects or POST /projects"| HasHeader{"Authorization header present"}
    HasHeader -->|"absent"| Reject401["Return 401; response body not asserted"]
    HasHeader -->|"Bearer owner-token"| VerbChoice{"Which project route"}
    VerbChoice -->|"POST /projects"| CreateProject["Create project from the JSON name field and return 200 with name and id"]
    VerbChoice -->|"GET /projects"| ListProjects["Return a JSON array with the created project at index 0"]
    CreateProject --> ProjectStore[("PROJECTS in-memory container")]
    ListProjects --> ProjectStore
    HealthOK --> Serialized["Response serialized as JSON"]
    Reject401 --> Serialized
    CreateProject --> Serialized
    ListProjects --> Serialized
    Harness["setup_function runs before every test"] -.->|"clears PROJECTS and TASKS, zeroes USAGE used"| ProjectStore
```

Two properties of this path are worth naming because they constrain every feature above. The authentication decision precedes the store access on project routes, which is why `401` is the evidenced anonymous outcome rather than an empty listing. And the harness reset mutates the same container the request path reads, which is what makes the index-0 listing assertion reproducible across runs.


## 2.4 Implementation Considerations

The considerations below apply per feature and are stated with the same evidence discipline as the catalog: a constraint is listed only where an artifact imposes it, and the absence of a constraint is recorded as an absence. Two structural facts shape almost every row — the implementation package `app.main` is absent from the checkout, and all state lives in process memory (`README.md` L9).

### 2.4.1 Technical Constraints

| Feature | Constraint | Basis |
|---|---|---|
| F-001 | The health payload is a constant, compared by whole-body equality; adding a field, a timestamp or a version key breaks the suite. The route must stay reachable without a credential while project routes stay guarded. | `test_api.py` L15 versus L26 |
| F-002 | Success is `200`, not `201`; the request field is named `name` and the response field for the identifier is `id`. The handler, validation model and identifier format are unreadable because `app.main` is absent. | `test_api.py` L19–21 |
| F-003 | The response must be a JSON array, since the test indexes `[0]`; the ordering contract is only evidenced for a single-element collection. No pagination, filtering or projection parameter is evidenced. | `test_api.py` L22 |
| F-004 | The header shape is literal: scheme `Bearer`, one space, token value. Only `owner-token` is evidenced, and the enforcement mechanism (middleware, dependency or decorator) cannot be determined from the checkout. | `test_api.py` L5, L26 |
| F-005 | `TASKS` must remain importable from `app.main` and support `clear()`. No route, verb, payload or field is constrained, because none is recorded. | `test_api.py` L2, L10 |
| F-006 | No constraint can be stated. The capability exists only as three words in the README. | `README.md` L7 |
| F-007 | `USAGE` must be a mutable mapping with a numeric `used` entry assignable to `0`. The limit value is configured nowhere: no settings module, environment variable or manifest exists in the checkout. | `test_api.py` L2, L11; `README.md` L15 |
| F-008 | Storage is process memory only, so state cannot survive a restart, be shared between processes, or be inspected from outside the process. No `requirements.txt` declares a storage library. | `README.md` L9, L30–31 |
| F-009 | The suite has no `conftest.py`, `pytest.ini` or `pyproject.toml`, and no test classes; isolation depends on the module-level `setup_function` hook and on the imported singletons being the live application state. | `test_api.py` L8–11; tree of the repository root |

The single largest constraint is not per-feature: the checkout cannot start the service or run its tests. `pip install -r requirements.txt` (`README.md` L15) and `uvicorn app.main:app --reload` (L16) both require artifacts absent from every commit, so F-001 to F-008 describe an intended runtime rather than a reachable one.

### 2.4.2 Performance Requirements

No latency, throughput, concurrency, availability or resource target exists anywhere in the repository; a term search of both files returns no match for latency, throughput, performance, SLA, timeout or retry. The performance-relevant facts that can be stated are structural.

| Feature | Stated requirement | Observable performance characteristic |
|---|---|---|
| F-001 | None | Returns a constant body; performs no store access, so its cost is independent of data volume |
| F-002 | None | Single write to `PROJECTS`; no transaction, index or serialization layer is evidenced |
| F-003 | None | Reads the whole `PROJECTS` container with no pagination evidenced, so response size grows with the collection |
| F-004 | None | One header parse and one role lookup per protected request; no caching or token introspection call is evidenced |
| F-005 – F-007 | None | No endpoint exists in evidence, so no performance surface can be described |
| F-008 | None | Process-memory reads and writes; no I/O path exists |
| F-009 | None | Requests execute in process through `TestClient`, avoiding a network hop; the suite's runtime is therefore bounded by Python and FastAPI call overhead, not by transport |

Absent targets should be read as part of the fixture's design, not as an oversight in this document: `README.md` L8 states that non-functional behaviour is left untested on purpose, which is precisely the gap a scan is expected to report.

### 2.4.3 Scalability Considerations

| Feature | Scalability consideration | Basis |
|---|---|---|
| F-001 | Trivially scalable — the probe holds no state, so any number of concurrent callers receive the same constant | `test_api.py` L15 |
| F-002, F-003 | Bound to a single process: a second process would hold a different `PROJECTS` container, so a project created on one instance is invisible on another | `test_api.py` L2; `README.md` L9 |
| F-004 | Token-to-role mapping lives in the application process, so scaling out would need the mapping replicated rather than consulted centrally; no mechanism for that exists | `test_api.py` L5 |
| F-005 – F-007 | Undetermined; with no evidenced interface there is nothing to scale | `README.md` L6–7 |
| F-008 | No concurrency control, locking or copy-on-write is evidenced, so simultaneous mutation of a shared container is an unaddressed concern; no eviction or retention policy exists, so memory grows with use | `test_api.py` L9–11 |
| F-009 | Tests are per-function isolated and share one client; they cannot run meaningfully in parallel against the same process because the reset hook mutates global state | `test_api.py` L4, L8–11 |

Horizontal scaling, load balancing, read replicas, sharding and caching are all out of scope by construction, since the storage model has no shared tier to scale.

### 2.4.4 Security Implications

| Feature | Security implication | Basis |
|---|---|---|
| F-001 | The health route is reachable without authentication; it discloses only that the process is up, and that exemption must not spread to business routes | `test_api.py` L15, L26 |
| F-002 | Creation is only ever exercised with an owner credential; whether an unauthenticated or wrong-role create is refused is unverified, which is the least-verified write path in the service | `test_api.py` L19 |
| F-003 | The only asserted denial is `401` for a missing header. No body, error code or `WWW-Authenticate` challenge is asserted, so probe-resistant error handling cannot be confirmed | `test_api.py` L26 |
| F-004 | Authentication is "authentication-like" (`README.md` L6): a literal demo token with no signing, expiry, rotation or revocation in evidence, and no role other than `owner`. No `403` path exists anywhere, so role denial is unproven | `test_api.py` L5; `README.md` L6, L31 |
| F-005, F-006 | If task and membership routes exist, their protection is unverifiable; membership in particular would be an authorization surface with no test at all | `README.md` L6–7 |
| F-007 | A billing limit that may not be enforced is a consuming-side risk with no observable alerting, since usage lives in memory and is exposed by no endpoint | `test_api.py` L11 |
| F-008 | All records are process-local and lost on restart; no secret store, encryption, audit log or access control exists around the containers, which the tests read and mutate directly | `test_api.py` L2, L8–11 |
| F-009 | The suite ships a literal credential and no secret loading, which is safe only under the written prohibition on deployment and real credentials | `README.md` L30–31 |

The repository declares its own security posture explicitly: it is "a synthetic QA fixture, not a production application" whose in-memory storage, demo tokens and incomplete coverage exist "for scanner evaluation only", with the instruction "Do not deploy it or use real credentials" (`README.md` L30–31). Any operational use of F-001 to F-009 therefore violates the product's own terms rather than merely exceeding its tested scope.

### 2.4.5 Maintenance Requirements

| Feature | Maintenance requirement | Basis |
|---|---|---|
| F-001 | The response is a frozen contract; any added field requires a matching edit to `test_api.py` L15 | `test_api.py` L15 |
| F-002, F-003 | The create and list contract is co-owned by the tests; the round-trip assertion means a change to the `id` field name or the array shape breaks both requirements at once | `test_api.py` L19–22 |
| F-004 | Any change to the credential shape must update the single `OWNER` mapping at L5 and the README's "authentication-like" claim together | `test_api.py` L5; `README.md` L6 |
| F-005 – F-007 | Cannot be maintained against a specification, because none exists; adding tests for them would also remove the documented coverage gap that makes the fixture useful | `README.md` L8 |
| F-008 | The three container names are a public contract of the module `app.main`; renaming or re-typing any of them breaks `test_api.py` imports and the reset hook | `test_api.py` L2, L8–11 |
| F-009 | The suite must keep exactly three tests and per-function resetting; the pytest hook must remain a plain module-level `setup_function` while no test classes exist | `test_api.py` L8, L14, L18, L25 |

Two maintenance facts apply to all features. There is no dependency manifest, so FastAPI, uvicorn and pytest versions are unpinned and the documented install step cannot be reproduced from this checkout. And there is no version number, changelog, licence file or release tag in either file or in the repository history, so requirement versioning cannot be tracked against artifact versions — the only recorded milestones are the two commits on `main`.

### 2.4.6 Assumptions, Constraints and Verification Ledger

Assumptions are separated from findings because the evidence does not settle them. Each is stated so a reader can test it.

| ID | Assumption | Why it is needed | How it could be falsified |
|---|---|---|---|
| A-01 | The `app` package exists in the fixture's intended operating state and was simply not committed to this checkout | Both files import it (`test_api.py` L2; `README.md` L16), and `git log --all --diff-filter=A` shows only two files were ever added | Restoring `app/main.py` and running `pytest -q` |
| A-02 | `PROJECTS` and `TASKS` are collection-like and `USAGE` is mapping-like | The reset uses `clear()` and item assignment (`test_api.py` L9–11) | Inspecting the container definitions in `app.main` |
| A-03 | Tasks are associated with projects | The README calls the service a "project/task API" and groups the two workflows (`README.md` L6–7); no field evidences the link | Reading a task route or a task record |
| A-04 | `/docs` serves FastAPI's generated documentation for the same application object | `README.md` L18 names the URL and L16 serves `app.main:app` | Starting the service and opening the URL |
| A-05 | The `owner` role is the only role in the fixture | No other token or role name appears in either file | Reading the role table in `app.main` |

Constraints that bound every feature in this section.

| Constraint | Consequence |
|---|---|
| Non-production status (`README.md` L30–31) | The service, its demo tokens and its in-memory data must not be deployed or used with real credentials |
| Self-containment (`README.md` L9, L25–28) | No database, cache, broker, identity provider or environment configuration may be added; a scan must succeed with nothing provisioned |
| Preserved coverage gap (`README.md` L8) | The absent tests for tasks, membership, billing, role denial, validation and non-functional behaviour are the fixture's payload and must not be filled in |
| Absent implementation and manifest | No dependency version, module decomposition, schema or error format can be specified; those remain unobservable rather than unimportant |
| Fixed HTTP contracts | `GET /health` → body exactly `{"status": "ok"}`; `POST /projects` → `200`; `GET /projects` → JSON array with the new project at index 0; `GET /projects` without credential → `401` |

**Verification ledger correction.** §2.2.10 reports a per-feature split of asserted versus declared-only requirements. Two of its rows understate coverage. `F-003-RQ-005` is verified by the round trip at `test_api.py` L19–22, so F-003 stands at four verified and one unverified (`F-003-RQ-004`). `F-004-RQ-006` is verified by inspection of the literal token at L5 against the prohibition in `README.md` L31, so F-004 stands at four verified and two unverified (`F-004-RQ-004`, `F-004-RQ-005`). The corrected totals are **26 of 38 requirements verified** by assertion or direct inspection and **12 declared but unverified**. The aggregate figure in §2.2.10 (38 total) is unaffected.


## 2.5 References

- `README.md` — establishes the product's purpose ("A compact FastAPI service designed as a test fixture for repository-level proactive insights"), the capability inventory behind F-001 to F-008 (bearer tokens and role checks, project and task workflows, team membership, simulated billing limit, in-memory storage), the run sequence naming `requirements.txt` and `uvicorn app.main:app --reload`, the `/docs` URL, the `pytest -q` test command, the scan setup, and the non-deployment prohibition that bounds every feature's security posture.
- `test_api.py` — the only executable specification and the evidence for F-009: `TestClient(app)` transport, the `OWNER = {"Authorization": "Bearer owner-token"}` credential, the `setup_function` reset of `PROJECTS`, `TASKS` and `USAGE["used"]`, and the three tests that fix the acceptance criteria of F-001 (`GET /health` body), F-002 (`POST /projects` at `200`), F-003 (`GET /projects` array and index-0 round trip) and F-004 (missing-header `401`).
- Repository root (folder `` "") — contains exactly `README.md` and `test_api.py` with no sub-folders, establishing that the `app` package and `requirements.txt` referenced by both files are absent from the checkout, which sets every feature's Approved status.
- Git history of branch `main` (commits `55b28c2` "Initial commit" and `6206151` "Add files via upload") — `git log --all --diff-filter=A` and a walk of every commit tree show that only `README.md` and `test_api.py` were ever added, so no implementation file, schema or manifest exists in any ref; no version number, changelog, licence or release tag is recorded anywhere.

No web sources were consulted. Every statement in this section derives from the two repository files, the repository root listing, and the git history above.


# 3. Technology Stack

## 3.1 Programming Languages

The checkout declares exactly one programming language — **Python** — and declares it only implicitly, through shell commands and import statements. Neither `README.md` nor `test_api.py` names a language, an interpreter version, or a runtime constraint, and no manifest in any commit could have carried one.

| Language | Component it serves | Evidence | Version constraint |
|---|---|---|---|
| Python 3 | Application runtime — the ASGI application `app.main:app` served by uvicorn | `README.md` L13 (`python -m venv .venv`), L15 (`pip install -r requirements.txt`), L16 (`uvicorn app.main:app --reload`) | None declared |
| Python 3 | Test harness — three pytest functions plus the xunit `setup_function` hook | `test_api.py` L1–2 imports, L8 `setup_function`, L14/L18/L25 test definitions | None declared |
| Python 3 | Operator documentation shell commands | `README.md` L12–17 fenced `bash` block | None declared |

No other language appears in either file. A case-insensitive term search over the whole checkout returns zero matches for TypeScript, JavaScript, Swift, Kotlin, Objective-C, Java, Go, Rust or Ruby, and the tree contains no `package.json`, `tsconfig.json`, `Podfile`, `build.gradle`, `.csproj` or `Cargo.toml`. The system therefore has no frontend, mobile, desktop or native component, and the corresponding entries of a conventional multi-platform stack do not apply here.

### 3.1.1 Interpreter Version

Nothing in the repository pins the interpreter. There is no `requirements.txt`, `pyproject.toml`, `setup.py`, `setup.cfg`, `.python-version`, `runtime.txt`, `tox.ini`, `Pipfile.lock` or container base image, in the working tree or in either commit (`git ls-tree -r` on `55b28c2` and `6206151`). The documented bootstrap stops at creating an unversioned virtual environment with the interpreter found on `PATH`:

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
```

The only version floor that can be stated comes from the packages the code imports, not from the repository. These figures are external and are recorded as context, not as a declared constraint:

| Package | Python floor | Basis |
|---|---|---|
| FastAPI | 3.10 for releases from 0.129.0; 3.9 up to 0.128.0 | Upstream release notes (Python 3.9 support dropped in 0.129.0, 2026-02-12) |
| Starlette (transitive) | 3.10 for 0.50.0 and later; 3.9 through 0.49.3 | Upstream release notes ("Drop Python 3.9 support") |
| uvicorn | 3.10 for 0.40.0 | Upstream `pyproject.toml` (`requires-python = ">=3.10"`) |
| pytest | 3.10 for the 9.x series | Upstream changelog and package metadata |

Consequently the practical floor for a working environment is Python 3.10, but a reader must treat that as an emergent property of a resolver run rather than a project decision, because no artifact in this repository records one.

### 3.1.2 Selection Criteria

The repository records no language evaluation, comparison or decision record. The rationale that the artifacts themselves support is narrower and purely instrumental:

- **The framework dictated the language.** `README.md` L3 describes the project as "A compact FastAPI service"; FastAPI is a Python framework, so Python follows from the framework choice rather than leading it.
- **The fixture's purpose is readability in one pass.** The surviving code is two import lines and three test functions (`test_api.py`). A dynamically typed language with no build step keeps the artifact small enough for a scanner — the project's stated consumer — to model the entire system from two files.
- **Generated documentation came for free.** `README.md` L18 points at `http://127.0.0.1:8000/docs`, which only exists because FastAPI derives an OpenAPI document from the Python type annotations of handlers that are not in this checkout. A language without that convention would have required a hand-written specification.
- **In-process testing avoided a network hop.** `fastapi.testclient.TestClient` (`test_api.py` L1) drives the ASGI application through Python function calls, so the suite needs neither a port nor a running server, matching `README.md` L28's "Do not configure an environment; this fixture is self-contained".

These are inferences from observable behaviour; the repository itself justifies nothing.

### 3.1.3 Constraints and Dependencies

| Constraint | Consequence | Evidence |
|---|---|---|
| Import path is fixed as `app.main` | The `app` directory must be a plain Python package at the repository root exposing `app`, `PROJECTS`, `TASKS` and `USAGE` at module level; renaming the module or moving the package breaks the suite | `test_api.py` L2; `README.md` L16 |
| CPython + ASGI only | The service is entered through uvicorn and the tests through the ASGI test client; no other runtime bridge (WSGI, CLI, message consumer) is evidenced | `README.md` L16; `test_api.py` L1, L4 |
| POSIX-first shell dialect | Startup instructions assume a POSIX shell; Windows is covered only by an activation-path comment, and no PowerShell batch or `make` target exists | `README.md` L13–14 |
| No interpreter pin and no lock file | Environments are not reproducible; two developers may resolve different FastAPI and Starlette majors, and the TestClient backend itself changes across Starlette majors | Absence of any manifest in both commits |
| No static-analysis or formatting toolchain | No `mypy`, `pyright`, `ruff`, `black`, `flake8` or `isort` configuration or reference exists, so type annotations are unverified at build time | Zero term matches across the checkout |
| No polyglot interface surface | With a single language there is no FFI, subprocess boundary, or serialization contract between languages to maintain | Full-tree term search |


## 3.2 Frameworks & Libraries

Three libraries are directly evidenced, and every one of them is named without a version. The two artifacts together give the complete list: FastAPI from an import statement and a README sentence, uvicorn and pytest from README commands only.

### 3.2.1 Core Frameworks

| Framework | Role in this system | Version | Evidence |
|---|---|---|---|
| FastAPI | Web framework. Supplies the ASGI application object `app`, HTTP routing for `/health` and `/projects`, request validation, JSON response serialization, the bearer-token dependency, and the re-exported `TestClient` the suite imports | **Not declared.** No `requirements.txt`, `pyproject.toml` or lock file exists in either commit | `README.md` L3; `test_api.py` L1–2; `/docs` URL `README.md` L18 |
| uvicorn | ASGI server. The only documented way to run the service; `--reload` is the documented development mode | **Not declared** | `README.md` L16 |
| pytest | Test runner. Discovers the three `test_*` functions in `test_api.py` and calls the module-level `setup_function` hook before each | **Not declared** | `README.md` L22; `test_api.py` L8, L14, L18, L25 |

The `fastapi.testclient` import at `test_api.py` L1 is the single strongest framework fact in the repository: it proves FastAPI is the runtime serving those routes, not merely a documentation claim, because the test client executes the real application object imported on the next line.

```mermaid
flowchart TD
    RDM["README.md<br/>install, serve, test commands"] --> FA["fastapi<br/>ASGI framework + TestClient re-export"]
    RDM --> UV["uvicorn<br/>ASGI server, --reload"]
    RDM --> PT["pytest<br/>runner + setup_function hook"]
    TST["test_api.py<br/>3 tests, module-level client"] --> FA
    TST --> PT
    TST --> APP["app.main<br/>app, PROJECTS, TASKS, USAGE<br/>absent from every commit"]
    FA --> APP
    UV --> APP
    FA --> ST["starlette<br/>ASGI toolkit; TestClient base class"]
    ST --> HX["httpx<br/>HTTP transport inside TestClient"]
    ST --> AN["anyio<br/>async backend beneath Starlette"]
    FA --> PD["pydantic<br/>validation and serialization<br/>never named in the checkout"]
```

### 3.2.2 Supporting Libraries

None of the libraries below can be confirmed from the repository's own files — a search of both files returns zero matches for `starlette`, `httpx`, `anyio`, `pydantic`, `sniffio` and `h11`. They are recorded because the direct dependencies necessarily pull them in, and because one of them silently determines whether the documented test command works at all.

| Library | Status in the checkout | Why it is in the stack | Evidence |
|---|---|---|---|
| Starlette | Transitive, never named | FastAPI is built on Starlette; `fastapi.testclient.TestClient` is Starlette's class re-exported, and it is the parent of the object created at `test_api.py` L4 | `test_api.py` L4 behaviour; upstream FastAPI/Starlette packaging |
| httpx | Transitive, never named, **required** | Starlette's `TestClient` is an `httpx.Client` subclass with a custom ASGI transport; importing the test client without httpx raises `RuntimeError` | Upstream Starlette source and packaging |
| anyio | Transitive, never named | Starlette's async runtime; silently installed with Starlette | Upstream Starlette packaging |
| pydantic | Transitive, never named | FastAPI's usual request-model and response-validation layer | Absent from both files; no `BaseModel` reference exists |
| pytest plugins | Absent | Isolation uses pytest's built-in xunit-style `setup_function`, not a fixture plugin, and no `conftest.py` exists | `test_api.py` L8–11; repository tree |

There are no other supporting libraries to report: no HTTP client for outbound calls, no ORM or database driver, no serializer, no authentication toolkit, no logging or telemetry library, and no CLI framework appears in either file or in the history of the repository.

### 3.2.3 Compatibility Requirements

| Requirement | Detail | Basis |
|---|---|---|
| httpx must be installed for the tests to import | Plain `fastapi` does not install httpx. FastAPI declares it under the `standard`, `standard-no-fastapi-cloud-cli` and `all` extras, so an environment built from bare `fastapi` plus `uvicorn` plus `pytest` fails at `test_api.py` L1 with `RuntimeError: The starlette.testclient module requires the httpx package to be installed`. The absent `requirements.txt` (`README.md` L15) is the only place this pin could have been recorded | Upstream FastAPI/Starlette packaging; external |
| TestClient backend changes across Starlette majors | Starlette 0.21.0 (2022-09-26) replaced `requests` with `httpx` inside `TestClient`; Starlette 1.0.0 (2026-03-22) moved it onto `httpx2`. Because nothing is pinned, the transport beneath `test_api.py` L4 is whatever the resolver selects | Upstream Starlette release notes; external |
| Resolution must satisfy both FastAPI and `pytest` | FastAPI's own constraint on Starlette, and each package's Python floor (3.10 for current releases of FastAPI, Starlette, uvicorn and pytest), jointly fix the interpreter version — see §3.1.1 | Upstream project metadata; external |
| uvicorn must run an ASGI 3 application | The documented target is `app.main:app`, i.e. a module-level attribute named `app`; the server's reload mode additionally requires a watchfiles/stat-reloader dependency, which is again unpinned | `README.md` L16 |
| No dependency conflicts are declared or managed | With no manifest, there is no constraint set, no lock file, no hash verification and no conflict resolution to review; compatibility is whatever `pip` computes on the install day | Absence of any manifest in both commits |

### 3.2.4 Justification for Each Major Choice

- **FastAPI over any other Python web framework.** The fixture exists to give a scanner a realistic-but-small service, and FastAPI yields three properties at almost zero code cost: OpenAPI-based documentation at `/docs` (`README.md` L18), declarative bearer-token dependencies matching the "role checks" claim (`README.md` L6), and a `TestClient` that executes the real ASGI stack in process (`test_api.py` L1, L4). That last property is what lets the whole system be tested from a single file with no server and no fixtures.
- **uvicorn as the server.** It is the canonical ASGI server for FastAPI and the only one named; `--reload` gives the documented edit-and-refresh loop (`README.md` L16), and port `8000` implied by L18 is uvicorn's default. No gunicorn, hypercorn, daphne or `fastapi run`/`fastapi dev` CLI is mentioned anywhere.
- **pytest as the runner.** The suite uses two features that tie it to pytest specifically: bare `test_*` function discovery with no test classes or `unittest.TestCase`, and the xunit-style `setup_function` hook (`test_api.py` L8) that resets the imported singletons between tests. `pytest -q` (`README.md` L22) is the entire documented invocation; there is no `unittest`, `nose` or `tox` reference.
- **Deliberately no other framework.** The absence of a settings framework, a dependency-injection container, an ORM, an auth library and an observability library is the point rather than an omission: the README forbids deployment (`L31`) and requires that no environment be configured (`L28`), so any framework that needed provisioning would break the fixture's contract.

The justification for these choices is reconstructed from behaviour; the repository itself records no decision, comparison or trade-off analysis for any of the three.


## 3.3 Open Source Dependencies

### 3.3.1 Registry and Installation Channel

| Aspect | Observed state | Evidence |
|---|---|---|
| Registry | PyPI, reached through `pip` with default settings. No `pip.conf`, `PIP_INDEX_URL`, `.pypirc`, devpi or vendored wheel directory exists in either commit | `README.md` L15 (`pip install -r requirements.txt`); repository tree |
| Declared manifest | `requirements.txt`, named once and never committed. `git ls-tree -r` on both commits (`55b28c2`, `6206151`) lists only `README.md` and `test_api.py` | `README.md` L15 |
| Alternative manifests | None. No `pyproject.toml`, `setup.py`, `setup.cfg`, `Pipfile`, `poetry.lock`, `uv.lock`, `tox.ini` or `environment.yml` | Full-tree search |
| Effect | The documented install command fails on a clean clone, and no version of any dependency can be recovered from the repository | `README.md` L15 versus tree contents |

### 3.3.2 Identified Dependencies

| Package | Directness | Named in repository | Version / pin |
|---|---|---|---|
| `fastapi` | Direct | Yes — `test_api.py` L1, `README.md` L3 | None |
| `uvicorn` | Direct | Yes — `README.md` L16 | None |
| `pytest` | Direct | Yes — `README.md` L22 | None |
| `httpx` | Indirect but mandatory for the suite to import | No — zero matches | None |
| `starlette` | Transitive (FastAPI dependency; supplies `TestClient`) | No — zero matches | None |
| `anyio` | Transitive (Starlette async backend) | No — zero matches | None |
| `pydantic` | Transitive (FastAPI validation layer) | No — zero matches | None |

Three packages are named; a fourth is required for the tests to run and is named nowhere. The suite additionally imports nothing from the Python standard library — `test_api.py` L1–2 are its only imports — so the dependency surface of the present code is exactly the framework, the runner and the test transport.

### 3.3.3 Version Policy

There is no version policy. The repository carries no pin, floor, ceiling, hash or lock of any kind, and no release tag or changelog that could imply one; the only recorded history is two commits on `main`. For the reader's calibration — not as anything the repository states — the upstream releases current at the time of this document, and the Python floors they impose, are:

| Package | Reference release | Notes |
|---|---|---|
| FastAPI | 0.128.0 (2025-12-27) last with Python 3.9; 0.129.0 (2026-02-12) moved to 3.10+ | Release cadence is high; a later release line exists today, so no single "latest" value can be asserted for an unpinned project |
| Starlette | 0.50.0 (2025-11-01) requires 3.10+; 1.0.0 (2026-03-22) moved `TestClient` to `httpx2` | The major that matters: the object at `test_api.py` L4 changes transport across it |
| httpx | 0.28.1 (2024-12-06) still httpx-based; 0.29.0 (2026-11-26) requires Python 3.10+ | Required only because Starlette's `TestClient` subclasses it |
| uvicorn | 0.40.0 (2025-12-21) requires 3.10+ | `--reload` needs its extra reload dependencies |
| pytest | 9.0.2 (2025-12-06) requires 3.10+ | The xunit `setup_function` hook is long-standing and not version-sensitive |

Because resolution is unbounded, two installs a year apart need not produce the same TestClient backend, the same validation behaviour, or even a mutually satisfiable set with the interpreter on `PATH`.

### 3.3.4 Licensing and Supply-Chain Posture

| Concern | State | Basis |
|---|---|---|
| Project licence | None declared. There is no `LICENSE`, `COPYING` or `NOTICE` file and no licence field anywhere, so the terms under which the code itself may be used are unstated | Repository tree; `README.md` |
| Third-party licence tracking | None. No attribution file, SBOM, or licence-check step exists | Repository tree |
| Reproducibility | Absent. No pin, lock, hash or vendoring means an install is not reproducible | `README.md` L15; missing manifest |
| Automated vulnerability or update tooling | Absent. There is no `.github` directory at all, so no Dependabot or Renovate configuration; no `pip-audit`, `safety` or `bandit` reference appears | Repository tree; zero term matches |
| Platform risk accepted by design | The README's prohibition on deployment (`L30–31`) is what makes an unpinned, unscanned, licence-untracked dependency set acceptable: the code is a scanner fixture, never a shipped artifact | `README.md` L30–31 |


## 3.4 Third-Party Services

The system integrates with no third-party service. This is stated by the project and confirmed by search: `README.md` L9 says "No external database or service is required", L28 instructs the operator to "not configure an environment; this fixture is self-contained", and a case-insensitive term search over both files returns zero matches for `jwt`, `oauth`, `saml`, `openid`, `stripe`, `payment`, `sentry`, `datadog`, `prometheus`, `opentelemetry`, `slack`, `webhook`, `smtp`, `redis`, `celery`, `kafka`, `rabbitmq`, `sqs`, `s3`, `gcs`, `azure`, `gcp`, `os.environ` and `getenv`. The only URL in the repository is the loopback documentation address on `README.md` L18.

| Service category | Observed state | Consequence |
|---|---|---|
| External APIs | None. No outbound HTTP client import exists; `test_api.py` L1–2 import no HTTP library, and no base URL, API key or endpoint constant appears | The service makes no egress calls; nothing to authenticate to, throttle, or retry |
| Identity provider | None. No Auth0, Okta, Cognito, Keycloak or OAuth/OIDC flow is referenced | Authentication is simulated in process (see §3.4.1) |
| Monitoring / observability | None. No APM agent, structured logger, metrics exporter or error reporter | Failures are observable only as HTTP status codes the caller receives |
| Cloud services | None. No provider SDK, region, bucket, queue or managed runtime reference | Nothing billable or provisioned exists |
| Billing / payments | None. No payment provider; billing is a "simulated billing limit" (`README.md` L7) held in the in-memory counter `USAGE["used"]` (`test_api.py` L2, L11) | No invoice, entitlement or quota authority outside the process |
| Email, messaging, scheduling | None | No asynchronous side effects of any kind |

### 3.4.1 Authentication, and What Stands In For an Identity Provider

Access control is the one place where a reader might expect a third-party service, and it is deliberately absent. Its substitute is visible in one line:

```python
OWNER = {"Authorization": "Bearer owner-token"}
```

| Property | Observed behaviour | Evidence |
|---|---|---|
| Scheme | HTTP `Authorization` header carrying a bearer token; role checks applied by the application | `test_api.py` L5, L19, L22; `README.md` L6 |
| Credential | A literal demo string, `owner-token`, for the `owner` role. No second token, role or scope appears | `test_api.py` L5 |
| Rejection path | A missing header yields `401` from a protected route | `test_api.py` L25–26 |
| Token validation | No signature, issuer, audience, expiry, refresh, revocation or introspection is evidenced; the README calls the scheme "authentication-like" | `README.md` L6, L31 |
| Trust boundary | The token-to-role mapping can only live inside the application process, so there is no external authority to trust or to fail | `README.md` L9, L28 |

The absence of an identity provider is a design constraint rather than a gap: an external IdP would require network access and configuration, both of which the README's scan setup forbids (`L25–28`). Any deployment of this service behind a real IdP would replace `test_api.py` L5 and the README's claim together.

### 3.4.2 Integration Requirements

| Integration | Direction | Mechanism | Obligation it creates |
|---|---|---|---|
| API client or reviewer | Inbound | HTTP + JSON to the application, or the browser at `http://127.0.0.1:8000/docs` | None — no API key, tenant, or registration is needed to reach `/health` or the docs page |
| Test harness | In process | `TestClient(app)` executes the ASGI application without a socket | Requires `httpx` to be importable (§3.2.3) and the `app` package to be importable |
| Store access from tests | In process | Direct import of `PROJECTS`, `TASKS`, `USAGE` with mutation between tests | Couples the suite to the module's public names; no serialization or protocol layer |

No outbound integration exists, so no credential store, egress allow-list, secret rotation, or third-party SLA is required — and none is present.


## 3.5 Databases & Storage

### 3.5.1 Primary and Secondary Databases

There is no database. The repository contains no driver, connector, ORM or migration tool — zero matches for `mongo`, `pymongo`, `sqlalchemy`, `psycopg`, `postgres`, `mysql`, `sqlite`, `redis`, `dynamodb`, `alembic`, `migrat` — and `README.md` L9 states the position directly: "No external database or service is required; data is held in memory." No connection string, host, port, credential or schema appears in either file.

### 3.5.2 Data Persistence Strategy

State lives in **process memory**, in three module-level objects that the application and the tests share by import:

```python
from app.main import app, PROJECTS, TASKS, USAGE
```

| Store | Shape inferred from usage | Operations evidenced | Attributes evidenced |
|---|---|---|---|
| `PROJECTS` | Collection supporting `clear()` and returning created entries that carry an `id` and a `name` | `PROJECTS.clear()` (`test_api.py` L9); populated by `POST /projects` and read by `GET /projects` (L19–22) | `id`, `name` only |
| `TASKS` | Collection supporting `clear()`; associated with projects per `README.md` L6–7 | `TASKS.clear()` (`test_api.py` L10) only | None |
| `USAGE` | Mutable mapping with a numeric `used` entry, assignable to `0` | `USAGE["used"] = 0` (`test_api.py` L11) | key `used` only |

The consequences of that choice are structural and complete the picture:

| Property | Behaviour | Basis |
|---|---|---|
| Durability | None. Every record is lost when the process exits; `uvicorn app.main:app --reload` (`README.md` L16) restarts the worker on each code change and therefore wipes data mid-development | `README.md` L9, L16; in-memory model |
| Sharing | None. A second process or replica holds its own containers, so a project created on one instance is invisible to the other | `test_api.py` L2; `README.md` L9 |
| Schema | Undeclared. No schema, DDL, index or constraint exists; the only fields provable are `id`, `name` and `used` | `test_api.py` L19–22 passim |
| Migration and export | None. No migration directory, seed script, fixture file, export endpoint or backup instruction exists | Repository tree |
| Retention and eviction | None. Memory grows with use, with no TTL, cap or eviction policy | In-memory model |
| Reset mechanism | The suite resets state by mutating the singletons in pytest's `setup_function`, not by recreating the application — so the containers are the live application state, not a test double | `test_api.py` L8–11 |
| Concurrency control | None evidenced. No lock, transaction or copy-on-write appears; the containers are plain shared objects in a single-process server | `test_api.py` L2, L9–11 |

### 3.5.3 Caching

No caching tier exists and none is needed: the in-memory containers are the authoritative store, not a cache in front of one. No `redis`, `memcache`, `lru_cache`, TTL or cache-header logic appears in either file. The consequence is that a cache-invalidation class of defect cannot arise here, while the durability and cross-process concerns listed above are accepted wholesale.

### 3.5.4 Storage Services

No object storage, file system persistence, blob store, queue or search index is used. `test_api.py` opens no file, and `README.md` documents no data directory, volume or mount. The fixture's self-containment requirement (`README.md` L25–28) makes this a hard constraint: introducing any storage service would require the environment configuration the README explicitly forbids, and the scan setup would stop working.


## 3.6 Development & Deployment

### 3.6.1 Development Tools

The entire toolchain is documented in nine lines of `README.md`. There is no task runner, no formatter, no linter and no type checker in the repository.

| Tool | Purpose | Documented command | Evidence |
|---|---|---|---|
| Python `venv` | Isolate interpreter and packages per checkout | `python -m venv .venv` then `source .venv/bin/activate` (Windows: `.venv\Scripts\activate`) | `README.md` L13–14 |
| pip | Install the (absent) dependency manifest | `pip install -r requirements.txt` | `README.md` L15 |
| uvicorn | Run the ASGI application with auto-reload for the edit-and-refresh loop | `uvicorn app.main:app --reload` | `README.md` L16 |
| FastAPI `/docs` UI | Interactive manual exploration of the API, generated from the handlers' annotations | open `http://127.0.0.1:8000/docs` | `README.md` L18 |
| pytest | Execute the three-test suite quietly | `pytest -q` | `README.md` L22 |
| Git | Version control: branch `main`, two commits (`55b28c2` "Initial commit", `6206151` "Add files via upload"), an `origin` remote on GitHub, no tags and no releases | — | `git log`, `git remote -v` |

The resulting local loop is: create the virtual environment, activate it, install dependencies, start uvicorn with reload, open `/docs`, and run `pytest -q` in a second shell. Two steps of that loop cannot complete in this checkout because `requirements.txt` and the `app` package are both absent from every commit; the README documents the fixture's intended operating state, not a state this working tree reaches.

### 3.6.2 Build System

There is no build system. No `pyproject.toml`, `setup.py`, `setup.cfg`, `Makefile`, `justfile`, `noxfile.py`, `tox.ini` or `MANIFEST.in` exists, so the project is not installable as a package, has no distribution metadata, and carries no version string. "Build" here collapses to a dependency install followed by an interpreter start, and there is no compile step, no bundler, no asset pipeline and no artifact to publish.

### 3.6.3 Containerization

None. The repository has no `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `compose.yaml`, Kubernetes manifest, Helm chart or Podman configuration, and a case-insensitive search for `docker`, `container`, `kubernetes` and `image:` returns zero matches in both files. The service is designed to run as a bare local process, which is consistent with `README.md` L30–31: it must not be deployed.

### 3.6.4 CI/CD

| Aspect | State | Evidence |
|---|---|---|
| Pipeline definition | None. There is no `.github` directory at all, hence no Actions workflow; no `.gitlab-ci.yml`, `Jenkinsfile`, `azure-pipelines.yml`, `bitbucket-pipelines.yml` or `.circleci` | Repository tree; the checkout has only two files |
| Automated test execution | None. `pytest -q` is a manual, documented step | `README.md` L20–23 |
| Automated quality gates | None. No lint, type, security, dependency-audit or coverage step exists to gate | Zero tool references |
| Release automation and versioning | None. No tag, changelog, semantic-release config or published artifact | `git tag` empty; `git log` two commits |
| Deployment target | None, by written prohibition: "Do not deploy it or use real credentials" | `README.md` L30–31 |

Continuous integration is therefore absent by design rather than by oversight: a fixture that is never released has nothing to gate, and the deliberate test-coverage gap (`README.md` L8) would make a coverage gate counterproductive.

### 3.6.5 Environment Configuration

No configuration layer exists. There is no `.env`, `.env.example`, `settings.py`, `config.yaml`, `os.environ[...]` read or `getenv` call in either file, and no environment variable is named anywhere. `README.md` L28 instructs the scanner to "not configure an environment; this fixture is self-contained", so the absence of a configuration mechanism is part of the contract: everything the service needs is either a constant in the absent `app.main` module or a literal in `test_api.py` L5.

### 3.6.6 Runtime Topology

```mermaid
flowchart LR
    DEV["Developer shell<br/>python -m venv .venv<br/>pip install -r requirements.txt"] --> UVS["uvicorn app.main:app --reload<br/>ASGI server, 127.0.0.1:8000"]
    UVS --> APP["app.main:app<br/>FastAPI application<br/>(referenced; absent from checkout)"]
    BRW["Browser at /docs<br/>generated OpenAPI UI"] --> APP
    PYT["pytest -q<br/>3 tests + setup_function"] --> TC["TestClient(app)<br/>in-process ASGI transport"]
    TC --> APP
    APP --> MEM["PROJECTS / TASKS / USAGE<br/>process-memory singletons"]
    TC --> MEM
```

Two consumers reach the same application object by different routes: a browser over HTTP, and the test suite in process. Neither route touches a network dependency, a persisted store, or an external service, which is why the system can be exercised with nothing provisioned — and why it cannot be run as anything other than a single local process.


## 3.7 Reference Stack Reconciliation

For traceability, each component of the reference default stack is checked against the repository. Fourteen of the sixteen are absent, and the two that are present are the language and the choice of a Python web framework — which is FastAPI, not the Flask the default names.

| Reference default | In this system? | What the repository actually shows |
|---|---|---|
| Python (backend language) | **Yes** | `README.md` L13–16; the only language present (§3.1) |
| Flask (backend framework) | **No** | FastAPI is the framework — `README.md` L3, `test_api.py` L1; zero matches for `flask` |
| LangChain (AI framework) | **No** | Zero matches; no model, prompt, embedding or provider reference anywhere |
| MongoDB (database) | **No** | No database at all; state is process memory (§3.5); zero matches for `mongo` |
| Auth0 (authentication) | **No** | In-process demo bearer tokens, `owner-token` (`test_api.py` L5); zero matches for `auth0`, `oauth`, `jwt`, `openid` |
| AWS (cloud platform) | **No** | No provider SDK, region or managed service; zero matches for `aws`, `s3`, `sqs`, `lambda` |
| Docker (containerization) | **No** | No `Dockerfile` or compose file; zero matches for `docker` (§3.6.3) |
| Terraform (infrastructure as code) | **No** | Zero matches; no `.tf` file or state configuration exists |
| GitHub Actions (CI/CD) | **No** | No `.github` directory; the tests run only as a manual `pytest -q` (§3.6.4) |
| React + TypeScript (web frontend) | **No** | No `package.json`, `tsconfig.json` or any JS/TS source; zero matches for `react`, `typescript` |
| TailwindCSS (CSS framework) | **No** | No stylesheet, bundler or CSS reference exists |
| React Native (cross-platform mobile) | **No** | Zero matches; no mobile project of any kind |
| Swift (iOS) | **No** | Zero matches; no Xcode project or Swift source |
| Kotlin (Android) | **No** | Zero matches; no Gradle build or Kotlin source |
| Objective-C (macOS) | **No** | Zero matches |
| ElectronJS (desktop) | **No** | Zero matches; no desktop shell or package manifest |

Two further distinctions matter. **Git** and a GitHub-hosted `origin` remote do exist (`git remote -v`), but hosting a repository is not the same as running pipelines on it, and no automation is configured. **GitHub Actions** appears nowhere, so the reference default's CI/CD entry has no counterpart. Conversely, four components are present that the default does not list: **uvicorn** as the ASGI server, **pytest** as the test runner, **httpx** as the transport the test client requires, and the **in-memory container store** that replaces a database entirely.

The practical reading is that this repository documents a single-process, dependency-light Python service whose only fixed technology decisions are FastAPI on uvicorn, tested with pytest through httpx. Any component beyond those four would be a new architectural decision for the project, not a description of what it contains.


## 3.8 References

- `README.md` — the sole source for the declared stack: FastAPI (`L3`), the interpreter and `venv`/`pip` bootstrap (`L13–15`), uvicorn as the server with `--reload` and the `/docs` URL (`L16–18`), `pytest -q` as the test command (`L22`), in-memory storage and no external service (`L9`), the "authentication-like" bearer-token claim (`L6`), the no-environment scan setup (`L25–28`), and the prohibition on deployment and real credentials (`L30–31`).
- `test_api.py` — the only executed artifact: `fastapi.testclient.TestClient` and the `app.main` import (`L1–2`), the in-process client (`L4`), the literal `Bearer owner-token` credential (`L5`), the `setup_function` reset of `PROJECTS`, `TASKS`, `USAGE["used"]` (`L8–11`), and the three tests that fix the HTTP contract (`L14–26`).
- Repository root (path `""`) — established that the checkout holds exactly two files and no sub-folders, hence no manifest, container, CI, IaC or frontend artifact anywhere.
- Git history (`55b28c2` "Initial commit", `6206151` "Add files via upload", branch `main`, `origin` remote) — established that `requirements.txt` and the `app` package were never committed, that the only distribution channel is a GitHub-hosted Git remote, and that no tag or release exists.
- [web] FastAPI release notes (fastapi.tiangolo.com/release-notes) — Python 3.9 support dropped in 0.129.0 (2026-02-12); 0.128.0 (2025-12-27) the last 3.9-compatible release; httpx-based `TestClient` adopted in 0.87.0.
- [web] Starlette release notes and `starlette/testclient.py` (starlette.dev) — `TestClient` is an `httpx.Client` subclass on a custom ASGI transport, switched from `requests` in 0.21.0 (2022-09-26); Python 3.9 dropped in 0.50.0; `httpx2` switch in 1.0.0 (2026-03-22); importing the module without httpx raises `RuntimeError`.
- [web] uvicorn release notes and 0.40.0 `pyproject.toml` — latest release 0.40.0 (2025-12-21) with `requires-python = ">=3.10"`.
- [web] pytest changelog and 9.0.2 PyPI metadata — 9.0.2 (2025-12-06), Python 3.10 floor for the 9.x series.
- [web] httpx releases and 0.28.1 `pyproject.toml` — 0.28.1 (2024-12-06) as the httpx line relevant to Starlette's test client; 0.29.0 (2026-11-26) raises the Python floor to 3.10.
- [web] FastAPI 0.128.0 `pyproject.toml` and `fastapi/testclient.py` — httpx declared only under the `standard`/`all` extras ("# For the test client"), and `TestClient` re-exported from Starlette, confirming httpx must be installed for `test_api.py` to import.


# 4. Process Flowchart

## 4.1 Workflow Scope and Evidence Basis

Every process this repository can be shown to perform passes through three routes on the FastAPI application object `app` — `GET /health`, `POST /projects` and `GET /projects` — plus the pytest harness that drives them. A term scan of both files finds no other path, verb or status code: `test_api.py` mentions `200` only at L20 and `401` only at L26, and no other route string appears anywhere. The task workflow, team membership and the simulated billing limit are named once, in `README.md` L6–L7, and leave no route, payload or status code to follow.

Two consequences shape this section.

**The implementation is not in the checkout.** Both files import from an `app` package (`test_api.py` L2), which is absent and was never committed — `git log --all --diff-filter=A` lists only `README.md` and `test_api.py`. In this checkout `import app` raises `ModuleNotFoundError` and `python3 -m pytest -q` stops at collection with `ModuleNotFoundError: No module named 'fastapi'`. The flowcharts below therefore describe the process at the granularity the assertions pin: entry, guard, handler effect, store mutation or read, response shape. Structural choices inside the handler — dependency versus middleware enforcement, request-model classes, the order of steps within a single handler — are not observable and are marked unspecified rather than reconstructed.

**Two flows exist at different strengths.** Some steps are asserted by a test; others are only declared in `README.md`. §4.1.1 defines the vocabulary, and every diagram in §4.2–§4.7 uses it: a **solid** edge is an evidenced transition, a **dashed** edge is declared, unspecified or absent.

The condensed request path already appears in §2.3.5 as a dependency-level view tied to the requirements of §2.2. This section is the process-level treatment: per-workflow step tables, swim lanes, sequence diagrams, state transitions, error branches and the validation rules that sit at each step.

### 4.1.1 Evidence Tiers

| Tier | Definition | Workflows in that tier |
|---|---|---|
| Evidenced | A step or outcome is asserted in `test_api.py`, or follows necessarily from its imports and resets | F-001 Health Probe; F-002 Project Creation; F-003 Project Listing; the absent-header branch of F-004; F-009 Test Harness |
| Declared | Named in `README.md` with no route, payload, threshold or status code anywhere in the repository | F-005 Task Workflow; F-006 Team Membership; F-007 Simulated Billing Limit; the `uvicorn` startup and `/docs` sequence |
| Specified, unverified | Entailed by a declared control and carried as a requirement in §2.2, but exercised by no artifact | F-004-RQ-004 invalid-token refusal; F-004-RQ-005 role denial; F-003-RQ-004 empty-store listing; F-002-RQ-005 unauthenticated create; F-007-RQ-003 limit refusal |
| Absent | A process the section template asks about for which the repository holds no evidence of any kind | Event processing; batch processing; retries; fallbacks; caching; transactions; alerting |

Workflow-to-section map, so no diagram is looked for where none can exist:

| Workflow | Feature | Tier | Where treated |
|---|---|---|---|
| Health probe | F-001 | Evidenced | §4.2.1 |
| Bearer-token authorization gate | F-004 | Evidenced (absent header); specified (invalid token, wrong role) | §4.2.2 |
| Project creation | F-002 | Evidenced | §4.2.3 |
| Project listing | F-003 | Evidenced; empty-store branch specified | §4.2.4 |
| Owner create-then-list journey | F-002 + F-003 | Evidenced | §4.2.5 |
| Task workflow, team membership, billing limit | F-005, F-006, F-007 | Declared | §4.2.6 |
| In-process API interaction | F-001 – F-004 | Evidenced | §4.3.1, §4.3.2 |
| Event processing | — | Absent | §4.3.3 |
| Startup and test-batch sequences | — | Declared (`README.md` L11–L23) | §4.3.4 |
| Test harness run | F-009 | Evidenced | §4.3.5 |
| State transitions and persistence | F-008 | Evidenced | §4.4 |
| Error, retry and recovery paths | F-004, F-007 | Evidenced (one branch); absent (the rest) | §4.5 |
| Validation and authorization checkpoints | F-001 – F-007 | Mixed | §4.6 |
| Timing and SLA | — | Absent (structural observations only) | §4.7 |

### 4.1.2 High-Level System Workflow

The flow below carries the whole evidenced process on one canvas with a lane per actor and per responsibility. Solid arrows are evidenced; dashed arrows mark the declared-only capabilities and the paths the repository leaves unspecified.

```mermaid
flowchart TD
    subgraph CallerLane["Caller lane"]
        C1["Request issued<br/>TestClient in process, or HTTP client to the uvicorn server"]
        C2["Response consumed<br/>decoded as JSON and asserted, or read at /docs"]
    end
    subgraph ServiceLane["Service boundary: FastAPI app imported from app.main"]
        R{"Path matched"}
        H["Health handler"]
        A{"Authorization header accepted"}
        PC["Create project handler"]
        PL["List projects handler"]
        J["JSON serialization"]
        E2["Unmatched path<br/>behaviour unspecified"]
    end
    subgraph StateLane["State lane: module-level containers in app.main"]
        S1[("PROJECTS")]
        S2[("TASKS")]
        S3[("USAGE")]
    end
    subgraph HarnessLane["Harness lane: pytest"]
        T1["setup_function<br/>clears PROJECTS and TASKS, sets USAGE used to 0"]
    end
    subgraph DeclaredLane["Declared only in README"]
        D1["Task workflow, team membership, billing limit"]
    end
    C1 --> R
    R -->|"GET /health"| H
    R -->|"POST /projects"| A
    R -->|"GET /projects"| A
    R -.->|"any other path"| E2
    A -->|"header absent"| E1["401 response"]
    A -->|"Bearer owner-token"| PC
    A -->|"Bearer owner-token"| PL
    H --> J
    PC -->|"insert record"| S1
    PL -->|"read records"| S1
    PC --> J
    PL --> J
    E1 --> J
    E2 --> J
    J --> C2
    T1 -.->|"before every test function"| S1
    T1 -.-> S2
    T1 -.-> S3
    R -.->|"no route evidenced"| D1
    D1 -.->|"container reset only"| S2
    D1 -.->|"counter reset only"| S3
```

Three properties of this canvas drive everything that follows. The authorization decision sits ahead of both project handlers and behind neither the health handler nor the documentation page, so the guard is per-route rather than process-wide (`test_api.py` L15 against L26). The only writer to `PROJECTS` is creation; listing and both error outcomes are read-only. And the harness lane touches the same containers the service lanes touch, with no serialization boundary — which is why a per-test reset reproduces a clean service state (F-008-RQ-004).

### 4.1.3 Diagram Inventory and Notation

| Diagram | Type | Workflow | Tier | Section |
|---|---|---|---|---|
| High-level system workflow | Flowchart with actor lanes | All evidenced routes plus declared capabilities | Mixed | §4.1.2 |
| Health probe flow | Flowchart | F-001 | Evidenced | §4.2.1 |
| Authorization gate | Flowchart with decision diamonds | F-004 | Evidenced plus specified | §4.2.2 |
| Project creation flow | Flowchart | F-002 | Evidenced | §4.2.3 |
| Project listing flow | Flowchart | F-003 | Evidenced | §4.2.4 |
| Owner journey with swim lanes | Swim-lane flowchart | F-002 then F-003 | Evidenced | §4.2.5 |
| Declared workflows and their missing edges | Flowchart | F-005, F-006, F-007 | Declared | §4.2.6 |
| System boundary and data flow | Flowchart | All | Mixed | §4.3.1 |
| API interaction sequence | Sequence diagram | F-001 – F-004 | Evidenced | §4.3.2 |
| Test harness integration sequence | Sequence diagram | F-009 | Evidenced | §4.3.5 |
| Project record state transitions | State diagram | F-008 | Evidenced | §4.4.1 |
| Usage counter and task container states | State diagram | F-007, F-005 | Declared plus partial evidence | §4.4.1 |
| Error handling flowchart | Flowchart | F-004, F-002, F-003 | Evidenced plus specified | §4.5.2 |

Notation, applied uniformly:

- **Rectangles** are process steps, **diamonds** are decisions, **cylinders** are the in-memory containers, and **subgraphs** are swim lanes for an actor or a system boundary.
- **Solid edges** are evidenced transitions. **Dashed edges** are declared, specified-but-unverified, or absent paths.
- Decision labels name the discriminator only; where the repository fixes no outcome for a branch, the branch points to a node that says so, and no status code is invented for it.
- No node carries a timing annotation, because the repository states none. §4.7 collects the structural timing facts instead.
- Feature identifiers (F-XXX) and requirement identifiers (F-XXX-RQ-YYY) follow §2.1 and §2.2, so each flow step can be traced back to its requirement.


## 4.2 Core Business Processes

Three processes are evidenced end to end — the health probe, project creation and project listing — and one journey composes two of them. The authorization gate is treated as a process in its own right because it is the only decision point the repository pins, and every project step passes through it. Everything the README declares beyond that (tasks, membership, billing) is collected in §4.2.6 with the edges it is missing.

Each flow closes with the same facts: start and end points, decision diamonds, error states and recovery, user touchpoints, and the timing position.

### 4.2.1 Health Probe Flow

The probe is the one route that answers without a credential, and its response is a constant. `test_health_endpoint` issues `client.get("/health")` with no headers and compares the whole decoded body with `{"status": "ok"}` (`test_api.py` L14–15). Because the same client with no headers receives `401` from `GET /projects` (L26), the probe also demonstrates that the guard is attached per route rather than to the process.

| Step | Transition | Evidence |
|---|---|---|
| 1. Entry | Caller issues `GET /health` with no body, query, header or credential | `test_api.py` L15 |
| 2. Route resolution | FastAPI dispatches the path to the health handler | L15 |
| 3. Authorization | Not applied — the success body is returned where `GET /projects` would return `401` | L15 against L26 (F-001-RQ-003) |
| 4. Handler effect | No store is read and none is written; the response is a constant object | L15 whole-body equality |
| 5. Serialization | The object is encoded as JSON with exactly one key, `status`, valued `ok` | L15 (F-001-RQ-002) |
| 6. Exit | The caller compares the entire body; the status code is not asserted | L15 |

| Flow fact | Position |
|---|---|
| Start point | Caller request on `/health` |
| End point | Caller holds `{"status": "ok"}` |
| Decision diamonds | None; the evidenced path is linear |
| Error states | None asserted. No failure branch exists in evidence, and the only way to make the probe fail is for the application object not to import — the state of this checkout |
| Recovery | Not applicable; nothing to recover |
| User touchpoints | Automated assertion in the suite; a human reviewer reaches the same route through the `/docs` page (`README.md` L18) |
| Timing and SLA | None specified; the call is in-process with no socket, timeout or retry |

```mermaid
flowchart LR
    Start1["Caller issues GET /health with no headers"] --> Match1["FastAPI dispatches the path to the health route"]
    Match1 --> Skip1["Authorization gate not applied<br/>contrast: same client receives 401 on GET /projects"]
    Skip1 --> Const1["Handler returns a constant object with one key, status equal to ok"]
    Const1 --> Ser1["JSON serialization"]
    Ser1 --> Assert1["Caller compares the whole decoded body"]
    Assert1 --> End1["End: no store read, no store write, status code unasserted"]
```

### 4.2.2 Authentication and Authorization Gate

The gate is the first decision on every project route. The credential shape is fixed by the fixture's header mapping `{"Authorization": "Bearer owner-token"}` (`test_api.py` L5): the scheme and the token, separated by one space, capitalisation as written. Only two branches are evidenced — a missing header, which yields `401` on `GET /projects` (L25–26), and the owner token, which carries both project calls to success (L19–22). Every other branch of the decision is unspecified: the strings `403`, `422`, `429` and `404` appear nowhere in the repository, and no role other than `owner` is named.

| Step | Transition | Evidence |
|---|---|---|
| 1. Entry | A request for `POST /projects` or `GET /projects` arrives through `TestClient` or the uvicorn server | `test_api.py` L19, L22; `README.md` L16 |
| 2. Header extraction | The `Authorization` header is read from the request | L5, L26 (F-004-RQ-001) |
| 3. Presence check | Absent → refused as unauthenticated with `401` | L26 (F-004-RQ-002) |
| 4. Parse | The value is interpreted as `Bearer <token>`; the malformed case has no recorded outcome | L5 (F-004-RQ-001) |
| 5. Token-to-role resolution | `owner-token` maps to the owner role; the mapping table itself is not observable because `app.main` is absent | L5, L19 (F-004-RQ-003) |
| 6. Role check | The owner role proceeds; a caller lacking the role would be refused, but no such response is recorded | F-004-RQ-005, not asserted |
| 7. Hand-off | The route handler executes and reaches `PROJECTS` | L19–22 |

The gate's enforcement form — middleware, FastAPI dependency or decorator — is not observable, and the ordering it imposes is known only from its effect: because an unauthenticated `GET /projects` returns `401` rather than an empty array, the decision precedes the store read on that route. Creation is the asymmetry: it is only ever demonstrated with the owner header, so a refusal on `POST /projects` is entailed by the declared control but untested (F-002-RQ-005). The probe is exempt (§4.2.1).

```mermaid
flowchart TD
    Req["Protected request reaches the application"] --> Hdr{"Authorization header present"}
    Hdr -->|"absent"| R401["401 returned<br/>evidenced on GET /projects"]
    Hdr -->|"present"| Parse{"Value parses as Bearer token"}
    Parse -->|"malformed: unspecified"| U1["Outcome unspecified<br/>no status code recorded in the repository"]
    Parse -->|"Bearer owner-token"| Role{"Caller role satisfies the route"}
    Role -->|"owner on POST or GET /projects"| Pass["Route handler executes"]
    Role -->|"unknown token or insufficient role: unspecified"| U2["Outcome unspecified<br/>403 appears nowhere in the repository"]
    Pass --> Store["Handler reaches PROJECTS"]
    R401 --> Out["Response serialization"]
    U1 --> Out
    U2 --> Out
    Store --> Out
```

| Flow fact | Position |
|---|---|
| Start point | Any request to a project route, before business logic |
| End point | Either a `401` to the caller or a handler that may touch `PROJECTS` |
| Decision diamonds | Header present; value parses; role satisfies the route |
| Error states | Missing header (`401`, asserted); malformed value, unknown token, wrong role (all unspecified) |
| Recovery | The caller re-sends the request with `Authorization: Bearer owner-token`; nothing server-side changes on a refusal |
| User touchpoints | Every caller; there is no interactive sign-in, no token issuance and no session, so the credential must be supplied out of band |
| Timing and SLA | None specified; the check happens within the same request, before the store access |

### 4.2.3 Project Creation Flow

Creation is the only writer in the service. `test_owner_can_create_and_list_project` posts `{"name": "Release QA"}` with the owner header and asserts status `200` — explicitly not `201` — then asserts the response echoes the submitted name at key `name` (`test_api.py` L19–21). The `id` in the response is established indirectly, by comparing it with the `id` of the first element of the subsequent listing (L22, F-002-RQ-003).

| Step | Transition | Evidence |
|---|---|---|
| 1. Entry | `POST /projects` with a JSON body carrying `name` and an owner bearer credential | L19 |
| 2. Authorization | The gate of §4.2.2 runs first | L5, L19 |
| 3. Body parsing | The `name` field is read from the JSON body | L19, L21 |
| 4. Identifier assignment | The service generates the identifier returned as `id`; the scheme and format are unasserted | L22 (F-002-RQ-003) |
| 5. Store write | The record is inserted into `PROJECTS` | L9, L22 (F-002-RQ-004) |
| 6. Response | Status `200` with a JSON object exposing `name` and `id` | L20–22 (F-002-RQ-001, RQ-002) |
| 7. Exit | A later request in the same process observes the record | L22 |

Validation is minimal by design: no rule for empty names, duplicate names, name length or character set appears in either file, and no rejection response for an invalid body is asserted anywhere. Whether a body without `name` produces FastAPI's default validation error is entailed by the framework but pinned by nothing (F-002-RQ-001 records "no `422` path asserted"). The one declared control that plausibly sits inside this flow — the billing limit of F-007 — has no evidenced enforcement point, so it is drawn as attached to the write rather than as a decision with outcomes.

```mermaid
flowchart TD
    A1["Caller sends POST /projects<br/>JSON body with name, Authorization Bearer owner-token"] --> A2{"Authorization accepted"}
    A2 -->|"absent or invalid: unspecified for this route"| X1["Refusal response unspecified<br/>no unauthenticated create is tested"]
    A2 -->|"Bearer owner-token"| A3["Body parsed<br/>name field read"]
    A3 --> A4["Server assigns identifier<br/>scheme and format unspecified"]
    A4 --> A5[("Record inserted into PROJECTS")]
    A5 --> A6["Respond 200, not 201<br/>object exposes name and id"]
    A6 --> A7["End: record observable by a later request in the same process"]
    B1["Declared billing limit<br/>F-007: no enforcement point evidenced"] -.-> A5
```

| Flow fact | Position |
|---|---|
| Start point | Authenticated `POST /projects` |
| End point | `200` carrying the created project with `name` and `id` |
| Decision diamonds | Authorization accepted (§4.2.2); no other decision is evidenced |
| Error states | Unauthenticated or invalid-credential creation: no assertion. Invalid body: no assertion |
| Recovery | Re-send with a valid body and the owner credential. Nothing evidences partial writes, so a failed request leaves `PROJECTS` unmodified only if the write is the last step — the order of steps inside the handler is not observable |
| User touchpoints | The owner-role caller; a reviewer can also create a project from the `/docs` page |
| Timing and SLA | None specified |

### 4.2.4 Project Listing Flow

Listing is the read half of the round trip and the fixture's demonstrated rejection point. `client.get("/projects", headers=OWNER).json()[0]["id"]` must equal the `id` returned by creation (`test_api.py` L22), and the same path without a header must return `401` (L25–26). The success status code is not asserted — only the body is indexed — while the refusal is asserted on the status code alone, with no body or `WWW-Authenticate` header pinned (F-003-RQ-003).

| Step | Transition | Evidence |
|---|---|---|
| 1. Entry | `GET /projects` with the owner bearer credential | L22 |
| 2. Authorization | The gate of §4.2.2 runs first; absent header → `401` | L26 |
| 3. Store read | Every record in `PROJECTS` is read | L9, L22 (F-003-RQ-001, RQ-005) |
| 4. Ordering | The created record occupies position `0`; with one record present this proves indexing, not a newest-first rule | L22 (F-003-RQ-002) |
| 5. Serialization | A JSON array of project objects, each exposing `id` | L22 |
| 6. Exit | The caller indexes element `0` and compares its `id` | L22 |

The empty-store branch is specified but unverified: `setup_function` empties `PROJECTS` before every test, yet no test lists before creating, so whether an empty store yields `[]` or an error is unknown (F-003-RQ-004). Pagination, filtering and sorting inputs are equally unevidenced.

```mermaid
flowchart TD
    L1["Caller sends GET /projects with owner credential"] --> L2{"Authorization header present"}
    L2 -->|"absent"| L3["401 returned<br/>body and challenge header not asserted"]
    L2 -->|"Bearer owner-token"| L4["All records read from PROJECTS"]
    L4 --> L5{"Store empty"}
    L5 -->|"empty: specified only"| L6["Expected empty JSON array<br/>unverified"]
    L5 -->|"one record present in the suite"| L7["Array returned with the created project at index 0"]
    L6 --> L8["JSON serialization"]
    L7 --> L8
    L3 --> L8
    L8 --> L9["End: caller indexes element 0 and compares id"]
```

| Flow fact | Position |
|---|---|
| Start point | `GET /projects` with or without a credential |
| End point | A JSON array of project objects, or `401` |
| Decision diamonds | Header present; store empty (specified, unverified) |
| Error states | Missing credential → `401`, asserted. Empty store and malformed credential → unspecified |
| Recovery | Re-send with `Authorization: Bearer owner-token`; a refusal changes no state |
| User touchpoints | The owner-role caller; a reviewer at `/docs` |
| Timing and SLA | None specified; ordering is a data rule, not a timing rule |

### 4.2.5 End-to-End Owner Journey

The only end-to-end journey with an executable specification is one owner creating a project and then reading it back, wrapped in a harness that resets state before every test (F-009). It runs without a socket: a single module-level `TestClient(app)` is built at import (`test_api.py` L4) and shared by all three tests. The swim lanes show who acts at each step, which is where this view differs from the request-path flowchart in §2.3.5.

```mermaid
flowchart TD
    subgraph HarnessLane2["Harness lane: pytest"]
        H0["Module import binds app, PROJECTS, TASKS and USAGE"]
        H1["TestClient constructed once at module level"]
        H2["setup_function clears PROJECTS and TASKS, sets USAGE used to 0"]
        H3["Health test runs"]
        R1["setup_function resets again"]
        H4["Create then list test runs"]
        R2["setup_function resets again"]
        H5["Missing token test runs"]
        H6["Assertions evaluated: body equality, status 200 and name, id round trip, status 401"]
    end
    subgraph TransportLane2["Transport lane: in-process ASGI"]
        T0["Request dispatched to the application object"]
        T1["Response returned without a listening socket"]
    end
    subgraph ServiceLane2["Service lane: application handlers"]
        S0["Route and authorization decisions"]
        S3["Health handler"]
        S1["Create handler"]
        S2["List handler"]
    end
    subgraph StateLane2["State lane: PROJECTS"]
        P0[("Project record written")]
        P1[("Records read back")]
    end
    H0 --> H1
    H1 --> H2
    H2 --> H3
    H3 --> R1
    R1 --> H4
    H4 --> R2
    R2 --> H5
    H5 --> H6
    H3 --> T0
    H4 --> T0
    H5 --> T0
    T0 --> S0
    S0 --> S3
    S0 --> S1
    S0 --> S2
    S1 --> P0
    S2 --> P1
    P0 --> P1
    S1 --> T1
    S2 --> T1
    S3 --> T1
    T1 --> H6
```

| Journey step | Actor | Effect | Evidence |
|---|---|---|---|
| 1. Bind the application | Harness | `app` and the three containers become the objects every request and assertion uses | L1–L2 |
| 2. Build the transport | Harness | One `TestClient` serves the whole module | L4 |
| 3. Reset state | Harness | `PROJECTS` and `TASKS` emptied, `USAGE["used"]` zeroed | L8–11 |
| 4. Probe health | Caller | Confirms the application assembled and routes without a credential | L14–15 |
| 5. Reset state | Harness | Guarantees the index-0 assertion cannot be contaminated | L8–11 |
| 6. Create a project | Owner caller | One record written, `200` with `name` and `id` | L19–21 |
| 7. List projects | Owner caller | The record returned at index `0` with the same `id` | L22 |
| 8. Reset state | Harness | Store empty again before the negative case | L8–11 |
| 9. Attempt anonymous listing | Caller without credential | `401` | L25–26 |

Two touchpoints outside the harness complete the journey for a human: the `uvicorn` server and its `/docs` page (`README.md` L11–18), where the same three routes can be exercised by hand. No update, delete, task, membership or billing step joins this journey — none is specified anywhere in the repository (§4.2.6).

### 4.2.6 Declared Workflows Without an Evidenced Flow

Three capabilities named in `README.md` L6–L7 have no process to trace. For each, the only artifact is a container that the harness resets, or nothing at all. Their entry points, decision points and error states are therefore unknown, and this section records the gap rather than sketching behaviour the repository does not contain.

| Capability | Declaration | Only observable trace | What a flow would need, and does not have |
|---|---|---|---|
| F-005 Task Workflow | "A small project/task API"; "Project and task workflows" (`README.md` L6–L7) | `TASKS` imported from `app.main` (`test_api.py` L2) and cleared before each test (L10) | No route, verb, payload, status code, task status model, assignment rule or project-link field (F-005-RQ-002) |
| F-006 Team Membership | "team membership" (`README.md` L7) | None — no container, route, field or test mentions membership | No data model, identifier, lifecycle rule or membership-aware authorization (F-006-RQ-001, RQ-002) |
| F-007 Simulated Billing Limit | "a simulated billing limit" (`README.md` L7) | `USAGE["used"]` imported (L2) and reset to `0` (L11) | No threshold value, enforcement point, increment rule or limit-exceeded response (F-007-RQ-002, RQ-003) |

```mermaid
flowchart TD
    D0["Capabilities declared in README"] -->|"F-005 task workflow"| M1["No route, payload, status code or project link evidenced"]
    D0 -->|"F-006 team membership"| M2["No store, route or membership-aware check evidenced"]
    D0 -->|"F-007 billing limit"| M3["No threshold, enforcement point or refusal response evidenced"]
    M1 -.-> TR[("TASKS container exists and is cleared before each test")]
    M3 -.-> UR[("USAGE used counter exists and is reset to 0")]
    M2 -.-> NR["No container or interface referenced anywhere"]
    M1 --> XR["Flow cannot be entered in this checkout"]
    M2 --> XR
    M3 --> XR
```

The absence is deliberate rather than incidental: `README.md` L8 advertises a suite that covers "a few happy paths while leaving important workflows and non-functional behaviours untested", and §2.2.10 records 14 of 38 requirements as declared but unverified. The consequence for process documentation is exact — a reader looking for the task, membership or billing flow will not find one, because no artifact in the repository defines where it starts, what it checks or how it fails.


## 4.3 Integration Workflows

The service has no outbound integration. `README.md` L9 states "No external database or service is required; data is held in memory", and L25–L28 instructs that no environment be configured because the fixture is self-contained. No identity provider, message broker, webhook, payment processor, telemetry exporter or CI integration appears in either file (§2.3.2). What remains as integration is therefore of three kinds: the caller-to-service contract, the test harness's in-process call into the same application object, and the harness's direct manipulation of application state. Event processing and batch processing do not exist; §4.3.3 and §4.3.4 record that absence and the two sequential runs the repository does define.

### 4.3.1 System Boundary and Data Flow Map

| Flow | Direction and participants | Payload | Mechanism | Evidence |
|---|---|---|---|---|
| Health probe | Caller → service | None in; `{"status": "ok"}` out | HTTP `GET /health` | `test_api.py` L15 |
| Project create | Caller → service → `PROJECTS` | `{"name": <string>}` in; project object with `name` and `id` out | HTTP `POST /projects`, in-memory insert | L19–22 |
| Project list | `PROJECTS` → service → caller | JSON array of project objects | HTTP `GET /projects` | L22 |
| Anonymous refusal | Caller → gate | None in; `401` out | HTTP `GET /projects` without the header | L26 |
| Interactive documentation | Reviewer browser → uvicorn → application | Generated API documentation page | HTTP `GET /docs` on the served application | `README.md` L18 |
| Test transport | pytest → application | The same request and response objects as above | `TestClient(app)`, in-process ASGI, no socket | L1, L4 |
| State reset | Test module → containers | None | Direct import and in-place mutation of `PROJECTS`, `TASKS`, `USAGE` | L2, L8–11 |
| Declared capabilities | Unspecified → service | Unspecified | No interface recorded for tasks, membership or billing | `README.md` L6–L7 |

Nothing leaves the process. The three containers are the terminal store for every flow, and the only cross-process surface is an HTTP connection to the uvicorn server — which itself reaches the same in-memory objects as the harness does.

```mermaid
flowchart LR
    subgraph Outside["Outside the boundary"]
        U1["Caller: test suite or HTTP client"]
        U2["Reviewer browser"]
        U3["Operator shell running uvicorn and pytest"]
    end
    subgraph Boundary["Service boundary"]
        W1["uvicorn server<br/>app.main:app with reload in development"]
        A1["FastAPI application object app"]
        G1["Authorization gate on project routes"]
        H1["Handlers: health, create, list"]
    end
    subgraph Inside["In-process state"]
        P1[("PROJECTS")]
        T1[("TASKS")]
        S1[("USAGE")]
    end
    U1 -->|"HTTP request or in-process ASGI call"| A1
    U2 -->|"GET /docs"| W1
    U3 -->|"starts and stops"| W1
    W1 --> A1
    A1 --> G1
    G1 --> H1
    H1 -->|"insert and read"| P1
    H1 -.->|"no route evidenced"| T1
    H1 -.->|"no enforcement point evidenced"| S1
    X1["No outbound integration: no database, broker, identity provider or telemetry exporter"] -.-> A1
```

### 4.3.2 API Interaction Sequence

The sequence covers the four interactions an artifact pins, in the order the suite performs them, and names where a step's outcome is unasserted. Transport is either `TestClient` in process or a uvicorn socket; the application sees the same request either way (F-009-RQ-001).

```mermaid
sequenceDiagram
    autonumber
    participant C as Caller
    participant T as Transport, TestClient or uvicorn
    participant G as Authorization gate
    participant H as Route handler
    participant S as PROJECTS
    C->>T: GET /health with no headers
    T->>H: dispatch to the health route
    H-->>T: constant body with status equal to ok
    T-->>C: JSON response, status code not asserted
    Note over C,S: Project routes reach the gate before any handler
    C->>T: POST /projects with name and Bearer owner-token
    T->>G: request carrying the Authorization header
    G->>H: header accepted, owner role
    H->>S: insert project record
    H-->>T: 200 with name and id
    T-->>C: JSON project object
    C->>T: GET /projects with Bearer owner-token
    T->>G: request carrying the Authorization header
    G->>H: header accepted, owner role
    H->>S: read all records
    H-->>T: JSON array with the created project at index 0
    T-->>C: JSON array
    C->>T: GET /projects with no headers
    T->>G: request without the Authorization header
    G-->>T: 401
    T-->>C: 401, body and challenge header not asserted
```

| Sequence property | Position | Evidence |
|---|---|---|
| Interactions in the sequence | Four: health probe, create, list, anonymous list | `test_api.py` L15, L19, L22, L26 |
| Requests requiring a credential | Create and list; the probe requires none | L15 against L26 |
| State carried between interactions | One project record, within one process | L22, F-008-RQ-004 |
| Failure interactions recorded | Only the missing-header refusal | L26 |
| Message ordering guarantee | The listing assertion holds only after the create request has returned | L19–22 |
| Concurrency | Not exercised; the suite issues requests one after another through a single client | L4 |

### 4.3.3 Event Processing Flows

No event processing exists. Neither file names a broker, queue, publish/subscribe channel, webhook, background task or scheduled job; a term scan for queue, celery, cron, scheduler, kafka, webhook, background and worker returns no match. No dependency manifest exists in the checkout to name an asynchronous library, and no route emits anything observable after its response.

The only asynchronous machinery in play belongs to the runtime rather than the application: uvicorn runs an event loop to serve requests (`README.md` L16), and in development `--reload` watches the source tree and restarts the process when a file changes. That restart is a process-lifecycle event with a data consequence — every record in `PROJECTS`, `TASKS` and `USAGE` is discarded, because there is no persistence (§4.4.2) — but it is not application event processing and carries no message contract.

An event-driven flow could not be documented from this repository even in outline: no producer, consumer, topic, payload, delivery guarantee or dead-letter path appears anywhere. §4.2.6 records the same gap for the declared task, membership and billing capabilities.

### 4.3.4 Batch Processing Sequences

No batch job, scheduled task or data-migration sequence exists. Two sequential runs are defined, however, and both are the ordinary way the fixture is operated.

**Bootstrap sequence** (`README.md` L11–L18):

| Step | Command or action | Outcome in this checkout |
|---|---|---|
| 1 | `python -m venv .venv` | Creates the virtual environment; independent of the repository contents |
| 2 | `source .venv/bin/activate` (Windows: `.venv\Scripts\activate`) | Activates it |
| 3 | `pip install -r requirements.txt` | Cannot succeed: no `requirements.txt` exists in the tree, so FastAPI, uvicorn and pytest are never installed |
| 4 | `uvicorn app.main:app --reload` | Cannot succeed: the `app` package is absent, so the import of `app.main` raises `ModuleNotFoundError` |
| 5 | Open `http://127.0.0.1:8000/docs` | Requires steps 3 and 4 to have succeeded |

In a completed checkout the sequence would end with an empty set of containers and a served application. In this one it stops at step 3. The `--reload` flag marks the run as development mode: each source change reloads the process and therefore reinitialises all state.

**Test-run sequence** (`README.md` L20–L23):

| Step | Action | Outcome in this checkout |
|---|---|---|
| 1 | `pytest -q` | Collection begins |
| 2 | Import `test_api.py` | Fails: `ModuleNotFoundError: No module named 'fastapi'`, so no test executes and no application is imported |
| 3 | Build the module-level `TestClient` | Would execute once per run, after a successful import (L4) |
| 4 | `setup_function` per test | Would clear both stores and zero usage before each of the three tests (L8–11) |
| 5 | Execute tests in file order | Health (L14), create-then-list (L18), missing token (L25); no test depends on another's residue |
| 6 | Teardown | No teardown hook is defined; residue is removed by the next test's setup, and by nothing at the end of the run |

Batch semantics beyond these: none. There is no scheduled reconciliation, no data import or export, no seed script, and no fixture data file.

### 4.3.5 Test Harness Integration Sequence

This is the integration that actually exercises the process flows in §4.2, and it is the only one with an executable specification. The harness imports the application and the three containers, builds one client, and resets state before every test.

```mermaid
sequenceDiagram
    autonumber
    participant P as pytest runner
    participant M as test module
    participant AM as app.main module
    participant TC as TestClient
    participant API as Application
    P->>M: import the test module
    M->>AM: import app, PROJECTS, TASKS, USAGE
    AM-->>M: application object and three containers
    M->>TC: construct one client for the module
    loop for each of the three test functions
        P->>M: invoke setup_function
        M->>AM: clear PROJECTS, clear TASKS, set USAGE used to 0
        P->>M: invoke the test function
        M->>TC: issue the request
        TC->>API: in-process ASGI call, no socket
        API-->>TC: response object
        TC-->>M: response object
        M->>M: evaluate the assertions
    end
    Note over P,API: No teardown hook exists, so residue is cleared at the start of the next test instead
```

| Integration point | Contract it imposes | Evidence |
|---|---|---|
| Module import | `from app.main import app, PROJECTS, TASKS, USAGE` must resolve, and the names must be the same objects request handling mutates | L2, F-008-RQ-004 |
| Client construction | One `TestClient` for the whole module, driving the real routing and serialization stack | L4, F-009-RQ-001 |
| Per-test setup | pytest's `setup_function` hook must run before every test function, not once per module | L8–11, F-009-RQ-002 |
| Reset semantics | `clear()` on both collections and numeric assignment on `USAGE["used"]` | L9–11 |
| Ordering guarantee | The index-0 listing assertion depends on the reset having preceded the create request | L9, L22 |
| Failure surfacing | Any assertion failure or import error surfaces as a pytest failure; there is no other notification channel | `README.md` L22 |

The sequence never starts in this checkout: step 2 fails at import, which is why none of the flows above can be observed by execution — only read from the assertions that define them.


## 4.4 State Management

All state lives in three module-level objects in `app.main` — `PROJECTS`, `TASKS` and `USAGE` — imported directly by the suite (`test_api.py` L2) and mutated in place by `setup_function` (L8–11). There is no database, file, cache or serialization boundary: `README.md` L9 states the data is held in memory, and L30–L31 confirms the storage is a property of the fixture rather than a placeholder awaiting a real backend. The management of that state is consequently simple in structure and consequential in behaviour — a restart loses everything, and the harness resets the same objects the request handlers write.

### 4.4.1 State Transitions

A project record has three states and no transition that modifies it. Creation is the only writer; listing only reads; the only removal paths are the harness reset and the death of the process.

```mermaid
stateDiagram-v2
    [*] --> StoreEmpty: process starts with no durable store to reload
    StoreEmpty --> RecordPresent: POST /projects accepted with the owner credential
    RecordPresent --> StoreEmpty: setup_function clears PROJECTS before a test
    StoreEmpty --> [*]: process exits or reloads
    RecordPresent --> [*]: process exits or reloads, record lost
    note right of RecordPresent
        No update or delete transition is evidenced anywhere
    end note
```

`USAGE` holds a single numeric entry whose increments are unproven: the suite resets `USAGE["used"]` to `0` but never reads it after a request, so whether any request moves the counter is unknown (F-007-RQ-002).

```mermaid
stateDiagram-v2
    state "used equals 0" as UZero
    state "used at an unspecified value" as UOther
    [*] --> UZero: process start or setup_function assignment
    UZero --> UOther: a metered request, if any increment exists
    UOther --> UZero: setup_function sets used to 0
    UOther --> [*]: process exit
```

`TASKS` behaves the same way with weaker evidence still: the container is cleared before every test, which implies task records accumulate within a process, but no route reads or writes it.

```mermaid
stateDiagram-v2
    state "TASKS empty" as TEmpty
    state "TASKS holding unspecified records" as TFilled
    [*] --> TEmpty: process start or setup_function
    TEmpty --> TFilled: any task activity, though no route is evidenced
    TFilled --> TEmpty: setup_function clears TASKS
    TFilled --> [*]: process exit
```

| Transition | Trigger | Guard | Effect | Evidence |
|---|---|---|---|---|
| Empty → record present | `POST /projects` | Owner bearer credential accepted | One record inserted into `PROJECTS` | L19–22 |
| Record present → empty | `setup_function` | Runs before every test function | `PROJECTS.clear()` | L9 |
| Record present → present | `GET /projects` | Owner bearer credential accepted | None; the read does not modify state | L22 |
| Record present → gone | Process exit or `--reload` restart | — | Every record lost | `README.md` L9, L16 |
| `USAGE` zero → other | A request, if metering exists | Unspecified | Counter changes by an unstated amount | F-007-RQ-002, not asserted |
| `USAGE` other → zero | `setup_function` | Runs before every test function | `USAGE["used"] = 0` | L11 |
| `TASKS` empty → filled | Unspecified task activity | Unspecified | Records accumulate within the process | Implied by L10 |
| `TASKS` filled → empty | `setup_function` | Runs before every test function | `TASKS.clear()` | L10 |

Two consequences follow for any workflow built on this state. A client cannot depend on a record surviving a restart, and a workflow that reads before it writes — such as a project update or a task assignment — has no defined behaviour, because no transition on an existing record is evidenced.

### 4.4.2 Data Persistence Points

| Question | Answer in this repository | Evidence |
|---|---|---|
| Where is data persisted? | Nowhere durable. The three containers are the whole data tier | `README.md` L9, L30–L31; `test_api.py` L2 |
| When is state created? | Only on project creation; no other writing request is evidenced | L19–22 |
| When is state destroyed? | On `setup_function`, on process exit, and on every `--reload` restart | L9–11; `README.md` L16 |
| Is there a serialization boundary? | No. The containers imported by the tests are the objects the handlers use, with no copy | L2, L8–11; F-008-RQ-004 |
| Is there a migration, seed or backup path? | None. No data file, migration script or seed routine exists | Full-tree scan: only `README.md` and `test_api.py` |
| Does any request expose raw state? | `GET /projects` exposes the stored project objects as a JSON array; no other container is exposed | L22 |
| Transactional durability? | None; nothing to flush and nothing to recover | `README.md` L9 |

The practical reading is that the persistence point and the response point are the same instant: a record becomes visible to a later request as soon as the create handler has inserted it into the shared container, and it stays visible only for the life of the process. The harness relies on precisely this — it can reset state from outside the application because there is no boundary to cross.

### 4.4.3 Caching Requirements

No caching exists at any layer. Neither file mentions a cache, and a term scan for cache, Redis, memoise, ETag, `If-None-Match`, `Last-Modified`, `Cache-Control` or `Expires` returns no match. No response header is asserted on any route, and the only response property pinned beyond the body is the `401` status code (`test_api.py` L26).

| Candidate cache | Present? | Note |
|---|---|---|
| Response or HTTP cache | No | No cache headers are set or asserted |
| Application-level object cache | No | Handlers read the in-memory container directly; there is no second tier to be stale against |
| Conditional-request support | No | No `ETag` or `If-None-Match` handling appears anywhere |
| Connection or client pooling | No | Not evidenced; the harness uses one in-process `TestClient` for the whole module (L4), which is a test-transport fixture, not a cache |
| Documentation page caching | Undetermined | `README.md` L18 only states that `/docs` is reachable |

Because the store is a set of Python objects in the same process as the handlers, a caching layer would be redundant: there is no I/O to avoid. Any future caching would have to account for the fact that the harness mutates the containers out of band (L8–11) and would therefore invalidate a cache that the application itself never invalidates.

### 4.4.4 Transaction Boundaries

| Boundary | Scope | Commit and rollback | Evidence |
|---|---|---|---|
| Request handling | One HTTP request, from route match to response serialization | No commit or rollback exists; the single write is an insertion into an in-memory container | L19–22 |
| Store mutation | The create handler's insert | Atomic only in the weak sense that no multi-step write is evidenced; nothing describes rollback on a later error | F-002-RQ-004 |
| Test function | One test, preceded by `setup_function` | The harness, not a transaction, provides isolation: state is cleared rather than rolled back | L8–11, F-009-RQ-002 |
| Process lifetime | The whole run | Termination discards all state; there is no flush, close or shutdown hook in evidence | `README.md` L9, L16 |

Two limits belong here rather than in a hypothetical error table. No locking, mutual exclusion or concurrency control appears in either file, so behaviour under simultaneous requests is undefined (F-008-RQ-004 records the same absence). And nothing in the repository describes what happens if a handler raises after it has mutated a container: with no transaction and no rollback path, the write would stand, but no evidence establishes the order of steps within the handler, so the section states the absence rather than a rule.


## 4.5 Error Handling

One error branch is asserted in the whole repository: `GET /projects` without an `Authorization` header returns `401` (`test_api.py` L25–26). Every other error outcome is either declared in §2.2 as a requirement the suite does not exercise, or absent altogether. This sub-section records the error surface exactly as it stands, then the retry, fallback, notification and recovery mechanisms — none of which exist.

### 4.5.1 Error States and Status-Code Taxonomy

| Status or outcome | Where it would occur | Asserted? | Evidence |
|---|---|---|---|
| `200` with the created project | `POST /projects` success | Yes — status code and body name asserted | L20–21 (F-002-RQ-001) |
| JSON array with the created project | `GET /projects` success | Body asserted; status code **not** asserted | L22 (F-003-RQ-001) |
| `{"status": "ok"}` | `GET /health` success | Body asserted; status code **not** asserted | L15 (F-001-RQ-001) |
| `401` | `GET /projects` with no `Authorization` header | Yes — status code only; body and `WWW-Authenticate` not asserted | L26 (F-004-RQ-002) |
| Unspecified refusal | `POST /projects` with no credential | No — untested asymmetry | F-002-RQ-005 |
| Unspecified refusal | Unknown, expired or malformed token | No — `403` and `422` appear nowhere in the repository | F-004-RQ-004 |
| Unspecified refusal | Authenticated caller lacking the required role | No — no role other than `owner` is named | F-004-RQ-005 |
| Unspecified outcome | Unmatched path | No — no `404` handling recorded | F-001-RQ-001 covers only the named routes |
| Unspecified outcome | Body missing or invalid at creation | No — no validation response asserted | F-002-RQ-001 |
| Unspecified refusal | Billing limit exceeded | No — no `429` and no threshold anywhere | F-007-RQ-003 |
| Unspecified outcome | `GET /projects` on an empty store | No | F-003-RQ-004 |
| Absent | Any `5xx`, error envelope or error-code vocabulary | No | Term scan of both files |

No error body schema exists in evidence. The refusal at L26 is checked only by status code, so the shape of an error payload — a `detail` field, a code, a message — is unconstrained by the repository, as is any challenge header accompanying a `401`.

### 4.5.2 Error Handling Flowchart

Solid edges are asserted; dashed edges mark the branches the repository leaves unspecified. The chart intentionally terminates every unspecified branch in a node that says so rather than in an invented status code.

```mermaid
flowchart TD
    E0["Request enters through TestClient or uvicorn"] --> E1{"Application imported successfully"}
    E1 -->|"no: the state of this checkout"| E2["Failure surfaces before any request is served<br/>pytest collection error, uvicorn process exits"]
    E1 -->|"yes"| E3{"Path matched"}
    E3 -->|"GET /health"| OK1["Constant success body returned"]
    E3 -->|"POST or GET /projects"| E4{"Authorization header present"}
    E3 -.->|"any other path"| E5["Outcome unspecified<br/>no 404 handling recorded"]
    E4 -->|"absent"| R401["401 returned<br/>body and challenge header not asserted"]
    E4 -->|"present"| E6{"Token recognised and role sufficient"}
    E6 -->|"Bearer owner-token"| E7{"Handler completes"}
    E6 -.->|"unknown token or insufficient role"| E8["Outcome unspecified<br/>no 403 or 422 recorded"]
    E7 -->|"yes"| OK2["Success: 200 on create, JSON array on list"]
    E7 -.->|"an exception is raised"| E9["Outcome unspecified<br/>no 5xx or error envelope recorded"]
    R401 --> OUT["Response serialized as JSON"]
    E5 --> OUT
    E8 --> OUT
    E9 --> OUT
    OK1 --> OUT
    OK2 --> OUT
    E2 --> LOG["Surfaces as pytest output or the uvicorn console"]
```

### 4.5.3 Retry and Fallback Behaviour

| Mechanism | Present? | Position |
|---|---|---|
| Application retry with backoff | No | No retry, backoff or attempt loop appears in either file; a term scan for retry and backoff returns no match |
| Timeouts | No | No timeout value, deadline or cancellation rule is stated for any call |
| Idempotency protection | No | No idempotency key, de-duplication rule or uniqueness constraint on project names is evidenced, so a repeated `POST /projects` is not documented as idempotent (F-002-RQ-001 records no rule on duplicates) |
| Circuit breaker | No | No such component exists |
| Fallback or degraded mode | No | There is no secondary store, cache or static response to fall back to |
| Deferred work on failure | No | No queue or background task accepts work that failed inline |
| Test-level retry | No | The suite runs once per `pytest -q`; no retry plugin or marker is referenceable without a manifest (`README.md` L20–L23) |
| Client-side retry guidance | None | No document, header or status code in the repository advises a caller when to retry |

Because the service keeps all state in process memory and calls nothing external, a failure has no downstream to compensate. The one retry hazard that follows from the evidence is duplication on create: a caller that repeats a `POST /projects` after an unobserved failure adds a second record, since no uniqueness rule on `name` and no idempotency mechanism exists.

### 4.5.4 Notification and Observability Flows

No notification flow exists. Neither file mentions logging, log levels, metrics, tracing, alerting, dashboards, audit records or an operations channel, and no dependency manifest exists from which an instrumentation library could be inferred.

| Signal | Available? | What a failure looks like |
|---|---|---|
| Application logs | No | Nothing is emitted by design; only whatever the framework and server write to the console |
| Metrics or counters exposed | No | `USAGE` is an in-memory billing counter, not an operational metric, and it is exposed by no route |
| Tracing | No | No correlation identifiers, no spans, no propagation headers |
| Alerts | No | No alerting surface exists |
| Test-running feedback | Yes | Assertion failures and import errors appear in pytest output — the channel observed for the collection error in this checkout |
| Server-side feedback | Yes | An import or startup failure terminates the uvicorn process with a traceback on the console (`README.md` L16) |
| Liveness signal | Partially | `GET /health` reports a constant, so it proves the application object imported and routed; it cannot report store health, because the store cannot fail independently |

The practical consequence: a refusal at the gate is invisible except as a status code returned to the caller, and a state anomaly is visible only to a test assertion — which is why the harness, not the service, is the repository's observability layer.

### 4.5.5 Recovery Procedures

| Scenario | Detection | Recovery | Data consequence | Evidence |
|---|---|---|---|---|
| `app` package missing (observed in this checkout) | `ModuleNotFoundError` at pytest collection or uvicorn startup | Restore the package that defines `app.main` | None; no data was ever stored | `test_api.py` L2; verified by running the suite |
| `requirements.txt` missing (observed) | `pip install -r requirements.txt` fails | Add the manifest so FastAPI, uvicorn and pytest install | None | `README.md` L15; no such file in the tree |
| Anonymous request to a project route | `401` returned | Re-send with `Authorization: Bearer owner-token` | None; a refusal changes no state | L26 |
| Unknown or malformed credential | Unspecified by the repository | Undetermined — no response contract, so no recovery contract | None evidenced | F-004-RQ-004 |
| Handler raises during a request | No in-application detection | Whatever the framework and server do by default; no recorded policy | Undetermined; no rollback path exists (§4.4.4) | Term scan: no exception handling in either file |
| State residue between tests | The index-0 listing assertion would fail | `setup_function` clears both stores and zeroes usage before every test | Residue removed at the start of the next test; no end-of-run cleanup | L8–11, L22 |
| Process restart or `--reload` restart | Records stop being visible | None available — recreate through `POST /projects` | All records lost; no export exists | `README.md` L9, L16 |
| Sustained failure of the whole service | No monitoring exists | Manual restart from the operator's shell | All state lost | `README.md` L11–L18 |

Recovery is therefore either credential-level (re-send with the right header) or process-level (restart and rebuild state through the API). No automated recovery exists: nothing restarts a failed process, replays a failed request or repairs state.


## 4.6 Validation Rules at Each Step

Validation in this service is thin and mostly structural: one route-level credential gate, one response-shape rule, one success-status rule, and the request-body parsing FastAPI performs. No business constraint on the content of a project or task appears anywhere in the repository, and no compliance check runs at any step.

### 4.6.1 Business Rules

| # | Rule | Step it governs | Enforced and verified? | Evidence |
|---|---|---|---|---|
| BR-1 | The health response is exactly one key, `status`, valued `ok`; an added field breaks the contract | §4.2.1 step 5 | Yes — whole-body equality | `test_api.py` L15 (F-001-RQ-002) |
| BR-2 | The health route requires no credential, and that exemption stays confined to it | §4.2.1 step 3 | Yes — success without a header here, `401` on a project route | L15 against L26 (F-001-RQ-003) |
| BR-3 | Project creation answers `200`, not `201` | §4.2.3 step 6 | Yes | L20 (F-002-RQ-001) |
| BR-4 | The created project's name is echoed in the response | §4.2.3 step 6 | Yes | L21 (F-002-RQ-002) |
| BR-5 | The service assigns the project identifier; the caller does not supply it | §4.2.3 step 4 | Partially — existence of `id` asserted, generation scheme not | L22 (F-002-RQ-003) |
| BR-6 | The project just created appears first in the listing while it is the only record | §4.2.4 step 4 | Yes, but only under per-test isolation | L22 (F-003-RQ-002) |
| BR-7 | All state is process-local; nothing survives the process | §4.4 | Yes, by construction | `README.md` L9; F-008-RQ-003 |
| BR-8 | Only demo credentials may be used and the fixture must not be deployed | Operator level, not runtime | Declared only — no code enforces it | `README.md` L30–L31 (F-004-RQ-006) |

Rules the repository does **not** contain, each of which a real workflow would need: uniqueness of project names, ownership scoping of a listing, any task lifecycle rule, any membership rule, any billing threshold, any maximum record count, and any rate or size limit. Their absence is consistent with `README.md` L8, which advertises a suite that leaves important workflows untested.

### 4.6.2 Data Validation Requirements

| Input or output | Requirement | Where applied | Asserted? |
|---|---|---|---|
| `Authorization` header | Value of the form `Bearer <token>`, scheme and token separated by one space, capitalisation as written | §4.2.2 step 4 | Only for the literal `Bearer owner-token` (L5) |
| Request body | JSON object carrying `name` | §4.2.3 step 3 | Accepted form asserted (L19); rejection of a body without `name` never asserted |
| Content type | JSON — implied by the client's `json=` argument, which sends `application/json` | §4.2.3 entry | Implied, not asserted |
| `name` value | No rule: no length, character set, emptiness, trimming or duplicate constraint anywhere | — | None |
| Project `id` | Server-generated; format and uniqueness scheme unstated | §4.2.3 step 4 | Presence and round-trip equality only (L22) |
| Query parameters | None accepted or evidenced on any route | §4.2.4 | None |
| Response, health | Entire decoded body equals `{"status": "ok"}` | Consumer side | Yes (L15) |
| Response, listing | Decoded array is indexable at `[0]` and that element exposes `id` | Consumer side | Yes (L22) |
| Response, refusal | Status code `401` | Consumer side | Yes; body and `WWW-Authenticate` not asserted (L26) |

FastAPI parses and validates request bodies through its own models, so a body missing `name` would almost certainly be refused at the framework level; nothing in the repository pins that outcome, the string `422` appears nowhere, and the flow diagrams therefore do not assert it.

### 4.6.3 Authorization Checkpoints

There is exactly one checkpoint class in the evidenced process — a route-level bearer credential with a role check (§4.2.2). No per-object authorization, ownership check or membership-aware decision appears in either file.

| Route | Checkpoint | Credential used in evidence | Asserted outcome | Requirement |
|---|---|---|---|---|
| `GET /health` | None — deliberate exemption | None | Success body without a header | F-001-RQ-003 |
| `POST /projects` | Bearer credential, owner role | `Bearer owner-token` | Success asserted; refusal untested | F-002-RQ-005 (not asserted) |
| `GET /projects` | Bearer credential, owner role | `Bearer owner-token` | Success at L22; `401` without the header at L26 | F-004-RQ-002, F-004-RQ-003 |
| `/docs` | None evidenced | None | Reachable per `README.md` L18 | — |
| Task routes | Undetermined | None | None | F-005-RQ-003 (not asserted) |
| Membership-based access | Undetermined | None | None | F-006-RQ-002 (not asserted) |
| Billing or usage check | Undetermined | None | None | F-007-RQ-003 (not asserted) |

Two limits are worth stating explicitly. The gate is the only authorization decision in the flow: once a caller passes it, nothing checks whether a project belongs to that caller, so whether `GET /projects` returns every record in the store or only the caller's own cannot be determined — the only caller evidenced is the owner and only one record exists. And creation's refusal branch is untested, which makes the write side of the gate the least verified authorization point in the service.

### 4.6.4 Regulatory and Compliance Checks

| Concern | Position in this repository | Evidence |
|---|---|---|
| Regulated or personal data | None modelled. The only caller-supplied content is a project name; there is no user record, identifier or profile | `test_api.py` L19; `README.md` L6–L7 |
| Runtime compliance checks in the flow | None. No classification, consent, residency, retention or access-logging step exists at any point | Term scan of both files |
| Data retention | None. Records live for the process lifetime and vanish on restart | `README.md` L9; §4.4.2 |
| Audit trail | None. No logging or audit record of reads, writes or refusals | §4.5.4 |
| Encryption in transit | Not addressed. The documented run serves plain HTTP on `127.0.0.1:8000` | `README.md` L16–L18 |
| Credential handling | A demo literal, `owner-token`, is committed in the test module; no real secret, key or identity provider is referenced | `test_api.py` L5; `README.md` L31 |
| Deployment control | Stated prohibition: the project is "a synthetic QA fixture, not a production application" and must not be deployed or used with real credentials | `README.md` L30–L31 |
| Licensing and third-party notices | No `LICENSE`, notice or attribution file exists in the tree | Full-tree scan: `README.md` and `test_api.py` only |

The only compliance-bearing control is therefore documentary: `README.md` L30–L31. Nothing in the process enforces it, so the prohibition on deployment and real credentials is an operator obligation rather than a check inside any flow — which is exactly the position §4.1.1 records for BR-8.


## 4.7 Timing and SLA Considerations

No timing commitment exists anywhere in the repository. A term scan of both files for SLA, latency, throughput, performance, timeout, retry, availability, uptime, error budget, RTO and RPO returns no match, and neither file contains a sleep, poll, deadline or duration of any kind. The `--reload` flag in `uvicorn app.main:app --reload` (`README.md` L16) is the only time-related instruction, and it describes developer convenience rather than a service objective.

| Timing dimension | Position | Evidence |
|---|---|---|
| Latency target per route | None stated | Term scan of both files |
| Throughput or concurrency target | None stated; the suite issues requests sequentially through one client | `test_api.py` L4 |
| Availability objective | None stated | Term scan |
| Timeout for any call | None; there is no outbound call to time out | `README.md` L9 |
| Retry budget or backoff | None; no retry mechanism exists (§4.5.3) | Term scan |
| Startup readiness gate | None; `/docs` is simply expected to be reachable once the server runs | `README.md` L18 |
| Recovery time or recovery point objective | None stated; the readable recovery point is the start of the current process, since all state dies with it | `README.md` L9; §4.4.2 |
| Maintenance or batch window | None; no scheduled job exists (§4.3.4) | Term scan |
| Rate limit or quota window | None; `USAGE` holds a counter with no threshold or window | F-007-RQ-002, not asserted |

Four structural timing facts are observable, and they are the only timing statements this section can make honestly.

- **No network in the test path.** `TestClient(app)` drives the ASGI application in process (`test_api.py` L1, L4), so a test measures application work only — no socket, TLS handshake or proxy hop is included. A latency figure taken from the suite would therefore understate a served deployment by an unmeasured amount.
- **Cold start after every code change.** `--reload` restarts the process when the source tree changes (`README.md` L16), and a restart empties `PROJECTS`, `TASKS` and `USAGE`. The interval between a source change and a serving process is unmeasured and ungated: nothing waits on `GET /health` before traffic is accepted.
- **One temporal precondition in the suite.** `setup_function` must run before every test function (`test_api.py` L8–11); the index-0 listing assertion at L22 depends on it, so the ordering is a correctness constraint rather than a performance one.
- **The durability horizon equals the process lifetime.** The longest period over which a record can be observed is from its creation to the next process exit or reload. That is the only retention window the system has, and it is stated as a storage property rather than as a policy (`README.md` L9).

For that reason none of the diagrams in §4.1–§4.5 carries a timing annotation, and the timing-and-SLA row in every flow-fact table reads "none specified". Where a real deployment would need a figure — creation response time, listing response time, probe interval used as a readiness check, tolerated restart gap — the repository is silent, and a workflow cannot be validated against a timing budget it does not define.


## 4.8 References

- `README.md` — purpose of the fixture (L1–L3); the four declared capability groups and the in-memory storage statement (L5–L9); the bootstrap sequence, `uvicorn app.main:app --reload`, the `/docs` URL and the absent `requirements.txt` reference (L11–L18); the `pytest -q` run instruction (L20–L23); the scan setup that requires no configured environment (L25–L28); the prohibition on deployment and real credentials (L30–L31).
- `test_api.py` — the imports of `app`, `PROJECTS`, `TASKS` and `USAGE` (L1–L2); the module-level `TestClient` (L4); the owner credential shape `{"Authorization": "Bearer owner-token"}` (L5); the per-test reset hook (L8–L11); the health probe assertion (L14–L15); the create-then-list assertion with status `200`, name echo and `id` round trip (L18–L22); the missing-token `401` assertion (L25–L26).
- `./` (repository root) — contains exactly two files, `README.md` and `test_api.py`, and no sub-folders. The same scan and `git ls-tree -r HEAD` confirmed the absence of an `app/` package, `requirements.txt`, `pyproject.toml`, `pytest.ini`, `conftest.py`, any `LICENSE` or notice file, any CI configuration, and any `.blitzyignore`.
- Repository git history — two commits only; `git log --all --diff-filter=A` lists `README.md` and `test_api.py` as the only paths ever added, which establishes that the `app` package was never committed rather than deleted.
- Runtime observation of this checkout — `import app` raises `ModuleNotFoundError`; `python3 -m pytest -q` stops at collection with `ModuleNotFoundError: No module named 'fastapi'`; Python 3.12.3 is the interpreter present.

No web sources were consulted for this section; every statement rests on the two files above or on the absence established by the tree and history scans. Feature identifiers (F-001 – F-009) follow §2.1, requirement identifiers follow §2.2, and the condensed request path this section details at process level is §2.3.5.


# 5. System Architecture

## 5.1 High-Level Architecture

The architecture below is documented from the two artifacts the checkout actually contains: `README.md`, which declares the intended shape of the service, and `test_api.py`, which pins the runtime contract in executable form. The implementation module the two files import — `app.main`, holding the application object `app` and the containers `PROJECTS`, `TASKS` and `USAGE` (`test_api.py` L2) — is absent from every commit in the repository. Facts are therefore labelled by strength throughout this section: **asserted** means a test in `test_api.py` exercises it, **declared** means `README.md` states it without executable trace. Nothing else is claimed.

### 5.1.1 System Overview

#### Architecture Style

The system is a **single-process, in-memory modular monolith exposed through one ASGI application**. `README.md` L3 describes it as "A compact FastAPI service", L16 runs it as `uvicorn app.main:app --reload`, and L9 states that no external database or service is required because "data is held in memory". One Python process therefore holds the entire system: transport, routing, authentication, business logic, and the data tier.

Layering is minimal and follows the framework's own seams rather than an imposed abstraction stack:

| Layer | Responsibility | Evidence |
|---|---|---|
| Transport | ASGI socket handling in local operation; in-process ASGI dispatch under test | `README.md` L16; `test_api.py` L1, L4 |
| Application edge | Route matching, request-body parsing, JSON serialization, OpenAPI generation at `/docs` | `test_api.py` L15, L19–22; `README.md` L18 |
| Guard | Bearer-token extraction and role check applied to the project routes but not the health probe | `README.md` L6; `test_api.py` L5, L26 |
| Handler | Project creation and listing; declared task, membership and billing behaviour | `test_api.py` L19–22; `README.md` L6–7 |
| State | Three module-level containers shared by handlers and tests alike | `test_api.py` L2, L8–11 |

There is no service layer, no repository abstraction, no ORM, no message broker, no cache and no separate deployable unit anywhere in evidence. The state tier is not remote: the suite imports the same objects the handlers use (`test_api.py` L2) and mutates them directly between requests (L8–11), which is only possible because the tier lives in the process.

#### Architectural Principles

- **Self-containment as a hard constraint.** `README.md` L9 removes the database and every external service, and L28 requires that a scanner configure no environment because "this fixture is self-contained". Any component that needed provisioning would break the fixture's stated contract.
- **State as a shared in-process object, not a resource.** `PROJECTS`, `TASKS` and `USAGE` are module-level singletons imported by name (`test_api.py` L2). Creation writes to them, listing reads from them, and the test hook clears them (`L8–11`) without a serialization boundary.
- **Route-scoped authorization, not process-wide middleware.** `GET /health` answers with no credential (`L15`) while `GET /projects` without an `Authorization` header returns `401` (`L26`), so the guard is attached to specific routes rather than wrapped around the application.
- **Real-stack testing in process.** `client = TestClient(app)` (`L4`) drives the genuine application object imported on the line above, so routing, dependency injection, authentication and serialization all execute without a listening socket.
- **Deliberate coverage gaps.** `README.md` L8 states the suite "covers a few happy paths while leaving important workflows and non-functional behaviours untested". The gaps are the artifact being evaluated, not an accident to be closed.
- **Explicit non-production posture.** `README.md` L31 forbids deployment and real credentials, which is what makes static demo tokens (`test_api.py` L5) and volatile storage acceptable design choices here.

#### System Boundaries and Major Interfaces

The system boundary encloses exactly one process serving one ASGI application. Everything else is a caller.

```mermaid
flowchart TD
    subgraph Outside["Outside the boundary"]
        Browser["Reviewer browser<br/>http://127.0.0.1:8000/docs"]
        HTTPClient["HTTP client<br/>JSON over loopback"]
        PytestRun["pytest -q<br/>README.md L22"]
    end
    subgraph Process["Single Python process - app.main:app"]
        Server["uvicorn ASGI server<br/>README.md L16"]
        App["FastAPI application object app"]
        Health["Health route<br/>GET /health"]
        Guard["Bearer-token and role guard"]
        Projects["Project routes<br/>POST /projects, GET /projects"]
        Docs["OpenAPI documentation<br/>/docs"]
        State[("In-memory containers<br/>PROJECTS, TASKS, USAGE")]
    end
    subgraph Unprovisioned["Nothing provisioned - README.md L9, L28"]
        NoStore["No database or persistence tier"]
        NoService["No identity provider, broker or third party"]
        NoTelemetry["No logs, metrics or traces in evidence"]
    end
    Browser --> Server
    HTTPClient --> Server
    Server --> App
    PytestRun -->|"TestClient - in process, no socket"| App
    App --> Health
    App --> Guard
    Guard --> Projects
    Projects --> State
    App --> Docs
```

The interfaces crossing that boundary are narrow enough to enumerate in full:

| Interface | Form | Evidence |
|---|---|---|
| `GET /health` | HTTP JSON, no credential, body exactly `{"status": "ok"}` | `test_api.py` L14–15 |
| `POST /projects` | HTTP JSON request `{"name": ...}` with `Authorization: Bearer <token>`, `200` response carrying `name` and `id` | `test_api.py` L19–21 |
| `GET /projects` | HTTP JSON array of project objects; `401` without the header | `test_api.py` L22, L26 |
| `Authorization` header | `Bearer <token>`; `owner-token` resolves to an owner role | `test_api.py` L5 |
| Interactive documentation | Generated docs page on the running server | `README.md` L18 |
| Python import surface | `app.main` exporting `app`, `PROJECTS`, `TASKS`, `USAGE` | `test_api.py` L2 |

No outbound interface exists. The absence of a database, broker, identity provider, webhook, telemetry exporter and CI integration is not an omission in this document — a 50-term sweep of both files for cache, queue, worker, transaction, retry, tracing, Docker and deploy terms returns zero hits in every case.

#### Architectural Assumptions and Evidence Gaps

Because the handlers are unreadable, the following assumptions underpin this section. Each is stated with the evidence that constrains it.

| Assumption | Basis | Residual gap |
|---|---|---|
| Routes are defined on the module-level `app` object and resolved by path plus verb | Requests reach `/health`, `/projects` through `TestClient(app)` and are answered with route-specific bodies and status codes | Handler source, router composition and path parameterisation are unreadable |
| The guard reads the `Authorization` header and maps the token to a role | `Bearer owner-token` succeeds where the header is absent yields `401` | Token format, role set and rejection order (missing versus malformed versus wrong-role) are unasserted; only `owner` and the absent-header case appear |
| `PROJECTS` is a mutable container supporting `clear()` and holding objects exposing `id` and `name` | `PROJECTS.clear()` (`L9`), name echo (`L21`) and `id` round trip (`L22`) | Whether it is a dict, list or other mapping is not observable |
| `USAGE` is a mutable mapping with a numeric `used` entry | `USAGE["used"] = 0` (`L11`) | No threshold, increment or enforcement is evidenced |
| In-memory state is process-wide and dies with the process | `README.md` L9, L31; direct mutation from the test module | Concurrency behaviour under simultaneous requests is undocumented |

### 5.1.2 Core Components Table

Component identifiers are used by §5.2 and §5.3.

| Component | Primary Responsibility | Key Dependencies / Integration Points | Critical Considerations |
|---|---|---|---|
| **C-1** FastAPI application object `app` (`app.main:app`) | Single ASGI entry point; hosts all routes, the documentation surface and the guard | FastAPI and uvicorn (`README.md` L3, L16); imported by `TestClient` (`test_api.py` L1–2, L4); imports C-3, C-4, C-5 | Absent from the checkout, so its composition is unreadable; must remain importable as `app.main:app` |
| **C-2** Bearer-token and role guard | Extracts `Authorization: Bearer <token>`, resolves a role, admits or rejects | Reaches C-6 on project routes only; `README.md` L6; `test_api.py` L5, L26 | Only the absent-header case (`401`) and one owner token are evidenced; no `403`, `422` or `429` appears anywhere |
| **C-3** `PROJECTS` store | Retains created project records for subsequent listings | Written by project creation, read by listing; cleared by C-8 | Redisplays at index `0` only because C-8 empties it first; lost on restart |
| **C-4** `TASKS` store | Holds task records for the declared task workflow | `README.md` L7; only touched by `TASKS.clear()` (`L10`) | No route, payload, status code or project link is evidenced |
| **C-5** `USAGE` counter | Tracks the simulated billing limit | `README.md` L7; `USAGE["used"]` assigned `0` (`L11`) | No threshold, metering event or rejection path is evidenced |
| **C-6** Health probe (`GET /health`) | Unauthenticated liveness signal returning a fixed body | Whole-body assertion in `test_api.py` L15 | Credential-exempt, which proves the guard is route-scoped; status code not asserted |
| **C-7** OpenAPI documentation surface (`/docs`) | Generated, browsable description of the HTTP contract | `README.md` L18; provided by C-1 | Its published schema is unreviewable without the missing module |
| **C-8** Test harness (`test_api.py`) | Three pytest tests plus a per-test state reset; the only executable specification | pytest (`README.md` L22); `TestClient` (`L1`, `L4`); imports C-3, C-4, C-5 | Isolation is in-process mutation, not a fixture or transaction; no teardown hook exists |

### 5.1.3 Data Flow Description

Every flow in the system is a synchronous request/response cycle that begins at the application edge and terminates in process memory or in a JSON response. There are no events, no queues, no background jobs, no batch sequences and no scheduled work in evidence.

**Flow A — project creation (C-2 → C-3).** A caller issues `POST /projects` with a JSON body containing `name` and the header `Authorization: Bearer owner-token` (`test_api.py` L19). The request is routed to the create handler, the guard admits the call, the `name` value is read from the body, a record carrying that name plus a generated `id` is inserted into `PROJECTS`, and the response is serialized as JSON with status `200` (`L20–21`). Two transformations happen here: the header string becomes a credential and then a role, and the request body becomes a stored record that is wider than the body because an `id` is added.

**Flow B — project listing (C-3 → response).** `GET /projects` with the same header (`L22`) passes the same guard, reads `PROJECTS`, and serializes the stored records as a JSON array in which the newly created project appears at index `0`. The index-`0` property is not an ordering guarantee from the handler; it follows from C-8 having emptied the store before the test, which is why §4.4.1 treats the reset as part of the read path's preconditions.

**Flow C — anonymous refusal (C-2 → 401).** `GET /projects` with no `Authorization` header returns `401` (`L26`). The state tier is never reached, so the guard precedes store access on project routes. The response body is not asserted.

**Flow D — health probe (C-6).** `GET /health` with no credential returns the literal body `{"status": "ok"}` (`L15`). No state is read, which makes this the only flow that is both credential-free and stateless.

**Flow E — harness reset (out-of-band write).** Before each test function, `setup_function` calls `PROJECTS.clear()`, `TASKS.clear()` and sets `USAGE["used"] = 0` (`L8–11`). This is a data flow that never crosses the HTTP boundary: it mutates the same in-process objects the handlers use, and it is the mechanism that makes flows A and B reproducible.

```mermaid
flowchart LR
    subgraph Caller["Caller - HTTP client or TestClient"]
        Req["Request with Authorization header"]
        Resp["JSON response"]
    end
    subgraph Service["app.main:app"]
        Route["Route match by path and verb"]
        Creds["Credential extraction from header"]
        RoleCheck["Role check"]
        Parse["Body parse of name field"]
        MakeRecord["Record built with name plus id"]
        List["Listing projection to JSON array"]
        Store[("PROJECTS")]
    end
    Req --> Route
    Route -->|"/health"| Fixed["Fixed status body"]
    Fixed --> Resp
    Route -->|"/projects"| Creds
    Creds -->|"header absent"| Reject["401 with unasserted body"]
    Reject --> Resp
    Creds --> RoleCheck
    RoleCheck -->|"POST"| Parse
    Parse --> MakeRecord
    MakeRecord --> Store
    MakeRecord --> Resp
    RoleCheck -->|"GET"| List
    Store --> List
    List --> Resp
    Harness["setup_function before each test"] -.->|"clear and zero"| Store
```

**Integration pattern.** One pattern exists: synchronous request/response over JSON, authenticated by a bearer header. There is no publish/subscribe, no request-reply over a broker, no webhook callback and no polling loop.

**Data transformation points.** Three, all in-process:

| Transformation | Input | Output | Evidence |
|---|---|---|---|
| Credential to role | `Authorization: Bearer owner-token` | An owner role admitted to project routes | `test_api.py` L5, L19–22 |
| Request body to stored record | JSON object with `name` | Project object carrying `name` and a generated `id` | `L19–21` |
| Stored record to response | Objects inside `PROJECTS` | JSON array for listing; JSON object for creation | `L21–22` |

**Data stores and caches.** `PROJECTS`, `TASKS` and `USAGE` are the complete data tier, all held in process memory (`README.md` L9). No cache exists at any layer — no response cache, no object cache, no conditional-request support — which §4.4.3 establishes and §5.3.4 justifies.

### 5.1.4 External Integration Points

The only integration surfaces are the local HTTP listener, the generated documentation page, and the declared dependency-acquisition step. No third-party service, identity provider, telemetry backend, payment processor or CI system is present or referenced.

| Integration Point | Type | Protocol / Format | Data Exchange and SLA |
|---|---|---|---|
| Caller of the HTTP API | Inbound request/response | HTTP/JSON; `Authorization: Bearer <token>` | Project JSON in, project JSON out; `{"status": "ok"}` for health. No latency, throughput or availability target is stated anywhere in the repository |
| uvicorn listener on loopback | Inbound server binding | ASGI served on the documented `http://127.0.0.1:8000` origin | Development-only binding started with `--reload` (`README.md` L16, L18); no TLS, host, worker-count or timeout configuration exists |
| Reviewer browser at `/docs` | Inbound human interface | HTML documentation generated from the OpenAPI schema | Read-only; `README.md` L18 names the URL only |
| Python package index via `pip install -r requirements.txt` | Build/provisioning, declared | Python packages, unpinned | `README.md` L15 names a manifest that is absent from the checkout, so no version, hash or registry constraint can be verified |
| pytest runner | Development-time, in process | Python import of `test_api.py` against the application object | `README.md` L22; no coverage threshold, plugin or CI invocation exists |

Deliberately absent, and recorded as such rather than presumed: identity provider, message broker, external database, object storage, metrics or logging backend, webhook receiver, and payment or billing provider. `README.md` L9 removes external services outright and L28 requires an environment-free run, so any such integration would contradict the fixture's stated operating contract.


## 5.2 Component Details

Component detail is given at contract level. The eight components are individually named by `README.md` and `test_api.py`, so their responsibilities, interfaces and persistence obligations are observable even though their implementations are not: the module `app.main` that holds C-1 through C-5 is absent from every commit, and no file in the repository contains handler code, a route decorator or a data model. Each subsection therefore separates what the artifacts pin from what remains unreadable.

### 5.2.1 C-1 — FastAPI Application Object (`app.main:app`)

**Purpose and responsibilities.** C-1 is the composition root and the only deployable unit. It owns route registration, request parsing, response serialization, the OpenAPI schema behind `/docs`, the attachment of the guard C-2 to project routes, and the module-level definitions of C-3, C-4 and C-5.

**Technologies and frameworks.** FastAPI, evidenced twice: the framework name at `README.md` L3 and the `fastapi.testclient` import at `test_api.py` L1. uvicorn serves it (`README.md` L16). FastAPI's usual validation and serialization layer (pydantic) is a framework default, but no model class, `BaseModel` reference or schema definition appears anywhere in the checkout, so request-model behaviour cannot be confirmed from source.

**Key interfaces.** The module-level attribute `app` imported at `test_api.py` L2 and named as the uvicorn target at `README.md` L16; the three HTTP routes evidenced in §5.1.1; and the documentation surface C-7.

**Data persistence.** None of its own. C-1 holds references to the in-process containers and nothing durable; `README.md` L9 removes any external store.

**Scaling considerations.** None is configured or evidenced. The documented run mode is `uvicorn app.main:app --reload` (`README.md` L16), a single development process with a file watcher. Because all state lives in module-level objects inside that process, running additional workers would give each worker its own independent copy of `PROJECTS`, `TASKS` and `USAGE` — a direct consequence of the in-memory design at `README.md` L9 and of the containers being process globals (`test_api.py` L2). Horizontal scaling is therefore structurally unavailable, not merely unconfigured.

### 5.2.2 C-2 — Bearer-Token and Role Guard

**Purpose and responsibilities.** C-2 turns the `Authorization` header into an admitted role or a rejection. `README.md` L6 calls the scheme "authentication-like bearer tokens and role checks"; `test_api.py` L5 supplies `Bearer owner-token`, and L26 shows the absent-header outcome as `401`.

**Technologies and frameworks.** No authentication library is named anywhere in the repository. The mechanism must be either a FastAPI dependency or route-level logic inside C-1; both are consistent with the evidence, and the absence of any `middleware` or `Depends` token in a term sweep of both files leaves the choice undetermined (recorded as a conflict of inference, not of fact).

**Key interfaces.** Inbound: the `Authorization` request header in the form `Bearer <token>`. Outbound: an admission decision, plus an owner role that project routes accept (`L19–22`).

**Data persistence.** No session, cookie or token store is evidenced. The single credential in use is a literal string held in the test module (`L5`), which implies a static token-to-role mapping in the application rather than issued, expiring credentials — consistent with `README.md` L31 calling them "demo tokens".

**Scaling considerations.** The guard holds no state, so it imposes no scaling constraint. Its verification cost is unmeasurable from the checkout, and no rate limiting, lockout or audit path exists: a term sweep finds zero occurrences of `429`, `403` and rate-limit vocabulary in either file.

### 5.2.3 C-3, C-4, C-5 — In-Memory State Containers

The data tier is three module-level objects imported by name from `app.main` (`test_api.py` L2). They are architecturally one component with three instances, because they share a lifetime, an access style and a durability guarantee.

| Container | Responsibility | Observed contract | Scaling and durability |
|---|---|---|---|
| **C-3** `PROJECTS` | Retains project records written by `POST /projects` and read by `GET /projects` | Must support `clear()` (`L9`); read whole-list into a JSON array whose element carries `id` and `name` (`L21–22`) | Records live only for the life of the process; `README.md` L9 makes this explicit. `TASKS` and `PROJECTS` are cleared together before every test, which is what makes the index-`0` listing assertion reproducible |
| **C-4** `TASKS` | Holds task records for the declared task workflow | Must support `clear()` (`L10`); nothing else is asserted | No route reads or writes it, so its shape, keying and relationship to a project are unknown (§2.3.1 records the same gap) |
| **C-5** `USAGE` | Tracks the simulated billing limit | Must be a mutable mapping whose `"used"` entry accepts an integer (`L11`) | No threshold, metering event, enforcement response or reset semantics beyond the test hook is evidenced (`README.md` L7 declares the limit only) |

**Technologies and frameworks.** None beyond the Python object model. No database driver, ORM, serializer, migration tool or cache library appears in either file, and `README.md` L9 states positively that no external database or service is required.

**Key interfaces.** Direct Python access: item assignment on C-5 (`L11`) and `clear()` on C-3 and C-4 (`L9–10`). There is no data-access layer between handlers and containers, which is why an external actor — the test module — can reset application state without calling the API.

**Data persistence.** None. Nothing is flushed, serialized or recovered; process exit or a `--reload` restart discards everything (`README.md` L9, L16). §4.4.2 documents the persistence points in full.

**Scaling considerations.** In-memory containers are the binding constraint on the whole architecture: they make the process stateful, prevent replication, and give list ordering the semantics of insertion order within one process only. Concurrency control is absent — no lock, transaction or rollback appears in either file — so simultaneous writers have undefined behaviour (§4.4.4).

### 5.2.4 C-6 — Health Probe and C-7 — Documentation Surface

**C-6, `GET /health`.** Purpose: an unauthenticated liveness signal. Its full contract is one assertion: the decoded body equals `{"status": "ok"}` (`test_api.py` L15`). No status code, header or latency bound is asserted. Architecturally its importance exceeds its size: because it answers while `GET /projects` returns `401` (`L26`), it proves the guard is attached per route rather than globally. It reads no state, so it stays truthful after any store mutation.

**C-7, `/docs`.** Purpose: generated, browsable documentation of the HTTP contract, reached at `http://127.0.0.1:8000/docs` (`README.md` L18). It is produced by C-1 from the route definitions, so it is not a separate component in the runtime sense; it is listed separately because the README treats it as a first-class reviewer surface. **Persistence:** none. **Scaling:** inherits C-1 exactly. **Evidence gap:** the published schema cannot be reviewed without the missing module, so the documented contract may exceed the three evidenced routes.

### 5.2.5 C-8 — Test Harness (`test_api.py`)

**Purpose and responsibilities.** C-8 is both the verification mechanism and the executable specification: it is the only artifact that constrains C-1 through C-5. It creates one module-level `TestClient(app)` (`L4`), one reusable owner header mapping (`L5`), a per-function reset (`L8–11`) and three tests (`L14`, `L18`, `L25`).

**Technologies and frameworks.** pytest, run as `pytest -q` (`README.md` L22), using xunit-style bare function discovery and the built-in `setup_function` hook rather than fixtures or a `conftest.py`, which does not exist in the repository. `fastapi.testclient.TestClient` (`L1`) executes the real ASGI application in process with no listening socket, so routing, dependency resolution, authentication and serialization all run under test.

**Key interfaces.** Inbound: pytest collection and the `setup_function` lifecycle. Outbound: HTTP verbs through `TestClient`; direct Python imports of `app`, `PROJECTS`, `TASKS` and `USAGE` (`L2`); in-place mutation of those containers (`L8–11`).

**Data persistence.** None of its own; it mutates the application's containers in place. Isolation is achieved by clearing shared objects, not by transaction rollback or per-test application instances — one `app` object serves the entire session (`L4`).

**Scaling considerations.** The suite is three tests against one shared client; there is no parallelism, no parametrisation and no teardown hook. Because state is module-global, tests cannot run concurrently in one process without corrupting each other's preconditions — a property of the shared containers, not of pytest.

### 5.2.6 Component Interaction Diagram

The diagram shows the runtime wiring the artifacts constrain: C-6 answering before the guard, C-2 gating both project routes, C-3 as the only store on an evidenced path, C-4 and C-5 reachable only from the harness, and C-8 reaching the application and its containers through two different doors.

```mermaid
flowchart TD
    subgraph Evidence["Asserted by test_api.py"]
        C8["C-8 Test harness<br/>TestClient, OWNER header, setup_function"]
        C6["C-6 GET /health"]
        C2["C-2 Bearer-token and role guard"]
        C1["C-1 FastAPI app object"]
        C3[("C-3 PROJECTS")]
        C4[("C-4 TASKS")]
        C5[("C-5 USAGE")]
        C7["C-7 /docs OpenAPI surface"]
    end
    subgraph Declared["Declared by README.md only"]
        TaskWF["Task workflow"]
        Member["Team membership"]
        Billing["Simulated billing limit"]
    end
    C8 -->|"requests, in process"| C1
    C8 -->|"clear on PROJECTS"| C3
    C8 -->|"clear on TASKS"| C4
    C8 -->|"used set to 0"| C5
    C1 --> C6
    C1 --> C2
    C2 -->|"POST /projects inserts"| C3
    C2 -->|"GET /projects reads"| C3
    C2 -->|"401 when header absent"| C8
    C1 --> C7
    TaskWF -.->|"no route evidenced"| C4
    Billing -.->|"counter never asserted"| C5
    Member -.->|"no interface evidenced"| C2
```

### 5.2.7 Request Admission State Transition Diagram

The state machine below covers the lifecycle every request traverses, which is the transition structure the tests actually pin. Record lifecycle — creation, reset, and the absence of any update or delete transition — is documented in §4.4.1 and is not repeated here.

```mermaid
stateDiagram-v2
    [*] --> Received: request arrives via TestClient or uvicorn
    Received --> HealthAnswered: path is GET /health
    Received --> AwaitingCredential: path is a project route
    AwaitingCredential --> Admitted: Authorization carries a recognised token
    AwaitingCredential --> Refused: Authorization header absent
    Admitted --> Mutated: verb is POST
    Admitted --> Projected: verb is GET
    Mutated --> Responded200: record inserted, body echoes name and id
    Projected --> Responded200: JSON array returned with record at index 0
    HealthAnswered --> [*]
    Refused --> [*]: 401 with unasserted body
    Responded200 --> [*]
    note right of AwaitingCredential
        No transition for malformed, expired
        or wrong-role tokens is evidenced
    end note
```

### 5.2.8 Sequence Diagrams for Key Flows

**Owner create-then-list, the single happy path (`test_api.py` L18–22).**

```mermaid
sequenceDiagram
    autonumber
    participant T as pytest test function
    participant C as TestClient
    participant A as C-1 app
    participant G as C-2 guard
    participant P as C-3 PROJECTS
    Note over T,P: setup_function already cleared PROJECTS and TASKS and zeroed USAGE
    T->>C: POST /projects with name Release QA and Bearer owner-token
    C->>A: ASGI request executed in process
    A->>G: extract credential from Authorization header
    G-->>A: owner role admitted
    A->>P: insert record with name and generated id
    A-->>C: 200 JSON echoing name and id
    C-->>T: assert status 200 and name equality
    T->>C: GET /projects with Bearer owner-token
    C->>A: ASGI request executed in process
    A->>G: extract credential
    G-->>A: owner role admitted
    A->>P: read all records
    A-->>C: JSON array
    C-->>T: assert element 0 id equals created id
```

**Anonymous rejection, the guard's negative path (`L25–26`).**

```mermaid
sequenceDiagram
    autonumber
    participant T as pytest test function
    participant C as TestClient
    participant A as C-1 app
    participant G as C-2 guard
    T->>C: GET /projects with no headers
    C->>A: ASGI request executed in process
    A->>G: no Authorization header present
    G-->>A: reject
    A-->>C: 401 with unasserted body
    C-->>T: assert status code 401
```

**Harness reset, the out-of-band write before every test (`L8–11`).** This flow never crosses the HTTP boundary; it is the reason flows above start from a known state.

```mermaid
sequenceDiagram
    autonumber
    participant P as pytest
    participant H as setup_function
    participant S as C-3 C-4 C-5
    P->>H: invoke before each test function
    H->>S: PROJECTS.clear()
    H->>S: TASKS.clear()
    H->>S: set USAGE used to 0
    S-->>H: empty stores, zero counter
    Note over P,S: no teardown hook exists, so residue from a finished test is only cleared by the next test's setup
```


## 5.3 Technical Decisions

The repository records no decision note, comparison or trade-off analysis for any architectural choice; there is no `docs` folder, no ADR directory and no comment in either file that explains a design intent. What follows is therefore a reconstruction: each decision is inferred from the artifact that fixes it, and the alternatives are the ones the evidence actively excludes rather than a survey of the field. Where an alternative would have satisfied the same requirement equally well, that is stated.

### 5.3.1 Architecture Style: Decision and Tradeoffs

**Decision.** One FastAPI application in one process, with all state in module-level containers and no external dependency.

**Driving requirement.** `README.md` L28 requires that the fixture run with no environment configured ("Do not configure an environment; this fixture is self-contained") and L9 removes the database and every external service. Those two statements eliminate the deployment-time concerns that normally justify service decomposition: there is no data volume to partition, no independently scalable workload, no team boundary to respect, and nothing to provision.

**Tradeoffs accepted.** Every tradeoff that a monolith usually suffers is present here and accepted deliberately:

| Tradeoff | Consequence in this system | Evidence |
|---|---|---|
| No independent scaling | Each additional uvicorn worker would hold its own copy of `PROJECTS`, `TASKS` and `USAGE`; listing consistency therefore depends on exactly one process | `test_api.py` L2; `README.md` L9 |
| No durability | A restart or `--reload` cycle discards all records without warning | `README.md` L9, L16; §4.4.2 |
| No fault isolation | Any exception in a handler is an exception in the process that also serves the health probe | Single-process design; §5.4.3 |
| No independent deployability | C-1 through C-5 ship and version together; there is no interface contract between them beyond Python names | `test_api.py` L2 |
| Blast radius of the test reset | The harness mutates live application state rather than a sandbox, which only works because nothing else shares the process | `test_api.py` L8–11 |

**What the style buys.** The single artifact is importable as `app.main:app`, so uvicorn serves it and `TestClient` exercises it with the same import (`README.md` L16; `test_api.py` L1–2, L4). That is what lets the fixture be scanned, started and tested with no provisioning, which is its entire stated purpose (`README.md` L3, L31).

### 5.3.2 Communication Pattern Choices

**Decision.** Synchronous HTTP request/response with JSON bodies, and in-process ASGI dispatch for tests.

| Choice | Alternative available to the same effect | Why the evidence points here |
|---|---|---|
| Synchronous request/response | Asynchronous messaging or callbacks | No broker, queue, worker, cron or webhook term appears anywhere in either file; every asserted interaction is a single request whose result is asserted in the next statement (`test_api.py` L19–22) |
| JSON bodies on every route | Form encoding, HTML, protobuf | `client.post(..., json={"name": "Release QA"})` and `.json()` decoding (`L19`, `L21–22`); the health probe returns a JSON object too (`L15`) |
| Bearer header for identity | Cookies, query parameters, mTLS | The only credential carrier in evidence is the `Authorization` header mapping (`L5`); no cookie jar, session or certificate appears |
| In-process ASGI transport for tests | Real socket against a spawned server | `TestClient(app)` created once at module scope (`L4`), with no server start, port, or fixture that would indicate a spawned process |
| No content negotiation or versioning | Media-type negotiation, `/v1` prefixes | Term sweep returns zero hits for `version`, `Accept`, `ETag` and `Content-Type` handling; paths are bare (`/health`, `/projects`) |

The consequence of a single synchronous pattern is that the response is the only channel: there is no event to observe later, no delivery guarantee to reason about, and no ordering concern beyond one process's insertion order.

### 5.3.3 Data Storage Solution Rationale

**Decision.** Three module-level Python containers — `PROJECTS`, `TASKS`, `USAGE` — imported by name from `app.main` (`test_api.py` L2), with no database, file, serializer or migration path.

**Rationale.** Because `README.md` L9 states that no external database or service is required, any store requiring installation, a connection string, a schema or a seed step is excluded by construction. Process memory satisfies the remaining requirements at zero operating cost: it holds project records across requests within a run (`L19–22`), it can be inspected and cleared from outside the application (`L8–11`), and it makes a scanner-visible data tier without a provisioning step.

**Why not a file or embedded database.** A file-backed store would introduce state that outlives the process and therefore breaks the reset semantics the suite relies on; an embedded database would add a dependency that `README.md` L15's manifest cannot even declare, since the manifest is absent. Neither can be shown to be ruled out by a written decision — the reasoning is inferred from the two functional properties above.

**Consequences carried forward.** The store's identity and lifetime are the process's identity and lifetime, so `USAGE`, `TASKS` and `PROJECTS` cannot be read coherently from a second process. §4.4 documents the resulting transition, persistence and transaction behaviour; this section records only why the tier was chosen in this shape.

### 5.3.4 Caching Strategy Justification

**Decision.** No cache at any layer.

**Rationale.** A cache earns its place by avoiding a cost — network latency, a slow query, recomputation. Here the data tier is a Python object in the same interpreter as the handler, so the read a cache would short-circuit is already a dictionary or list access, and a second tier could only introduce staleness. No response cache, conditional-request support, `ETag`, `Cache-Control` or `Expires` header appears in either file, and the only two response properties pinned are the health body and the `401` status (`test_api.py` L15, L26).

**Design constraint this creates.** Because the harness mutates the containers out of band (`L8–11`), any future cache the application maintained itself would be invalidated by an actor it never sees. Caching here is therefore not merely unnecessary but structurally awkward, which §4.4.3 records in full.

### 5.3.5 Security Mechanism Selection

**Decision.** A static demo bearer token resolved to a role, checked on project routes only, with `401` for a missing header.

**Rationale.** The fixture needs an authorization path a scanner can follow without an identity provider, because provisioning one would violate `README.md` L28. A literal token in a request header meets that need, is exercised by one positive and one negative assertion (`test_api.py` L19–22, L26), and is explicitly labelled "authentication-like" (`README.md` L6) so that no reader mistakes it for a production scheme.

**What the choice fixes and what it leaves open.**

| Aspect | Selected and evidenced | Not evidenced |
|---|---|---|
| Credential carrier | `Authorization: Bearer <token>` (`L5`) | Whether the scheme prefix is validated or stripped |
| Role model | One role, `owner`, admitted to project routes (`L19–22`) | Every other role, and any route that would require one |
| Rejection semantics | Missing header yields `401` (`L26`) | `403` for an authenticated but unauthorised caller; malformed-token behaviour; token expiry or rotation |
| Transport protection | None; bound to loopback over plain HTTP (`README.md` L18) | TLS, host restriction, CORS policy |
| Secret management | A literal demo string in the test module (`L5`) with an explicit no-real-credentials rule (`README.md` L31) | Any secret store, key derivation or token signing |
| Abuse controls | None | Rate limiting, lockout, audit trail — zero hits for `429` and rate-limit vocabulary |

The security posture is only coherent because `README.md` L31 forbids deployment; the same design in a deployed service would be a defect rather than a decision.

### 5.3.6 Architecture Decision Records

Status for every entry is *reconstructed* — inferred from artifacts, with no written decision in the repository.

| ID | Decision | Alternatives considered | Consequences and status |
|---|---|---|---|
| **ADR-1** | Single-process FastAPI monolith as the only deployable unit | Multiple services; a separate data tier; a serverless handler | Minimal surface, one import target for both uvicorn and `TestClient`; no independent scaling or fault isolation. Reconstructed from `README.md` L3, L16, L28 |
| **ADR-2** | State held in module-level containers instead of a database | External database; file store; embedded database | Zero provisioning, fully resettable from the test module; no durability, no multi-process coherence. Reconstructed from `README.md` L9 and `test_api.py` L2, L8–11 |
| **ADR-3** | Bearer-token role check attached to specific routes | Process-wide authentication middleware; session cookies; external identity provider | Health probe stays open while project routes are guarded; guard source is unreadable, so dependency versus middleware is undetermined. Reconstructed from `test_api.py` L15, L26 |
| **ADR-4** | In-process ASGI testing through a single shared `TestClient` | HTTP tests against a spawned server; unit tests with stubbed handlers | Real routing, auth and serialization under test with no port or fixture; shared module-level state forces a manual reset hook rather than isolation. Reconstructed from `test_api.py` L4, L8–11 |
| **ADR-5** | No caching tier | Response cache; object cache; conditional requests | Removes a staleness surface that out-of-band resets would corrupt; no measurable cost, since reads are in-process. Reconstructed from the absence of any cache term and response header |
| **ADR-6** | No observability stack | Structured logging; metrics endpoint; distributed tracing | Nothing to configure or provision, matching L28; failures are visible only as test assertion failures. Reconstructed from zero log, metric and trace hits |
| **ADR-7** | Dependencies left unpinned, with the manifest absent | A pinned `requirements.txt` or lock file | Install and test cannot run from this checkout: `import app` fails, and pytest collection stops at `ModuleNotFoundError: No module named 'fastapi'`. This is a gap in the repository rather than a deliberate tradeoff — `README.md` L15 names a manifest that no commit contains |

### 5.3.7 Decision Tree: Routing and Admission

Every runtime decision the artifacts constrain, with the branch that no test reaches marked as undetermined rather than guessed.

```mermaid
flowchart TD
    Start["Request received by C-1 through TestClient or uvicorn"] --> PathQ{"Is the path GET /health?"}
    PathQ -->|"yes"| HealthOut["Answer with fixed body status ok<br/>test_api.py L15"]
    PathQ -->|"no"| ProjectRoute{"Is the path a project route?"}
    ProjectRoute -->|"undetermined: task, membership and billing routes are declared only"| UnknownRoute["Behaviour unknown - no route, verb or status evidenced"]
    ProjectRoute -->|"yes: GET /projects or POST /projects"| HeaderQ{"Is an Authorization header present?"}
    HeaderQ -->|"no"| Reject["Return 401<br/>test_api.py L26"]
    HeaderQ -->|"yes"| TokenQ{"Does the bearer token resolve to a role?"}
    TokenQ -->|"undetermined: only owner-token is exercised"| TokenUnknown["Behaviour unknown - no 403, 422 or 429 appears in the repository"]
    TokenQ -->|"yes: owner-token maps to owner"| RoleQ{"Is the role admitted to this routesworth?"}
    RoleQ -->|"yes"| VerbQ{"Which verb?"}
    VerbQ -->|"POST"| Insert["Insert record with name and generated id into PROJECTS, return 200"]
    VerbQ -->|"GET"| Project["Read PROJECTS, return JSON array"]
    Insert --> Done["Response serialized as JSON"]
    Project --> Done
    HealthOut --> Done
    Reject --> Done
```


## 5.4 Cross-Cutting Concerns

The cross-cutting concerns below are documented the same way as the components: what the artifacts pin, and then the absence. Six areas are required by this section; five of them have no implementation in evidence at all, and the sixth — authentication and authorization — is the system's most-developed mechanism. A 50-term sweep of both tracked files returns zero hits for logging, metrics, tracing, retries, timeouts, rate limiting, backups, recovery, SLAs and observability vocabulary, so the absences recorded here are verified absences rather than unexamined areas.

### 5.4.1 Monitoring and Observability

**What exists.** One signal: `GET /health` returns the literal body `{"status": "ok"}` (`test_api.py` L14–15). It is unauthenticated, reads no state, and reports nothing beyond the fact that the process answered. Nothing asserts its status code, latency or behaviour under load.

**What is absent.** No metrics endpoint, no counters, no dashboards, no alerting, no readiness or liveness distinction, and no instrumentation library. No exception-tracking integration appears, and no health check of downstream dependency exists — there is no downstream dependency to check.

| Concern | Status | Evidence |
|---|---|---|
| Liveness signal | Present, static | `test_api.py` L15 asserts the whole body |
| Readiness signal | Absent | No second probe route, no status aggregation |
| Metrics or counters | Absent | Zero hits for metric, prometheus, statsd, counter |
| Alerting or thresholds | Absent | No configuration of any kind exists in the repository |
| Dependency health | Not applicable | `README.md` L9 removes every external dependency |

The practical consequence is that an operator of this service can distinguish "process answering" from "process not answering" and nothing else. A store that failed to record a project, or a guard that admitted the wrong caller, would be invisible outside the test suite.

### 5.4.2 Logging and Tracing Strategy

**Logging.** No logging call, logger name, level, formatter or handler appears in either file, and the word `log` occurs zero times. Under `uvicorn app.main:app --reload` (`README.md` L16) the server's own startup and access output would appear on the console, but that is uvicorn's default behaviour rather than a configured strategy: no log level, log destination, rotation or correlation identifier is set anywhere. Under test there is no server, so `TestClient(app)` (`test_api.py` L4) produces no access log at all — the only record of a test's request is its assertion.

**Tracing.** Absent entirely. No span, trace identifier, request identifier, propagation header or distributed tracing exporter is referenced. With a single process and no outbound calls there is nothing to correlate across, so the absence is architecturally consistent rather than an oversight.

**Auditability.** The bearer token admits requests (`L5`, `L19–22`) but leaves no record: no log line, no usage increment asserted, no audit field on the stored project. `USAGE` (`L11`) is the closest thing to a metering artifact, and it is only ever reset.

### 5.4.3 Error Handling Patterns

**Evidenced behaviour is limited to one path.** A request to a project route without an `Authorization` header returns `401` (`test_api.py` L26). The body of that response is not asserted, so even the error payload shape is unknown.

**Everything else is framework default and unasserted.** No `HTTPException` reference, no exception handler, no error-code table, no error envelope and no custom status code exists in either file; a term sweep finds zero occurrences of `403`, `404`, `422`, `429`, `500` and `501`. The behaviour for a malformed body, an unknown route, a wrong-role token, a duplicate project name or an exhausted billing limit is therefore undetermined by the repository.

| Failure class | Evidenced handling | Gap |
|---|---|---|
| Missing credential | `401` from the guard before store access (`L26`) | Body, headers and exact wording unasserted |
| Malformed or unrecognised credential | None | Only `owner-token` is exercised; no rejection of a bad token is tested |
| Authenticated but unauthorised caller | None | Membership and non-owner roles are declared (`README.md` L7) with no enforcement evidenced |
| Invalid request body | None | No validation test; no validation model is readable |
| Billing limit exceeded | None | No threshold exists in evidence, so no error path can be inferred |
| Unhandled handler exception | Framework default only | No exception handler, no error contract, no `500` assertion |

**Retries, fallbacks and notifications.** All absent, and structurally so: a synchronous handler with no outbound call has nothing to retry against, no partial failure to fall back from, and no external party to notify. The suite itself defines no teardown hook, so residue from a failed test is cleared only by the next test's `setup_function` run (`L8–11`).

### 5.4.4 Authentication and Authorization Framework

**Framework.** None external. `README.md` L6 calls the scheme "authentication-like bearer tokens and role checks"; there is no OAuth, OIDC, JWT, session, API-key library or identity provider anywhere in the checkout, and no authentication toolkit appears in a term sweep of both files. §5.3.5 justifies the choice; this subsection records the enforcement points.

| Route | Credential required | Role required | Evidence |
|---|---|---|---|
| `GET /health` | No | None | `test_api.py` L15 — no headers passed, body asserted |
| `POST /projects` | Yes, `Bearer owner-token` | `owner` | `test_api.py` L19–21 — header passed, `200` and body asserted |
| `GET /projects` | Yes, `Bearer owner-token` | `owner` | `test_api.py` L22 with header; `401` without at L26 |
| Task, membership and billing routes | Unknown | Unknown | Declared only (`README.md` L6–7); no path, verb or status code exists in the repository |

**Enforcement properties.** The guard runs before store access on project routes, which is what makes the anonymous outcome `401` rather than an empty list. It is route-scoped rather than global, because the health probe answers without a credential. It carries no session, so it is stateless per request and needs no store of its own.

**Gaps.** One role and one credential are evidenced; whether the role check runs before or after body parsing is unreadable; token rejection semantics beyond "absent" are unasserted; and nothing enforces the team-membership concept the README declares, so authorization is effectively a single binary gate for the only sanctioned caller.

### 5.4.5 Performance Requirements and SLAs

**No target exists.** The repository states no latency, throughput, availability, error-budget or resource target; a sweep for `sla`, `latency`, `throughput`, `p95`, `uptime` and `rate-limit` returns zero hits. Neither file contains a timing assertion, a load generator, a benchmark or a capacity note.

| Aspect | Status | Evidence |
|---|---|---|
| Stated SLO or SLA | None | Zero hits across both files |
| Performance test | None | Three functional tests only; no timing, no concurrency |
| Concurrency model | Undefined | Single process; no lock, worker count or async worker configuration appears |
| Per-request external I/O | None | State is in memory (`README.md` L9); no outbound call exists |
| Documented run mode | Single process, development reload | `uvicorn app.main:app --reload` (`README.md` L16) |

**Structural performance characteristics.** Because the whole request path is route matching, one header check, one container operation and JSON serialization, the dominant cost is framework overhead and no request touches a network or disk. That is an inference from the design, not a measurement: nothing in the repository quantifies it. The documented `--reload` mode additionally attaches a file watcher, which is appropriate for development and would be removed in any other context. With the in-memory tier, throughput cannot be raised by adding workers without splitting the data tier (§5.2.1).

### 5.4.6 Disaster Recovery Procedures

**There is no recovery procedure, because there is nothing to recover.** Recovery point objective and recovery time objective both collapse to the process: all state is discarded when the process exits and no copy exists elsewhere.

| Failure mode | Impact | Recovery | Evidence |
|---|---|---|---|
| Process exit or crash | Every project, task and usage value is lost; no replica exists | Start the process again per `README.md` L13–16; state returns empty | `README.md` L9; `test_api.py` L2 |
| `--reload` file change | Same total loss as a restart, silently | Automatic restart; state empty | `README.md` L16 |
| Corrupted or inconsistent state | Not detectable — no integrity check or audit read exists | Only `setup_function`-style clearing, which exists solely inside the test module | `test_api.py` L9–11 |
| Backup or snapshot | Not available | None | No backup, restore, dump or migration term appears in either file |

**Recovery in the fixture's own terms.** The test harness embodies the only state-reset procedure that exists: clear `PROJECTS`, clear `TASKS`, set `USAGE["used"] = 0` (`L8–11`). It is not a disaster-recovery mechanism, but it is the sole evidenced way to return the system to a known state, and it works only from inside the process.

**Documented posture.** `README.md` L31 states the fixture is not a production application and must not be deployed, which is the operative control: the absence of durability, backup and failover is acceptable only because the service is not expected to hold data of value.

### 5.4.7 Error Handling Flow

The diagram separates the one asserted error path from the framework-default and undetermined ones.

```mermaid
flowchart TD
    Req["Request reaches C-1"] --> HealthQ{"Path is GET /health?"}
    HealthQ -->|"yes"| Ok200["200 with body status ok<br/>asserted test_api.py L15"]
    HealthQ -->|"no"| HeaderQ{"Authorization header present?"}
    HeaderQ -->|"no"| R401["401 response<br/>asserted test_api.py L26"]
    HeaderQ -->|"yes"| TokenQ{"Token recognised?"}
    TokenQ -->|"undetermined"| NoEvidence["No 403 or 429 evidence anywhere in the repository"]
    TokenQ -->|"owner-token"| Handler["Handler executes against in-memory state"]
    Handler --> Ok201["200 with JSON body<br/>asserted test_api.py L20 to L22"]
    Handler --> Raise["Unhandled exception in handler"]
    Raise --> DefaultErr["Framework default error handling<br/>no handler, handler config or 500 assertion exists"]
    Ok200 --> Client["Caller receives response"]
    R401 --> Client
    NoEvidence --> Client
    Ok201 --> Client
    DefaultErr --> Client
    Logs["No log, metric or trace emitted on any path"] -.-> Client
```


## 5.5 References

Every claim in this section rests on one of the following repository artifacts. No web source was needed: no external fact is asserted, and the two dependency-behaviour statements that would have required one — the FastAPI/Starlette test-client transport and the pydantic validation layer — are marked undetermined here and are covered where they belong in §3.2.3.

- `README.md` — declared the architecture's intent: FastAPI service as a proactive-insights test fixture (L3), authentication-like bearer tokens with role checks (L6), project and task workflows, team membership and a simulated billing limit (L7), deliberately shallow test coverage (L8), no external database or service with data held in memory (L9), the run procedure and `app.main:app` uvicorn target (L13–16), the `/docs` URL (L18), `pytest -q` (L22), the environment-free scan setup (L26–28), and the non-production, do-not-deploy, no-real-credentials posture (L31).
- `test_api.py` — the executable contract: `TestClient` and the `app.main` import surface of `app`, `PROJECTS`, `TASKS`, `USAGE` (L1–2), the module-level client (L4), the owner bearer header (L5), the per-test reset of both stores and the usage counter (L8–11), the exact health body (L14–15), the owner create-then-list round trip with `200` and the index-`0` id match (L18–22), and the `401` for a missing token (L25–26).
- `` (repository root) — established that the checkout holds exactly two files, `README.md` and `test_api.py`, with no sub-folders, no `app` package, no `requirements.txt` and no `.blitzyignore`; `git ls-tree -r HEAD`, `git log --all`, `git fsck --lost-found` and `git rev-list --objects --all` confirmed no implementation file exists in any commit, branch or dangling object, which is why every component in §5.2 is documented at contract level.


# 6. SYSTEM COMPONENTS DESIGN

## 6.1 Core Services Architecture

### 6.1.1 Architectural Determination

**Core Services Architecture is not applicable for this system.** The repository describes one FastAPI application object started as a single uvicorn process (`README.md` L16: `uvicorn app.main:app --reload`), with no microservices, no distributed deployment, and no distinct deployable service components. There is no service fleet to bound, register, balance, or break-circuit.

#### Why the distributed concern does not arise

Four properties, each evidenced in the checkout, remove the subject matter:

| Property | Observation | Evidence |
|---|---|---|
| One deployable unit | A single ASGI application object `app` in module `app.main` is the only process named anywhere | `README.md` L16; `test_api.py` L2, L4 |
| No outbound integration | "No external database or service is required; data is held in memory" | `README.md` L9 |
| One network origin | The only address in the repository is the loopback documentation URL | `README.md` L18 |
| Data tier inside the process | `PROJECTS`, `TASKS` and `USAGE` are module-level objects imported by name | `test_api.py` L2, L8–11 |

No other deployable artifact exists in any commit: the tree holds two files, and a search of the working tree and full history for `Dockerfile`, compose, Kubernetes, Helm, CI pipeline, `pyproject.toml`, `setup.py` and `requirements.txt` returns nothing (§3.6.2–§3.6.4). The repository also forbids deployment outright — "Do not deploy it or use real credentials" (`README.md` L31) — so a service topology is not merely unconfigured, it is out of contract.

#### Determination by architectural concern

| Concern | Determination | Basis |
|---|---|---|
| Service count and boundaries | One process; boundaries are module and route seams, not network seams | §6.1.2 |
| Inter-service communication | None; inbound HTTP/JSON only, plus in-process calls | §6.1.2.2 |
| Service discovery | None; a single listener on `127.0.0.1:8000` | §6.1.2.3 |
| Load balancing, circuit breaking, retry, fallback | None implemented; absence documented rather than assumed | §6.1.2.4 |
| Horizontal scaling and auto-scaling | Structurally unavailable because state is process-local | §6.1.3.1–§6.1.3.2 |
| Fault tolerance, DR, redundancy, failover, degradation | Only a fail-fast credential refusal and a state-free health probe | §6.1.4 |

#### What this section documents instead

The remaining sub-sections answer the same questions at the only granularity the system has — inside one process. Section §6.1.2 maps the in-process components to service-style responsibilities and enumerates the communication paths that replace inter-service calls. Section §6.1.3 states the scaling constraint that follows from process-local state and derives the capacity guidance the artifacts support. Section §6.1.4 records the implemented resilience mechanisms and separates them from the patterns the system lacks.

Statements carry one of three strengths throughout, consistent with §5.1: **asserted** when a test in `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **inferred** when it follows from the two artifacts but is not directly shown.

| Figure | Subject | Location |
|---|---|---|
| 6.1.1 | Service interaction diagram | §6.1.2.2 |
| 6.1.2 | Scalability architecture | §6.1.3.1 |
| 6.1.3 | Resilience pattern implementations | §6.1.4.1 |


### 6.1.2 Service Components

#### 6.1.2.1 Service Boundaries and Responsibilities

The boundary that separates the system from its callers is the process boundary of `uvicorn` hosting `app.main:app`. Inside it, the components identified in §5.1.2 carry responsibilities that a distributed system would otherwise assign to separate services: an edge/transport tier (C-1), an authorization gate (C-2), a health probe (C-6), a documentation surface (C-7), a data tier (C-3, C-4, C-5), and a test harness (C-8) that is not part of the runtime at all.

| Component | Service-style responsibility | Boundary expression | Evidence |
|---|---|---|---|
| **C-1** `app.main:app` | API edge, routing, validation, serialization, OpenAPI generation | Process boundary; the only deployable unit | `README.md` L16; `test_api.py` L2, L4 |
| **C-2** Bearer-token and role guard | Admission control for project routes | Route-scoped seam, not global middleware | `test_api.py` L5, L26 |
| **C-6** `GET /health` | Liveness signal, credential-exempt | Route-scoped seam, opposite policy to C-2 | `test_api.py` L14–15 |
| **C-7** `/docs` | Contract publication and discovery for humans | Surface generated by C-1 | `README.md` L18 |
| **C-3, C-4, C-5** `PROJECTS`, `TASKS`, `USAGE` | Record retention, task retention, billing metering | Python object boundary; no access layer | `test_api.py` L2, L8–11 |
| **C-8** `test_api.py` | Verification and executable specification | Crosses the boundary by import, not by protocol | `test_api.py` L1–2, L4 |

Three boundary properties follow directly from the evidence and govern everything in this section.

**One trust boundary, with route-level exceptions.** `GET /health` answers with no credential (`test_api.py` L15) while `GET /projects` without an `Authorization` header returns `401` (L26). Authorization is therefore attached per route rather than enforced once at the edge, so the set of public surfaces is a property of route registration and is only partially evidenced: three routes are proven, and the exact public/private split of the declared task, membership and billing capabilities (`README.md` L7) cannot be read because `app.main` is absent.

**No boundary between the handler and the data tier.** The containers imported at `test_api.py` L2 are the same objects the handlers mutate, and `setup_function` (L8–11) alters application state from outside the application without any protocol. A service architecture normally isolates its data tier behind a network or interface contract; here the tier is the same interpreter heap, which is why the harness can reset it and why replication is impossible (§6.1.3.1).

**The harness is not a service.** C-8 runs in the same process as C-1 through C-5 (`TestClient(app)` at L4), so it exercises the real routing, dependency, authentication and serialization stack while bypassing the socket. Its `setup_function` reset is a test-isolation mechanism, not a maintenance endpoint, and it is unavailable to any network caller.

Declared but unrouted: `README.md` L7 names a task workflow, team membership and a simulated billing limit. Only the containers `TASKS` and `USAGE` are evidenced (`test_api.py` L2, L10–11); no route, payload, status code or role requirement for any of the three is observable in this checkout, so they are recorded as capability without a service boundary.

#### 6.1.2.2 Inter-Service Communication Patterns

There are no inter-service calls, because there is only one service. The complete set of communication paths is inbound HTTP/JSON from a caller and in-process function calls from a route handler to the guard and the stores. No broker, queue, webhook, RPC, event bus, background task or scheduled job appears in either artifact, and an operations-term sweep of both files for queue, worker, broker, publish and subscribe returns no match.

| Path | Style | Payload and outcome | Evidence |
|---|---|---|---|
| Caller → C-1 over loopback | Synchronous HTTP request/response, JSON | `POST /projects` returns `200` with `name` and a generated `id`; `GET /projects` returns a JSON array; `GET /health` returns `{"status": "ok"}` | `test_api.py` L15, L19–22 |
| C-8 → C-1 in process | ASGI call through `TestClient`, no socket | Same routes, same status codes, same serialization | `test_api.py` L1, L4 |
| C-1 → C-2 | In-process call | `Authorization: Bearer <token>` in, admission decision out | `test_api.py` L5, L26 |
| C-2 → C-3 | In-process call | Insert on create, read-all on list | `test_api.py` L19–22 |
| C-2 → caller on refusal | HTTP response short-circuit | `401`, body not asserted | `test_api.py` L26 |
| C-8 → C-3, C-4, C-5 | Direct object mutation, out of band | `clear()` and `USAGE["used"] = 0` | `test_api.py` L8–11 |

Protocol conventions that the artifacts pin: JSON request and response bodies; a bearer credential in the `Authorization` header as the sole authentication carrier (`test_api.py` L5); `200` as the creation success status (L20); and `401` as the only asserted refusal (L26). Nothing pins content type negotiation, versioning, pagination, conditional requests, error envelopes or correlation identifiers; §4.5.1 records the same gap for error bodies, and §4.4.3 for cache headers.

Because the only remote interaction is caller-to-service over a loopback listener started for development (`README.md` L16, L18), the pattern is a single hop with no intermediate proxy, gateway, sidecar or retry shim in evidence.

**Figure 6.1.1 — Service interaction diagram.** Solid edges are asserted by `test_api.py`; the sub-graphs on the right record the external integration surfaces that do not exist.

```mermaid
flowchart TD
    subgraph Callers["Callers outside the process boundary"]
        Browser["Reviewer browser<br/>README.md L18"]
        Http["HTTP client<br/>JSON over loopback"]
        PyTest["pytest -q<br/>README.md L22"]
    end
    subgraph SingleProcess["Single process: uvicorn app.main:app - README.md L16"]
        Server["uvicorn ASGI server<br/>127.0.0.1:8000"]
        App["C-1 FastAPI application object app"]
        Docs["C-7 /docs OpenAPI surface"]
        Health["C-6 GET /health<br/>credential exempt"]
        Guard["C-2 bearer-token and role guard"]
        ProjectRoutes["Project routes<br/>POST /projects, GET /projects"]
        State[("C-3 PROJECTS<br/>C-4 TASKS<br/>C-5 USAGE")]
    end
    subgraph Absent["Integration surfaces that do not exist - README.md L9, L28"]
        NoStore["No database, cache or replica"]
        NoIdP["No identity provider or token service"]
        NoBroker["No broker, queue or webhook"]
    end
    Browser --> Server
    Http --> Server
    PyTest -->|"TestClient, in process, no socket"| App
    Server --> App
    App --> Docs
    App --> Health
    App --> Guard
    Guard -->|"credential admitted"| ProjectRoutes
    Guard -->|"header absent, 401"| Http
    ProjectRoutes --> State
    App -.->|"no outbound call"| NoStore
    Guard -.->|"no introspection call"| NoIdP
    ProjectRoutes -.->|"no event emission"| NoBroker
```

#### 6.1.2.3 Service Discovery and Load Balancing

Neither mechanism is applicable: discovery resolves a service identity to a location, and load balancing distributes work across instances, while this system has exactly one instance reachable at one documented loopback origin.

| Mechanism | Present? | Why / consequence | Evidence |
|---|---|---|---|
| Service registry or discovery client | No | No second service exists to resolve; no dependency manifest, host catalog or registry reference in either file | `README.md` L9; term sweep |
| DNS-based or client-side discovery | No | The only address is the loopback documentation URL; no service name is used as a network target | `README.md` L18 |
| Reverse proxy or API gateway | No | Requests reach the uvicorn listener directly; no proxy configuration exists | §3.6.3, §3.6.4 |
| Load balancer, health-check pool, sticky sessions | No | One process; nothing to distribute or pin. `GET /health` exists but no balancer or orchestrator polls it | `test_api.py` L14–15 |
| In-process dispatch | Yes, and it is not load balancing | Route match by path and verb inside C-1; a single event loop, not a worker pool | `test_api.py` L15, L19, L22 |

Two consequences deserve statement. First, the health probe is unconsumed: `GET /health` returns a constant body (`test_api.py` L15) and no component in the repository polls it, so it supports a human or external check but drives no routing decision. Second, the only documented run mode is a single development process with a file watcher (`README.md` L16); uvicorn's multi-process mode is nowhere referenced, and enabling it would not yield a load-balanced service but a set of processes with divergent stores — the constraint detailed in §6.1.3.1.

#### 6.1.2.4 Circuit Breaker, Retry, and Fallback Mechanisms

None of the three patterns is implemented, and none is required by the current topology: a circuit breaker protects a caller from a failing dependency, a retry re-issues a failed call, and a fallback substitutes a degraded result — but the application makes no outbound dependency call, so there is nothing to trip, re-issue or substitute.

| Mechanism | Present? | Consequence for the running system | Evidence |
|---|---|---|---|
| Circuit breaker | No | No state machine, threshold or half-open probe exists; no component could be opened | Term sweep of both files |
| Outbound timeout or deadline | No | No outbound call exists to time out, and no request deadline is configured | `README.md` L9 |
| Retry with backoff | No | A handler failure surfaces once; no attempt loop and no `Retry-After` or `503` guidance exists | §4.5.3 |
| Fallback store or cached response | No | No secondary store, cache or static response exists; the in-memory containers are the only source | §4.4.3 |
| Idempotency protection | No | A client that retries `POST /projects` after an unobserved failure creates a second record; no idempotency key or uniqueness rule on `name` is evidenced | `test_api.py` L19–21 |
| Fail-fast precondition check | Yes | The guard rejects a request without an `Authorization` header with `401` before any store access | `test_api.py` L26 |

The fail-fast refusal in the final row is the one mechanism the system has that resembles a protective pattern, and it is important not to overstate it: a precondition check on inbound credentials is neither a circuit breaker nor a retry policy, because it reacts to a caller defect rather than to a failing dependency. Its practical value is that it prevents unauthenticated work from reaching the data tier, which is the cheapest possible form of load protection.

The absence of retry is consistent with the operating mode rather than accidental. The suite drives the application in process (`test_api.py` L4), so no transport failure can occur to be retried, and `README.md` L31 rules out production use where transient failures would matter. Any future retry policy would have to be accompanied by idempotency on project creation, or it would trade availability for duplicate records.


### 6.1.3 Scalability Design

#### 6.1.3.1 Horizontal and Vertical Scaling Approach

Only vertical scaling is structurally available. The system is one process holding all state in module-level objects (`README.md` L9; `test_api.py` L2), so increasing capacity means giving that single process more resources, not adding instances.

Horizontal scaling is unavailable by construction rather than by missing configuration. A second uvicorn worker or a second container would import `app.main` again and therefore construct an independent `PROJECTS`, `TASKS` and `USAGE`. A create handled by one process would be invisible to a listing handled by another, which breaks the asserted behaviour that a created project appears in the subsequent listing at index `0` (`test_api.py` L19–22). Distributing the service would require externalizing the three containers into a shared tier — a change that `README.md` L9 and L28 exclude from the fixture's contract, since it would require provisioning.

| Scaling axis | Feasible? | Binding constraint | Evidence |
|---|---|---|---|
| Vertical (larger host, same process) | Yes, with no configuration to change | Whole store lives in one heap; every record is retained for the process lifetime | `README.md` L9; `test_api.py` L2 |
| Horizontal (additional processes) | No | Each process holds a private copy of the three containers, so requests split across processes see divergent state | `test_api.py` L2, L19–22 |
| Horizontal with a shared store | No, not in this repository | Would require an external database or service, which the fixture rules out | `README.md` L9, L28, L31 |

**Figure 6.1.2 — Scalability architecture.** The supported configuration is a single stateful process; the second sub-graph shows why a replica cannot be added without breaking the asserted create-then-list contract.

```mermaid
flowchart TD
    subgraph Supported["Supported: one stateful process - README.md L16"]
        Listener1["uvicorn listener<br/>127.0.0.1:8000"]
        Process1["Process 1: app.main:app"]
        Store1[("PROJECTS / TASKS / USAGE<br/>copy 1 in the process heap")]
        Listener1 --> Process1
        Process1 --> Store1
    end
    subgraph Unsupported["Unsupported: a second process or worker"]
        Listener2["Second listener or uvicorn worker"]
        Process2["Process 2: same module imported again"]
        Store2[("PROJECTS / TASKS / USAGE<br/>independent copy 2")]
        Listener2 --> Process2
        Process2 --> Store2
    end
    Write["POST /projects handled by Process 1"] --> Store1
    Read["GET /projects handled by Process 2"] --> Store2
    Store1 -.->|"not shared with"| Store2
    Store2 --> Divergence["Listing on Process 2 has no index 0<br/>asserted contract at test_api.py L22 breaks"]
    Shared["Shared state tier: absent - README.md L9"]
    Store1 -.->|"would require"| Shared
    Store2 -.->|"would require"| Shared
    Vertical["Vertical path: more CPU and memory to the same process"] --> Process1
    AutoScaler["Auto-scaling controller: absent"] -.->|"nothing to scale"| Listener2
```

The test harness inherits the same constraint from the other direction: because the containers are process globals, tests cannot run concurrently in one process without corrupting each other's preconditions (§5.2.5), and the suite compensates by clearing state before every test (`test_api.py` L8–11) rather than by isolating instances.

#### 6.1.3.2 Auto-Scaling Triggers and Rules

No auto-scaling exists at any layer, and the question of triggers is unanswerable from the repository because there is no source of scaling signal. No orchestrator, controller, scheduler or replica count appears in the tree; there is no container or Kubernetes manifest to carry a horizontal-pod-autoscaler rule, no compose file to declare replicas, and no metrics endpoint or counter exposed by the application.

| Candidate trigger | Available signal | Position |
|---|---|---|
| CPU or memory utilization | None emitted | No metrics surface; nothing consumes resource telemetry (§4.5.4) |
| Request rate or queue depth | None emitted | No counters, no access log format, no queue to measure |
| Latency against objective | No objective exists | No latency, throughput or availability target is stated anywhere (§4.7) |
| Replica bounds or cooldown rules | Not declared | No manifest, no replica configuration, no scale-in or scale-out policy |
| Health-probe-driven replacement | Probe exists, consumer does not | `GET /health` returns a constant (`test_api.py` L15); no orchestrator polls it |

Two observations bound any future trigger design. `GET /health` cannot serve as a scaling signal: it returns a fixed `{"status": "ok"}` without reading state (`test_api.py` L15), so it distinguishes nothing about load. And adding replicas in response to load would be actively harmful here, because each replica would hold a private copy of the data tier (§6.1.3.1); any auto-scaling policy would have to follow, not precede, the introduction of a shared store.

#### 6.1.3.3 Resource Allocation Strategy

Resource allocation is implicit in the framework and server defaults, because the repository configures none of it. The documented start command (`README.md` L16) fixes the application target and enables the development reloader; nothing sets worker count, concurrency limits, memory ceilings, timeouts, thread-pool sizing or container limits.

| Resource dimension | Configured value | Consequence |
|---|---|---|
| Worker processes | Not configured; one process as started | All state and all traffic in a single interpreter heap (`README.md` L16) |
| Network binding | `127.0.0.1:8000`, documented for local use only | Loopback-only exposure; no host, port, TLS or proxy configuration exists |
| Request concurrency and timeouts | Not configured; none stated | No admission limit, no deadline, no cancellation rule (§4.7) |
| Memory and CPU limits | Not configured; no container or manifest exists | Growth of the three containers is unbounded by any declared cap (§6.1.3.5) |
| Development reloader | Enabled via `--reload` | A watcher process restarts the app on file change, discarding all state (`README.md` L9, L16) |

Allocation is therefore a host-level decision made outside the repository: an operator who runs the documented command receives one process with the interpreter's default limits. The absence of container files (§3.6.3) means no `resources.requests`/`limits`, cgroup cap or horizontal replica declaration exists to review, and the written prohibition on deployment (`README.md` L31) means such a configuration is out of scope for the fixture rather than missing from it.

#### 6.1.3.4 Performance Optimization Techniques

No optimization is implemented, documented or measured. What the artifacts do establish are structural properties that shape performance regardless of intent, and they are worth stating precisely because a reader could otherwise mistake them for tuning.

| Structural property | Effect | Evidence |
|---|---|---|
| No network hop to the data tier | Handler and containers share one heap, so store access costs an in-process call with no serialization or I/O | `test_api.py` L2, L19–22 |
| No cache layer exists — and none is needed | There is no I/O to avoid; a cache would add a staleness surface against containers the harness mutates out of band | §4.4.3; `test_api.py` L8–11 |
| Listing returns the whole collection | `GET /projects` responds with a JSON array containing every retained record, so response size and serialization cost grow with store size (inferred from the index-`0` assertion) | `test_api.py` L22 |
| In-process test transport | `TestClient` bypasses sockets, so any timing taken from the suite excludes transport and understates a served deployment | `test_api.py` L1, L4; §4.7 |
| No concurrency control | No lock, transaction or pool is evidenced, so parallel-writer behaviour is undefined rather than optimized | §4.4.4 |
| Reloader overhead in the documented run mode | The `--reload` file watcher adds a restart cycle and a cold, empty data tier on every source change | `README.md` L9, L16 |

Two conclusions follow. First, the system is fast in the narrow sense that its only data access is in-memory and adjacent to its handlers, and slow in the structural sense that nothing bounds the work a single request can request — the full collection. Second, no performance claim can be quantified: there is no benchmark, no load test, no profiler output and no timing assertion anywhere in the repository.

#### 6.1.3.5 Capacity Planning Guidelines

Capacity planning rests on structure rather than measurement, because the repository supplies no measured quantity. The following guidelines are what the artifacts support; where a figure would be needed, the section says so rather than inventing one.

| Planning dimension | Guideline from the evidence | Basis |
|---|---|---|
| Capacity unit | One process serving one loopback origin; that process is the entire capacity of the system | `README.md` L16, L18 |
| Growth ceiling | Memory grows with every retained record in `PROJECTS`, `TASKS` and `USAGE`; no eviction, expiry, pagination or delete route is evidenced, so retention equals process lifetime | `test_api.py` L2, L8–11, L19–22 |
| Concurrency headroom | Undeterminable: no concurrency target, lock or load test exists, and simultaneous writers have undefined behaviour | §4.4.4; §4.7 |
| Scaling headroom | Add resources to the process (vertical); adding instances is not a valid response to load | §6.1.3.1 |
| Sizing evidence available | None beyond a three-test suite that issues requests sequentially through one client | `test_api.py` L4, L14–26 |

The practical planning statement is that capacity is *one review session*: a single developer or scanner exercising the API locally, which is exactly the use `README.md` L30–31 permits and describes. A deployment-scale capacity plan — records per second, concurrent clients, storage projection, replica count — cannot be derived here, and any such number would be fabricated. Two triggers should nevertheless be tracked by anyone extending the fixture, because both degrade silently: unbounded growth of the in-memory containers, and the addition of any second process, which would fracture state rather than add capacity.


### 6.1.4 Resilience Patterns

#### 6.1.4.1 Fault Tolerance Mechanisms

The system tolerates exactly one class of fault: a request without a credential is refused before it reaches the data tier (`test_api.py` L26). Everything else — a handler exception, a bad request body, an unknown route, a failing dependency, process death — has no implemented containment. The single fault domain is the process itself, so any fault that escapes a handler takes the entire service and all state with it.

| Fault | Detection | Containment implemented | Evidence |
|---|---|---|---|
| Missing credential on a project route | Guard check on the `Authorization` header | Request refused with `401`; store untouched | `test_api.py` L26 |
| Unknown, malformed or under-privileged credential | Not determinable | None evidenced; no `403`, `422` or challenge header appears anywhere | §4.5.1 |
| Missing or invalid request body on create | Not determinable | None evidenced; no validation response is asserted | §4.5.1 |
| Handler raises during a request | None in application code | None; no `5xx` envelope, no rollback path, outcome left to framework defaults | §4.5.2, §4.4.4 |
| Unknown path | None | None; no `404` contract recorded | §4.5.2 |
| Module import failure | Interpreter | None at runtime; the process cannot start at all | Verified: `pytest -q` fails with `ModuleNotFoundError` |
| Process death or reload | Outside the application | None; all records are lost and no replay exists | `README.md` L9, L16 |

Two mechanisms exist that are easy to mistake for fault tolerance and are not. `GET /health` (`test_api.py` L15) is a liveness signal with no state dependency: it will answer `{"status": "ok"}` even after the stores have been cleared or have grown unbounded, so it cannot detect a data-tier problem — there is no readiness signal in the system. And `setup_function` (`test_api.py` L8–11) confines state between tests, which protects one test from another's residue; it protects no service, because it is part of the harness and unavailable to a network caller.

**Figure 6.1.3 — Resilience pattern implementations.** The solid path is the one implemented fault-handling branch; the sub-graphs record patterns that have no implementation and the process-level failure path.

```mermaid
flowchart TD
    Request["Request accepted by the single process"] --> Route{"Route matched"}
    Route -->|"GET /health"| Health["C-6 constant body returned<br/>state never read"]
    Route -->|"project route"| Credential{"Authorization header present"}
    Route -.->|"any other path"| NoRoute["No 404 contract recorded"]
    Credential -->|"absent"| Refuse["401 fail-fast refusal<br/>store never touched"]
    Credential -->|"Bearer owner-token"| Handler["Handler executes"]
    Handler --> Success["200 on create, JSON array on list"]
    Handler -.->|"raises"| NoEnvelope["No 5xx envelope and no rollback"]
    subgraph Missing["Patterns with no implementation"]
        NoTimeout["No request or call timeout"]
        NoRetry["No retry or backoff"]
        NoBreaker["No circuit breaker"]
        NoFallback["No fallback store or degraded mode"]
        NoBulkhead["No rate limit, quota or bulkhead"]
    end
    Handler -.-> NoTimeout
    Handler -.-> NoFallback
    Credential -.-> NoBreaker
    Credential -.-> NoBulkhead
    Handler -.-> NoRetry
    subgraph Failure["Process-level failure path"]
        Exit["Process exits or reloads"]
        Loss["All records in PROJECTS, TASKS and USAGE are lost"]
        Restore["Manual restart; state rebuilt only through POST /projects"]
    end
    Handler -.->|"process dies mid-request"| Exit
    Exit --> Loss
    Loss --> Restore
    Health -.->|"cannot report store state"| BlindProbe["No readiness or degraded-mode signal exists"]
```

#### 6.1.4.2 Disaster Recovery Procedures

There is no disaster recovery capability: no backup, snapshot, export, replication, restore script or migration path exists in either file or in the repository tree, and no recovery time or recovery point objective is stated anywhere (§4.7). The recoverable state is nothing, because nothing is durable.

| DR attribute | Position in this system | Evidence |
|---|---|---|
| Backup mechanism | None; no export route, no data file, no scheduled job | Full-tree scan: `README.md` and `test_api.py` only |
| Recovery point objective | The start of the current process — the only state that ever exists | `README.md` L9; §4.4.2 |
| Recovery time objective | Undefined; recovery is manual and its duration unmeasured | §4.7 |
| Restore procedure | Recreate records through `POST /projects`; there is nothing to replay or import | `test_api.py` L19–21 |

The only documented procedures are operational, not recovery-oriented: rebuild the local environment (`python -m venv .venv`, activate, `pip install -r requirements.txt`) and start the server (`uvicorn app.main:app --reload`), then verify with `pytest -q` (`README.md` L13–22). Two of those steps cannot complete in this checkout, because `requirements.txt` and the `app` package are both absent — a `pytest -q` run fails at collection with `ModuleNotFoundError: No module named 'fastapi'`, which is the concrete disaster state the repository is in and the concrete recovery it needs: restore the missing package and manifest.

Also note that the harness reset is not a recovery mechanism. `setup_function` (`test_api.py` L8–11) is destructive and precedes each test; it removes state rather than restoring it, and running the suite therefore destroys any records a reviewer created by hand.

#### 6.1.4.3 Data Redundancy Approach

No redundancy exists at any layer. The data tier is three module-level objects imported by name (`test_api.py` L2) and held in a single process heap (`README.md` L9); there is one copy of each, no replica, no write-ahead log, no secondary store and no cache tier to fall back on (§4.4.3).

| Data asset | Copies in existence | Durability | Recovery source |
|---|---|---|---|
| `PROJECTS` | One, in the process heap | Volatile; lost on exit or reload | None; recreate via `POST /projects` |
| `TASKS` | One, in the process heap | Volatile; no route reads or writes it | None; no source of task data is evidenced |
| `USAGE` | One numeric entry in the process heap | Volatile; counter resets with the process | None; reset to `0` by the harness only |

Redundancy would require externalizing these objects to a shared, replicated store, which the fixture's contract excludes (`README.md` L9, L28) and its non-production posture makes unnecessary (`README.md` L31). The consequence to state plainly is that the loss of a single process — a crash, a restart, or an ordinary `--reload` triggered by saving a source file (`README.md` L16) — is total and silent: no error is raised to any caller, the next listing simply returns an empty array.

#### 6.1.4.4 Failover Configurations

No failover configuration exists. There is no standby instance, no primary/replica pair, no restart supervisor, no orchestrator performing health-check-driven replacement, no connection draining and no retry of a failed request by any component.

| Failover layer | Configured? | Consequence |
|---|---|---|
| Process supervision and auto-restart | No | A dead process stays dead until a human restarts it from the shell |
| Health-check-driven replacement | No | `GET /health` exists (`test_api.py` L15) but no component polls it, so it triggers nothing |
| Standby or replica promotion | No | There is no second instance to promote (§6.1.3.1) |
| Request-level replay after failure | No | No queue, retry or idempotency mechanism exists (§6.1.2.4) |
| Traffic redirection on failure | No | One loopback listener and no proxy to redirect it (§6.1.2.3) |

The nearest observable behaviour to supervision is the `--reload` watcher in the documented start command (`README.md` L16). It restarts the application when the source tree changes, which is a developer convenience and a failover liability at once: it restarts the process without a health gate, and it discards every record at the moment it does. Because nothing consumes the health probe, failover in this system is entirely a human procedure — notice the dead process, restart it, and accept the empty data tier.

#### 6.1.4.5 Service Degradation Policies

No degradation policy exists. The service is either serving or absent; there is no read-only mode, no partial response, no shed-load behaviour, no quota enforcement, no feature flag and no `503` or `429` path. A sweep of both files for these mechanisms returns no match, consistent with §4.5.3 and §4.7.

| Degradation trigger | Policy in force | Evidence |
|---|---|---|
| Load above capacity | None; no rate limit, admission cap or queue exists to shed or delay work | §6.1.3.3 |
| Store growth beyond memory | None; no eviction, expiry or pagination bounds the containers | §6.1.3.5 |
| Credential failure | Refuse the request with `401`; no limited or anonymous mode | `test_api.py` L26 |
| Simulated billing limit exceeded | Declared only; no threshold, metering event or refusal is evidenced, so no degradation follows | `README.md` L7; §4.5.1 |
| Handler or import failure | No service; the failure surfaces as a traceback in pytest or the server console | §4.5.4 |
| Data tier unavailable | Cannot occur independently — the tier is the process, so its failure is the process's failure | `test_api.py` L2 |

The one degradation property worth naming is that it is invisible. `GET /health` reads no state (`test_api.py` L15), so an operator monitoring that endpoint would see a healthy service while listings return an empty array after an unnoticed restart. In a system with no logging, metrics, tracing or alerting (§4.5.4), that silent divergence between "answering" and "correct" is the closest thing to a degradation policy the repository supports: availability of the probe says nothing about the availability of the data.


### 6.1.5 References

- `README.md` — the only documentation artifact: declared the FastAPI/uvicorn single-process run mode (L16), the loopback documentation URL (L18), the absence of any external database or service and the in-memory data tier (L9), the declared task, membership and billing capabilities (L7), the bare-token and role-check scheme (L6), the self-contained/no-environment contract (L28), and the prohibition on deployment with real credentials (L31).
- `test_api.py` — the executable specification and the source of every asserted fact: the `app.main` import surface `app`, `PROJECTS`, `TASKS`, `USAGE` (L2), the in-process `TestClient(app)` transport (L1, L4), the static owner bearer token (L5), the per-test state reset (L8–11), and the three asserted route behaviours — health body (L14–15), create-then-list with index-`0` visibility (L18–22), and the `401` refusal without a credential (L25–26).
- `app.main` (module `app`, referenced at `test_api.py` L2 and `README.md` L16) — named as the sole deployable unit and the holder of all routes, the guard and the three in-memory containers; absent from every commit, which bounds the confidence of every claim about handler internals in this section.
- Repository root (path `""`) — contained exactly two tracked files (`README.md`, `test_api.py`) and no sub-folders, establishing that no service manifest, container definition, orchestrator configuration, CI pipeline or second deployable unit exists in the checkout.
- Repository history (`git log`, `git ls-files`, `git branch -a`) — two commits on a single `main` branch with no file ever deleted and no stashes, establishing that no removed service code, deployment configuration or scaling definition once existed.
- No web sources were used; every statement in this section derives from the repository artifacts above.


## 6.2 Database Design

### 6.2.1 Architectural Determination

**Database Design is not applicable to this system.** The entire data tier is three module-level Python objects living inside the application process — `PROJECTS`, `TASKS` and `USAGE`, imported by name at `test_api.py` L2 — and `README.md` L9 states the position directly: "No external database or service is required; data is held in memory." No schema definition, driver, migration tool, connection string, index, constraint or storage configuration exists in the checkout in any form.

| Determination | Evidence | Strength |
|---|---|---|
| The data tier is process memory, not a database | `from app.main import app, PROJECTS, TASKS, USAGE` (`test_api.py` L2), mutated in place at L8–11 | Asserted |
| No external database or service is required | `README.md` L9 | Declared |
| No database artifact exists in any form | Zero matches in either file for `sqlalchemy`, `create_engine`, `sessionmaker`, `sqlite`, `postgres`, `psycopg`, `pymysql`, `mongodb`, `pymongo`, `redis`, `alembic`, `migrat`, `CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, `PRIMARY KEY`, `FOREIGN KEY` | Asserted — full-file sweep |
| No connection, credential or environment configuration exists | Zero matches for `os.environ`, `getenv`, `settings`, `dotenv`, `yaml`, `toml`; no `requirements.txt` in the checkout to declare a driver | Asserted — full-file sweep |
| In-memory storage is deliberate, not unfinished | `README.md` L31 names the in-memory storage a property of a synthetic QA fixture and forbids deployment | Declared |

The confidence of the determination is bounded in one direction only. The `app` package that defines `app.main` is absent from the checkout and from every commit — `git log --all --diff-filter=D --name-only` is empty and the initial commit `55b28c2` holds `README.md` alone — so handler internals cannot be read. That absence does not weaken the determination: a database introduced inside `app.main` would contradict `README.md` L9, require a client library that no manifest in the checkout declares, and demand the environment configuration that L28 rules out ("Do not configure an environment; this fixture is self-contained"). What the absence does remove is any ability to describe how the containers are typed inside the handlers.

The section therefore answers each required area in the only terms the repository supports: where a database design would cite a catalogue, it cites a test line or a repository-wide text count.

| Required area | Determination in this system | Documented in |
|---|---|---|
| Schema design | No schema, key, index or constraint; the observable shape of the three containers is documented instead | §6.2.2 |
| Data management | No migration, versioning, archival or cache mechanism; the storage and retrieval path inside the process is documented | §6.2.3 |
| Compliance | No retention rule, audit trail, encryption, privacy control or data-tier access control; route-level access control is the only one | §6.2.4 |
| Performance | No query planner, pool, read/write split or batch path; the cost profile of in-process access is characterized | §6.2.5 |

Statements carry one of three strengths throughout, consistent with §6.1: **asserted** when a test in `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **inferred** when it follows from the two artifacts but is not directly shown.

| Figure | Subject | Location |
|---|---|---|
| 6.2.1 | Logical entity-relationship diagram of the evidenced records | §6.2.2.1 |
| 6.2.2 | Replication architecture (one heap copy, no replica) | §6.2.2.5 |
| 6.2.3 | Data flow through the in-process store | §6.2.3.4 |

### 6.2.2 Schema Design

No schema exists in the DDL sense: there is no table definition, no column type, no key and no constraint anywhere in the repository. What can be documented is the observable shape of the three containers and the relationships the artifacts assert or imply between them. Every statement below is bounded accordingly — where a database design would cite a system catalogue, this section cites a line of the test suite.

#### 6.2.2.1 Entity Relationships

Three data entities are evidenced and a fourth is declared without storage. `PROJECTS` and `TASKS` are separate module-level containers (`test_api.py` L2), and `README.md` L6–7 groups "project and task workflows" in one bullet, which implies that a task belongs to a project without evidencing a field that carries the link. Team membership is named at `README.md` L7 and leaves no container, route or field anywhere in the checkout.

**Figure 6.2.1 — Logical entity-relationship diagram.** Solid rectangles are containers whose existence the test suite asserts; the dashed edge marks a declared association for which no key is evidenced. Attribute names are the only ones observable; no type is asserted by any artifact.

```mermaid
erDiagram
    PROJECTS {
        json id "server-assigned, type unconstrained"
        string name "echoed from the request body"
    }
    TASKS {
        string no_field_evidenced "container exists, shape unreadable"
    }
    USAGE {
        number used "counter reset to 0 by the harness"
    }
    PROJECTS ||..o{ TASKS : "declared association, no key evidenced"
```

| Relationship | Evidenced link | Strength | Basis |
|---|---|---|---|
| Project → Task (one-to-many, implied) | None at field level; `TASKS` is an independent container | Inferred | `README.md` L6–7; `test_api.py` L2, L10 |
| Project → Usage | None; the counter is not keyed by project | Not evidenced | `test_api.py` L11 |
| Project ↔ Team member | None; no membership container exists | Declared, unstored | `README.md` L7; `test_api.py` L2 |
| Bearer token → Project | The token gates the route; no owner field is stored on the record | Inferred | `test_api.py` L5, L19–22 |

Cardinality cannot be asserted for any relationship, including the implied project-to-task one: no artifact states how many tasks a project holds, whether a task may exist without a project, or whether the association cascades on deletion — there is no deletion path at all (§6.2.2.3). The consequence for anyone extending the fixture is concrete: the relationship exists in the README's prose and in the presence of two containers, and a real foreign key would have to be introduced from scratch rather than discovered.

#### 6.2.2.2 Data Models and Structures

The three stores differ in shape, and only `USAGE` has a shape that can be described without inspecting the absent `app.main` module.

| Store | Evidenced container behaviour | Evidenced fields | Strength |
|---|---|---|---|
| `PROJECTS` | Mutable collection supporting `clear()`; serialized to the client as a JSON array | `id`, `name` | Asserted — `test_api.py` L2, L9, L19–22 |
| `TASKS` | Mutable collection supporting `clear()` | None | Asserted existence only — L2, L10 |
| `USAGE` | Mutable mapping supporting item assignment on a fixed key | `used` | Asserted — L2, L11 |

The project record is the only entity with observable attributes:

| Field | Type | Origin | Evidence |
|---|---|---|---|
| `id` | Unconstrained JSON value | Server-assigned when the record is created | L21–22 — an `id` is compared with another `id`, so no assertion distinguishes string from integer |
| `name` | String | Echo of the request body value | L19–21 — `{"name": "Release QA"}` in, the same value out at key `name` |

Three structural facts follow. First, no declared model exists: there is no DDL, no dataclass, no Pydantic model and no type declaration in either file, so whatever defines the record shape lives in the absent `app.main`; only the JSON round trip is evidenced, where FastAPI parses the request body and serializes the response (L19–22). Second, `USAGE` is a flat counter rather than a record set — the single key `used` is assigned `0` (L11) and no artifact reads it after a request, so whether any request increments it is unproven. Third, `TASKS` is a container whose contents are entirely unreadable: it is cleared before every test (L10) and never read, written or asserted, so its element shape, count and lifetime within a process are all unknown.

There is also no record lifecycle to model. Creation is the only evidenced write, and no update, delete, soft-delete or status-transition path appears in either file, so a stored project has exactly one state after insertion. The absence of a mutable-record path is why §6.2.2.3 can state every constraint question as "unenforced" rather than as "partially enforced".

#### 6.2.2.3 Indexing Strategy

No index or constraint is declared, enforced or requested anywhere in the repository: the sweep of both files returns zero matches for `CREATE INDEX`, `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL` and `CHECK (`.

| Index or constraint | Declared | Consequence | Evidence |
|---|---|---|---|
| Primary key on project `id` | No | Uniqueness of `id` is unenforced; the value is only compared with itself across two responses | L21–22 |
| Unique constraint on project `name` | No | Duplicate names are accepted; a retried `POST /projects` after an unobserved failure creates a second record | L19–21 |
| Foreign key from task to project | No | No field exists to carry the reference | L2, L10 |
| Index or rule fixing listing order | No | Order is whatever the container yields; only one record exists at assertion time, so no ordering rule is proven | L9, L22 |
| Non-null or type constraint on `name` | No | No validation response is asserted for a missing or malformed `name` | L19 |

Python container semantics stand in for an index. The only keyed access evidenced anywhere is `USAGE["used"]` (`test_api.py` L11), a mapping lookup whose cost is the interpreter's hash lookup rather than a storage-engine index scan. `PROJECTS` is only `clear()`ed (L9) and, per the create-then-list assertion (L19–22), appended to by a handler outside the checkout, so any hash-based or positional lookup inside `app.main` is unreadable; `TASKS` is only `clear()`ed (L10). The single positional dependency that is visible is test-side and therefore a contract rather than an index: after a reset, `GET /projects` must return the created record at index `0` (L22), which pins an ordering expectation the data tier must satisfy without any mechanism in the repository guaranteeing it.

#### 6.2.2.4 Partitioning Approach

No partitioning exists on any dimension, and no read-side substitute for partition pruning exists either.

| Partition dimension | Present | Consequence | Evidence |
|---|---|---|---|
| Sharding or horizontal partitioning on any key | No | One container holds every record ever created in the process | `test_api.py` L2 |
| Tenant, owner or role partition | No | No owner field is stored on a record to partition by | L21–22 |
| Range or time partition | No | No timestamp field exists | L21–22 |
| Paging as a read-side substitute | No | Listing returns the whole collection; zero `limit`, `offset` or `paginat` matches | L22 |

The only boundary that resembles a partition is the process boundary, and it divides data rather than distributing it: a second process receives its own empty containers instead of a slice of the same data (§6.2.2.5, §6.1.3.1). Two consequences carry forward. Growth is bounded only by the memory of the process, since every record retains for the process lifetime with no eviction or expiry (§6.2.3.3). And the cost of a listing grows with the size of the collection, because the full array is serialized on every call (§6.2.5.1).

#### 6.2.2.5 Replication Configuration

No replication is configured at any layer. There is no primary/replica pair, no follower, no change stream and no shipped log; the sweep returns zero matches for `replica`, `snapshot` and `pool`, and `README.md` L9 forecloses the shared tier that replication would require.

**Figure 6.2.2 — Replication architecture.** The live copy is the only copy. The second process shown is not a replica but a divergent copy built by importing the same module again, and the third group records the replication machinery that has no implementation.

```mermaid
flowchart TB
    subgraph Live["Live state: the only copy"]
        P1["Process 1<br/>uvicorn app.main:app - README.md L16"]
        H1[("PROJECTS / TASKS / USAGE<br/>heap copy 1")]
        P1 -->|"imports module-level objects"| H1
    end
    subgraph Second["Second worker or container: no configuration exists"]
        P2["Process 2<br/>same module imported again"]
        H2[("PROJECTS / TASKS / USAGE<br/>independent heap copy 2")]
        P2 -->|"imports a fresh set of objects"| H2
    end
    subgraph Absent["Replication machinery that does not exist"]
        NoWAL["No write-ahead log or change stream"]
        NoReplica["No read replica or follower"]
        NoShip["No log shipping or snapshot"]
        NoPromote["No promotion or failover target"]
    end
    H1 -.->|"not shared with"| H2
    H1 -.-> NoWAL
    H1 -.-> NoReplica
    H1 -.-> NoShip
    H1 -.-> NoPromote
    H2 --> Divergence["Listing on process 2 returns an empty array<br/>index-0 contract at test_api.py L22 breaks"]
```

| Replication concern | Configured | Consequence | Evidence |
|---|---|---|---|
| Primary with replicas | No | Exactly one copy of each container exists, in one heap | `test_api.py` L2 |
| Read replica or follower | No | Every read reaches the same objects the writes mutate | L22 |
| Write-ahead log, change stream or binlog | No | Nothing exists to replay, ship or replay from | Zero `log`, `wal` matches |
| Consistency or failover target | No | A second process is a divergent copy, not a standby | `README.md` L9, L28; §6.1.3.1 |

The distinction to preserve is that a second instance is an anti-replica. It would satisfy a liveness probe and start empty, so traffic balanced across instances would return different listings for the same store — precisely the behaviour the create-then-list assertion at L19–22 forbids. Replication therefore cannot be added by configuration; it requires externalizing the containers, which `README.md` L9 and L28 exclude from the fixture's contract.

#### 6.2.2.6 Backup Architecture

No backup architecture exists: there is no export endpoint, dump routine, snapshot, seed file, fixture file or scheduled job, and the sweep returns zero matches for `backup`, `snapshot` and `retent`.

| Backup attribute | Position in this system | Evidence |
|---|---|---|
| Mechanism | None; no export route, no dump and no serialized data file anywhere in the tree | Full-tree scan: `README.md` and `test_api.py` only |
| Schedule and frequency | None; no scheduler, worker, cron expression or background task exists | Zero `batch`, `pool`, `log` matches |
| Restore path | Recreate records through `POST /projects`; there is nothing to import or replay | `test_api.py` L19–21 |
| Verification and retention | None; no checksum, record count, restore test or retained copy to verify | Full-tree scan |

One mechanism is easy to mistake for a backup and is its opposite: `setup_function` (`test_api.py` L8–11) clears `PROJECTS` and `TASKS` and zeroes `USAGE["used"]` before every test. It is a destructive per-test reset that removes state rather than preserving it, so running the suite discards any records a reviewer created by hand. The practical recovery position matches §6.1.4.2: the recoverable data set is empty, and the only recovery action is to restart the process and re-create records.

### 6.2.3 Data Management

The data tier has no lifecycle machinery: nothing migrates it, versions it, archives it or caches it. What follows documents each required mechanism as absent and describes the storage and retrieval path that replaces it — the one part of data management the system genuinely performs.

#### 6.2.3.1 Migration Procedures

| Migration artifact | Present | Note | Evidence |
|---|---|---|---|
| Migration tool or versioned scripts | No | Zero `alembic`, `migrat` matches; no migration directory in the tree | Full-tree scan |
| DDL change script | No | Zero `CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX` matches | Full-file sweep |
| Seed, fixture or bootstrap loader | No | No data file exists; the suite builds state through `POST /projects` | `test_api.py` L18–22 |
| Rollback or downgrade path | No | Zero `transaction`, `commit`, `rollback` matches | Full-file sweep |

The only migration surface is the import contract `from app.main import app, PROJECTS, TASKS, USAGE` (`test_api.py` L2). A schema change is therefore a source edit with two failure modes and no procedure around either: renaming or removing a container, or turning `USAGE` from a mapping into a scalar, breaks the suite at import time before any request runs; changing the fields of a stored record breaks nothing the suite asserts, because only `id` and `name` are read (L21–22), so an unannounced field change would migrate silently. There is no equivalent of a migration applied before an instance accepts traffic, and no ordering constraint exists to respect, since nothing durable survives a restart.

#### 6.2.3.2 Versioning Strategy

| Versioned artifact | Present | Consequence | Evidence |
|---|---|---|---|
| Storage schema version | No | No version marker, metadata record or `schema_version` key anywhere | `test_api.py` L11 |
| Record format version | No | A stored record carries only `id` and `name`; no version field | L21–22 |
| API version | No | Routes are `/health` and `/projects` with no version prefix | L15, L19, L22 |
| Change history | Git only | Two commits on one branch, no tag and no release marker | `git log` |

The generated OpenAPI surface at `/docs` (`README.md` L18) describes the contract as it exists at the moment of the request; it is a live view, not a versioned one. A breaking change to a record's fields or to a route therefore becomes visible to a consumer only when it calls, and nothing in the data tier records which format a retained record was written in — a distinction that costs nothing here, because no record outlives the process that wrote it.

#### 6.2.3.3 Archival Policies

| Archival mechanism | Present | Consequence | Evidence |
|---|---|---|---|
| Archive store or cold tier | No | Zero `archival`, `retent` matches; no second container | Full-file sweep |
| TTL, expiry or eviction rule | No | Zero `ttl`, `expire` matches; memory grows with every retained record | `test_api.py` L2 |
| Delete, purge or close endpoint | No | Zero `delete`, `purge` matches; no removal route is evidenced | Route inventory: `/health`, `/projects` |
| Export before discard | No | No export endpoint or dump routine exists | §6.2.2.6 |

Retention therefore equals process lifetime exactly. A restart, a crash or the `--reload` watcher documented at `README.md` L16 discards every record at once — but that discard is not archival, because nothing is moved anywhere and no record survives in any form. The distinction matters for anyone reasoning about compliance: there is no tier in which data could be "kept but not served", so a retention requirement cannot be met by configuration here, only by externalizing the store that `README.md` L9 and L28 exclude.

#### 6.2.3.4 Data Storage and Retrieval Mechanisms

Storage and retrieval do exist, but only inside the process heap, along a path one handler call long.

**Figure 6.2.3 — Data flow through the in-process store.** Solid edges are asserted by `test_api.py`; dashed edges mark the boundary at which every conventional data-tier stage — commit, flush, sync, export — is absent.

```mermaid
flowchart LR
    subgraph CallerSide["Caller outside the process"]
        Client["HTTP client<br/>JSON body and bearer token"]
    end
    subgraph SingleProcess["Single process - README.md L16"]
        Guard{"Bearer-token guard<br/>test_api.py L26"}
        CreateH["POST /projects handler"]
        ListH["GET /projects handler"]
        subgraph Heap["Process heap: the entire data tier"]
            Projects[("PROJECTS")]
            Tasks[("TASKS")]
            Usage[("USAGE - used")]
        end
        Harness["setup_function reset<br/>test_api.py L8-11"]
    end
    Client -->|"name plus token"| Guard
    Guard -->|"admitted"| CreateH
    Guard -->|"admitted"| ListH
    Guard -->|"header absent, 401"| Client
    CreateH -->|"insert id and name"| Projects
    ListH -->|"read every record"| Projects
    Projects -->|"JSON array of all records"| Client
    Harness -->|"clear in place"| Projects
    Harness -->|"clear in place"| Tasks
    Harness -->|"assign used to 0"| Usage
    Heap -.->|"no commit, flush, sync or export"| NoDurable["No durable store<br/>README.md L9"]
```

| Path | Mechanism | Property that follows | Evidence |
|---|---|---|---|
| Write | Request → guard → create handler → insert into `PROJECTS` → `200` response | No I/O, no transaction and no commit; the insert and the response address the same heap | L19–21 |
| Read | Request → guard → list handler reads `PROJECTS` → JSON array | Whole-collection retrieval; no query language, filter, projection or ordering input | L22 |
| Reset | `setup_function` mutates the three objects directly | Out-of-band mutation with no protocol, proving the containers are live application state | L8–11 |
| Refusal | Guard rejects a request without a credential | The store is never touched on the refusal path | L26 |

Two properties of the path are worth stating precisely. Retrieval has no query surface at all: the only evidenced retrieval returns every retained record, so there is no way to ask for one project by `id`, no filtering and no pagination (§6.2.5.1). And the persistence point coincides with the response point — a record becomes visible to a later request as soon as the handler inserts it, and remains visible only for the life of the process. Whether the handler stores the object it later serializes or a copy is not readable, because `app.main` is absent; §4.4.2 records the related fact that the tests mutate the containers in place rather than a test double, which is what makes the tier live state rather than a fixture.

#### 6.2.3.5 Caching Policies

| Cache layer | Present | Note | Evidence |
|---|---|---|---|
| HTTP or response cache | No | Zero `Cache-Control`, `ETag`, `Expires` matches; no cache header asserted | `test_api.py` L14–26 |
| Object, query or session cache | No | Handlers read the containers directly, so there is no I/O to avoid | L2, L22 |
| TTL or eviction policy | No | Zero `ttl`, `expire`, `lru_cache` matches | Full-file sweep |
| Invalidation path | Not applicable | No cache exists to invalidate | §4.4.3 |

The containers are the authoritative store, not a cache in front of one, so a caching tier would add a staleness surface without removing any latency. It would also be defeated by the harness: `setup_function` mutates the containers out of band (`test_api.py` L8–11), so any cache the application maintained would be invalidated from outside the code that manages it — a defect class the system avoids by having no cache at all.

### 6.2.4 Compliance Considerations

Compliance considerations divide cleanly in this system. Every control that a database would implement is absent, and the one control that binds is the fixture's own rule against holding real data: `README.md` L31 states the project is a synthetic QA fixture, that its in-memory storage and demo tokens exist for scanner evaluation only, and that it must not be deployed or used with real credentials. Each sub-section below states the absent mechanism and then the control that stands in its place.

#### 6.2.4.1 Data Retention Rules

| Retention concern | Rule in force | Evidence |
|---|---|---|
| Maximum retention period | None; records persist for the process lifetime only, with no TTL, cap or expiry | Zero `ttl`, `retent`, `expire` matches; §6.2.3.3 |
| Minimum retention guarantee | None; a restart or a `--reload` cycle discards every record | `README.md` L9, L16 |
| Erasure on request | None; no delete or purge path exists to honour one | Route inventory: `/health`, `/projects` only |
| Permitted data | Real data and real credentials are prohibited outright | `README.md` L31 |

The only retention rule the repository can enforce is the last one. Because nothing is durable, retention is nominal in both directions: a record cannot be kept longer than the process and cannot be guaranteed to survive at all. The prohibition on real data is what keeps the absence from being a compliance exposure rather than an accepted limitation of a test fixture.

#### 6.2.4.2 Backup and Fault Tolerance Policies

| Policy | Position in this system | Evidence |
|---|---|---|
| Backup policy and verification | None; no mechanism, schedule, copy or restore test exists | §6.2.2.6 |
| Recovery point objective | The start of the current process — the only state that ever exists | `test_api.py` L2; `README.md` L9 |
| Recovery time objective | Undefined; recovery is a manual restart with no measurement | §6.1.4.2 |
| Fault containment | One class only: an unauthenticated request is refused with `401` before the store is touched | `test_api.py` L26 |

A handler exception, a malformed body, a process death or an ordinary source save under `--reload` (`README.md` L16) has no containment and no recovery path: the loss is total and silent, and no caller is informed. The health probe does not close this gap, because it answers a constant body without reading state (`test_api.py` L15), so it reports healthy while the tier is empty. Fault tolerance in the data tier is therefore a property the operator supplies by restarting the process, not one the system implements.

#### 6.2.4.3 Privacy Controls

| Control | Present | Note | Evidence |
|---|---|---|---|
| Encryption at rest | No | Nothing durable exists to encrypt; zero `encrypt`, `hash` matches | Full-file sweep |
| Field-level masking or redaction | No | Records carry only `id` and `name`; no redaction path exists | `test_api.py` L21–22 |
| Subject erasure path | No | No delete route or data-tier removal interface | Route inventory |
| Handling of real personal data | Prohibited | The fixture is for scanner evaluation only | `README.md` L31 |

Encryption in transit is likewise not evidenced: the only documented origin is a loopback documentation URL (`README.md` L18), and no TLS, certificate or proxy configuration exists. The privacy posture rests entirely on the scope declaration — the service is not to hold real data, so there is no personal data for these controls to protect. The bearer token at `test_api.py` L5 (`owner-token`) is a demo literal, not a secret, and no key material, credential or connection secret appears anywhere in the checkout.

#### 6.2.4.4 Audit Mechanisms

| Audit concern | Present | Consequence | Evidence |
|---|---|---|---|
| Application or access logging | No | Zero `log`, `audit`, `metric`, `trace` matches in either file | Full-file sweep |
| Record provenance (`created_at`, `created_by`) | No | A record carries only `id` and `name`, so no writer or time is retained | L21–22 |
| Change history for a record | No | No update or delete path exists to record | L19–22 |
| Logged refusals | No | The `401` is asserted; its body and headers are not | L26 |

The consequence is precise and worth stating in audit terms: once the create response returns, nothing in the data tier attributes the record to the caller. The bearer token admits the request at the route boundary (`test_api.py` L5, L26) but is not stored on the record — an inference from the only two fields the suite reads — so the question "who created this project" cannot be answered from storage, and no log exists elsewhere to answer it. The harness reset (`setup_function`, L8–11) is also invisible to any audit view, since it removes records without recording that it did.

#### 6.2.4.5 Access Controls

| Control layer | Mechanism | Strength | Evidence |
|---|---|---|---|
| Route admission | `Authorization: Bearer <token>` required on project routes; absent header yields `401` | Asserted for the absent-header case only | `test_api.py` L5, L25–26 |
| Role check | Declared as "role checks"; `owner-token` is treated as the owner role | Declared, unproven — no `403` path or second role appears | `README.md` L6; `test_api.py` L5 |
| Record-level ownership | None; no owner, tenant or membership field is stored on a record | Not evidenced | L21–22 |
| Data-tier access control | None; any module that imports the containers mutates them directly | Asserted | L2, L8–11 |

The sharpest statement the repository supports is about the data tier rather than the routes. The guard governs requests, not the store: `test_api.py` reaches the same three objects by import and clears them without presenting a credential (L2, L8–11), which demonstrates that access control is a property of route registration and not of the data itself. Any in-process code — a future background task, a misregistered route, an alternate handler — would therefore read and write the store with no check at all, and the only reason no external caller enjoys that access is that the query surface is limited to two guarded project routes. Record-level authorization, such as restricting a listing to projects the caller owns, is unrepresented: there is no ownership field to filter on and no membership store to consult, consistent with the declared-but-unstored team membership entity at `README.md` L7.

### 6.2.5 Performance Optimization

Performance optimization in the database sense — query planning, cache tiers, connection pooling, read/write splitting, batched writes — has no counterpart in this system, because there is no storage engine to tune. What can be documented is the cost profile that follows structurally from in-process access, stated precisely enough that a reader does not mistake it for tuning.

#### 6.2.5.1 Query Optimization Patterns

| Access pattern | Cost | Evidence |
|---|---|---|
| Keyed lookup on `USAGE["used"]` | Interpreter hash lookup; no engine index, no page read | `test_api.py` L11 |
| Insert of one project record | One in-process append; no index maintenance, log write, `fsync` or commit | L19–21 |
| List of projects | Serialization of the entire collection on every call, proportional to record count | L22 |
| Reset of all three stores | `clear()` on two collections and one key assignment; harness only, not a request path | L8–11 |

No query language, planner, prepared statement, statement cache or join exists, so an entire class of database performance defect cannot arise here: there are no secondary fetches to be batched into one round trip, and therefore no N+1 pattern. The one optimization-relevant property on the read side is the absence of pagination — `GET /projects` returns every retained record (`test_api.py` L22), and the sweep finds zero `limit`, `offset` or `paginat` matches in either file, so response size and serialization cost grow without bound as the store grows.

#### 6.2.5.2 Caching Strategy

| Candidate cache tier | Present | Rationale in this system |
|---|---|---|
| Handler-level result cache | No | Reads already cost an in-process call; a cache would remove no I/O and add a staleness surface |
| HTTP response cache | No | No `ETag`, `Last-Modified`, `Cache-Control` or conditional-request handling exists |
| Write-behind or write-through buffer | No | No durable backend for a buffer to protect |
| Denormalized read model | No | One model serves both the write and the read path |

Caching is not merely absent but counterproductive, for a reason specific to this fixture: `setup_function` mutates the containers out of band before every test (`test_api.py` L8–11), so any application-held cache would be invalidated from outside the code that manages it. The authoritative store and the read path are the same objects, which is why §4.4.3 and §6.2.3.5 reach the same conclusion from the state-management and data-management directions.

#### 6.2.5.3 Connection Pooling

| Pooling concern | Present | Note | Evidence |
|---|---|---|---|
| Database connection pool | No | No driver, connection string, host or port exists to pool | Full-file sweep |
| Pool sizing, keepalive or timeouts | No | No configuration surface of any kind | `README.md` L28 |
| Session or unit-of-work scope | No | No session object is created, committed or closed | Zero `sessionmaker`, `commit` matches |
| Transport in use | `TestClient(app)` created once and shared | An in-process ASGI transport, not a pool: it opens no socket | `test_api.py` L1, L4 |

There is nothing to pool. A pool amortizes the cost of establishing a connection, and this system establishes none: the per-request cost is a call chain inside one interpreter. The documented run mode starts a single uvicorn process with no worker or concurrency configuration (`README.md` L16), so the question of how many pooled connections that process would need is not answerable from the repository — no concurrency target, timeout or sizing rule is stated anywhere.

#### 6.2.5.4 Read/Write Splitting

| Path | Data target | Note |
|---|---|---|
| Write (`POST /projects`) | The `PROJECTS` object in the process heap | No replica to lag behind it | 
| Read (`GET /projects`) | The same `PROJECTS` object | Read-after-write visibility is immediate within the process |
| Secondary or reporting read surface | None | No analytics route, export or shadow copy exists |
| Split feasibility | Structurally blocked | A second target would require a shared tier, which `README.md` L9 and L28 exclude |

Because one object serves both directions, consistency is trivially strong and the split offers nothing: there is no primary, no follower and no replication lag to trade against read throughput. The asserted create-then-list behaviour depends on that immediacy — the project created at `test_api.py` L19 must appear in the listing at L22 — so introducing a split without a shared store would break the very contract the suite pins.

#### 6.2.5.5 Batch Processing Approach

| Batch concern | Present | Note | Evidence |
|---|---|---|---|
| Bulk insert or bulk update endpoint | No | Only single-record creation is evidenced | `test_api.py` L19–21 |
| Chunked or streamed response | No | The whole array is serialized and returned in one body | L22 |
| Background, scheduled or queued job | No | No worker, scheduler, queue or webhook appears in either file | Full-file sweep |
| Pagination or cursor | No | Zero `limit`, `offset`, `paginat` matches | Full-file sweep |

The nearest analogue to batch processing is the listing itself, and it is an unbounded batch rather than a controlled one: every retained record is serialized on every call, so the caller cannot bound the work it requests and the server cannot shed it (§6.1.4.5). Any future batch requirement would need both a new route and a bulk code path; the in-memory containers could support one, but no artifact in the repository declares it, sequences it or reports its outcome.

### 6.2.6 Required Diagrams

Three diagram types are required for a database design section: a database schema diagram, a data flow diagram and a replication architecture diagram. Each is carried at the sub-section that explains it, so that a diagram and its evidence stay together; this sub-section indexes them and states what cannot be drawn.

| Required diagram | Figure | Location | What it establishes |
|---|---|---|---|
| Database schema diagram (logical ERD) | 6.2.1 | §6.2.2.1 | The three evidenced entities, their only observable fields, and the one declared association that carries no key |
| Data flow diagram | 6.2.3 | §6.2.3.4 | The write, read, reset and refusal paths, and the absent commit, flush, sync and export boundaries |
| Replication architecture | 6.2.2 | §6.2.2.5 | The single live heap copy, the divergent second process that is not a replica, and the four absent replication mechanisms |

Diagram conventions follow §6.1: a solid edge or entity is asserted by `test_api.py`; a dashed edge marks an association that is declared or inferred without a stored key, or a data-tier stage that does not exist.

Two limits on these diagrams follow from the determination in §6.2.1 and should not be read as omissions. No physical schema diagram can be produced, because there is no DDL to render: no table, column type, index, constraint or sequence exists anywhere in the repository, so the ERD is logical only and its attribute list stops at the two fields the suite reads (`id`, `name`). And the replication diagram is necessarily a negative diagram: it can depict only one live copy of the data plus the machinery that is missing, which is the accurate architecture rather than an unfinished picture.

### 6.2.7 References

- `README.md` — the only documentation artifact and the source of every declared fact: the project/task workflow, bearer-token and role-check, team-membership and simulated-billing claims (L6–7); the deliberately shallow test suite (L8); the statement that no external database or service is required and data is held in memory (L9); the single-process `uvicorn app.main:app --reload` run mode (L16); the `/docs` origin (L18); the `pytest -q` command (L22); the self-contained, no-environment scan setup (L26–28); and the synthetic-fixture disclaimer that names in-memory storage and demo tokens and prohibits deployment or real credentials (L31).
- `test_api.py` — the executable specification and the source of every asserted fact about the data tier: the `from app.main import app, PROJECTS, TASKS, USAGE` import contract (L2), the shared in-process `TestClient` (L1, L4), the demo owner bearer token (L5), the per-test reset that clears `PROJECTS` and `TASKS` and zeroes `USAGE["used"]` (L8–11), the health body (L14–15), the create-then-list flow that establishes the `id` and `name` fields and index-`0` visibility (L18–22), and the `401` refusal without a credential (L25–26).
- `app.main` (module `app`, referenced at `test_api.py` L2 and `README.md` L16) — named as the definer of the three module-level containers and of every handler; absent from the checkout and from every commit, which bounds all statements about record typing, container implementation and handler internals.
- Repository root (path `""`) — contained exactly two tracked files (`README.md`, `test_api.py`) and no sub-folders, establishing that no schema file, DDL, ORM model, migration directory, seed data, connection configuration or dependency manifest exists in the checkout; `requirements.txt`, named at `README.md` L15, is also absent.
- Repository history (`git log`, `git ls-files`, `git ls-tree`, `git log --all --diff-filter=D`, `git branch -a`, `git stash list`, `git tag`) — two commits (`55b28c2` holding `README.md` alone, `6206151` adding `test_api.py`), one branch `main`, no deleted file, no stash and no tag, which establishes that no storage code, migration or schema definition ever existed in the repository.
- `.pytest_cache/` — pytest's own cache directory: `v/cache/nodeids` is empty and `v/cache/lastfailed` records `test_api.py`, consistent with a collection run that produced no test ids; it contains no application data and is not part of the data tier.
- No web sources were used; every statement in this section derives from the repository artifacts above.

## 6.3 Integration Architecture

### 6.3.1 Integration Scope and Determination

**Integration Architecture is not applicable for this system as an external-systems concern.** The repository integrates with no third-party service, identity provider, message broker, database, object store or telemetry backend. `README.md` L9 states "No external database or service is required; data is held in memory", and L25–L28 requires that an operator configure no environment because "this fixture is self-contained". A case-insensitive sweep of both tracked files returns zero matches for every marker of outbound integration — `requests`, `httpx`, `urllib`, `socket`, `aiohttp`, `boto`, `grpc`, `pika`, `kafka`, `redis`, `sqlalchemy`, `psycopg`, `os.environ`, `getenv`, `webhook`, `gateway`, `proxy`, `nginx`, `kong`, `429`, `retry-after` — and the only URL anywhere in the repository is the loopback documentation address on `README.md` L18.

What the system does define is one **inbound** integration surface: a three-operation JSON API served by a single ASGI application object. §6.3.2 through §6.3.5 document that surface to the full depth the artifacts support and record, area by area, the parts of the standard integration scope the repository leaves empty. Each empty area is named rather than passed over, because in a fixture whose explicit purpose is to leave behaviour untested (`README.md` L8), an absent mechanism is a finding.

#### Determination by integration concern

| Concern | Determination | Basis |
|---|---|---|
| Outbound calls to third-party APIs | Not applicable — no HTTP client library is imported by either tracked file, and no base URL, endpoint, API key or egress rule appears | `test_api.py` L1–2; term sweep |
| Identity provider or token service | Not applicable — the bearer credential is a static literal resolved inside the process, with no introspection call | `README.md` L6, L31; `test_api.py` L5 |
| Message queue or event bus | Not applicable — no producer, consumer, topic, subscription or delivery guarantee is named | §6.3.4.2 |
| Stream processing | Not applicable — no stream, window, offset, partition or consumer group appears | §6.3.4.3 |
| Batch processing | Not applicable — no job, scheduler, import, export or seed script exists | §6.3.4.4 |
| Legacy system interface | Not applicable — no file transfer, SOAP, EDI, FTP or fixed-width record anywhere | §6.3.5.2 |
| API gateway | Not applicable — a caller reaches the `uvicorn` listener directly; no proxy or gateway configuration exists | §6.3.5.3 |
| External service contracts and SLAs | Not applicable — there is no external counterparty, and no latency, throughput or availability target is stated in either file | `README.md`; §4.7 |
| **Inbound HTTP API contract** | **Applicable**, and documented in full | §6.3.3 |
| **Published API documentation** | **Applicable** — an OpenAPI documentation surface is served at `/docs` | `README.md` L18; §6.3.3.6 |

#### Four properties that remove the external-systems concern

| Property | Observation | Evidence |
|---|---|---|
| One deployable unit, one origin | A single ASGI application object `app` in module `app.main`, started as `uvicorn app.main:app --reload`; the only address in the repository is loopback | `README.md` L16, L18; `test_api.py` L2 |
| No outbound client import | The test module imports only `fastapi.testclient` and the project module; no HTTP, database, queue or cloud SDK appears | `test_api.py` L1–2 |
| No configuration surface | No settings module, environment variable read, YAML/TOML file, secret reference or feature flag exists, so no integration could be configured even if one were intended | Full-tree scan of the two tracked files |
| Provisioning is out of contract | The project states it is a synthetic QA fixture that must not be deployed and must be run with no environment configured | `README.md` L25–L28, L30–L31 |

#### Evidence basis and the limits of review

Statements carry one of three strengths, consistent with §5.1 and §6.1: **asserted** when a test in `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **inferred** when it follows from the two artifacts without being directly shown.

The implementation module those artifacts import — `app.main`, holding the application object and the three containers (`test_api.py` L2) — is absent from every commit. The consequence for this section is specific and worth stating plainly: the route decorators, the dependency wiring, any `HTTPException` construction, the OpenAPI metadata (title, version, description), the response models and the middleware stack cannot be read. The HTTP contract below is therefore reconstructed from the requests the suite issues and the responses it asserts. Where a framework default must be invoked to explain an observation, it is cited as a framework fact and labelled **inferred**, never as repository evidence.

The contract is also not executable in this checkout. Python 3.12.3 is present, but `fastapi` is not installed and `app.main` does not exist, so `python3 -m pytest -q` fails at collection with `ModuleNotFoundError: No module named 'fastapi'` before any test runs. The integration contract is readable, not runnable — which is why every table in this section cites a line rather than a run.

| Figure | Subject | Location |
|---|---|---|
| 6.3.1 | Integration topology and flow | §6.3.2 |
| 6.3.2 | Authenticated create-then-list sequence | §6.3.2 |
| 6.3.3 | API architecture | §6.3.3.1 |
| 6.3.4 | Authorization decision sequence | §6.3.3.3 |
| 6.3.5 | Request and response message flow | §6.3.4.2 |

The remainder of the section is organised as the prompt's three areas, in order. §6.3.2 establishes the topology and the end-to-end flow. §6.3.3 documents the API: protocol, authentication, authorization, rate limiting, versioning and documentation standards. §6.3.4 covers message processing, which resolves to a single synchronous request/response message type and a named absence for every asynchronous pattern. §6.3.5 covers external systems, which resolves to a dependency inventory rather than a set of counterparties.


### 6.3.2 Integration Topology and Flow

The integration topology is a single process with one network ingress and no egress. A caller reaches the `uvicorn` listener on the documented loopback origin (`README.md` L16, L18), or the test harness reaches the application object directly through `TestClient` without a socket (`test_api.py` L1, L4); in both cases the request terminates in one of three routes, and every state change terminates in one of three in-memory containers (`test_api.py` L2). No flow leaves the process at any point.

#### Ingress edges

| Edge | Participants | Protocol and payload shape | Evidence |
|---|---|---|---|
| Network ingress | Caller → `uvicorn` → C-1 FastAPI application object | HTTP request with a JSON body on `POST /projects`; `Authorization: Bearer <token>` on project routes; JSON response | `README.md` L16; `test_api.py` L19–22 |
| In-process ingress | pytest → `TestClient(app)` → C-1 | ASGI call with no socket; identical routes, status codes and serialization | `test_api.py` L1, L4 |
| Documentation ingress | Reviewer browser → `/docs` | HTML documentation generated from the OpenAPI schema | `README.md` L18 |
| Lifecycle ingress | Operator shell → `uvicorn` | Process start and stop, with `--reload` watching the source tree; every restart discards all state | `README.md` L16; `README.md` L9 |

No fifth edge exists. The task, membership and billing capabilities declared at `README.md` L7 have no ingress of any kind: only the containers `TASKS` and `USAGE` are evidenced (`test_api.py` L2, L10–11), and no route, payload or credential requirement for them is observable.

**Figure 6.3.1 — Integration topology and flow.** Solid edges are asserted by `test_api.py`; the egress sub-graph records the integration edges that do not exist anywhere in the repository.

```mermaid
flowchart LR
    subgraph Callers["Callers - outside the process"]
        C1["HTTP client<br/>JSON over loopback"]
        C2["Reviewer browser<br/>README.md L18"]
        C3["pytest runner<br/>README.md L22"]
        C4["Operator shell<br/>README.md L16"]
    end
    subgraph Ingress["Ingress edges"]
        E1["uvicorn listener<br/>127.0.0.1:8000"]
        E2["TestClient in-process ASGI<br/>no socket"]
    end
    subgraph Application["C-1 FastAPI application object app"]
        R1["C-6 GET /health<br/>credential exempt"]
        G1["C-2 bearer-token and role guard"]
        R2["POST /projects"]
        R3["GET /projects"]
        R4["C-7 /docs and OpenAPI schema"]
    end
    subgraph State["In-process state - README.md L9"]
        S1[("C-3 PROJECTS")]
        S2[("C-4 TASKS")]
        S3[("C-5 USAGE")]
    end
    subgraph Egress["Egress edges that do not exist"]
        X1["No third-party API call"]
        X2["No identity provider introspection"]
        X3["No broker, queue or webhook"]
        X4["No database, cache or replica"]
        X5["No telemetry exporter"]
    end
    C1 -->|"HTTP request"| E1
    C2 -->|"GET /docs"| E1
    C3 -->|"import app.main"| E2
    C4 -->|"start and stop with reload"| E1
    E1 --> R1
    E1 --> G1
    E2 --> R1
    E2 --> G1
    G1 -->|"credential admitted"| R2
    G1 -->|"credential admitted"| R3
    G1 -->|"header absent, 401"| C1
    R2 -->|"insert record"| S1
    R3 -->|"read all records"| S1
    R1 --> FixedBody["Constant status body"]
    R4 -->|"published to"| C2
    R2 -.->|"no outbound call"| X1
    G1 -.->|"no introspection"| X2
    R3 -.->|"no event emission"| X3
    S1 -.->|"never externalised"| X4
    R2 -.->|"no metrics"| X5
    S2 -.->|"no route evidenced"| DeploymentGap["Declared capability without an edge"]
    S3 -.->|"no enforcement point"| DeploymentGap
```

#### End-to-end flow of the one integration scenario

The only flow with an executable specification is the authenticated project lifecycle: create a project, then list projects and observe the created record. §4.3.1 records the payloads and §4.3.2 the asserted and unasserted outcomes in the process-flow framing; the sequence below presents the same flow as an integration conversation, naming the hops and the credential decision that gates them.

**Figure 6.3.2 — Authenticated create-then-list sequence.**

```mermaid
sequenceDiagram
    autonumber
    participant Caller as HTTP client or TestClient
    participant Server as uvicorn or in-process ASGI
    participant App as C-1 routing and validation
    participant Guard as C-2 bearer-token guard
    participant Handler as Project handlers
    participant Store as C-3 PROJECTS
    Caller->>Server: POST /projects with name and Authorization Bearer owner-token
    Server->>App: ASGI request scope
    App->>Guard: resolve credential and role
    Guard->>Handler: admit as owner
    Handler->>Store: insert record with name and generated id
    Handler-->>Caller: 200 with JSON project object
    Caller->>Server: GET /projects with the same header
    Server->>App: ASGI request scope
    App->>Guard: resolve credential and role
    Guard->>Handler: admit as owner
    Handler->>Store: read all records
    Store-->>Handler: records including the created project
    Handler-->>Caller: JSON array with the created project at index 0
    Note over Caller,Store: Both hops are synchronous, single hop, no retry, no correlation identifier
```

#### Flow characteristics

| Property | Value in this system | Evidence |
|---|---|---|
| Interaction style | Synchronous request/response; the response is produced before the connection closes | `test_api.py` L19–22 |
| Hop count | One network hop, or zero in process; no gateway, proxy, sidecar or service mesh in between | `README.md` L16, L18 |
| State carried between interactions | One project record, within one process lifetime; nothing is persisted or shared | `test_api.py` L2, L22 |
| Delivery guarantee | None stated; no acknowledgement, replay, dead-letter or outbox mechanism exists | §6.3.4 |
| Failure surface crossing the boundary | Only the `401` refusal for a request without the header | `test_api.py` L26 |
| Ordering dependency | The listing assertion holds only after the create response returned and before any other writer runs | `test_api.py` L19–22 |
| Concurrency | Never exercised; the suite issues requests sequentially through one client | `test_api.py` L4 |
| Flow observability | No correlation identifier, access log format, metric or trace is emitted or configured | §6.3.4.5 |

The absence of a gateway, broker or outbound call is not a configuration gap that could be closed by a deployment change: `README.md` L9 removes external services from the design and L25–L28 requires the fixture to run with no environment, so any added integration edge would break the stated operating contract rather than complete it.


### 6.3.3 API Design

The API is the system's only integration contract, and it is small enough to enumerate completely. A scan of both tracked files yields exactly two quoted paths — `"/health"` and `"/projects"` — exactly three operations, and exactly two status codes, `200` and `401`. Nothing else in the repository asserts, declares or implies another endpoint, and no machine-readable schema file exists to describe a wider surface.

| Dimension | Position in this system | Evidence |
|---|---|---|
| Operations | Three: health probe, project creation, project listing | `test_api.py` L15, L19, L22 |
| Paths | Two, flat and unversioned | `test_api.py` L15, L19 |
| Status codes | `200` on create, `401` on a missing credential | `test_api.py` L20, L26 |
| Authentication | Bearer token in the `Authorization` header | `test_api.py` L5, L26 |
| Authorization | Route-scoped role check; the health probe is exempt | `test_api.py` L15 against L26 |
| Rate limiting | None | §6.3.3.4 |
| Versioning | None | §6.3.3.5 |
| Documentation | Generated at `/docs` | `README.md` L18 |

#### 6.3.3.1 API Surface and Protocol Specifications

Each operation below is stated in the shape the suite actually sends and the response it actually asserts. Where a property is not asserted, the table says so rather than filling the gap with a framework default.

| Operation | Request shape | Asserted response | Evidence |
|---|---|---|---|
| `GET /health` | No headers, no body | Body exactly `{"status": "ok"}`; status code not asserted | `test_api.py` L14–15 |
| `POST /projects` | JSON object `{"name": "<string>"}` with `Authorization: Bearer owner-token` | `200`; body echoes `name` and carries an `id` | `test_api.py` L19–21 |
| `GET /projects` | `Authorization: Bearer owner-token`, no body | JSON array whose index `0` is the created project, with a matching `id` | `test_api.py` L22 |
| `GET /projects` | No `Authorization` header | `401`; body and challenge header not asserted | `test_api.py` L25–26 |

Protocol properties, by evidence strength:

| Layer | Specification | Strength | Evidence |
|---|---|---|---|
| Transport | HTTP over an ASGI application; `uvicorn app.main:app` in local operation | Declared for the socket path, asserted for the in-process path | `README.md` L16; `test_api.py` L1, L4 |
| Origin | `http://127.0.0.1:8000`, loopback only; no host, port, TLS or proxy configuration exists | Declared | `README.md` L18 |
| Message format | JSON request bodies and JSON response bodies, exchanged as objects and arrays | Asserted | `test_api.py` L19, L21–22 |
| Encoding and compression | Not configured; JSON text is the only representation evidenced | Absent | Term sweep for charset, gzip, compress |
| Credential carrier | `Authorization: Bearer <token>`; the only non-default header the suite sets | Asserted | `test_api.py` L5, L19, L22 |
| Content negotiation | No `Accept`, `Content-Type` or media-type assertion appears; the client defaults apply | Absent | Term sweep for accept, content-type |
| Status semantics | `200` for a successful creation rather than `201`, and `401` for a missing credential | Asserted | `test_api.py` L20, L26 |
| Error envelope | No error body is asserted anywhere; the framework's default `{"detail": ...}` shape is the only candidate | Inferred | `test_api.py` L26; FastAPI default handler |
| Idempotency | No idempotency key, request identifier or uniqueness rule on `name` exists, so a retried creation yields a second record | Absent | `test_api.py` L19–21 |
| Pagination, filtering, sorting | None; the listing returns the whole collection | Inferred from the index-`0` assertion | `test_api.py` L22 |
| Conditional requests and caching | No `ETag`, `If-None-Match` or `Cache-Control` appears | Absent | Term sweep |
| Cross-origin access | No CORS middleware, allowed-origin list or preflight handling is evidenced | Absent | Term sweep for cors, origin |
| Path conventions | Flat, noun-named, plural collection path, no path parameters and no nesting in evidence | Asserted | `test_api.py` L15, L19, L22 |

Two consequences follow from the `200`-on-create and unasserted-error-body facts. A consumer written against REST convention would expect `201` and a `Location` header and would find neither asserted; and a consumer parsing a failure would have no documented envelope to parse, only the framework default. Both are properties of a fixture rather than defects to be repaired, but a client implementation must be told, so they are recorded here as the contract's actual shape.

**Figure 6.3.3 — API architecture.** The stack a request crosses, and the data tier operations each handler performs.

```mermaid
flowchart TD
    subgraph Consumers["API consumers"]
        A1["HTTP client over loopback"]
        A2["TestClient in process"]
        A3["Browser reading /docs"]
    end
    subgraph Transport["Transport layer"]
        T1["uvicorn ASGI server<br/>README.md L16"]
        T2["In-process ASGI dispatch<br/>test_api.py L4"]
    end
    subgraph Edge["Application edge - C-1"]
        E1["Route match by path and verb"]
        E2["Request body parse and validation"]
        E3["Serialization to JSON response"]
        E4["OpenAPI schema generation"]
    end
    subgraph Access["Access control - C-2"]
        G1["Authorization header extraction"]
        G2["Token to role resolution"]
        G3["Admission decision"]
    end
    subgraph Operations["Operation handlers"]
        H1["Health handler<br/>constant body"]
        H2["Create project handler"]
        H3["List projects handler"]
    end
    subgraph DataTier["Data tier - in process, README.md L9"]
        D1[("C-3 PROJECTS")]
        D2[("C-4 TASKS")]
        D3[("C-5 USAGE")]
    end
    A1 --> T1
    A2 --> T2
    A3 --> E4
    T1 --> E1
    T2 --> E1
    E1 --> H1
    E1 --> G1
    E1 --> E2
    G1 --> G2
    G2 --> G3
    G3 -->|"header absent"| Refusal["401 response"]
    G3 -->|"owner admitted"| H2
    G3 -->|"owner admitted"| H3
    E2 --> H2
    H1 --> E3
    H2 --> E3
    H3 --> E3
    H2 -->|"insert record"| D1
    H3 -->|"read all records"| D1
    D2 -.->|"no operation evidenced"| H3
    D3 -.->|"no operation evidenced"| H3
    E4 -->|"published at /docs"| A3
```

#### 6.3.3.2 Authentication Methods

| Property | Observed behaviour | Evidence |
|---|---|---|
| Scheme | Bearer token in the `Authorization` header, described by the project as "authentication-like bearer tokens" | `README.md` L6; `test_api.py` L5 |
| Credential format | The literal string `Bearer owner-token`; the scheme word and one space precede the token | `test_api.py` L5 |
| Credential set | Exactly one token is evidenced, `owner-token`, mapping to the `owner` role. No second token, key or secret appears | `test_api.py` L5 |
| Token validation | No signature, issuer, audience, expiry, refresh, revocation, introspection or JWKS retrieval is evidenced | `README.md` L6, L31 |
| Credential provisioning | The token is a constant in the test module, not a secret injected through configuration | `test_api.py` L5 |
| Transport protection | None configured: the documented origin is plain `http` on loopback, and no TLS setting exists | `README.md` L18 |
| Challenge on failure | Not asserted; whether a `WWW-Authenticate` header accompanies the `401` is unrecorded | `test_api.py` L26 |
| Alternative methods | No API key, basic, mTLS, OAuth, OIDC, SAML or session cookie appears anywhere | Term sweep |

The scheme is deliberately not federated. `README.md` L9 and L25–L28 remove every external service and forbid configuring an environment, so there is no identity provider to trust and no place to store its metadata; the token-to-role mapping can only live inside the process. `README.md` L31 is explicit that the tokens are demo values and that real credentials must not be used.

One inference is worth recording because it constrains any reimplementation. A missing credential produces `401` (`test_api.py` L26), whereas a plain required header parameter in FastAPI produces `422` validation failure; `401` therefore indicates that the guard itself raises the unauthenticated response, through an explicit check or through a security dependency in its default error-raising mode. The guard's implementation is unreadable, so this is an inference from framework behaviour rather than an observation of the code.

#### 6.3.3.3 Authorization Framework

Authorization is applied per route rather than once at the application edge. `GET /health` answers an unauthenticated caller (`test_api.py` L15) while `GET /projects` without a header is refused (`L26`), so the guard wraps the project routes only. This is the single most consequential fact about the API's security architecture: the set of public operations is a property of route registration, and only three registrations are evidenced.

| Operation | Credential required | Role required | Evidence |
|---|---|---|---|
| `GET /health` | No | None — the probe is exempt | `test_api.py` L15 |
| `POST /projects` | Yes, `Authorization: Bearer owner-token` | `owner` | `test_api.py` L19–22 |
| `GET /projects` | Yes, same header | `owner`, as the only role evidenced | `test_api.py` L22, L26 |
| `GET /docs` and the OpenAPI schema | Not asserted | Not asserted | `README.md` L18 |
| Task, membership and billing operations | No operation exists to protect | None evidenced | `README.md` L7 |

| Role | Credential | Permissions evidenced | Evidence |
|---|---|---|---|
| `owner` | `owner-token` | Create a project; list projects | `test_api.py` L5, L19–22 |
| Any other role | None evidenced | Not determinable; `README.md` L6 declares "role checks" in the plural but no second role or refusal path appears | `README.md` L6 |

Authorization control gaps that follow directly from the evidence: there is no `403` path anywhere, so an authenticated-but-forbidden decision is unexercised and its status code unrecorded; the listing returns every record in `PROJECTS` with no per-owner filtering property asserted (`test_api.py` L22), so any admitted caller sees all projects; and no field-level restriction, admin role, tenancy or ownership check on an individual project is evidenced. A consumer integrating today cannot know whether a second role would be refused on `POST /projects` or merely on some unlisted operation.

**Figure 6.3.4 — Authorization decision sequence.** The exempt probe, the failing path, and the admitted path, in that order.

```mermaid
sequenceDiagram
    autonumber
    participant C as Caller
    participant A as C-1 route dispatch
    participant G as C-2 guard
    participant H as Handler
    C->>A: GET /health with no Authorization header
    A->>H: route matched, guard not applied
    H-->>C: 200 with constant body, no state read
    C->>A: GET /projects with no Authorization header
    A->>G: request carries no credential
    G-->>C: 401, body and challenge header not asserted
    Note over G: The store is never reached on this path
    C->>A: GET /projects with Authorization Bearer owner-token
    A->>G: request carries a bearer credential
    G->>H: role owner resolved, request admitted
    H-->>C: JSON array of project records
```

#### 6.3.3.4 Rate Limiting Strategy

No rate limiting strategy exists at any layer. A term sweep of both files for `429`, `throttle`, `quota`, `retry-after` and rate-limit headers returns no match; the single occurrence of the word `rate` in the repository is part of "deliberately" in `README.md` L8.

| Control | Present | Consequence for a caller | Evidence |
|---|---|---|---|
| Request-rate limit per caller or token | No | Any admitted caller may issue unbounded requests; nothing measures or bounds request rate | Term sweep |
| Concurrency or connection limit | No | No bulkhead, worker cap or queue depth exists to shed or delay work | §6.1.3.3 |
| Quota or usage cap on an operation | No | The listing returns the full collection on every call with no cost control | `test_api.py` L22 |
| Rate-limit signalling headers | No | A client receives no `429`, `Retry-After` or quota header to react to | Term sweep |
| Client backoff guidance | No | No documentation states retry or backoff behaviour | `README.md`; §6.3.3.6 |

The project does declare a "simulated billing limit" (`README.md` L7) backed by the counter `USAGE["used"]` (`test_api.py` L2, L11). It must not be read as a rate limiter: a billing quota meters consumption of a business capability, whereas a rate limit protects the transport, and no increment, threshold, rejection path or `429` is evidenced for `USAGE` in either file. If the capability exists at all inside the missing module, it would still refuse or meter a business operation rather than bound request frequency.

The exposure this leaves is real but contained by contract. An unthrottled API served on a socket is trivially saturated by a single client, yet `README.md` L31 forbids deployment and L25–L28 restricts operation to a local, environment-free review. Any integration of this service beyond that review would need a rate-limiting layer added — at a gateway, since the application itself has no hook for one — before the first external client was admitted.

#### 6.3.3.5 Versioning Approach

The API is unversioned in every dimension. Neither path carries a version segment — the two paths are `/health` and `/projects` (`test_api.py` L15, L19) — and no header, media type, query parameter or response field carries a version.

| Versioning dimension | Observed state | Evidence |
|---|---|---|
| Path-based versioning | Absent; no `/v1`, `/api/v1` or numeric segment appears | `test_api.py` L15, L19; term sweep for `v1`, `api/v` |
| Header or media-type negotiation | Absent; no custom `Accept` media type or version header is sent or asserted | Term sweep for accept, version |
| Query-parameter versioning | Absent; the only query-free requests are the ones asserted | `test_api.py` L15, L19, L22 |
| Deprecation signalling | Absent; no `Deprecation`, `Sunset` or `Link` header appears | Term sweep |
| Schema version in responses | Not asserted; no version field is checked in any response body | `test_api.py` L15, L21–22 |
| API version metadata in the OpenAPI document | Unreadable — the `FastAPI(...)` constructor that would set title and version lives in the absent module | `test_api.py` L2 |

The practical consequence is that a breaking change to `POST /projects` or `GET /projects` would be undetectable to a consumer until it failed. The only descriptive artifact is the generated OpenAPI document (§6.3.3.6), which in a running instance would reflect the current schema and therefore also change without notice. Because the contract is a two-field project object (`test_api.py` L21–22), the cost of the first versioning decision is low, and the natural baseline consistent with the evidence is to introduce a path prefix and an OpenAPI `info.version` together, at the same moment a second operation family is added.

#### 6.3.3.6 Documentation Standards

Documentation of the API is generated rather than written. `README.md` L18 directs the reader to `http://127.0.0.1:8000/docs`, which is the interactive documentation surface FastAPI produces from the application's route and model declarations; its content therefore depends entirely on the absent `app.main` module.

| Artifact | Status | Evidence |
|---|---|---|
| Interactive OpenAPI documentation at `/docs` | Declared, and the documented entry point for reviewers | `README.md` L18 |
| Machine-readable schema at `/openapi.json` | Framework default; not asserted in the repository, and not confirmable as undisabled without the module | FastAPI documentation |
| Alternative documentation UI at `/redoc` | Framework default, same limitation | FastAPI documentation |
| Operation summaries, descriptions and response models | Unreadable; no docstring, model or description appears in the tracked files | Full-file read of both artifacts |
| Hand-written API reference in the README | Absent; the README describes capabilities in prose and never lists an endpoint, payload or status code | `README.md` L5–L9 |
| Usage examples for integrators | Absent, apart from the three requests inside the test suite | `test_api.py` L15–26 |
| Changelog or change policy | Absent | Full-tree scan |

Three limits on documentation quality follow from that table. First, no field-level schema, example payload or error catalogue exists in any artifact a reader can open; the only examples in existence are the literal requests in `test_api.py`. Second, the generated documentation cannot be inspected from this checkout, because `fastapi` is not installed and `app.main` is absent, so `/docs` cannot be served. Third, the suite is the closest thing to a documentation-standard enforcement mechanism the repository has: three assertions that pin a body, a status code and a credential requirement. That is a contract test suite with no coverage of the error surface, which means the published documentation and the tested behaviour can diverge without any check failing.


### 6.3.4 Message Processing

The only message the system processes is the inbound HTTP request and the response it returns. There is no broker, queue, topic, subscription, stream, scheduler or background job anywhere in the repository, and neither tracked file imports an asynchronous library. `README.md` L9 removes external services, and the test suite drives the application synchronously, one request at a time, through a single client (`test_api.py` L4).

| Asynchronous mechanism | Present | Evidence |
|---|---|---|
| Message broker or queue | No | Term sweep for broker, queue, rabbitmq, kafka, sqs, celery — zero matches |
| Stream processor | No | Term sweep for stream, topic, partition, offset, consumer group — zero matches |
| Scheduled or background job | No | Term sweep for cron, scheduler, worker, background — zero matches |
| Event emission or webhook | No | Term sweep for event, publish, subscribe, webhook, callback — zero matches |
| Batch or ETL job | No | No data file, seed script or import/export path exists |
| Server-sent events or WebSocket push | No | No streaming response type or socket route is evidenced; the only responses are single JSON bodies |

#### 6.3.4.1 Event Processing Patterns

| Pattern | Present | Consequence |
|---|---|---|
| Publish/subscribe or topic fan-out | No | No consumer can subscribe to project creation; the only way to observe change is to poll `GET /projects` |
| Domain event emission on state change | No | A successful `POST /projects` produces a response and a stored record, and nothing else | 
| Transactional outbox or change feed | No | No durable record of a change exists to feed a downstream system |
| Webhook or callback notification | No | No outbound request of any kind is made, so no external party is ever informed of a change |
| Background task dispatched after the response | No | No `BackgroundTasks` usage, task queue or worker appears in either artifact |
| Event-driven invalidation | No | There is no cache to invalidate (§4.4.3) and no subscriber to notify |

The nearest thing to an event in this system is a process lifecycle event. The documented run mode uses `uvicorn ... --reload` (`README.md` L16), so saving a source file restarts the process and silently discards every record in `PROJECTS`, `TASKS` and `USAGE` (`README.md` L9). That is an operational restart with a data consequence, not application event processing, and it carries no message contract — no consumer is informed and no replay is possible. §4.3.3 records the same absence in the process-flow framing.

The integration consequence deserves emphasis because it shapes how any client must be written. Project state changes are observable only by re-reading `GET /projects` (`test_api.py` L22); there is no push channel, no change marker, no version field and no timestamp to detect that a poll returned new data. A polling integrator can determine that the collection changed only by comparing payloads.

#### 6.3.4.2 Message Queue Architecture

No queue architecture exists. A sweep of both files for queue, broker, topic, producer, consumer, dead-letter, retry queue and acknowledgement returns no match, and the repository contains no configuration file in which a queue endpoint could be declared.

| Queue element | Present | Consequence |
|---|---|---|
| Broker, queue or topic | No | Messages are delivered directly to the handler by the ASGI dispatcher | 
| Producer and consumer roles | No | The caller is the producer; the handler is the consumer; neither is decoupled from the other |
| Delivery guarantee | None stated | A request that fails in flight is simply lost; no redelivery, replay or ordering guarantee exists |
| Acknowledgement and negative acknowledgement | No | Acknowledgment is implicit in the HTTP response; there is no separate acknowledgement channel |
| Dead-letter or poison-message path | No | A request the handler cannot process leaves no record anywhere |
| Backpressure or queue depth bound | No | Nothing queues, so nothing can buffer, shed or delay work (§6.3.3.4) |

The message model that does exist is a single request/response exchange with no intermediary. One message enters, is authenticated, parsed, applied to in-memory state, and answered with one message; the exchange is complete when the response is written, and nothing about it survives the connection.

**Figure 6.3.5 — Request and response message flow.** The single synchronous exchange the system processes, with the message infrastructure it does not have.

```mermaid
flowchart LR
    subgraph Producer["Message producer"]
        P1["Caller issues one HTTP request"]
    end
    subgraph Channel["Synchronous channel - no queue"]
        Q1["TCP connection to uvicorn<br/>or in-process ASGI call"]
        Q2["Route match by path and verb"]
    end
    subgraph Processing["Message processing"]
        M1["Credential check"]
        M2["Body parse and validation"]
        M3["Handler execution against PROJECTS"]
        M4["Response serialization"]
    end
    subgraph Outcome["Outcomes"]
        O1["200 with JSON payload"]
        O2["401 without state access"]
        O3["Framework error, not asserted"]
    end
    subgraph Absent["Message infrastructure that does not exist"]
        N1["No broker or topic"]
        N2["No queue or subscription"]
        N3["No dead-letter path"]
        N4["No automatic re-send"]
        N5["No offset or replay"]
    end
    P1 --> Q1
    Q1 --> Q2
    Q2 --> M1
    M1 -->|"credential admitted"| M2
    M2 --> M3
    M3 --> M4
    M4 --> O1
    M1 -->|"credential absent"| O2
    M2 -.->|"validation failure not asserted"| O3
    M3 -.->|"handler exception not asserted"| O3
    Q1 -.->|"delivered directly, never staged"| N1
    Q1 -.-> N2
    O3 -.->|"no dead-letter destination"| N3
    P1 -.->|"no re-send by the server"| N4
    M3 -.->|"no record from which to replay"| N5
```

#### 6.3.4.3 Stream Processing Design

| Stream property | Present | Evidence |
|---|---|---|
| Stream source, topic or feed | No | No stream client, subscription or topic appears in either file |
| Windowing, aggregation or watermark | No | No aggregation logic is evidenced; the listing is a plain read of the whole collection |
| Offsets, checkpoints or consumer groups | No | No offset, checkpoint or group identifier exists |
| Exactly-once or at-least-once semantics | Not applicable | No stream exists to which a delivery semantic could attach |
| Backpressure handling | No | No buffer, window limit or flow control exists |
| Streaming response to a client | No | Every response is a single JSON body; no chunked, event-stream or WebSocket response is evidenced |

The only quantity that resembles a running count is `USAGE["used"]` (`test_api.py` L2, L11), a single in-memory number reset to `0` by the test hook. It is not a stream aggregate: nothing increments it in evidence, no window or period is associated with it, and no consumer reads it.

#### 6.3.4.4 Batch Processing Flows

No batch job exists: no scheduler, no cron entry, no seed or fixture data file, no import or export path, no reconciliation run and no bulk operation on the API. Two sequential multi-step runs are defined operationally, and both are documented in §4.3.4 rather than restated here: the bootstrap sequence in `README.md` L11–L18 and the test-run sequence invoked as `pytest -q` (`README.md` L22). Neither is a batch data flow — one provisions a process, the other exercises assertions — and in this checkout both stop early, because `requirements.txt` and the `app` package are absent.

| Batch attribute | Position | Consequence |
|---|---|---|
| Job scheduling or triggering | None | No periodic or on-demand job exists to schedule |
| Bulk data ingestion or export | None | Records can only be created one at a time through `POST /projects` (`test_api.py` L19) |
| Idempotent re-run | Not applicable | Nothing to re-run; the harness reset is destructive rather than replayable |
| Partial-failure handling or resume | None | No checkpoint exists for a multi-step run to resume from |
| Bulk state operation in evidence | One, and it is not a batch job | `setup_function` clears both collections and zeroes `USAGE["used"]` before each test (`test_api.py` L8–11); it is unreachable over the API and destroys rather than processes data |

The absence of a bulk path is itself an integration constraint: seeding a running instance requires issuing one create request per record, and clearing it requires a process restart, because no delete, reset or import operation is exposed.

#### 6.3.4.5 Error Handling Strategy

Error handling is the thinnest part of the integration contract. Exactly one failure is defined: a project-route request without an `Authorization` header is refused with `401` before any store access (`test_api.py` L26). Every other failure is unrecorded, and its behaviour would be whatever the framework's defaults produce.

| Failure | Detection | Response | Recovery available |
|---|---|---|---|
| Missing credential on a project route | Guard reads the `Authorization` header | `401`, asserted; body not asserted | Caller must resend with a valid header; no guidance is issued |
| Malformed, unknown or expired credential | Not determinable | Not asserted; no `403` or `422` appears anywhere in the repository | None defined; the caller learns only from the status code |
| Missing or invalid request body on create | Handler or framework validation | Not asserted; a validation failure is unexercised | None defined; no documented error envelope exists |
| Unknown path or wrong verb | Routing | Not asserted; no `404` or `405` contract is recorded | None defined |
| Handler raises during processing | None in application code | Not asserted; framework default only, with no application envelope | None: no transaction boundary exists, so a record may be partially applied and there is no rollback (§4.4.4) |
| Restart or process death mid-request | Outside the application | No response; connection drops | Total loss of in-memory state; no replay or journal (§6.1.4) |

| Error-handling pattern | Present | Consequence |
|---|---|---|
| Server-side retry or backoff | No | Not needed for inbound requests, and there are no outbound calls to retry |
| Client retry safety | No | `POST /projects` is not idempotent — a retried create yields a second record, since no idempotency key or uniqueness rule on `name` exists |
| Circuit breaker or dependency timeout | No | No outbound dependency exists to fail (§6.1.2.4) |
| Compensation or rollback | No | No transaction or compensating action is evidenced |
| Error logging, metrics or alerting | No | No logger, counter, exporter or alerting configuration appears in either file; failures are visible only to the caller |
| Correlation identifier in error responses | No | No request identifier or trace header is emitted, so a caller cannot reference a failure to the operator |

Three properties define the strategy in practice. It is **fail-fast on admission**: the one implemented check rejects an unauthenticated request before the data tier is touched, which is the cheapest possible containment. It is **silent on everything else**: with no logging, metrics or error envelope in evidence, a failure leaves a status code on the caller's side and nothing on the server's. And it is **unsafe under retry**, because creation has neither idempotency nor a uniqueness constraint, so an integrator that retries on timeout or on an unobserved failure duplicates data — the reason any future retry policy would have to be introduced together with an idempotency mechanism rather than before it.


### 6.3.5 External Systems

There are no external systems. This sub-section records each category of external counterparty the integration architecture would normally describe, states its absence with the evidence for it, and then inventories the only external dependencies the system does have — the language runtime and the Python packages its framework and test suite require.

#### 6.3.5.1 Third-Party Integration Patterns

| Counterparty category | Present | Evidence of absence |
|---|---|---|
| Identity provider or federation service | None; the bearer credential is a static literal resolved in process | `README.md` L6, L31; `test_api.py` L5; §3.4.1 |
| Payment or billing provider | None; billing is a "simulated billing limit" over the in-memory counter `USAGE["used"]` | `README.md` L7; `test_api.py` L2, L11 |
| Email, SMS or notification provider | None; no message is ever sent to any party | Term sweep for smtp, sendgrid, twilio, ses |
| Observability or error-reporting backend | None; no agent, exporter or DSN appears | Term sweep for sentry, datadog, prometheus, otel |
| Object or blob storage | None; records live only in the process heap | `README.md` L9 |
| Messaging or event service | None | §6.3.4.2 |
| Analytics, search, geolocation or AI service | None | Term sweep of both files |
| Cloud provider SDK or managed runtime | None; no SDK import, region, bucket or credential chain appears | `test_api.py` L1–2 |

Classified by integration style, the system uses exactly one pattern and no other:

| Integration style | Used | Basis |
|---|---|---|
| API-led, synchronous request/response | Yes, inbound only | `test_api.py` L15–26 |
| Event-driven or publish/subscribe | No | §6.3.4.1 |
| File transfer or shared-filesystem exchange | No | No data file exists in the repository |
| Shared database between systems | No | There is no database, and the data tier is process-local |
| Batch ETL or scheduled reconciliation | No | §6.3.4.4 |
| Remote procedure call beyond HTTP/JSON | No | No gRPC, GraphQL, SOAP or message-RPC artefact appears |

Three substitutes replace the third parties a comparable service would integrate, and each is worth naming so that the substitution is not mistaken for an integration. A literal demo token stands in for an identity provider (`test_api.py` L5). An in-memory counter stands in for a metering or billing service (`README.md` L7). And a generated `/docs` page stands in for a versioned, hosted API reference (`README.md` L18). Each is a local mechanism carrying the same name as a remote capability, and none crosses the process boundary.

#### 6.3.5.2 Legacy System Interfaces

No legacy interface exists. Neither tracked file references SOAP or WSDL, EDI or X12, fixed-width or delimited record layouts, FTP or SFTP, IBM MQ or other enterprise messaging, CORBA, database links or a mainframe connector; the sweep returns zero matches for every one of those terms.

| Legacy integration mechanism | Present | Consequence |
|---|---|---|
| SOAP, XML-RPC or WSDL-described service | No | No XML payload, envelope or schema appears anywhere |
| EDI, X12 or other fixed-format interchange | No | No record layout, delimiter or interchange file exists |
| File drop over FTP or SFTP | No | No host, credential or directory is referenced |
| Enterprise message queue bridge | No | No broker of any kind exists (§6.3.4.2) |
| Screen-scraping or terminal emulation adapter | No | No adapter, driver or session configuration appears |
| Adapter, facade or anti-corruption layer in code | No | The only module surface evidenced is `app.main` exporting `app`, `PROJECTS`, `TASKS`, `USAGE` (`test_api.py` L2) |

The absence is structural rather than an omission. The project is a synthetic fixture created to be self-contained (`README.md` L3, L25–L28) with no predecessor system in its history: the repository's two commits introduce the documentation and the test suite and nothing else, and no file was ever deleted. There is therefore no legacy estate to bridge, and no adapter layer whose absence would later have to be paid for.

#### 6.3.5.3 API Gateway Configuration

No gateway exists between the caller and the application. Requests reach the `uvicorn` listener directly at the documented loopback origin (`README.md` L16, L18), and the repository contains no proxy, ingress, container or orchestrator configuration in which a gateway could be declared — a sweep for `nginx`, `kong`, `apache`, `traefik`, `envoy`, `gateway` and `proxy` returns no match, and the tree holds only two files.

| Gateway function | Position in this system | Where the concern lands instead |
|---|---|---|
| Request routing and path rewriting | None | Handled inside C-1 by route matching on path and verb (`test_api.py` L15, L19) |
| TLS termination | None | The documented origin is plain `http` on loopback; no certificate or TLS setting exists (`README.md` L18) |
| Authentication offload | None | Authentication is in-application, in C-2 (`test_api.py` L5, L26) |
| Rate limiting and quota enforcement | None, at any layer | Absent entirely (§6.3.3.4) |
| Request and response transformation | None | Serialization is done by C-1 (`test_api.py` L21–22) |
| Egress control and egress logging | Not applicable | The application makes no outbound call (§6.3.5.1) |
| Access logging, metrics and tracing | None | No log format, metric or trace header is configured |
| Server and worker configuration | None beyond the documented command | `uvicorn app.main:app --reload` runs a single development process with a file watcher; no worker count, timeout or host binding is configured (`README.md` L16) |

Two consequences follow. Every edge concern that a gateway would centralise has either moved into the application (routing, serialization, authentication) or is absent (TLS, rate limiting, observability) — so the application is the entire edge, and any integration of this service beyond a local review would require inserting a gateway in front of it rather than configuring an existing one. And because the documented run mode is a development server with `--reload`, the served deployment has no production server configuration at all: a single process, a watcher, and no supervision.

#### 6.3.5.4 External Service Contracts

No external service contract exists, because there is no external service. The only agreement the system participates in is with its caller, and that agreement is defined by three assertions rather than by a published document.

| Contract | Counterparty | Terms it fixes | Evidence |
|---|---|---|---|
| Health probe contract | Any caller, unauthenticated | Body exactly `{"status": "ok"}`; status code not asserted | `test_api.py` L14–15 |
| Project creation contract | Caller holding an owner bearer token | JSON body with `name`; `200` response echoing `name` and carrying an `id` | `test_api.py` L19–21 |
| Project listing contract | Caller holding an owner bearer token | JSON array whose index `0` is the most recently created record; `401` without a credential | `test_api.py` L22, L26 |
| Documentation surface | Reviewer with a browser | Generated documentation reachable at `/docs` on the running instance | `README.md` L18 |

Absent from every one of those agreements: a service-level objective, an availability or latency commitment, a deprecation or notice period, a support or escalation channel, a data-processing or retention term, a version negotiation rule, and an authentication agreement describing token lifetime or rotation. §4.7 records the same absence from the timing perspective. No machine-readable schema is committed either — there is no OpenAPI document, JSON Schema or example payload file in the repository — so the contract exists only as assertions plus whatever `/docs` renders at runtime, and a consumer cannot diff one version of the contract against another.

#### 6.3.5.5 External Dependency Inventory

The system's external dependencies are build-time and runtime software packages, not services. The repository declares none of them with a version: `README.md` L15 names a manifest, `requirements.txt`, that is absent from every commit, so no pin, hash, index or registry constraint can be verified. The installed environment observed in this checkout is recorded separately and is not evidence of what the project intends.

| Dependency | Role in the system | Declared in the repository | Observed state |
|---|---|---|---|
| Python interpreter | Language runtime; the documented setup creates a virtual environment | `README.md` L13 (`python -m venv .venv`) | 3.12.3 present |
| `fastapi` | Web framework providing the ASGI application object, routing, validation, serialization and the `/docs` surface | `README.md` L3 (prose); `test_api.py` L1 (import) | **Not installed** in this checkout |
| `uvicorn` | ASGI server named in the documented start command | `README.md` L16 | 0.56.0 present in the environment |
| `pytest` | Test runner for the suite | `README.md` L22 | 9.2.0 present in the environment |
| `starlette` | ASGI toolkit beneath the framework; the layer that dispatches requests | Not named in either file | 1.10.0 present in the environment |
| `pydantic` | Data validation and settings layer used by the framework for request and response models | Not named in either file | 2.14.2 present in the environment |
| `httpx` | HTTP client backing `fastapi.testclient.TestClient` | Not named; implied by `test_api.py` L1 | 0.28.1 present in the environment |
| `anyio` | Async compatibility layer beneath the server and test client | Not named in either file | 4.16.0 present in the environment |
| `requirements.txt` | The manifest that would pin all of the above | Named by `README.md` L15 | **Absent** from the repository |

| External service category | Count | Consequence for an integrator |
|---|---|---|
| Data stores and caches | 0 | Nothing to provision, connect to, or secure |
| Message brokers and queues | 0 | No asynchronous channel to subscribe to |
| Identity providers | 0 | The only credential is a static literal in the test module |
| Observability backends | 0 | Failures are visible only as HTTP status codes returned to the caller |
| Cloud platforms and managed runtime services | 0 | Nothing billable, regional or credential-bearing exists |
| CI or deployment systems | 0 | No pipeline or deployment manifest is present |

The dependency posture is therefore unusual in one specific way and it matters for integration: the system has **no external runtime dependency at all**, but it also **cannot be started**, because the framework it needs is neither installed nor pinned. An integrator receiving this repository must supply `fastapi` and a manifest of their own before the documented contract can be exercised — and should treat the versions listed above as an observation of one environment rather than a compatibility statement the project makes.


### 6.3.6 References

- `README.md` — the only documentation artifact. Established the framework and single-process run mode (`uvicorn app.main:app --reload`, L16), the loopback documentation origin `http://127.0.0.1:8000/docs` (L18), the absence of any external database or service and the in-memory data tier (L9), the bearer-token and role-check scheme (L6), the declared task, membership and "simulated billing limit" capabilities (L7), the deliberately shallow test suite (L8), the environment-free, self-contained operating contract (L25–L28), and the prohibition on deployment with real credentials (L30–L31).
- `test_api.py` — the executable specification and the sole source of every asserted integration fact: the `fastapi.testclient` and `app.main` import surface (L1–2), the in-process `TestClient(app)` transport (L4), the static owner bearer credential (L5), the per-test state reset (L8–11), and the four asserted route behaviours — health body (L14–15), create with `200` and name echo (L19–21), list with the created record at index `0` (L22), and `401` without a credential (L25–26).
- `app.main` (module `app`) — named by `test_api.py` L2 and `README.md` L16 as the sole deployable unit holding the application object, the routes, the guard and the three in-memory containers. Absent from every commit, which bounds the confidence of every claim about route decorators, the guard's implementation, the OpenAPI metadata and any error envelope in this section.
- Repository root (path `""`) — contained exactly two tracked files and no sub-folders, establishing that no gateway, proxy, container, orchestrator, CI, manifest or schema file exists in the checkout.
- `__pycache__/` and `.pytest_cache/` (untracked) — held only compiled artifacts of the test module and a recorded collection failure (`lastfailed`: `{"test_api.py": true}`), confirming that no application code was ever compiled or imported in this checkout.
- Repository history (`git ls-tree -r HEAD`, `git log --all --diff-filter=A`, `git fsck --lost-found`, `git branch -a`) — two commits on a single `main` branch, no file ever added beyond `README.md` and `test_api.py`, none ever deleted, no dangling objects, no tags and no stashes; establishes that no integration code, configuration or legacy adapter once existed.
- [web] FastAPI — *Metadata and Docs URLs* (https://fastapi.tiangolo.com/tutorial/metadata) and the *FastAPI class reference* (https://fastapi.tiangolo.com/reference/fastapi): confirmed the framework defaults `docs_url='/docs'`, `redoc_url='/redoc'` and `openapi_url='/openapi.json'` used to classify the documentation surface in §6.3.3.6 as framework-provided rather than project-written.
- [web] FastAPI — *Response Status Code* (https://fastapi.tiangolo.com/tutorial/response-status-code) and *Testing* (https://fastapi.tiangolo.com/tutorial/testing): confirmed that `200` is the default success code unless `status_code=201` is declared, which explains the asserted `200` on project creation, and that `TestClient` is the in-process client used by the suite.
- [web] FastAPI — *Security Tools reference* (https://fastapi.tiangolo.com/reference/security) and `fastapi/security/http.py`: confirmed that a security dependency in its default error-raising mode returns `401` with `WWW-Authenticate: Bearer`, and that a plain required header parameter instead yields `422`; this is the basis for the inference in §6.3.3.2 that the guard raises the unauthenticated response itself.
- No web source was used to establish repository behaviour. Every statement about the system derives from the two tracked files, the repository history and the recorded runtime observation that `fastapi` is absent and `app.main` cannot be imported.


## 6.4 Security Architecture

### 6.4.1 Security Scope and Determination

The security surface of this system is one mechanism wide. `README.md` L6 describes "a small project/task API with authentication-like bearer tokens and role checks"; `test_api.py` L5 pins the only credential in evidence, `OWNER = {"Authorization": "Bearer owner-token"}`, and L26 pins the only refusal in evidence, `401` for a project request without that header. Nothing else in the repository performs a security function. There is no identity store, no password, no session, no cryptographic operation, no key, no secret, no audit record and no compliance artefact; a case-insensitive sweep of both tracked files returns zero matches for `jwt`, `oauth`, `session`, `cookie`, `csrf`, `hash`, `encrypt`, `tls`, `https`, `secret`, `vault`, `mfa`, `rbac`, `permission`, `audit`, `pii`, `gdpr`, `mask` and `redact`.

**Detailed Security Architecture is not applicable for this system** in every area beyond the bearer-token gate: identity management, multi-factor authentication, session management, password policy, key management, encryption at rest and in transit, data masking, audit logging and regulatory compliance have no implementation, no configuration and no declaration here. The standard practices that stand in for them are the four properties the project does state about its own use: the service is a synthetic QA fixture that **must not be deployed and must not be used with real credentials** (`README.md` L30–L31); it holds **no external database or service** and keeps all state in process memory (`README.md` L9); it must be run with **no environment configured** because it is self-contained (`README.md` L25–L28); and its only documented origin is **loopback plain HTTP** (`README.md` L18). Those four properties are the whole of the security posture, and each of the areas listed above is documented in §6.4.2–§6.4.4 as an absent control with the substitute that contains it, rather than as a design this section invents.

#### Determination by security area

| Security area | Determination | Basis |
|---|---|---|
| Authentication framework (§6.4.2) | Applicable — one static bearer credential, no lifecycle | `README.md` L6; `test_api.py` L5, L25–26 |
| Authorization system (§6.4.3) | Applicable — one role, route-scoped guard, no denial path | `test_api.py` L15 against L26; `README.md` L6 |
| Data protection (§6.4.4) | Not applicable — no cryptographic control of any kind exists | Term sweep; `README.md` L9, L18 |
| Security control matrix (§6.4.5) | Applicable — records the controls that exist and their verification state | `test_api.py`; §2.2 |
| Security zones and trust boundaries (§6.4.6) | Applicable — one trust boundary, crossing it is the entire control | `README.md` L16, L18; `test_api.py` L4 |

#### Evidence basis and the limits of review

Statements carry one of three strengths, consistent with §5.1, §6.1 and §6.3: **asserted** when `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **inferred** when it follows from the two artifacts or from framework behaviour without being shown directly. Two limits bound every claim below:

| Limit | Consequence for this section | Basis |
|---|---|---|
| The implementation module is absent | The guard's code, its parsing, the token-to-role map, any scope model, the middleware stack and the OpenAPI security metadata cannot be read. Enforcement *points* are observable from route behaviour; enforcement *mechanisms* are not | `test_api.py` L2 imports `app.main`, which exists in no commit |
| The contract is not executable here | `fastapi` is absent from the environment and `python3 -m pytest -q` fails at collection, so no security behaviour is observed live; every table cites a line rather than a run | Verified: `ModuleNotFoundError: No module named 'fastapi'` |

Where a framework default is needed to explain an observation it is labelled **inferred** and cited as a framework fact, never as repository evidence. The security architecture is therefore reconstructed from one request that succeeds, one that is refused, and the prose that names the scheme.

#### Relationship to the sections that already cover this mechanism

The bearer-token gate is recorded three times in this specification at three depths, and this section extends rather than repeats those records:

| Section | What it already establishes | What §6.4 adds |
|---|---|---|
| §5.4.4 Authentication and Authorization Framework | The route × credential × role table and the guard's route-scoped, stateless properties | Identity, token, session and password lifecycle; the control matrix; the zone model |
| §6.3.3.2 and §6.3.3.3 | The credential format, the scheme, the inference that the guard raises `401` itself, and the authorization gaps | Policy statements, enforcement-point inventory, audit posture, data-protection posture |
| §3.4.1 | The demo token as the substitute for an identity provider | What an identity provider would have supplied, area by area, and where each control is absent |

#### Figure register

| Figure | Subject | Location |
|---|---|---|
| 6.4.1 | Authentication flow, including the exempt probe and the failing path | §6.4.2 |
| 6.4.2 | Authorization decision flow across the three evidenced operations | §6.4.3 |
| 6.4.3 | Security zones and trust boundaries | §6.4.6 |


### 6.4.2 Authentication Framework

Authentication is the system's most-developed security control and it is deliberately minimal: a bearer token presented in the `Authorization` header is compared inside the process against a fixed value, and a request without one is refused before any state is touched. `README.md` L6 calls the scheme "authentication-like", and that qualifier is accurate — there is no authentication library, no identity provider, no signing key and no credential lifecycle anywhere in the checkout (§3.4.1 records the same substitution from the integration side, §6.3.3.2 the credential format). What follows documents the framework that exists and, area by area, the controls that do not.

#### Authentication policy

| Policy element | Position in this system | Evidence |
|---|---|---|
| Scheme | Bearer token in the `Authorization` header; the scheme word and a single space precede the credential | `test_api.py` L5; `README.md` L6 |
| Credential set | Exactly one token, `owner-token`, mapping to the role `owner`; no second token, key or secret appears | `test_api.py` L5 |
| Protected operations | `POST /projects` and `GET /projects` | `test_api.py` L19, L22, L26 |
| Exempt operation | `GET /health`, answered with no credential | `test_api.py` L15 |
| Validation | String comparison in process; no signature, issuer, audience, expiry, revocation or introspection | Term sweep; `README.md` L6, L31 |
| Failure mode | Fail-closed: `401` before store access on the protected path | `test_api.py` L26 |
| Credential provenance | A Python literal in the test module, not a secret injected through configuration | `test_api.py` L5; no environment read exists |

#### 6.4.2.1 Identity Management

Identity is coextensive with the token string. The single principal evidenced is the holder of `owner-token` (`test_api.py` L5); it is named only by the role it carries, never by a subject identifier, user record, account, email or tenant. The stored project carries only `id` and `name` (`test_api.py` L21–L22), so no created record is attributed to a caller and no ownership field can be read back.

| Identity function | Status | Basis |
|---|---|---|
| Principal directory or user store | Absent — the only stores are `PROJECTS`, `TASKS` and `USAGE` | `test_api.py` L2, L8–11 |
| Registration, provisioning, deprovisioning | Absent — no route or function exists, and no route beyond the three evidenced ones is referenced | `test_api.py` L15, L19, L22 |
| Subject claims (issuer, audience, subject) | Absent — no claim vocabulary appears anywhere in the repository | Term sweep for issuer, audience, subject, claim |
| Identity-to-record attribution | Absent — created projects carry no author, owner or tenant field | `test_api.py` L21–L22 |
| Role assignment | Static: `owner-token` maps to `owner` inside the absent module | `test_api.py` L5, L18 |

The security consequence is precise: because identity is a constant, there is no identity lifecycle to secure. Credential rotation, revocation, suspension and deprovisioning are not missing controls that could be misconfigured — they have no subject to act on. An operator cannot revoke the owner-role caller without editing source (a constant in a test module) or restarting the process, and neither action is documented.

#### 6.4.2.2 Multi-Factor Authentication

Multi-factor authentication is absent, and structurally so. The scheme's single factor is knowledge of a static string; a sweep of both tracked files returns zero matches for `mfa`, `2fa`, `otp`, `totp`, `factor` and `enroll`. No second factor could be verified with what the repository declares: there is no user account to enrol a factor against (§6.4.2.1), no messaging or email provider through which a one-time code could be delivered (§3.4.1), and no credential store in which a shared secret could be held (`README.md` L9 keeps all state in memory and in process).

| MFA element | Status | Consequence |
|---|---|---|
| Second factor of any type | Absent | Knowledge of one constant string is sufficient for every protected operation |
| Factor enrolment or recovery | Absent | No enrolment surface, no recovery codes, no reset path |
| Step-up authentication for sensitive operations | Absent | The same credential admits creation and listing; no operation is treated as requiring more assurance |
| Authenticator or push integration | Absent | Zero matches for `authenticator`, `push`, `sms`, `device` in either artifact |

For this fixture the absence is an accepted property rather than a defect: `README.md` L31 forbids deployment and forbids real credentials, which removes the assets an MFA control would protect. Any promotion of this service beyond review would have to introduce the second factor together with the identity store it depends on, because MFA cannot be layered onto a constant string.

#### 6.4.2.3 Session Management

The service is session-less. Every request carries its own credential, is authenticated independently and shares nothing with the request that preceded it; the guard holds no per-caller state, which is what makes the `401` at `test_api.py` L26 reproducible without a prior login.

| Session control | Status | Basis |
|---|---|---|
| Session creation or login endpoint | Absent — zero matches for `login`, `logout`, `session`, `cookie` | Term sweep of both files |
| Session identifier or cookie | Absent — the only non-default header in the repository is `Authorization` | `test_api.py` L5 |
| Server-side session store | Absent — the three in-memory containers are a project store, a task store and a usage counter | `test_api.py` L2, L8–11 |
| Idle timeout, absolute timeout, renewal | Absent — no lifetime concept exists, so none can be enforced or tested | Term sweep for `timeout`, `expire`, `ttl` |
| Termination and revocation | Absent — no logout operation and no revocation list; only a process restart ends the credential's usefulness | `README.md` L16; no revocation term present |
| Session fixation and cross-site request forgery | Not applicable — no cookie or ambient credential exists to fix or to ride | `test_api.py` L5 carries an explicit header |

Session-lessness is the strongest property in the system's security posture and also the source of its largest gap. On the positive side, there is nothing to steal from a session store, no fixation window, no idle session to expire and no cookie to mark `HttpOnly` or `SameSite`; a stolen credential is replayable for as long as it stays in source, which is the trade the design makes. On the negative side, no revocation exists: the system cannot log a caller out.

#### 6.4.2.4 Token Handling

Token handling is a comparison, not a validation. The header form is fixed by the fixture at `Authorization: Bearer owner-token` (`test_api.py` L5) and accepted on both project routes; nothing in the repository shows the credential being parsed, decoded, verified or looked up. The table separates what is observed from what an external standard would require, so the two are never confused.

| Token property | Observed in this repository | External standard expectation | Conformance |
|---|---|---|---|
| Header form | `Bearer` + single space + token, as asserted on the success path | Bearer scheme per RFC 6750 §2 | Consistent, unverified for other casings |
| Integrity protection | None evidenced; the value is a literal | Signed, time-bounded token (RFC 6750 §5.2; ASVS V9) | Not met |
| Expiry and rotation | None evidenced; no freshness or lifetime | Bounded lifetime with refresh and revocation | Not met |
| Issuer and audience binding | None evidenced; no claim vocabulary exists | Issuer and audience validation | Not met |
| Rejection path | Absent credential yields `401`; body and headers unasserted | `401` with a `WWW-Authenticate: Bearer` challenge (RFC 6750 §3; RFC 9110 §15.5.2) | Undetermined — the status matches, the challenge is unrecorded |
| Rejection of malformed or unknown tokens | Not asserted anywhere; the suite never sends a bad token | `401` with `error="invalid_token"` (RFC 6750 §3.1) | Unverified |
| Transport protection | No TLS; the documented origin is plain `http` on loopback | TLS on every credentialed hop (ASVS V12) | Not met, and contained by loopback-only operation |

Two facts about how the credential reaches the code deserve emphasis. First, the token is a constant in the test module, not a secret supplied at runtime — the repository contains no settings module, no environment read and no secret reference, and `README.md` L25–L28 requires that no environment be configured. Second, `README.md` L31 states in terms that the tokens are demo values and that real credentials must not be used, which is the control that keeps a constant credential from becoming a leaked secret.

The rejection semantics rest on one assertion. `401` for an absent header (`test_api.py` L26) rather than the `422` a plain required header parameter would produce is the basis of the inference already recorded in §6.3.3.2: the guard raises the unauthenticated response itself, or uses a security dependency in its default error-raising mode. Which of those it is cannot be read, and neither can whether a challenge header accompanies the response.

#### 6.4.2.5 Password Policies

Password policies are not applicable. No password, passphrase, digest, salt or password-derived secret exists anywhere in the repository: a sweep of both tracked files returns zero matches for `password`, `passwd`, `hash`, `salt`, `bcrypt`, `argon`, `login` and `reset`. Identity is asserted by possession of a static token rather than proven through a shared secret, so there is no credential to compose, rotate, lock out or breach.

| Password control | Status | Why the control has no subject |
|---|---|---|
| Composition, length and breach-list rules | Not applicable | No password is ever set or verified |
| Hashing and salting at rest | Not applicable | No credential material is stored; the token is a literal in source (`test_api.py` L5) |
| Lockout, throttling and backoff | Not applicable | No online guessing surface exists in evidence; there is no login route |
| Reset and recovery workflow | Not applicable | No account, no recovery channel and no email or SMS provider (`§3.4.1`) |
| Password change audit | Not applicable | No change can occur; the value is a constant |

The standard practice that replaces the whole area is the one the README states: demo credentials only, no real credentials, no deployment (`README.md` L30–L31). A password policy would become applicable only if a real identity store were introduced, and at that point the control would belong to the identity provider rather than to this service (§3.4.1).

#### Authentication flow

The diagram follows one request from arrival to admission, and separates the asserted paths from the ones the repository leaves undetermined.

**Figure 6.4.1 — Authentication flow.**

```mermaid
flowchart TD
    Start["Request arrives at C-1 application object"] --> Route{"Path is a registered route?"}
    Route -->|"GET /health"| Exempt["Credential-exempt probe<br/>asserted test_api.py L15"]
    Route -->|"POST /projects or GET /projects"| Hdr{"Authorization header present?"}
    Hdr -->|"absent"| Refuse["401 response<br/>asserted test_api.py L26<br/>challenge header unrecorded"]
    Hdr -->|"present"| Form{"Header form is Bearer plus one space?"}
    Form -->|"malformed - no assertion exists"| Undetermined["Status code undetermined<br/>zero hits for 403 and 422 repository-wide"]
    Form -->|"Bearer owner-token"| Compare["Literal compared in process<br/>no signature, issuer, audience or expiry"]
    Compare -->|"match"| Admit["Role owner resolved<br/>handed to C-2 authorization"]
    Compare -->|"mismatch - inferred only"| Undetermined
    Exempt --> Ok["200 with constant body status ok"]
    Admit --> Next["Continue at Figure 6.4.2"]
    Ok --> Client["Caller receives response"]
    Refuse --> Client
    Undetermined --> Client
    Next --> Client
    Silent["No log, metric, trace or audit record on any path"] -.-> Client
```

Read across the figure, the gate has two outcomes it can prove and one it cannot. An absent credential is refused before any store is reached, which is the cheapest correct containment available; a valid credential is admitted and its role passed forward; and every malformed or unrecognised credential falls into a branch the repository never exercises, whose status code, body and challenge header are all unrecorded.


### 6.4.3 Authorization System

Authorization is a single binary gate applied per route. A request that carries the owner credential is admitted to every project operation, and a request that carries no credential is refused; between those two outcomes there is nothing. `README.md` L6 declares "role checks" in the plural, but one role, one credential and one refusal are all that any artifact shows, and the string `403` appears nowhere in the repository — so an authenticated caller who lacks a required role is a case the system has never expressed.

#### Authorization policy

| Policy element | Position in this system | Evidence |
|---|---|---|
| Model | Role-based, with a single role `owner` resolved from the presented token | `test_api.py` L5, L18; `README.md` L6 |
| Scope of enforcement | Route-scoped: the two project routes are gated, the health probe is not | `test_api.py` L15 against L26 |
| Decision outcome | Binary: admitted, or `401` when no credential is presented | `test_api.py` L19–22, L26 |
| Denial for insufficient role | Not implemented in evidence; no `403`, no wrong-role test, no second role | Term sweep; §2.2 F-004-RQ-005 |

#### 6.4.3.1 Role-Based Access Control

The role model has one node. `owner` is the only role named anywhere in the repository, and it is the role the single evidenced credential carries (`test_api.py` L5, L18). No hierarchy, inheritance, administrative role, tenant role or read-only role exists: a sweep of both files returns zero matches for `admin`, `viewer`, `editor`, `member` as a role value, `superuser`, `tenant` and `scope`.

| Role | Credential | Operations permitted | Evidence |
|---|---|---|---|
| `owner` | `Bearer owner-token` | Create a project; list projects | `test_api.py` L5, L19–22 |
| Any other role | None evidenced | Undetermined — no second role, credential or refusal exists | `README.md` L6 names checks in the plural only |

Two properties follow, one favourable and one not. Favourable: with one role, there is no privilege-escalation path *between* roles to reason about, no role-assignment interface to abuse and no inheritance chain to misconfigure. Not favourable: the system cannot express least privilege at all, because the same credential creates and lists, and the absence of a denial path means a future second role would have no tested, documented refusal behaviour to inherit.

The role is also not stored. It is derived inside the absent module from the literal token, so there is no role table, no assignment record and no administrative surface through which a role could be granted or withdrawn. Whether role resolution happens before or after request-body parsing is unreadable, which matters for a create request that is malformed *and* unauthenticated: the order determines whether the caller learns about the credential first or the body first.

#### 6.4.3.2 Permission Management

There is no permission model, and therefore nothing to manage. No permission string, scope, entitlement, capability, policy document, policy engine or rule file appears in either tracked file; the authorization decision is not parameterised by anything the caller can request.

| Permission concept | Status | Consequence |
|---|---|---|
| Permission identifiers or scopes | Absent — zero matches for `scope`, `permission`, `entitlement` | Permission is implicit in route registration, not declared anywhere inspectable |
| Grant, revoke or delegate | Absent — no administrative operation exists | A caller's authority cannot change without a source edit or a restart |
| Policy language or external decision engine | Absent — no OPA, Cedar, Rego or equivalent reference exists | The decision rule lives inside the absent module's code |
| Field- or attribute-level permission | Absent — no field is restricted; the whole record is serialized | Any admitted caller sees every field of every project |

The nearest thing to a managed permission is the mapping from the constant `owner-token` to the `owner` role ($6.4.2.1). It is a source-level fact, not administered state, which is why this fixture is described as "authentication-like" rather than as an access-control system.

#### 6.4.3.3 Resource Authorization

Authorization is decided per operation, never per resource. There is no path parameter anywhere in evidence — the only two paths are `/health` and `/projects` (`test_api.py` L15, L19, L22) — so no request addresses an individual project and no object-level check can exist. The listing returns the entire collection, and the assertion at `test_api.py` L22 indexes element `0` without any claim about which caller created it.

| Resource-authorization question | Answer in evidence | Basis |
|---|---|---|
| Is a single resource addressed by identifier? | No route does so; no `/projects/{id}` form exists | `test_api.py` L15, L19, L22 |
| Is the listing filtered to the caller's own records? | No — every record in `PROJECTS` is returned | `test_api.py` L22 |
| Does team membership constrain access? | Not asserted; membership is declared only by name and has no store, route or field | `README.md` L7; §2.2 F-006-RQ-002 |
| Is there an ownership field to authorize against? | No — stored projects carry `id` and `name` only | `test_api.py` L21–L22 |

The practical consequence is that a single admitted caller sees the complete project collection of the process. That is coherent for a single-credential fixture and is exactly the gap `README.md` L8 advertises as intentional for scanner evaluation; for any second caller it would be a horizontal-access defect, and closing it requires an ownership field and a per-caller filter that neither artifact declares.

#### 6.4.3.4 Policy Enforcement Points

Exactly one enforcement point exists, and its placement is the most consequential fact about the authorization design: the set of protected operations is a property of route registration, so a newly added route is public until someone attaches the guard.

| Enforcement point | Location | Enforced before state access | Evidence |
|---|---|---|---|
| Route registration (public versus protected) | C-1 application object | Determines whether any check runs at all | `README.md` L16, L18; `test_api.py` L2 |
| C-2 bearer-token and role guard | Project routes only | Yes — the `401` is returned instead of an empty or populated listing | `test_api.py` L15 against L26 |
| Data-tier access control | None | Not enforced — `PROJECTS`, `TASKS` and `USAGE` are importable module objects that any in-process code mutates directly | `test_api.py` L2, L8–11 |
| Documentation surface `/docs` | Undetermined | Not asserted; whether the generated documentation requires a credential is unrecorded | `README.md` L18 |

The third row is not a theoretical gap: the test harness demonstrates the bypass. `setup_function` (`test_api.py` L8–11) clears `PROJECTS`, clears `TASKS` and resets `USAGE["used"]` with no credential presented, because the containers are ordinary module-level objects shared with request handling (§2.2 F-008-RQ-004). Enforcement therefore exists only on the HTTP path. Any code able to import the module — another route, a background task, an interactive session — has unrestricted access to the data tier. In a single-process fixture with no untrusted in-process callers this is acceptable; in any larger system the guard's placement would have to be complemented by a service or repository boundary that does not exist here.

The default is permissive by construction, and this should be stated plainly because it inverts the usual recommendation. Because the guard is attached per route rather than applied globally with an exemption list, each new route is unprotected until it is wired, and the health probe proves the pattern: `GET /health` answers an unauthenticated caller by design (`test_api.py` L15). A deny-by-default posture would require the inverse registration — a global guard with an explicit public allow-list — and no artifact in the repository expresses that intent.

#### 6.4.3.5 Audit Logging

Audit logging is absent entirely. A sweep of both tracked files returns zero matches for `audit`, `log`, `logger`, `logging`, `record`, `history` and `event`, and no log level, destination, formatter, correlation identifier or retention setting exists because no logging configuration of any kind is present. §5.4.2 records the same absence from the observability side.

| Audit element | Status | Consequence |
|---|---|---|
| Record of an admitted request | Absent | A successful create leaves a project record with no actor and no timestamp (`test_api.py` L21–L22) |
| Record of a refused request | Absent | The `401` at `test_api.py` L26 leaves no server-side trace; the status code returned to the caller is the only evidence it occurred |
| Actor attribution on stored data | Absent | No field identifies which principal created a record |
| Correlation identifier | Absent | No request ID, trace header or session reference is emitted or accepted |
| Tamper resistance or retention | Not applicable | There is no log store to protect, truncate or retain |

What exists in place of an audit trail is `USAGE["used"]` (`test_api.py` L2, L11), an in-memory counter that the suite only ever resets. It is not an audit record: nothing in evidence increments it, it names no principal or operation, it holds a single number rather than a sequence of events, and it is lost on restart along with all other state (`README.md` L9). Under `uvicorn app.main:app --reload` (`README.md` L16) the server's own access output would appear on the console, but that is a default of the ASGI server rather than a configured audit strategy, and it records no decision the guard made. If the fixture were ever used to hold data of consequence, the absence of an audit trail would be the first control to add, because every other gap in this section would then be undetectable in operation.

#### Authorization decision flow

The diagram crosses the three evidenced operations and separates the two decisions the system can make from the one it cannot.

**Figure 6.4.2 — Authorization decision flow.**

```mermaid
flowchart TD
    In["Request reaches C-1"] --> Reg{"Route registered with the C-2 guard?"}
    Reg -->|"no - GET /health"| Public["Handler runs with no credential check<br/>asserted test_api.py L15"]
    Reg -->|"yes - project routes"| Cred{"Credential presented?"}
    Cred -->|"no"| Deny401["401 before any store access<br/>asserted test_api.py L26"]
    Cred -->|"yes"| Role{"Resolved role satisfies the route requirement?"}
    Role -->|"owner - asserted path"| Allow["Handler executes<br/>test_api.py L19 to L22"]
    Role -->|"any other role - never exercised"| Gap403["No 403 path exists anywhere<br/>decision outcome unrecorded"]
    Public --> ReadOnly["No state read or written<br/>body is a constant"]
    Allow --> AllRecords["Collection read returns every record<br/>no per-caller filtering"]
    Allow --> Attributed["Record stored with id and name only<br/>no actor field"]
    AllRecords --> NoAudit["No log, audit record or metric emitted"]
    Attributed --> NoAudit
    Deny401 --> NoAudit
    Gap403 --> NoAudit
    Bypass["In-process code imports PROJECTS, TASKS, USAGE directly<br/>test_api.py L2, L8 to L11"] -.->|"no enforcement point applies"| NoAudit
```

The two dashed-independent facts at the bottom of the figure are the ones a reader should carry away: every decision, allowed or refused, is silent, and enforcement stops at the HTTP boundary while the data tier stays open to anything inside the process.


### 6.4.4 Data Protection

No data-protection control exists in this system. There is no encryption, no key, no masking rule and no transport security: a sweep of both tracked files returns zero matches for `encrypt`, `decrypt`, `tls`, `ssl`, `cert`, `https`, `hash`, `base64`, `secret`, `vault`, `kms`, `mask`, `redact`, `pii`, `gdpr` and `retain`. The single protection the data actually has is structural rather than cryptographic — it never leaves the process' memory, and the process is documented to serve only loopback — and that is the whole of the data-protection posture.

#### 6.4.4.1 Encryption Standards

No encryption standard is applied, at rest or in transit. Records live as ordinary Python objects inside the module-level containers `PROJECTS`, `TASKS` and `USAGE` (`test_api.py` L2), which is what `README.md` L9 means by "data is held in memory"; nothing is serialized to disk, so there is no stored form that could be encrypted. In transit, the documented origin is plain `http` on `127.0.0.1:8000` (`README.md` L18) and the start command declares no certificate, key or proxy (`README.md` L16), so the `Authorization` header and every project body cross the socket in cleartext.

| Data state | Protection in evidence | Residual exposure | Evidence |
|---|---|---|---|
| In process memory | None applied; plain objects in module-level containers | Anything running in the process reads them directly, including the test hook | `test_api.py` L2, L8–11 |
| At rest on disk | No stored form exists | None created; state is lost on exit | `README.md` L9 |
| In transit | No TLS, no certificate, no proxy termination | Cleartext headers and bodies on the socket | `README.md` L16, L18 |
| In the test module | Credential stored as a plain literal | Any reader of source sees the only credential | `test_api.py` L5 |

The absence is consistent with the operating contract rather than an oversight: a fixture that must run with no environment configured (`README.md` L25–L28) has nowhere to obtain a certificate or a key, and one that must never be deployed (`README.md` L31) has no traffic to protect beyond loopback. If the service were promoted, encryption would be added at the transport edge — a gateway or server-level TLS configuration — because the application has no hook of its own for it.

#### 6.4.4.2 Key Management

There are no keys to manage. The repository contains no key material, keystore, hardware security module, cloud key service, encryption key, signing key, certificate, private key, salt or initialization vector, and no mechanism to inject one: a sweep returns zero matches for `os.environ`, `getenv`, `dotenv`, `settings` and `config`, and no `.env` file exists — the only `.env` substrings in the repository are the `.venv` directory name in `README.md` L13–L15.

| Key-management function | Status | Consequence |
|---|---|---|
| Key generation, storage, custody | Absent — no key exists, so no custody question arises | Nothing to protect, and nothing to lose |
| Rotation, retirement, destruction | Absent — no lifecycle exists | No rotation policy to violate |
| Runtime secret injection | Absent — no environment read, no settings module, no secret store | The only credential is a source literal (`test_api.py` L5) |
| Separation of duties over secrets | Not applicable | No operator holds a secret, and `README.md` L25–L28 forbids configuring one |

The credential in `test_api.py` L5 is the only secret-shaped value in the repository, and `README.md` L31 is explicit that it is a demo value and that real credentials must not be used. That declaration is the compensating control: it converts a hard-coded credential from a leak into a labelled fixture constant. Any introduction of key material would immediately require a storage and rotation mechanism the repository does not have, which is why the absence of keys is preferable to a partial key-management story here.

#### 6.4.4.3 Data Masking Rules

No masking, redaction, tokenization or field suppression is applied anywhere, and no data-classification scheme exists to drive one. A stored project carries `id` and `name` (`test_api.py` L21–L22); the `name` is caller-supplied free text, echoed verbatim in the create response (L21) and returned in full by the listing (L22), with no truncation, no character-set rule and no validation bound in evidence.

| Data element | Classification in evidence | Handling | Basis |
|---|---|---|---|
| Project `name` | Unclassified free text supplied by the caller | Returned verbatim in the response and in the listing; no masking or length limit asserted | `test_api.py` L19–L22 |
| Project `id` | Server-generated identifier, format unknown | Returned as-is; compared only to itself | `test_api.py` L22 |
| `USAGE["used"]` | Numeric counter, never exposed over HTTP in evidence | Reset only, by the test hook | `test_api.py` L11 |
| Bearer credential | Demo fixture value | Echoed nowhere; not returned in any asserted response | `test_api.py` L5, L21–L22 |

Two observations complete the picture. First, masking has no sink: because the system emits no log line and no metric (§5.4.2), there is no secondary record in which sensitive values could appear and need redaction — the response body is the only place data surfaces. Second, the absence of PII classification is a property of the fixture, not a claim about its data: nothing prevents a caller from posting personal data in a project name, and if that happened the value would sit in process memory and in the response unmasked, with no retention or erasure control (§6.4.4.5). The protective measure available today is procedural — the README's instruction to use only synthetic data and never real credentials (`README.md` L31).

#### 6.4.4.4 Secure Communication

Communication is unencrypted and unauthenticated at the transport layer, and the compensating control is scope. The only documented address is the loopback origin `http://127.0.0.1:8000` (`README.md` L18), the server is started with `uvicorn app.main:app --reload` and no host, port, certificate or TLS option (`README.md` L16), and the repository contains no proxy, gateway, ingress or orchestrator configuration in which transport security could be declared.

| Transport property | Position in this system | Consequence | Evidence |
|---|---|---|---|
| Transport encryption | None — plain HTTP on loopback | Credential and payload travel in cleartext | `README.md` L18 |
| Server identity verification | Absent — no certificate, pinning or mutual TLS | No server authentication to fail or pass | Term sweep |
| Reachability | Documented for the local host only; no host binding or exposure configuration exists | Exposure is bounded by the operator's machine, not by a control | `README.md` L18, L25–L28 |
| Cross-origin access | No CORS middleware or allowed-origin list; browser default applies | A browser at another origin cannot read responses by default | Term sweep for `cors`, `origin` |
| Header and body confidentiality | Not protected in transit; no compression or content-encoding configured | Nothing to leak through compression side channels, and nothing encrypted either | `test_api.py` L19–L22 |

This is the one place where an absent control is contained by a documented boundary rather than merely missing. Loopback-only operation means the cleartext exposure exists between two objects on the same host, and `README.md` L25–L28 keeps the fixture inside a review workflow with no environment and no exposure — which is exactly why the absence is tolerable here and would be unacceptable for any deployment that left the host. The rule for any promotion is unambiguous: terminate TLS in front of the application, because the application itself offers no place to configure it.

#### 6.4.4.5 Compliance Controls

No compliance framework, certification, control mapping, policy document, data-processing agreement or regulatory statement exists in the repository. A sweep of both tracked files returns zero matches for `gdpr`, `ccpa`, `hipaa`, `pci`, `sox`, `iso`, `soc`, `compliance`, `regulation`, `consent`, `retention`, `erasure` and `data subject`. The project does make one compliance-relevant statement, and it is a scope exclusion rather than a control: `README.md` L30–L31 declares the service a synthetic QA fixture, not a production application, that must not be deployed and must not be used with real credentials.

| Compliance obligation | Applicability | Position in evidence |
|---|---|---|
| Personal-data protection and lawful basis | Not applicable — no personal data is collected, and the fixture forbids real credentials | `README.md` L30–L31; no PII term appears |
| Retention, archival and deletion schedules | Not applicable — retention is the process lifetime; restart destroys all state, and no delete operation exists | `README.md` L9; zero matches for `delete`, `retention` |
| Data-subject access or erasure | Not implementable — no route returns or removes an individual record | `test_api.py` L15, L19, L22 |
| Payment-card or health data handling | Not applicable — billing is a simulated in-memory counter with no payment provider | `README.md` L7; `test_api.py` L11 |
| Auditability and record keeping | Absent — no log, audit record or actor attribution exists | §6.4.3.5; §5.4.2 |
| Breach detection and notification | Not applicable — no monitoring, alerting or external data recipient exists | §5.4.1; §6.3.4 |

The external standards below are used as reference yardsticks for the controls this section describes; none of them is claimed, referenced or partially satisfied by the repository itself.

| Standard | Applies to | Position in evidence |
|---|---|---|
| OWASP ASVS 5.0.0 V6 Authentication, V7 Session Management | Credential and session controls | Static literal credential, no sessions — most requirements unmet by design |
| OWASP ASVS 5.0.0 V8 Authorization | Access-control design and operation-level checks | One role, no denial path, no object-level check (§6.4.3) |
| OWASP ASVS 5.0.0 V11 Cryptography, V12 Secure Communication, V14 Data Protection | Keys, transport, data classification | Not applicable — no cryptographic operation and no classified data exist |
| RFC 6750 §3 and RFC 9110 §15.5.2 | Bearer-token challenge behaviour on refusal | `401` asserted; the `WWW-Authenticate: Bearer` challenge is unrecorded (`test_api.py` L26) |

The honest compliance statement for this system is therefore short. It processes synthetic data, it must not be deployed, its one credential is a labelled demo value, and it holds nothing durably enough to retain or erase. Those four facts, all stated in `README.md` L9 and L30–L31, are what substitute for the compliance controls this section has recorded as absent.


### 6.4.5 Security Control Matrix

This matrix collects every security control this section has examined into one register, with its status, the strength of the evidence behind that status, and the section in which it is discussed. Status values are `Present`, `Partial`, `Absent` and `Not applicable`; verification values are `Asserted` (exercised by `test_api.py`), `Declared` (stated by `README.md` only), `Inferred` (follows from the artifacts or framework behaviour) and `None` (no artifact bears on it).

#### Control register

| Control | Status | Verification | Discussion |
|---|---|---|---|
| Bearer-token authentication on project routes | Partial — one static credential, no lifecycle | Asserted / Declared | §6.4.2, §6.4.2.4 |
| Unauthenticated health probe exemption | Present by design | Asserted | §6.4.2, §6.4.2.3 |
| Role check for the `owner` role | Partial — single role, no denial path | Asserted / Declared | §6.4.3.1 |
| Route-scoped policy enforcement before state access | Present | Asserted | §6.4.3.4 |
| Identity store, provisioning and deprovisioning | Absent | None | §6.4.2.1 |
| Multi-factor authentication | Absent | None | §6.4.2.2 |
| Session management, timeout and revocation | Not applicable — session-less | Asserted by omission | §6.4.2.3 |
| Token integrity, expiry, issuer and audience checks | Absent | None | §6.4.2.4 |
| Password policy and credential hashing | Not applicable — no password exists | None | §6.4.2.5 |
| Permission or scope model and its administration | Absent | None | §6.4.3.2 |
| Object-level and ownership-based authorization | Absent | None | §6.4.3.3 |
| Data-tier access control independent of the HTTP path | Absent | Asserted bypass | §6.4.3.4 |
| Audit logging and actor attribution | Absent | None | §6.4.3.5 |
| Encryption at rest and in transit | Absent | None | §6.4.4.1, §6.4.4.4 |
| Key management and secret injection | Absent | None | §6.4.4.2 |
| Data classification, masking and redaction | Absent | None | §6.4.4.3 |
| Compliance mapping, retention and erasure | Not applicable — synthetic fixture | Declared | §6.4.4.5 |

#### Coverage by area

| Area | Controls examined | Present or partial | Absent or not applicable |
|---|---|---|---|
| Authentication (§6.4.2) | Identity, MFA, session, token, password | 2 | 3 |
| Authorization (§6.4.3) | RBAC, permissions, resource checks, enforcement, audit | 2 | 3 |
| Data protection (§6.4.4) | Encryption, keys, masking, transport, compliance | 0 | 5 |
| **Total** | **17 controls** | **4** | **13** |

#### Requirement traceability

Every security-relevant requirement in §2.2 is carried here with the control that satisfies it and the state of its verification, so a reader can see which parts of the stated contract are actually enforced.

| Requirement | Control that satisfies it | Verification state | Evidence |
|---|---|---|---|
| F-001-RQ-001, F-001-RQ-003 | Health probe is credential-exempt | Asserted | `test_api.py` L14–15 |
| F-002-RQ-005 | Owner credential required for project creation | Declared — no negative create test | `test_api.py` L19 |
| F-003-RQ-003 | Missing header refused with `401` | Asserted | `test_api.py` L25–26 |
| F-004-RQ-001, F-004-RQ-003 | Bearer header form; owner authorises create and list | Asserted | `test_api.py` L5, L19–22 |
| F-004-RQ-004, F-004-RQ-005 | Rejection of invalid tokens; role-denial response | Absent — no such path exists | §6.4.2.4, §6.4.3.1 |
| F-004-RQ-006 | Demo credentials only, no real secrets | Declared | `README.md` L31 |
| F-006-RQ-002 | Membership-based authorization | Absent — declared capability only | `README.md` L7 |
| F-007-RQ-002, F-007-RQ-003 | Usage metering and over-limit refusal | Absent — counter is only reset | `test_api.py` L11 |
| F-008-RQ-003 | No durable store, therefore no data at rest to protect | Declared | `README.md` L9 |

#### Residual risk register

| Residual risk | Contained today by | Condition that reopens it |
|---|---|---|
| One static credential admits every protected operation, with no expiry or revocation | Fixture scope: not deployable, demo credentials only (`README.md` L31) | Any deployment, or any second caller expected to hold a different authority |
| Any admitted caller reads every project; no ownership check | Single-credential design; no second principal exists | Introduction of a second role, tenant or user |
| Data tier can be mutated by any in-process code without a credential | Single process, no untrusted in-process caller; the bypass is confined to the test hook | Any background task, admin endpoint or importable consumer added to the module |
| Credential and payload travel in cleartext | Loopback-only origin and no configured environment (`README.md` L18, L25–L28) | Any binding beyond the local host |
| No audit trail for admitted or refused requests | Nothing of value is stored, and the suite asserts the refusal directly | A requirement to reconstruct who did what |
| No monitoring, so a bypass would be undetected | Not contained — the gap is accepted and stated (`README.md` L8) | Any expectation of operational detection |

The register is deliberately short because the system's real containment is a scope statement, not a set of controls. Four of the six risks are held only by `README.md` L30–L31 and L25–L28 — a fixture that must not be deployed, used with real credentials, or given an environment — so the security architecture is sound exactly as long as that boundary is respected, and the first deployment decision invalidates every row simultaneously.


### 6.4.6 Security Zones and Trust Boundaries

The system has one enforced trust boundary and three that exist without enforcement. The enforced one is the socket: a request from outside the process reaches the application and must present the bearer credential before a project route executes. The unenforced ones are inside and around the process — the importable module namespace, the source tree holding the credential literal, and the operator shell that starts the server — and none of them is a boundary the application can police, because each sits at or below the layer where the guard runs.

#### Zone model

| Zone | Contents | Enforcement at its edge | Evidence |
|---|---|---|---|
| Z1 Caller zone | An HTTP client on the local host; a reviewer's browser at `/docs` | None beyond reachability; the documented origin is loopback | `README.md` L18 |
| Z2 In-process privileged zone | The pytest harness: `TestClient` driving the application without a socket, and `setup_function` mutating containers directly | None — it holds the credential literal and needs no credential | `test_api.py` L4–5, L8–11 |
| Z3 Application zone | C-1 routing, the C-2 guard, the three operation handlers, the in-process credential comparison | The sole policy enforcement point, applied per route | `test_api.py` L15, L26; §6.4.3.4 |
| Z4 Data zone | `PROJECTS`, `TASKS`, `USAGE` as module-level objects | None — no access control independent of the HTTP path | `test_api.py` L2, L8–11 |
| Z5 Operator and source zone | Shell, virtual environment, source tree containing `owner-token` | None within the application's reach; exposure is bounded by loopback-only operation | `README.md` L13–L16; `test_api.py` L5 |
| Z6 External zone | Absent by design: no identity provider, key service, database, backup store or monitoring backend | Not applicable — nothing crosses the process boundary | `README.md` L9; §3.4 |

#### Trust-boundary crossings

| Crossing | Direction | Control applied | Evidence |
|---|---|---|---|
| TB-1 loopback socket | Z1 into Z3 | C-2 credential check on project routes; nothing on `/health`; no transport encryption | `test_api.py` L15, L26; `README.md` L18 |
| TB-2 in-process import | Z2 into Z4, bypassing Z3 | None — the containers are ordinary module objects that any in-process code may mutate | `test_api.py` L2, L9–11 |
| TB-3 source read | Z5 into Z3's credential comparison | None — the only credential is a literal in tracked source | `test_api.py` L5 |
| TB-4 process to external system | Z3 or Z4 to Z6 | Not applicable — no outbound call exists | `README.md` L9; §6.3.4 |

Two of these crossings define the architecture's real risk profile. **TB-2** is the sharpest: enforcement lives above the data zone rather than at it, so the guard protects the HTTP path only, and the test hook proves the bypass is not hypothetical (`test_api.py` L9–11 mutates state with no credential presented). **TB-3** is unavoidable for a fixture with no configuration surface — a constant credential in source is readable by anyone who can read the repository, which is precisely why `README.md` L31 forbids real credentials. The strongest of the three is **TB-1**, because it is the one crossing the application itself controls, and its control is fail-closed: an unauthenticated project request is refused before the data zone is reached.

**Figure 6.4.3 — Security zones and trust boundaries.** Solid edges cross a trust boundary; dashed edges record the external crossings that do not exist.

```mermaid
flowchart LR
    subgraph Z1["Z1 Caller zone"]
        U1["HTTP client on the local host"]
        U2["Reviewer browser at /docs<br/>README.md L18"]
    end
    subgraph Z5["Z5 Operator and source zone"]
        O1["Operator shell<br/>README.md L13 to L16"]
        O2["Source tree holding the credential literal<br/>test_api.py L5"]
    end
    subgraph Z3["Z3 Application zone - single process"]
        A1["C-1 routing"]
        A2["C-2 bearer-token guard<br/>sole policy enforcement point"]
        A3["Handlers for the three operations"]
        A4["Credential compared against a literal"]
    end
    subgraph Z2["Z2 In-process privileged zone"]
        H1["C-8 pytest harness<br/>TestClient without a socket"]
        H2["setup_function mutates containers with no credential"]
    end
    subgraph Z4["Z4 Data zone - no enforcement"]
        D1[("C-3 PROJECTS")]
        D2[("C-4 TASKS")]
        D3[("C-5 USAGE")]
    end
    subgraph Z6["Z6 External zone that does not exist"]
        X1["No identity provider"]
        X2["No key management service"]
        X3["No database or backup store"]
        X4["No logging or monitoring backend"]
    end
    U1 -->|"TB-1 loopback socket, no TLS"| A1
    U2 -->|"TB-1 credentialed or not, unasserted"| A1
    A1 --> A2
    A2 --> A4
    A2 -->|"admitted as owner"| A3
    A2 -->|"refused with 401"| U1
    A3 -->|"read and write"| D1
    H1 -->|"in-process ASGI call"| A1
    H2 -->|"TB-2 no enforcement"| D1
    H2 --> D2
    H2 --> D3
    O2 -->|"TB-3 source-read access to the credential"| A4
    O1 -->|"starts, reloads and restarts the process"| A1
    A4 -.->|"no introspection call"| X1
    A3 -.->|"no key use"| X2
    D1 -.->|"never externalised"| X3
    A3 -.->|"no audit or metric emitted"| X4
```

Read against any conventional zone model, the picture is a single guarded door in one wall, with the room behind it open on three sides. That is a defensible design for a fixture whose data is synthetic and whose lifetime is a test run, and an untenable one for anything else. The two changes that would matter most on promotion are both crossings, not code: terminate TLS at TB-1 so the credential is not readable on the wire, and close TB-2 by placing the store behind an accessor that requires an admitted principal, so that enforcement survives the removal of the test hook.


### 6.4.7 References

- `README.md` — the only documentation artifact and the source of every declared security property: the "authentication-like bearer tokens and role checks" scheme (L6), the declared task, membership and "simulated billing limit" capabilities (L7), the deliberately incomplete test coverage (L8), the absence of any external database or service with all state in memory (L9), the virtual-environment bootstrap (L13–L15), the single-process start command `uvicorn app.main:app --reload` (L16), the plain-HTTP loopback documentation origin `http://127.0.0.1:8000/docs` (L18), the environment-free operating contract (L25–L28), and the prohibition on deployment and on the use of real credentials (L30–L31) that contains every absence recorded in §6.4.2–§6.4.4.
- `test_api.py` — the executable specification and the sole source of asserted security behaviour: the `fastapi.testclient` and `app.main` import surface (L1–2), the in-process `TestClient` (L4), the single demo credential `OWNER = {"Authorization": "Bearer owner-token"}` (L5), the harness state reset that mutates the containers with no credential (L8–11), the credential-exempt health probe (L14–15), the admitted create-and-list path with `200` (L18–22), and the only refusal in evidence, `401` for a missing header (L25–26).
- `app.main` (module `app`) — named by `test_api.py` L2 as the home of the application object, the guard, the token-to-role mapping and the three in-memory containers; absent from every commit, which bounds the confidence of every statement in this section about parsing, role resolution, middleware placement, challenge headers and OpenAPI security metadata.
- Repository root (path `""`) — contained exactly two tracked files and no sub-folders, establishing that no identity provider configuration, secret file, key material, policy document, TLS certificate, gateway or CI configuration exists in the checkout.
- `__pycache__/` and `.pytest_cache/` (untracked) — held only a compiled test module and a recorded collection failure (`lastfailed`: `{"test_api.py": true}`), confirming that no application code was ever imported in this checkout and that no security behaviour was observed live.
- Repository history (`git ls-files`, `git log --all --diff-filter=A`, `git fsck --lost-found`, `git branch -a`) — two commits on a single `main` branch, no file ever added beyond `README.md` and `test_api.py`, none ever deleted and no dangling objects; establishes that no security module, key, policy or configuration once existed.
- [web] OWASP, *Application Security Verification Standard 5.0.0* — project page and chapter sources for V6 Authentication, V7 Session Management, V8 Authorization, V11 Cryptography, V12 Secure Communication and V14 Data Protection (https://owasp.org/projects/asvs and https://github.com/OWASP/ASVS): supplied the chapter numbering and requirement families used as reference yardsticks in §6.4.4.5 and §6.4.5. No ASVS control is claimed as satisfied by the repository.
- [web] IETF RFC 6750, *The OAuth 2.0 Authorization Framework: Bearer Token Usage*, §2, §3 and §3.1 (https://www.rfc-editor.org/rfc/rfc6750.txt): established the bearer challenge requirement, the `error="invalid_token"` semantics and the expectation that a token carries integrity protection with a bounded lifetime, against which §6.4.2.4 and §6.4.4.5 assess the observed `401`.
- [web] IETF RFC 9110, *HTTP Semantics*, §15.5.2 (https://www.rfc-editor.org/rfc/rfc9110): confirmed that a `401` response must carry a `WWW-Authenticate` challenge, which is why the challenge header is recorded as undetermined rather than absent at `test_api.py` L26.
- No web source was used to establish repository behaviour. Every statement about the system derives from the two tracked files, the repository history, and the recorded runtime observation that `fastapi` is not installed and `app.main` cannot be imported.


## 6.5 Monitoring and Observability

### 6.5.1 Monitoring Applicability and Determination

**Detailed Monitoring Architecture is not applicable for this system.** The checkout holds two tracked files — `README.md` and `test_api.py` — that describe and test a single-process FastAPI fixture which `README.md` L31 forbids deploying. No metrics library, log configuration, tracer, alert rule, dashboard, collector or time-series store exists in either file or in any commit, and a 31-term case-insensitive sweep over both files returns zero hits for the entire telemetry vocabulary (`prometheus`, `opentelemetry`, `statsd`, `sentry`, `grafana`, `logger`, `logging`, `metric`, `counter`, `histogram`, `trace`, `span`, `alert`, `slo`, `dashboard`, `probe`, `readiness`, `liveness`, `instrumentation`). The only observability artifact in existence is one health assertion at `test_api.py` L15. §5.4.1 reached the same conclusion from the cross-cutting side; this section records the determination in full, states the basic monitoring practices that stand in its place, and specifies the monitoring architecture that would be required if the fixture were ever promoted.

#### 6.5.1.1 Why the Monitoring Subject Has No Subject

Six properties, each observable in the checkout, remove the normal subject matter of a monitoring architecture — a running fleet, a dependency graph, a telemetry pipeline and a set of objectives to measure against.

| Property | Observation | Evidence |
|---|---|---|
| One non-deployable process | The only run mode is `uvicorn app.main:app --reload`, and deployment is prohibited in terms | `README.md` L16, L30–L31 |
| No external dependency to observe | "No external database or service is required; data is held in memory" | `README.md` L9 |
| No instrumentation of any kind | Zero hits across 31 telemetry terms; the word `log` never occurs | Sweep of both tracked files |
| One signal, and it is constant | `GET /health` returns a fixed body and reads no state | `test_api.py` L15; §6.1.4.1 |
| No durable series to trend | All state is process memory; exit or reload destroys it, so no measurement survives to be compared | `README.md` L9, L16; §6.1.4.2 |
| No configuration surface | No `requirements.txt`, `pyproject.toml`, `Dockerfile`, YAML, TOML, INI or `.cfg` file exists, and the fixture must run with no environment configured | File sweep; `README.md` L25–L28 |

Two of these deserve emphasis because they are what make the absence architecturally consistent rather than an oversight. The system has **nothing durable to sample**: a scrape interval, a rolling window and a trend line all presuppose a series that outlives a request, and here every counter lives in a heap that a `--reload` restart empties. And the system has **no second component to correlate**: distributed tracing, dependency health checks and cross-service dashboards all exist to explain a hop, and there is no hop — `PROJECTS`, `TASKS` and `USAGE` are ordinary module-level objects in the same interpreter as the handlers that mutate them (`test_api.py` L2).

The absence is bounded by the operating contract in the same README that rules out deployment: the fixture is a synthetic QA artifact, must not be deployed, and must not be used with real credentials (`README.md` L30–L31). That statement is the control that replaces operational detection — the system is not monitored because it is not operated.

#### 6.5.1.2 Evidence Basis and Confidence Limits

Statements below carry the strength vocabulary used throughout this specification, consistent with §5.1, §6.1 and §6.4: **asserted** when `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **inferred** when it follows from the two artifacts or from framework default behaviour without being shown directly. Three limits bound what this section can claim.

| Limit | Consequence for this section | Basis |
|---|---|---|
| The implementation module is absent | Any handler-level logging, exception handling, middleware, startup hook or extra route inside `app.main` cannot be read. Only the three behaviours the suite exercises are known | `test_api.py` L2 imports a module that exists in no commit |
| The contract is not executable here | No behaviour is observed live: `python3 -m pytest -q` fails at collection with `ModuleNotFoundError: No module named 'fastapi'`, so no telemetry path can be demonstrated | Verified run; `.pytest_cache/v/cache/lastfailed` holds `{"test_api.py": true}` |
| No configuration file exists to configure anything | Every statement about runtime output (console lines, access log) is a framework default and is labelled inferred; nothing in the repository sets a level, destination or format | File sweep; `README.md` L25–L28 forbids configuring an environment |

#### 6.5.1.3 Basic Monitoring Practices Adopted Instead

What replaces a monitoring architecture is a short list of manual and test-time practices, each of which the artifacts actually support. None of them is automated, none produces a metric, and none would detect a failure the operator is not already looking for.

| Practice | What is done | Signal it yields | Evidence |
|---|---|---|---|
| Liveness ping | Request `GET /health` and compare the whole JSON body to `{"status": "ok"}` | The process answered and the route is registered | `test_api.py` L14–L15 |
| Regression gate | Run `pytest -q`; three assertions must hold, and a non-zero exit status is the failure verdict | Create-then-list visibility, exact health body, `401` for a missing credential | `README.md` L20–L23; `test_api.py` L14–L26 |
| Console observation | Watch the server's own startup and per-request output in the terminal that runs uvicorn | Request line, status code, startup announcement — uvicorn defaults only | `README.md` L16; §5.4.2 |
| In-process inspection | Import `PROJECTS`, `TASKS` and `USAGE` and read them directly | Record counts and the billing counter, from inside the interpreter | `test_api.py` L2, L8–L11 |
| Restart-to-reset | Stop and restart the process, or touch a source file so `--reload` restarts it | A known-empty data tier and a fresh process | `README.md` L16; §6.1.4.2 |
| Scope control | Keep the service on loopback, undeployed, with demo credentials and no configured environment | Removes the assets and exposure that monitoring would protect | `README.md` L18, L25–L31 |

The limits of that list matter as much as its contents. A `/health` ping cannot distinguish a healthy data tier from a restarted one, because the route reads no state (§6.1.4.1). The regression gate runs only when someone runs it, and it currently cannot run at all in this checkout. Console output records no decision the guard made and no operation the handler performed (§5.4.2, §6.4.3.5). And in-process inspection requires the very privilege the guard exists to withhold (§6.4.3.4) — it is available to the test harness and to nobody else.

#### 6.5.1.4 Relationship to Earlier Sections and Section Map

The fixture's observability position is recorded at several depths elsewhere; this section consolidates and extends rather than repeats.

| Section | What it already establishes | What §6.5 adds |
|---|---|---|
| §5.4.1 Monitoring and Observability | The one static liveness signal and the absence of metrics, dashboards and alerting | Metric definitions, threshold matrices, dashboard and alert-flow designs, and the incident-response register |
| §5.4.2 Logging and Tracing Strategy | No logger, level, formatter, handler or correlation identifier; tracing absent | Log-pipeline stage analysis and the aggregation design that would be required |
| §4.7 and §5.4.5 | No latency, throughput, availability or error-budget target exists anywhere | SLA requirement table, candidate SLIs and the monitoring verdict for each |
| §6.1.2.3, §6.1.4.1 | The health probe is unconsumed and cannot detect data-tier problems | Probe-level analysis: what is asserted, what is inferred, and what a readiness probe would need |
| §6.1.3.5 | Capacity is one review session; in-memory growth is unbounded | Capacity-tracking signals and the masking effect of the reloader |
| §6.4.3.5, §6.4.5 | Audit logging absent; a bypass would go undetected | Incident-response, runbook, post-mortem and improvement-tracking positions |

| Figure | Subject | Location |
|---|---|---|
| 6.5.1 | Monitoring architecture as it exists, and the absent backends | §6.5.4 |
| 6.5.2 | Alert flow, from symptom to human detection | §6.5.5 |
| 6.5.3 | Dashboard layout proposal with panel data sources | §6.5.6 |


### 6.5.2 Monitoring Infrastructure

All five pillars of a monitoring infrastructure — metrics collection, log aggregation, distributed tracing, alert management and dashboard design — are absent in full. No file in any commit contains an instrumentation call, no configuration file exists to carry a pipeline or a rule, and no dependency manifest exists in which a client library could be declared (`README.md` L15 names `requirements.txt`, but that file is in no commit). The table records the status of each pillar and the single artifact nearest to it.

| Pillar | Status | Nearest artifact in the repository | Evidence |
|---|---|---|---|
| Metrics collection | Absent | `USAGE["used"]`, an in-memory integer reset by the test hook | `test_api.py` L2, L11 |
| Log aggregation | Absent | uvicorn's default console output, unconfigured | `README.md` L16; §5.4.2 |
| Distributed tracing | Absent, and not applicable | Nothing — the call graph has one process and no outbound hop | `README.md` L9; §6.1.2.2 |
| Alert management | Absent | The exit status of `pytest -q` | `README.md` L20–L23 |
| Dashboard design | Absent | `/docs`, the OpenAPI surface, which documents routes rather than operations | `README.md` L18 |

#### 6.5.2.1 Metrics Collection

No metric is collected, emitted, exported or scraped. There is no `/metrics` route among the three paths in evidence (`/health`, `POST /projects`, `GET /projects`), no client library in either file, and no middleware, counter or timer — the sweep returns zero hits for `metric`, `counter`, `histogram` and `instrumentation`. FastAPI and uvicorn supply no metric surface of their own (**inferred**: framework default behaviour, since nothing in the repository configures one).

The system does hold four numeric quantities, and they are the entirety of what a metrics layer could expose without changing the code. All four are reachable only by importing the module in the same interpreter — there is no pull surface, no push agent, and no serialization of them anywhere (`test_api.py` L2, L8–L11).

| Metric | Type | Derivation source | Status |
|---|---|---|---|
| Request count per route | Counter | uvicorn access output, or a route middleware that does not exist | Not emitted |
| Request latency | Histogram | No timing code, assertion, benchmark or profiler output anywhere | Not emitted (§4.7) |
| Refusal count (`401`) | Counter | The guard's refusal branch, which emits nothing | Not emitted (§6.4.3.5) |
| Project, task and usage counts | Gauge | `len(PROJECTS)`, `len(TASKS)`, `USAGE["used"]` | In memory only, no HTTP surface |

Three properties of that table are worth stating plainly. The *types* named in the middle column are the conventional classification for such quantities, not a vocabulary used by any library in the repository. The latency metric has no source at all — not even an unexported one — because neither file measures elapsed time (§4.7). And the two gauges that do exist are not instrumented observations: `TASKS` has no route that reads or writes it in evidence, and `USAGE["used"]` is only ever assigned `0` by `setup_function` (`test_api.py` L11), so a gauge built on it today would report a constant that the harness, not the application, decided.

Collection would also require something the fixture does not have: a client dependency. `README.md` L15 instructs `pip install -r requirements.txt`, but no manifest exists in any commit, so a metrics library cannot currently be installed from the repository at all. Adding one is a change to the project's dependency contract, not a configuration toggle.

#### 6.5.2.2 Log Aggregation

There is nothing to aggregate and no pipeline to aggregate it with. No logging call, logger name, level, formatter, handler, rotation rule, retention setting or correlation identifier appears in either tracked file; the word `log` does not occur. What an operator actually sees is uvicorn's own startup and access output on the console of the shell that started the server (`README.md` L16), which §5.4.2 records as framework default behaviour rather than a configured strategy.

| Pipeline stage | Present? | Consequence | Evidence |
|---|---|---|---|
| Emission | Framework default only | No application-level event is ever written; a handler outcome, a guard decision and a store mutation are all silent | `README.md` L16; §6.4.3.5 |
| Levels and structure | Absent | No severity classification, no structured field, no timestamp policy owned by the project | Sweep for `logger`, `logging`, `log_level` |
| Correlation | Absent | No request identifier, trace header or session reference is emitted or accepted, so two console lines cannot be tied to one request | `test_api.py` L5 is the only header in evidence |
| Collection agent | Absent | No shipper, sidecar or agent exists; the console is the terminal | File sweep |
| Transport and storage | Absent | No log store, index, bucket or stream; nothing outlives the terminal's scrollback | `README.md` L25–L28 |
| Query and retention | Absent | No query surface and no retention policy; `--reload` restarts append lines without rotation | `README.md` L16 |

Two structural facts bound the area further. Under test there is **no access log at all**, because `TestClient(app)` drives the ASGI application in process without a server (`test_api.py` L1, L4), so the only record of a test's request is its assertion. And aggregation presupposes a collector endpoint and credentials to reach it, which the fixture's own contract excludes: it must run with no environment configured and must not be deployed (`README.md` L25–L28, L30–L31).

#### 6.5.2.3 Distributed Tracing

Distributed tracing is absent, and unlike the other four pillars it is not merely unimplemented but inapplicable. A trace exists to correlate work across process and network boundaries; this system has one process, no outbound call and no broker, queue, webhook or scheduled job in either artifact (§6.1.2.2).

| Tracing element | Status | Why the element has no subject |
|---|---|---|
| Span creation or instrumentation hook | Absent | One process performing route match, header check, one container operation and serialization — one span would cover the whole request |
| Trace-context propagation | Absent | No `traceparent`, baggage header or correlation header is read or written; the only header in evidence is `Authorization` (`test_api.py` L5) |
| Sampler or collector export | Absent | No exporter, endpoint or sampling policy exists, and no environment may be configured (`README.md` L25–L28) |
| Cross-service timeline | Not applicable | No second service exists to place on a timeline (§6.1.2.3) |
| Test-time trace fidelity | Not applicable | `TestClient(app)` bypasses the socket, so no network-level trace context would exist even if a tracer were installed (`test_api.py` L4) |

The last row is the one that would matter if someone later added a tracer: the repository's only automated execution path never crosses a transport, so tracing evidence gathered from the suite would necessarily be synthetic.

#### 6.5.2.4 Alert Management

No alert exists, and no mechanism to evaluate one exists. There is no rule, threshold, severity taxonomy, evaluator, router, receiver, deduplication window, silence, pager integration or on-call rotation in either file, zero hits for `alert` and `pager`, and — decisively — no configuration file of any format in the repository, so a rule could not be stored even if one were written.

| Alert function | Status | Evidence |
|---|---|---|
| Rule and threshold definition | Absent | Sweep for `alert`, `threshold`; no YAML, TOML or INI file exists |
| Evaluation loop | Absent | Nothing samples anything; no scheduler, background task or watcher other than the `--reload` file watcher (`README.md` L16) |
| Notification channel | Absent | No email, webhook, chat, SMS or paging dependency appears in either file |
| Deduplication, silence, acknowledgement | Absent | No alert state store exists, and no durable store of any kind exists (`README.md` L9) |
| Automated verdict | Present, and it is the only one | `pytest -q` exit status over three assertions (`README.md` L20–L23; `test_api.py` L14–L26) |

The final row is where the entire alerting capability of this system lives: a non-zero exit status from a command a human chose to run. Even that is currently unavailable — the suite fails at collection with `ModuleNotFoundError: No module named 'fastapi'`, so its verdict today reports a missing dependency rather than any behaviour of the service.

#### 6.5.2.5 Dashboard Design

No dashboard exists, and nothing could be charted if one did. No visualization dependency, query layer or time-series store is present, and the system records no series over time — a dashboard panel needs a metric with timestamps, and §6.5.2.1 establishes that no metric is emitted at all.

| Dashboard element | Status | Evidence |
|---|---|---|
| Visualization tool or dependency | Absent | No `grafana`, `kibana`, `dashboard` hit; no manifest to declare one |
| Time-series store and query | Absent | No datastore of any kind; state is process memory (`README.md` L9) |
| Panels and queries | Absent | No metric name, label or query expression appears in the repository |
| Nearest browser-visible surface | `/docs`, an OpenAPI route listing | `README.md` L18 — documentation of the contract, not observation of the running system |

What an operator has instead of a dashboard is the `/docs` page, the terminal running uvicorn, and the test output. §6.5.6 sets out the panel layout that would be worth building if the service were ever promoted, and states for each panel which data source it needs and whether that source exists today.


### 6.5.3 Observability Patterns

Of the five observability patterns, one is implemented — a static health check — and four are absent: performance metrics, business metrics, SLA monitoring and capacity tracking. The implemented pattern is real and asserted; the other four lack both a signal and an objective to measure the signal against.

| Pattern | Status | Signal available | Evidence |
|---|---|---|---|
| Health checks | Present, static | `GET /health` returns `{"status": "ok"}` | `test_api.py` L14–L15 |
| Performance metrics | Absent | None; no timing code or output anywhere | Sweep for `elapsed`, `timer`, `timestamps`; §4.7 |
| Business metrics | Absent as telemetry | In-memory quantities only, unexposed | `test_api.py` L2, L11 |
| SLA monitoring | Not applicable | No objective exists to monitor | §4.7; §5.4.5 |
| Capacity tracking | Absent | In-memory counts and process footprint | §6.1.3.5 |

#### 6.5.3.1 Health Checks

One health endpoint exists and it is the system's only observability mechanism. `test_health_endpoint` calls `GET /health` with no headers and asserts that the decoded JSON equals `{"status": "ok"}` exactly (`test_api.py` L14–L15). It is credential-exempt by contrast with the project routes, which return `401` without an `Authorization` header (L26), so the probe's public status is an asserted property of the system (§6.4.3.4).

| Property | Observed | Evidence |
|---|---|---|
| Path and method | `GET /health` | `test_api.py` L15 |
| Authentication | None required | L15 passes no headers; contrast L26 |
| Asserted body | Whole-body equality with `{"status": "ok"}` | L15 — an added field would fail the test |
| Status code | Not asserted directly; a `200` is inferred from a body that decodes to the expected mapping | L15 (only `.json()` is compared); §5.4.1 |
| State dependency | None; the body is a constant and no store is read | Inferred from the fixed body; §6.1.4.1 |
| Consumer | The test itself, and a human running `curl` | `test_api.py` L14–L15; §6.1.2.3 |

Two consequences follow directly. First, the probe cannot distinguish a healthy process from one whose data tier has just been emptied by a restart, because it reads no state — it answers `{"status": "ok"}` equally before and after total data loss (§6.1.4.1). Second, it is a liveness signal only: the repository contains no readiness probe, no startup gate and no dependency check, and no orchestrator, load balancer or supervisor polls it (§6.1.2.3).

For the fixture's own use, the correct practice is exactly what the suite does — treat `/health` as a manual liveness ping and as a regression assertion that the route remains registered and credential-exempt. It should not be treated as readiness, and it should not be extended with state fields, because `test_api.py` L15 pins the response body exactly; a readiness signal would have to be a second route.

#### 6.5.3.2 Performance Metrics

No performance metric is measured or exposed. Neither file contains a timestamp, elapsed-time computation, timer or throughput counter (zero hits for `elapsed`, `timer`, `timestamps`), and the repository holds no benchmark, load generator or profiler output (§4.7, §5.4.5). The only measured duration anywhere in this investigation is the wall-clock line pytest prints for a run that failed at collection — `1 error in 0.10s` — which times an import failure rather than a request.

| Performance signal | Source that would produce it | Available today | Note |
|---|---|---|---|
| Request latency per route | Middleware timer or server access line | No | No timing code exists; TestClient excludes transport (`test_api.py` L4) |
| Response size for `GET /projects` | Serialized body length | No | Listing returns the whole collection, so size grows with store size (L22) |
| Concurrency and queue behaviour | Worker count, lock or pool telemetry | No | Single process, no concurrency control in evidence (§5.4.2) |
| Memory footprint | Host or container tooling | No | No container or manifest exists to carry a limit or a scrape (§6.1.3.3) |

Three structural facts are the closest the artifacts come to a performance statement, and each is an inference rather than a measurement: no request touches a network or a disk, because the data tier is in the same heap (`README.md` L9); the dominant cost is framework overhead, route match and JSON serialization; and a listing's cost grows with the collection while a creation's does not. Any latency figure obtained through `TestClient(app)` would exclude the socket and therefore understate a served deployment (§4.7).

#### 6.5.3.3 Business Metrics

The business capabilities the README declares are a project and task workflow, team membership and a simulated billing limit (`README.md` L6–L7). Of these, three quantities have an in-memory representation and none is observable from outside the process.

| Business metric | In-memory source | Exposure | Evidence |
|---|---|---|---|
| Projects created | `PROJECTS` collection length | None over HTTP; import only | `test_api.py` L2, L9, L22 |
| Tasks recorded | `TASKS` collection length | None; no route reads or writes it in evidence | `test_api.py` L2, L10; §6.1.2.1 |
| Billing usage consumed | `USAGE["used"]`, an integer | None; only ever reset to `0` | `test_api.py` L11 |

The billing counter is the sharpest example of why a metric needs more than a value. `README.md` L7 declares a *simulated billing limit*, but no limit value, window or comparison appears in either file, so there is no reference value against which `USAGE["used"]` could be evaluated and no threshold at which a monitor could fire (§4.5.1). Team membership is weaker still: it is declared by name with no store, route, field or status code in evidence, so it cannot be counted at all (§6.4.3.3). A business metric for this system would require three additions — a field or container to hold the quantity, a path that changes it, and a surface that exports it — and none of the three exists.

#### 6.5.3.4 SLA Monitoring

There is no SLA to monitor. A sweep for `sla`, `sli` and `uptime` returns zero hits, and no latency, throughput, availability or error-budget target is stated anywhere in the repository (§4.7, §5.4.5). The table states each dimension honestly: no requirement is documented, and no signal exists that could be compared against one if it were.

| SLA dimension | Requirement documented | Monitorable signal | Status |
|---|---|---|---|
| Availability | None | `/health` answers, but nothing records its answers over time | Not monitored |
| Latency per route | None | No timing instrumentation exists | Not monitored |
| Throughput and concurrency | None | No counters; the suite issues requests sequentially through one client | Not monitored |
| Error rate | None | No `5xx` path is recorded and no error counter exists | Not monitored |
| Durability and retention | None; retention equals process lifetime | Restart discards state silently | Not monitored (§6.1.4.2) |
| Correctness of the asserted contract | Three behaviours pinned by the suite | `pytest -q` pass/fail | Available only when a human runs it |

The nearest thing to an SLI this system has is the pass/fail of those three assertions, and it measures behaviour rather than availability: it proves a project created is listed at index `0`, the health body is exact, and a missing credential yields `401` (`test_api.py` L14–L26). In place of an SLA, three declared operating constraints do the work — the service is not deployed, holds no real credentials, and must run with no environment configured (`README.md` L25–L31). Those are the binding requirements for this artifact, and they are what make the absence of an availability objective acceptable rather than negligent.

#### 6.5.3.5 Capacity Tracking

Capacity is untracked, and the structural reason is that the resource that grows — process memory holding `PROJECTS`, `TASKS` and `USAGE` — has no eviction, expiry, pagination or delete path in evidence (§6.1.3.5). Growth is therefore monotonic for the lifetime of a process and invisible while it happens.

| Capacity signal | Available today | What it would show | Evidence |
|---|---|---|---|
| Project and task counts | Import only, in process | Records retained since process start | `test_api.py` L2, L8–L11 |
| Process memory footprint | Host tooling only | Unbounded growth with retained records | `README.md` L9; §6.1.3.3 |
| Listing response size | Not measured | Collection-wide serialization cost per request | `test_api.py` L22 |
| Restart frequency | Not recorded | How often the data tier is silently reset | `README.md` L16 |

One property of the operating mode actively defeats capacity observation: the documented start command enables the file watcher (`--reload`), so editing any source file restarts the process and empties all three containers (`README.md` L16; §6.1.4.2). An operator who restarts to clear a symptom destroys the only evidence of the growth that caused it, and the system has no record — no counter, no log line — that a restart occurred at all. For the fixture's review-only use this is acceptable, and the practical capacity guidance is the one §6.1.3.5 states: capacity is a single review session, and the only lever is restarting the process.


### 6.5.4 Monitoring Architecture Diagram

The monitoring architecture of this system is a single process with no telemetry pipeline: three observation paths reach the process, none of them produces a stored record, and every backend a monitoring architecture normally feeds is absent. The diagram separates the part that exists from the part that does not; the solid edges are the paths a reviewer can actually take today, the dashed edges terminate in components that no commit contains.

**Figure 6.5.1 — Monitoring architecture as it exists.** Solid edges are usable today; dashed edges record the pipeline stages that have no implementation.

```mermaid
flowchart LR
    subgraph Runtime["Runtime inside one process - README.md L16"]
        App["C-1 FastAPI application app.main:app"]
        Health["C-6 GET /health<br/>constant body, credential exempt"]
        Guard["C-2 bearer-token guard"]
        Routes["Project routes<br/>POST /projects, GET /projects"]
        State[("C-3 PROJECTS<br/>C-4 TASKS<br/>C-5 USAGE")]
        App --> Health
        App --> Guard
        Guard --> Routes
        Routes --> State
    end
    subgraph Observed["Observation paths that exist"]
        Console["Console of the shell that started uvicorn<br/>startup and access lines, unconfigured"]
        Probe["Manual request to GET /health<br/>whole-body comparison"]
        Suite["pytest -q<br/>three assertions and an exit status"]
        Import["In-process read of PROJECTS, TASKS, USAGE"]
    end
    subgraph Missing["Backends that do not exist"]
        NoMetrics["No metrics endpoint<br/>no exporter, agent or scrape config"]
        NoLogs["No log shipper, store, index or retention"]
        NoTrace["No tracer, span or exporter"]
        NoAlerts["No rule, evaluator, receiver or rotation"]
        NoDash["No time-series store, query layer or dashboard"]
    end
    App -->|"framework default output - inferred"| Console
    Health -->|"JSON body compared by the caller"| Probe
    Suite -->|"in-process ASGI call through TestClient"| App
    Import -->|"read only, no credential required"| State
    App -.->|"no metric emitted on any path"| NoMetrics
    Console -.->|"never shipped, never stored"| NoLogs
    App -.->|"no span or trace context"| NoTrace
    NoMetrics -.->|"nothing to evaluate"| NoAlerts
    NoMetrics -.->|"nothing to chart over time"| NoDash
```

Three readings of the figure carry the section.

**Every observation path is pull-based and unbounded in time.** Nothing pushes a signal: the console prints because uvicorn prints (**inferred** default), the probe answers because a human asked, the suite runs because a human ran it, and the in-process read happens only inside the interpreter (§5.4.2, §6.5.1.3). None of the four records that it happened.

**The store is reachable by observation only from inside the process.** The `Import` edge needs no credential and produces no record — it is the same bypass §6.4.3.4 documents for the harness, and it is the single most direct way to see the system's state.

**No dashed edge can be closed without a change to the project's contract.** Each absent backend needs a dependency that no manifest can currently declare, an endpoint that the environment-free run mode forbids configuring, or a durable store the in-memory design excludes (`README.md` L9, L15, L25–L28). The table records what a promoted deployment would require for each.

| Component | Addition required | Blocking constraint today |
|---|---|---|
| Metrics | Client library, a `/metrics` route or push agent, and a scrape target | No `requirements.txt` exists to declare the library; no scrape configuration can be supplied (`README.md` L15, L25–L28) |
| Logs | Structured logger, a shipper, and a store with retention | No environment may be configured, so no destination or credential exists (`README.md` L25–L28) |
| Traces | An instrumentation SDK and an exporter | The call graph is one process with no outbound hop, so there is nothing to correlate (§6.1.2.2) |
| Alerts | A rule store, an evaluator, a receiver and an ownership model | No durable store and no notification channel is declared anywhere in the repository |
| Dashboards | A time-series store, a query layer and a UI | No metric series is recorded, so no panel has a source (§6.5.2.1) |

The scale of that table is the point: for this artifact, adding monitoring means adding a deployment, a dependency manifest and a durable store — which together would end the fixture's stated contract that it requires no external service and must not be deployed.


### 6.5.5 Alert Flow and Threshold Matrix

No alert flow exists: no component evaluates a condition, no component routes a notification, and no component receives one (§6.5.2.4). What exists is a human noticing something — a traceback in a terminal, a probe that does not answer, a listing that comes back empty — and acting on it. The diagram follows that path and separates the three symptoms a human can perceive from the class of faults nobody perceives at all.

**Figure 6.5.2 — Alert flow.** Every edge requires a human; the dashed terminal path records the faults that produce no signal.

```mermaid
flowchart TD
    Symptom["Fault occurs in the single process"] --> Detect{"Is anyone looking?"}
    Detect -->|"someone runs pytest -q"| Collection["Collection ERROR<br/>ModuleNotFoundError: No module named fastapi<br/>verified in this checkout"]
    Detect -->|"someone requests GET /health"| NoAnswer["No response - the process is absent"]
    Detect -->|"someone lists projects"| EmptyList["200 with an empty array<br/>indistinguishable from a first run"]
    Detect -->|"nobody is looking"| Silent["No signal at all"]
    Collection --> Read["Human reads the traceback<br/>runbook RB-1 in section 6.5.7.3"]
    NoAnswer --> Restart["Human restarts the process<br/>README.md L13 to L16"]
    EmptyList --> Restart
    Silent --> NoRecord["Record lost on reload<br/>wrong role admitted<br/>state grown without bound"]
    Read --> Fix["Fix applied by hand, e.g. restore the missing module"]
    Restart --> Empty[("Data tier now empty<br/>PROJECTS, TASKS and USAGE reset")]
    Fix --> Verify["Re-run pytest -q to verify the three assertions"]
    Empty --> Verify
    Verify --> Done["Awareness restored; no alert, metric or log line was produced at any step"]
    NoRecord --> Done
```

Read from the top, the flow has three properties a reader should carry away. Detection is **polling by a person**, never pushing by a system. The one branch that an automated tool can produce is the `pytest -q` exit status, and in this checkout that branch reports a missing dependency rather than a service behaviour. And the remedy on two of the three perceptible branches is a restart, which resolves the symptom and destroys the evidence — after a restart the data tier is empty by design and no record of the failure survives (§6.1.4.2).

#### 6.5.5.1 Threshold Matrix — Signals Present Today

No threshold is configured anywhere: zero hits for `threshold`, `alert` and `severity`, and no configuration file exists to hold a rule (§6.5.2.4). The matrix records each signal that is observable and the handling it actually receives.

| Signal | Detection point | Threshold in force | Current handling |
|---|---|---|---|
| Assertion failure or import error | `pytest -q` exit status | None; any non-zero exit fails the run | Human reads the traceback (`README.md` L20–L23) |
| Probe non-response | `GET /health` by hand | None | Human restarts the process |
| Empty listing after a create | `GET /projects` by hand | None | Human restarts, losing the state they were inspecting |
| Refusal rate (`401`) | Not observable; the guard emits nothing | None | Nothing (§6.4.3.5) |
| Store growth | Not observable; counts are import-only | None | Nothing (§6.1.3.5) |
| Process memory | Host tooling, outside the repository | None | Nothing (§6.1.3.3) |

#### 6.5.5.2 Threshold Matrix — Recommended for Any Promotion

The matrix below is a recommendation for a deployment of this contract, not a description of the repository; every row's third column states that no such rule exists today. The values are proposed starting points chosen to be cheap to evaluate, and each is tied to a fact established earlier in this section.

| Signal | Proposed threshold | Rationale and basis | Status in repository |
|---|---|---|---|
| Test-suite verdict | Any non-zero `pytest -q` exit blocks the review | The suite is the only automated verdict that exists | Not configured; suite currently errors at collection |
| Probe failure | Three consecutive non-200 answers over 30 s | `/health` is liveness-only and reads no state, so it can only detect absence (§6.5.3.1) | Not configured |
| Create-then-list regression | One occurrence of an empty listing after a `200` create | `test_api.py` L19–L22 makes this a definite contract violation, not a judgement call | Not configured; not observable outside the suite |
| Refusal-rate spike | More than 10% of project requests refused over 5 minutes | The guard is the sole policy point and records nothing (§6.4.3.4) | Not configured; no counter exists |
| Retained-record growth | More than 10,000 records, or process RSS above 512 MiB | Retention has no eviction, expiry or delete path (§6.1.3.5) | Not configured; counts are import-only |

The threshold choice is secondary to what a threshold needs, and none of those prerequisites exists here: a signal with timestamps, an evaluation loop, a durable place to keep rule state, and a channel to notify. Adding the rules without the signals would produce four permanently green alerts, which is worse than none.


### 6.5.6 Dashboard Layouts

No dashboard exists. There is no visualization dependency, no query layer and no time-series store, and — more fundamentally — nothing to chart: §6.5.2.1 establishes that no metric is emitted with a timestamp, so a panel would have no series to draw (§6.5.2.5). What can be specified is the layout worth building for this contract if it were ever promoted, together with the data source each panel needs and whether that source exists today. The layout is a design target, not a description.

**Figure 6.5.3 — Dashboard layout.** Eight panels on one screen; every source on the left is absent today, which is why no panel can be populated.

```mermaid
flowchart TB
    subgraph Sources["Required data sources - absent today"]
        S1["Parsed uvicorn access lines"]
        S2["Route middleware counters"]
        S3["In-process container sizes"]
        S4["Host memory telemetry"]
        S5["pytest -q exit status and duration"]
    end
    subgraph Layout["Proposed dashboard - three rows on one screen"]
        P1["Panel 1<br/>Probe status: last body and timestamp"]
        P2["Panel 2<br/>Requests per route, by status code"]
        P3["Panel 3<br/>Refusal count and 401 share"]
        P4["Panel 4<br/>Records retained: PROJECTS and TASKS"]
        P5["Panel 5<br/>Billing usage: USAGE used"]
        P6["Panel 6<br/>Process RSS against growth ceiling"]
        P7["Panel 7<br/>Restart and reload annotations"]
        P8["Panel 8<br/>Suite verdict and duration"]
    end
    S1 --> P2
    S1 --> P7
    S2 --> P3
    S3 --> P4
    S3 --> P5
    S4 --> P6
    S5 --> P1
    S5 --> P8
```

The panel order follows the diagnosis order a reader would use: row 1 answers "is it answering, and who is being refused", row 2 answers "what state is it holding and how much resource is that costing", and row 3 supplies the context that explains a change — a restart annotation or a suite verdict. Eight panels is more than three routes warrant, and that is deliberate: each panel maps to one of the signals §6.5.2.1 and §6.5.3.3 identify, so the set is the smallest one that covers liveness, traffic, policy refusals, state, capacity and change.

| Panel | Data source required | Available today | Where the data lives now |
|---|---|---|---|
| 1 Probe status | Timestamped results of `GET /health` | Only per request, never recorded | `test_api.py` L15 result; a human's terminal |
| 2 Requests per route | Access lines parsed into a series | Printed, never stored | uvicorn console output (inferred default) |
| 3 Refusal count and share | A counter on the guard's refusal branch | No | Nothing — the `401` at L26 leaves no trace (§6.4.3.5) |
| 4 Records retained | Container sizes as a gauge | Import-only | `PROJECTS`, `TASKS` in process memory (L2) |
| 5 Billing usage | `USAGE["used"]` as a gauge | Import-only, and always `0` outside a request | `test_api.py` L11 |
| 6 Process RSS | Host or container telemetry | Outside the repository | No container or manifest exists (§6.1.3.3) |
| 7 Restart and reload events | Startup lines or a process counter | Printed, not recorded | uvicorn startup output (inferred default) |
| 8 Suite verdict and duration | `pytest -q` result and elapsed time | Only when a human runs it | `README.md` L20–L23 |

Three limits belong with the layout. The dashboard would answer *operational* questions only — whether the process is answering, how much traffic it refused and how much state it holds — and would say nothing about correctness or who did what, because the system keeps no audit record (§6.4.3.5). Panel 5 would display a constant rather than a trend until the billing limit gains a declared value to compare against (§6.5.3.3). And panel 7 would be the most valuable of the eight for this particular design, because a restart is the event that silently empties the data tier and nothing else in the system records that it happened (§6.1.4.2). Until such a dashboard exists, the only browser-visible view of the system is the OpenAPI page at `/docs` (`README.md` L18), which documents the contract rather than observing the service.


### 6.5.7 Incident Response

Incident response is not implemented at any of its five stages. There is no router, no escalation path, no runbook file, no post-mortem process and no improvement tracker; the repository contains no operations documentation of any kind, and its only two documentation sections about procedure are the local bootstrap and the test command (`README.md` L11–L23). What follows records each stage as absent, then states the procedures the artifacts do support — which are real, narrow, and enough for a review-only fixture.

| Stage | Status | Nearest artifact | Evidence |
|---|---|---|---|
| Alert routing | Absent | A human watching a terminal | `README.md` L16, L22 |
| Escalation | Absent | The README's prohibition on deployment | `README.md` L30–L31 |
| Runbooks | Absent as files; two procedures documented | Bootstrap and test commands | `README.md` L11–L23 |
| Post-mortem | Absent | The test suite as the record of fixed defects | `test_api.py` L14–L26 |
| Improvement tracking | Absent | Git history: two commits on `main` | `git log` |

#### 6.5.7.1 Alert Routing

Nothing routes anything. There is no severity taxonomy, no destination, no ownership record, no acknowledgement mechanism and no notification dependency; zero hits for `alert`, `pager` and `oncall`, and no configuration file exists in which a route could be declared (§6.5.2.4).

| Routing element | Status | Consequence | Evidence |
|---|---|---|---|
| Severity classification | Absent | Every symptom is equal: a missing dependency and a lost record look the same to the system | Sweep for `severity`; §6.5.2.4 |
| Recipient or channel | Absent | No owner is named anywhere; the only candidate recipient is whoever started the process | `README.md` L16 names no operator |
| Acknowledgement and suppression | Absent | No state is kept, so nothing can be marked as being handled | No durable store exists (`README.md` L9) |
| Effective route today | Human attention to a terminal or a test run | Detection depends on someone looking at the right output at the right time | `README.md` L20–L23; §6.5.5 |

The consequence worth stating is that routing is implicit in *who ran the command*. The person who ran `uvicorn app.main:app --reload` sees the console; the person who ran `pytest -q` sees the result; nobody else sees either.

#### 6.5.7.2 Escalation Procedures

No escalation procedure is documented. There are no severity levels, no time-based escalation, no contact list, no on-call rotation and no hand-off rule, and the repository declares no owner, maintainer or team (`CODEOWNERS` and `CONTRIBUTING` return zero hits; no such file exists).

| Trigger from the evidence | Documented response | Escalation path |
|---|---|---|
| Test collection error (the current state) | None beyond the bootstrap instructions (`README.md` L13–L16) | None; the reader of the traceback decides |
| Probe does not answer | None; restart the command in `README.md` L16 | None |
| Records lost after a reload or restart | None; there is no recovery procedure (§6.1.4.2) | None |
| Guard admits a caller it should refuse | None; nothing records the decision (§6.4.3.5) | None |
| Public or unintended exposure | The README states the service must not be deployed or given real credentials (`README.md` L30–L31) | None formal, but the impact ceiling is a local session |

The absence of escalation is contained by the absence of impact: a system that runs on loopback, holds synthetic data and must not be deployed cannot escalate beyond the developer's own machine. That is the honest statement of the system's incident posture — not that escalation is well designed, but that nothing here can require it.

#### 6.5.7.3 Runbooks

No runbook file exists — there is no `docs` folder, no operations guide and no second document of any kind in the repository. Two procedures are documented in `README.md` and are reproduced below as the runbooks that do exist, followed by the two fault states this investigation actually confirmed. Each states its symptom, confirmation, action, verification and limitation.

##### RB-1 Build the environment and start the service

| Step | Detail | Source |
|---|---|---|
| Symptom it addresses | Nothing running locally | `README.md` L11–L18 |
| Action | `python -m venv .venv`, activate it (`source .venv/bin/activate`, or `.venv\Scripts\activate` on Windows), `pip install -r requirements.txt`, then `uvicorn app.main:app --reload` | `README.md` L13–L16 |
| Verification | Open `http://127.0.0.1:8000/docs` | `README.md` L18 |
| Limitation | Step three cannot complete in this checkout: `requirements.txt` is in no commit, and neither is the `app` package | Verified by file sweep and `git ls-files` |

##### RB-2 Run the test suite

| Step | Detail | Source |
|---|---|---|
| Symptom it addresses | Need to verify the three asserted behaviours | `README.md` L20–L23 |
| Action | `pytest -q`, with no server running — `TestClient(app)` drives the application in process | `README.md` L22; `test_api.py` L4 |
| Verification | Three tests pass: health body, create-then-list, `401` without a credential | `test_api.py` L14–L26 |
| Limitation | Each run clears `PROJECTS`, `TASKS` and `USAGE` before every test, so a suite run destroys any records created by hand | `test_api.py` L8–L11 |

##### RB-3 Collection error: `ModuleNotFoundError`

| Step | Detail |
|---|---|
| Symptom | `pytest -q` ends with `ERROR test_api.py` and `1 error during collection`; no test executes |
| Confirmation | The traceback points at `test_api.py:1`, `from fastapi.testclient import TestClient`, with `ModuleNotFoundError: No module named 'fastapi'`. This is the state of the checkout as received, recorded in `.pytest_cache/v/cache/lastfailed` as `{"test_api.py": true}` |
| Action | Restore the two absent artifacts the README assumes — the `app` package containing `app.main`, and `requirements.txt` — then follow RB-1 |
| Verification | `pytest -q` collects three tests and passes them |
| Limitation | Both artifacts are outside this repository, so recovery is a restore, not a fix; nothing in the checkout can substitute for them |

##### RB-4 The service answers but a listing is unexpectedly empty

| Step | Detail |
|---|---|
| Symptom | `GET /health` returns `{"status": "ok"}` while `GET /projects` returns an empty array |
| Confirmation | Check whether the process restarted: the `--reload` watcher restarts on any source change and discards all state (`README.md` L16; §6.1.4.2). The health probe cannot distinguish the two conditions because it reads no state (`test_api.py` L15) |
| Action | Recreate the records with `POST /projects` using `Authorization: Bearer owner-token`; the reference payload is `{"name": "Release QA"}` (`test_api.py` L19) |
| Verification | The recreated project appears in `GET /projects` |
| Limitation | No recovery of lost records is possible and no record exists of when the loss occurred — the system emits no log line, metric or audit entry (§5.4.2, §6.4.3.5) |

#### 6.5.7.4 Post-Mortem Processes

No post-mortem process exists: there is no incident log, no timeline template, no review step and no blameless-review convention, and nothing in the repository can hold an incident record because no durable store exists (`README.md` L9).

| Post-mortem element | Status | Consequence | Evidence |
|---|---|---|---|
| Incident record or timeline | Absent | A failure leaves only what a person remembers and the terminal scrollback | Sweep; `README.md` L16 |
| Template or required fields | Absent | No standard shape for a finding | No documentation beyond `README.md` |
| Review and sign-off | Absent | No owner exists to review (§6.5.7.2) | No `CODEOWNERS` |
| Action-item follow-up | Absent | No tracker to receive an action item (§6.5.7.5) | File sweep |

Two substitutes are worth naming, because they are what the project actually uses. The first is the **test suite as the executable record of defects already fixed**: the three assertions at `test_api.py` L14–L26 are the behaviours someone once decided must never regress, and adding an assertion is the only mechanism in this repository for making a lesson permanent. The second is the **scanner report**, which is the project's actual unit of review: the fixture exists so a proactive-insights scan can be run against it, and `README.md` L25–L28 documents the scan setup — root, `main` branch, no environment — as the review procedure.

One limitation of using the suite as a post-mortem record deserves statement: because `setup_function` clears state before every test (`test_api.py` L8–L11), the suite cannot express a defect that depends on history across requests — a leak, a slow degradation or a stale read would all be invisible to it.

#### 6.5.7.5 Improvement Tracking

Nothing tracks improvement. There is no issue-tracker configuration, no `CHANGELOG`, no `CONTRIBUTING`, no `CODEOWNERS`, no roadmap and no in-code marker: `TODO`, `FIXME`, `XXX` and `HACK` all return zero hits across both files.

| Tracking artifact | Present | Evidence |
|---|---|---|
| Issue or work-item tracker | No | No configuration file of any kind in the tree |
| Changelog or release notes | No | Zero hits for `CHANGELOG`; no such file |
| Ownership record | No | Zero hits for `CODEOWNERS`; no such file |
| In-code annotation of known gaps | No | Zero hits for `TODO`, `FIXME`, `XXX`, `HACK` |
| History of change | Yes, and it is the only one | Two commits on `main`: `Initial commit`, then `Add files via upload` adding `test_api.py` and expanding `README.md` |

The one genuine improvement record in the repository is prose: `README.md` L8 states that the test suite is deliberately small and "covers a few happy paths while leaving important workflows and non-functional behaviours untested", and L30–L31 states that the in-memory storage, demo tokens and incomplete coverage exist for scanner evaluation only. Those acknowledgements are accurate and unusually clear, and they are also untracked — no work item, owner, priority or target sits behind any of them, so nothing would show whether a gap had been closed. What the repository does have is a cheap, working improvement mechanism that requires no tracker: every defect that matters can become one more assertion in `test_api.py`, which is precisely how the existing three came to exist.


### 6.5.8 References

- `README.md` — the only documentation artifact, and the source of every declared operating property this section rests on: the fixture's purpose (L3), the declared project/task workflows, team membership and simulated billing limit (L6–L7), the deliberate incompleteness of the test suite (L8), the absence of any external database or service with all data in memory (L9), the bootstrap and start sequence `uvicorn app.main:app --reload` (L13–L16), the loopback documentation origin `http://127.0.0.1:8000/docs` (L18), the single test command `pytest -q` (L20–L23), the environment-free operating contract (L25–L28), and the prohibition on deployment and on real credentials (L30–L31) that bounds every absence recorded in §6.5.2 through §6.5.7.
- `test_api.py` — the executable specification and the sole source of asserted observability behaviour: the `app.main` import surface including the in-memory containers `PROJECTS`, `TASKS`, `USAGE` (L2), the in-process `TestClient(app)` transport (L1, L4), the demo owner credential (L5), the per-test state reset that makes the health route's state-independence observable (L8–L11), the whole-body health assertion that pins `{"status": "ok"}` (L14–L15), the create-then-list path establishing listing visibility (L18–L22), and the only refusal in evidence, `401` for a missing header (L25–L26).
- `app.main` (module `app`, referenced at `test_api.py` L2 and `README.md` L16) — named as the home of the application object, the guard, the routes and the three in-memory containers; absent from every commit, which bounds every statement in this section about handler-level logging, instrumentation, middleware, startup hooks and any route beyond the three exercised.
- Repository root (path `""`) — contained exactly two tracked files and no sub-folders, establishing that no metrics endpoint, logging configuration, tracing exporter, alert rule, dashboard definition, collector, `requirements.txt`, container file, CI pipeline or operations document exists in the checkout.
- `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` and `.pytest_cache/` (untracked) — recorded the environment of the last test invocation (CPython 3.12, pytest 9.2.0) and the failure state `.pytest_cache/v/cache/lastfailed = {"test_api.py": true}` with an empty `nodeids` list, confirming that collection failed and no test executed in this checkout.
- Repository history (`git ls-files`, `git log`, `git log --diff-filter=D`, `git branch -a`) — two commits on a single `main` branch, no file ever deleted, no branch beyond `origin/main`; establishes that no monitoring, logging or incident-response artifact once existed and was removed.
- Verification run (`python3 -m pytest -q`) — produced `ModuleNotFoundError: No module named 'fastapi'`, `1 error during collection`, and the only measured duration cited in this section (`1 error in 0.10s`).
- No web sources were used. Every statement in this section derives from the two tracked files, the repository history and the recorded runtime observations above; the only quantities that are not repository facts are the recommended thresholds in §6.5.5.2, which are labelled as recommendations.


## 6.6 Testing Strategy

### 6.6.1 Testing Approach

**Determination.** `Detailed Testing Strategy is not applicable for this system.` The checkout contains no production source (`app.main` is referenced at `test_api.py` L2 and `README.md` L16 but exists in no commit), no user interface, no database, no outbound integration and no pipeline that could run anything automatically. What it contains is one 27-line pytest module whose incompleteness is a specified property — "a deliberately small test suite: it covers a few happy paths while leaving important workflows and non-functional behaviours untested" (`README.md` L8) — in a repository whose README forbids deployment (`README.md` L31).

A full enterprise testing strategy would therefore have nothing to attach to. UI automation, cross-browser matrices, database integration, external-service mocking, load and soak testing, and layered environment promotion all presuppose artifacts this repository does not have. Documenting them would describe a system other than the one in the checkout. This section instead documents, completely, the testing approach the artifacts support — a single-file pytest suite that drives the real FastAPI application object in process through `fastapi.testclient.TestClient` and resets the module-level stores before every test — and states plainly, topic by topic, where a standard testing outline has no subject matter.

Testing is not incidental here. The harness is catalogued as F-009 (§2.1.9) and is the only executable specification of the service: three test functions, five `assert` statements, zero test classes, and no mocking, parametrisation or fixture library anywhere in the tree.

**Why the standard outline collapses.** Four absent capabilities remove most of the conventional testing surface, and one present capability removes the rest.

| Outline topic | Position in this repository | Evidence |
|---|---|---|
| Database integration testing | Not applicable — no database, driver, ORM or migration exists; all state is three module-level objects in the process heap | `README.md` L9; `test_api.py` L2, L8–11 |
| External-service mocking | Not applicable — no outbound call exists to intercept, and the only credential authority is an in-process demo token | `README.md` L9, L28; `test_api.py` L5 |
| UI / browser end-to-end | Not applicable — no front-end asset, template or client application; the only rendered page is framework-generated OpenAPI documentation | `README.md` L18 |
| Performance and load testing | Not evidenced — no benchmark, threshold, SLA or load tool appears in either artifact | §4.7; §6.1.3.4 |
| CI/CD test automation | Not present — no `.github` directory, pipeline file or quality gate | §3.6.4 |

**Evidence basis.** Statements in this section carry the same three strengths used in §6.1: **asserted** when a test in `test_api.py` exercises the behaviour, **declared** when `README.md` states it without executable trace, and **absent** when the topic has no artifact at all. Where a practice is recommended rather than observed, it is labelled as a recommendation and keyed to an existing artifact; no threshold, tool or percentage is invented.

**Test strategy matrix.** The matrix records every level of the conventional pyramid that has a trace in this repository, and the level each trace reaches.

| Level | Technique observed | Scope exercised | State |
|---|---|---|---|
| Unit / behaviour | pytest function tests, xunit-style `setup_function` reset | Route outcomes asserted through the API; no handler or helper is called directly | Present — 3 tests (`test_api.py` L14, L18, L25) |
| API integration | `TestClient(app)` over the real ASGI stack, no socket | Routing, bearer-token guard, JSON parsing and serialization | Present — one module-level client (`test_api.py` L1, L4) |
| Component / store | Direct import of `PROJECTS`, `TASKS`, `USAGE` | State reset only; no assertion reads these objects directly | Partial (`test_api.py` L2, L8–11) |
| End-to-end journey | Create then list within one test | Composition of F-002 and F-003 into one owner journey (§4.2.5) | Present — single journey (`test_api.py` L18–22) |
| Contract / negative | One asserted refusal | Missing `Authorization` header returns `401` | Partial (`test_api.py` L25–26) |
| Performance, browser, database, external service | None | — | Absent |

**Assertion coverage by feature.** The suite asserts against four of the nine catalogued features and leaves five with no executable trace. This table is the section's coverage baseline; §6.6.3 restates it as metrics.

| Feature | Asserted by | Level reached | Residual gap |
|---|---|---|---|
| F-001 Health Probe | `test_health_endpoint` (L14–15) | Body equality on `GET /health` | Status code, headers and every non-`ok` state unasserted |
| F-002 Project Creation | `test_owner_can_create_and_list_project` (L19–21) | One happy-path create, `200`, `name` echoed | Invalid body, duplicate name, unauthenticated create, `id` format unasserted |
| F-003 Project Listing | Same test (L22), plus L26 for refusal | One-record listing, `401` on missing header | Empty store, ordering with two or more records, pagination and filtering unasserted |
| F-004 Bearer-Token Authentication | `test_missing_token_is_rejected` (L25–26) | Absent header → `401` | Malformed header, unknown token, wrong role, any second role unasserted |
| F-005 Task Workflow | Nothing | None | Container is cleared, never exercised (L10) |
| F-006 Team Membership | Nothing | None | No store, route or test references membership |
| F-007 Simulated Billing Limit | Nothing | None | Counter is reset, never read or asserted (L11) |
| F-008 In-Memory State Stores | `setup_function` (L8–11) | Reset contract asserted by dependence | No assertion inspects store contents directly; no eviction or growth behaviour exists to test |
| F-009 In-Process Test Harness | The whole module | Harness itself | Not runnable in this checkout (§6.6.1.2) |

#### 6.6.1.1 Unit Testing

**Frameworks and tools.** The suite depends on exactly two imports (`test_api.py` L1–2): `fastapi.testclient.TestClient` as the transport and the application package as the subject. Nothing else is required, and no assertion, mocking, parametrisation or reporting library appears.

| Tool | Role in the suite | Version | Evidence |
|---|---|---|---|
| pytest | Test discovery, `test_*` function collection, xunit-style hook resolution | Undeclared; no manifest, no `pytest.ini`, `pyproject.toml`, `tox.ini` or `setup.cfg` exists. The checkout was exercised with pytest 9.2.0 on CPython 3.12 | `README.md` L22; `test_api.py` L8, L14 |
| `fastapi.testclient.TestClient` | In-process ASGI client; every request traverses real routing, dependency injection and serialization | Undeclared; `fastapi` was absent from the exercising environment | `test_api.py` L1, L4 |
| httpx | Transport beneath `TestClient`; required for the L1 import to succeed at all | Undeclared, transitive (§3.2.2) | Upstream Starlette packaging |
| Assertion, mocking, coverage, fixture and reporting libraries | None used and none installed by any manifest | — | Term sweep of both files finds no `mock`, `fixture`, `parametrize`, `pytest.mark` or `pytest.raises` |

**Test organization structure.** One flat module at the repository root, named `test_api.py`, with no `tests/` directory, no package `__init__.py`, no `conftest.py`, no markers and no test classes (zero `class` declarations). Discovery therefore relies entirely on pytest defaults: a file matching `test_*.py` at the rootdir, containing module-level functions whose names begin with `test_`. Shared state is declared at module scope rather than in fixtures — one `client = TestClient(app)` (L4) and one header mapping `OWNER` (L5) — so the transport is constructed once per session-less run and reused by all three tests. Isolation is xunit-style, not fixture-based: `setup_function()` (L8) is resolved by pytest's function-level hook mechanism and clears `PROJECTS` and `TASKS` and zeroes `USAGE["used"]` before each test.

The organizational consequence is that the suite is one unit of collection. A defect in the module-level import fails all three tests at once, which is exactly the state of this checkout: `pytest -q` reports `ERROR collecting test_api.py` with `ModuleNotFoundError: No module named 'fastapi'` and runs zero tests.

**Mocking strategy.** There is no mocking. The suite is deliberately mock-free, and three structural facts show it is a design position rather than an omission:

- The subject is the real object. `TestClient(app)` wraps the application imported from `app.main` (L2, L4), so no handler, dependency or serializer is replaced; authentication, routing and JSON encoding all execute.
- State is reset instead of substituted. Where a conventional suite would replace a repository with a mock, `setup_function` mutates the genuine containers in place (L8–11). This works only because the stores are process-global objects, not injected collaborators (§6.1.2.1).
- No seam is stubbed. No `unittest.mock`, `monkeypatch`, `responses` or `respx` call appears anywhere, and the demo credential at L5 is used as a literal rather than patched in.

The strategy's limitation follows directly: nothing can simulate a failure the application does not produce on its own. There is no way, with the artifacts present, to force a store write failure, a token-mapping exception or a serialization error, because the collaborators are concrete module objects with no injection point. A mock-based strategy would require an implementation layer to mock — the missing `app.main` (§3.2.3).

**Code coverage requirements.** None exist. No coverage tool is installed, no `--cov` flag is documented, no `.coveragerc` or `[tool.coverage]` block exists, and `README.md` L22 specifies the whole invocation as `pytest -q`. Coverage has therefore never been measured, so no percentage can be reported for this repository — and per `README.md` L8 the absence of coverage is the fixture's intent.

What can be stated without measurement is route-level assertion coverage, which is the metric the artifacts support: three routes are evidenced (`GET /health`, `POST /projects`, `GET /projects`), and each has at least one asserted outcome, while only `GET /projects` has both an admitted and a refused case asserted. Every other route the README implies — tasks, membership, billing — is entirely unasserted (§6.6.1.2).

A coverage *target* would be a recommendation, and the only defensible one is behavioral rather than numeric: every evidenced route carries one asserted success path and one asserted refusal path. A blanket line-coverage gate is actively inconsistent with this system, because the application package it would measure is absent, so any `--cov` run today fails at import before producing a report.

**Test naming conventions.** Names are pytest-discovered `test_*` functions in `snake_case`, and two of the three read as behaviour sentences of the form actor–action–expectation:

| Test | Naming form | What the name promises |
|---|---|---|
| `test_health_endpoint` (L14) | Subject only | Names the route under test, not the expected outcome |
| `test_owner_can_create_and_list_project` (L18) | Actor + capability + workflow | Names the role (`owner`), the two HTTP operations and the composed journey |
| `test_missing_token_is_rejected` (L25) | Condition + expected outcome | Names the trigger (absent token) and the rejection it must produce |

The convention in practice is descriptive-intent naming at function level, with no class-based grouping prefix, no docstrings and no comments anywhere in the module. The asymmetry is worth noting for anyone extending the suite: two tests state the expectation in the name and one does not, so the name alone cannot be relied on to reveal the asserted contract — the body must be read.

**Test data management.** All test data is inline literals in the module, reset before each test, and nothing is parameterised, factory-built or generated:

- **Credentials**: one static header mapping, `OWNER = {"Authorization": "Bearer owner-token"}` (L5). It is a demo string, not a secret (`README.md` L31), which is the only reason a hard-coded credential is acceptable here.
- **Payloads**: one literal request body, `{"name": "Release QA"}` (L19), asserted back by the same literal at L21.
- **State preconditions**: `setup_function` (L8–11) empties `PROJECTS` and `TASKS` and sets `USAGE["used"] = 0`, giving every test an empty store and a zeroed counter.
- **Identifiers**: never hard-coded. The created `id` is compared to itself across two calls (L22), so the identifier scheme stays unconstrained by the suite — a deliberate and correct coupling choice.

Three consequences follow from this approach. Data uniqueness between runs is not needed because state is process-local and reset per test. Data collision within a run is impossible only while execution is sequential and single-process, since the reset mutates shared globals (§6.6.2). And any extension of the suite must add its seeding to `setup_function` rather than to a fixture, or it will inherit state from the previous test — the index-`0` assertion at L22 depends on a store that was emptied moments earlier.

**Example test pattern.** The pattern every existing test follows — reset through the hook, drive the real stack, assert on the decoded response — is:

```python
def setup_function():
    PROJECTS.clear(); TASKS.clear(); USAGE["used"] = 0
assert client.get("/projects").status_code == 401
```

#### 6.6.1.2 Integration Testing

**Service integration test approach.** There is one service and no peer to integrate with (§6.1.2.2), so the only integration seam in the system is internal: transport → route → credential guard → in-memory store → serializer. `TestClient(app)` exercises that whole chain in a single process without opening a socket, which makes the suite an integration test of the ASGI stack and a unit test of each route at the same time. The uvicorn listener path documented at `README.md` L16 is *not* exercised by any test: nothing in the suite binds a port, so socket binding, server startup and the `/docs` route are covered only by manual inspection.

**API testing strategy.** Testing is contract-level: each assertion pins a decoded response, and the suite deliberately mixes a whole-body comparison with field-level ones. The strategy is defensible and incomplete in a specific, enumerable way.

| Route | Asserted | Unasserted | Evidence |
|---|---|---|---|
| `GET /health` | Whole decoded body equals `{"status": "ok"}` | Status code, headers, behaviour under any degraded state | `test_api.py` L15 |
| `POST /projects` | Status `200` (explicitly not `201`), `name` echoed, `id` present and reusable | Invalid body (`422`), duplicate `name`, unauthenticated create, response headers | `test_api.py` L19–21 |
| `GET /projects` | Created record visible at index `0` with matching `id`; missing header returns `401` | Empty-store response, ordering beyond one record, query parameters, error body, `WWW-Authenticate` | `test_api.py` L22, L26 |
| Task, membership, billing routes | Nothing — no path, verb or status code appears in either artifact | Everything | `README.md` L7 declares them; §4.2.6 records the gap |

Two API-testing gaps deserve naming because they hide defects a scanner would flag. The refusal case asserts a status code and nothing else (L26), so an error envelope that leaked internal detail or omitted a challenge header would pass. And the whole-body equality at L15 makes the health contract strict in one direction only: any added field breaks the test, which is correct if the body is a contract and wrong if the handler later needs to report readiness detail (§6.1.4.1).

**Database integration testing.** Not applicable: there is no database, no driver, no ORM and no migration in either artifact, and `README.md` L9 states the absence explicitly. The substitute pattern is store-level reset through the imported containers (L8–11), which tests the handlers' effect on state indirectly — the only direct evidence that `POST /projects` wrote anything is the subsequent listing at L22. No test inspects `PROJECTS`, `TASKS` or `USAGE` after a request, so the assertions verify observable behaviour rather than storage internals. That is the right trade-off for this system, and it means the store contract itself (types, uniqueness, ordering) is untested.

**External service mocking.** Not applicable: the application makes no outbound call, requires no environment configuration (`README.md` L28) and holds no key material. The one credential authority is the literal demo token at L5, resolved in process, so there is no identity provider, token endpoint or webhook to stub. This absence is also why the suite needs no network isolation, no recorded fixtures and no `vcr`-style cassette: nothing leaves the process.

**Test environment management.** The environment is the one documented manual loop, and it cannot be completed from this checkout.

| Environment requirement | State in this checkout | Evidence |
|---|---|---|
| Python interpreter | No pin. Exercised on CPython 3.12; upstream FastAPI, Starlette, uvicorn and pytest all require 3.10 or newer (§3.1.1) | Exercise run; §3.2.3 |
| Dependency install | `pip install -r requirements.txt` is documented, but no `requirements.txt` exists in any commit | `README.md` L15; repository tree |
| Test execution | `pytest -q` from a shell in an activated virtual environment; no other invocation is documented | `README.md` L13–14, L22 |
| Environment variables / secrets | None read and none needed; no `os.environ` or `getenv` call exists anywhere | `README.md` L28; term sweep |
| Provisioned services | None — no database, broker, cache or container | `README.md` L9; §3.6.3 |
| Isolation mechanism | `python -m venv .venv` with the POSIX and Windows activation forms given | `README.md` L13–14 |

The blocking defect is the second row. In the environment where this section's claims were verified, `fastapi` is not installed and `app.main` does not exist, so the documented command fails during collection:

```
E   ModuleNotFoundError: No module named 'fastapi'
ERROR test_api.py — 1 error in 0.09s
```

Because `test_api.py` L1 imports `fastapi.testclient` before L2 imports the application, the first failure masks the second: with `fastapi` installed, L2 would fail next on the absent `app` package. The environment therefore needs two restorations before any test can run — the dependency manifest named by the README, and the implementation package that manifest would install. Until then, the suite's state is "complete as a file, not runnable as a checkout", which is consistent with the collection-failure record pytest left in `.pytest_cache/v/cache/lastfailed`.

#### 6.6.1.3 End-to-End Testing

**E2E test scenarios.** The only end-to-end journey with an executable specification is the owner journey of §4.2.5: create a project and read it back. It runs entirely in process, with no browser, no server and no second component.

| Scenario | Coverage | Evidence |
|---|---|---|
| Owner creates a project, then lists it | Covered — the composed journey, including `id` round trip | `test_api.py` L18–22 |
| Anonymous caller is refused on a protected route | Covered for one route and one trigger | `test_api.py` L25–26 |
| Health probe answers without a credential | Covered as a side effect of the whole-body assertion | `test_api.py` L14–15 |
| Task workflow (F-005) | Absent — `TASKS` is cleared but never exercised | `test_api.py` L10; §4.2.6 |
| Team membership (F-006) | Absent — no artifact references it | `README.md` L7 only |
| Simulated billing limit (F-007) | Absent — `USAGE` is zeroed but never read or asserted | `test_api.py` L11; §4.2.6 |
| Update, delete or close a project; listing an empty store | Absent — no such route or assertion is evidenced | Repository-wide sweep |

There is no scenario runner, no feature/cucumber layer, no Playwright, Selenium, Cypress, Pact or Postman collection anywhere in the tree, and no scripted journey outside pytest. The E2E capability of this system is therefore exactly one test function, and the honest summary is that the fixture's end-to-end coverage is asserted for one workflow and absent for the three workflows its README advertises.

**UI automation approach.** Not applicable. The repository ships no front-end asset, template, static file or client application; the only page a user can see is the OpenAPI UI that FastAPI generates at `/docs` (`README.md` L18), which is framework-supplied rather than owned code. Automating it would test a third-party Swagger UI against a service that the same suite already drives at the API layer, with no assertion the suite does not already make more cheaply. If a UI is ever added, the natural entry point is the same `TestClient` stack plus a browser driver — but no such dependency exists or is declared.

**Test data setup and teardown.** Setup is a single per-function hook that resets in-memory state (L8–11); teardown does not exist — no `teardown_function`, no `yield` fixture, no session-scoped cleanup and no temporary directory. The asymmetry is deliberate and mostly sound: because no external resource is acquired, there is nothing to release, and because state is reset *before* each test rather than after, a crashed test cannot contaminate the next one. Two consequences should be recorded rather than glossed over. First, the final test's state survives the run, so a process that has just executed the suite holds whatever `test_missing_token_is_rejected` left behind — an empty project store and one record's worth of nothing, in practice, but no invariant enforces it. Second, the reset is destructive to a human's data: running `pytest -q` against a long-lived process wipes any record created by hand, which is the same hazard recorded for recovery in §6.1.4.2.

**Performance testing requirements.** None are stated and none are measured. No latency, throughput, concurrency or memory target exists (§4.7), no benchmark or profiler is present, and no assertion anywhere is time-sensitive — which is the right call, since a timing assertion against a three-test suite would be a flake generator. Two structural facts bound what any future performance test could claim: the suite bypasses the socket and the server, so any timing derived from it excludes transport and understates a served deployment (§6.1.3.4); and the stores are unbounded process globals with no eviction (§6.1.3.5), so a growth or soak test would measure the host's memory rather than a designed limit. A performance requirement should not be introduced here without first introducing a target and a provisioned environment, neither of which the fixture permits (`README.md` L9, L28, L31).

**Cross-browser testing strategy.** Not applicable. No application code executes in a browser: every response is JSON over HTTP, so the client-side compatibility surface is the consumer's, not this repository's, and the single HTML surface (`/docs`) is generated by the framework. There is no browser matrix, no headless driver, no viewport or device configuration and nothing to pin across engines — a browser compatibility programme for this system would test Swagger UI's rendering, not the service's behaviour.

### 6.6.2 Test Automation

Test automation does not exist in this repository. The suite is executed by a human typing one command in an activated virtual environment, and every automated capability a pipeline would provide — a trigger, an isolated runner, parallelism, a machine-readable report, a gate — is absent. `README.md` L20–23 defines the entire automation surface: a heading called "Run tests" and the command `pytest -q`.

| Automation aspect | State | Evidence |
|---|---|---|
| Pipeline definition | None. No `.github` directory, no `Jenkinsfile`, `.gitlab-ci.yml`, `azure-pipelines.yml`, `bitbucket-pipelines.yml` or `.circleci` config exists | §3.6.4; repository tree holds two tracked files |
| Trigger | Manual only: a developer runs `pytest -q` after activating `.venv` | `README.md` L13–14, L22 |
| Runner image / environment | None defined; the interpreter and packages are whatever the developer's virtual environment resolves | `README.md` L13–15; no manifest |
| Parallelism | Not configured; pytest's default sequential execution applies | No config file; `test_api.py` L2, L8–11 |
| Reporting | Terminal output only, in quiet mode; no JUnit XML, HTML, coverage or annotation output | `README.md` L22 |
| Gates | None — no lint, type, security, dependency-audit or coverage step exists to fail a change | §3.6.4 |
| Retention / history | None beyond pytest's own cache: `.pytest_cache/v/cache/nodeids` and `lastfailed`, which currently record no collected tests and a module-level failure | `.pytest_cache/v/cache/` contents |

**CI/CD integration.** Continuous integration is absent by design rather than oversight: the repository has nothing to release, deployment is prohibited in writing (`README.md` L31), and the advertised coverage gap would make a coverage gate counterproductive (§3.6.4). Two facts nevertheless make the absence operationally visible. First, the documented command cannot pass in this checkout, so any pipeline added today would fail on its first step with the collection error recorded in §6.6.1.2. Second, nothing detects the drift that caused it: `requirements.txt` is referenced by `README.md` L15 yet has never existed in a commit, and no automated step checks that documented commands resolve.

A first pipeline, if one were added, has a fixed and short prerequisite order — restore the dependency manifest and the `app` package, install into a clean interpreter, then run `pytest -q`. No step beyond that (matrix builds, artifact publishing, environment promotion) has an artifact to act on.

**Automated test triggers.** None. There is no push, pull-request, schedule, tag or pre-commit trigger anywhere in the tree; `.git` holds two commits and no hook configuration, and no pre-commit framework is declared. Test execution is therefore correlated only with human intent, and the recorded evidence of the last run shows a failure that nobody was notified about — pytest's cache still holds `{"test_api.py": true}` in `lastfailed`.

**Parallel test execution.** Not configured, and structurally constrained in two ways that matter more than the missing flag:

- **In-process concurrency is unsafe.** `PROJECTS`, `TASKS` and `USAGE` are process-global objects (L2), and `setup_function` mutates them in place before each test (L8–11). Two tests interleaving in one process would reset each other's preconditions, and the index-`0` assertion at L22 depends on the store having just been emptied (§6.1.3.1).
- **Distribution points that would work are pointless here.** `pytest-xdist` 3.8.0 was present in the environment where this checkout was exercised, but nothing declares or configures it. Process-based workers would each import their own copy of the three containers, preserving isolation per worker, so distribution is safe in principle — but three tests offer no benefit, and a distributed run would multiply the import path that currently fails.

The environment also carries `pytest-asyncio` 1.4.1.post1, which emits an `asyncio_default_fixture_loop_scope` deprecation warning on every run. No async test exists, so async collection adds a warning and no coverage.

**Test reporting requirements.** No requirement is stated and no report format is configured. The only output is pytest's quiet terminal summary, plus the pass/fail detail it prints for failures. A machine-readable record survives only as pytest's cache files, and those are untracked and disposable. For consumers of this system, that means there is no artifact that answers "when did the suite last pass, and against which revision" — a gap that only becomes material if the fixture is ever extended beyond scanner evaluation.

**Failed test handling.** A failure is surfaced in the terminal and nothing else happens: there is no retry policy, no rerun plugin, no quarantine list, no flake-tracking store and no notification. Failure propagation differs by phase — an import-time failure aborts the whole module as a collection error and runs zero tests, while an assertion failure is reported per test and the remaining tests still run. The distinction matters for anyone triaging this repository, because the current failure is of the first kind: one collection error, no tests executed, nothing to triage individually.

**Flaky test management.** Nothing is configured and, in the artifacts as they stand, nothing needs to be: the suite has no network call, no clock dependency, no random data, no ordering dependency between tests and no shared mutable fixture, so it is deterministic by construction. Determinism is produced by the per-test reset rather than by retry masking, which is the stronger approach — a flaky result here would signal a genuine defect. Four brittleness points should be recorded as the foreseeable sources of future flakiness:

| Brittleness point | Why it could flake | Evidence |
|---|---|---|
| Process-global state with in-place reset | Breaks under any concurrent or multi-threaded execution; state also breaks if a test is run against a served instance rather than in process | `test_api.py` L2, L8–11, L22 |
| Whole-body equality on the health response | Any added field or changed value fails, whether or not the contract changed | `test_api.py` L15 |
| Positional assertion on element `0` of the listing | Depends on the store having been emptied immediately before; also pins no ordering rule beyond one record | `test_api.py` L22 |
| Hard-coded literal payload and hard-coded demo token | Collides the moment a uniqueness rule or token rotation is introduced, since duplicate handling is unasserted | `test_api.py` L5, L19–21 |

**Automation readiness summary.** The suite is automatable in the narrow sense that a single command with a deterministic outcome exists; it is not automatable in the operative sense, because the environment that command needs cannot be rebuilt from the repository and no runner invokes it. The two prerequisites are environmental (a manifest, an implementation package), not test-design changes, so the effort to reach a green automated run is small and entirely restorative.


### 6.6.3 Quality Metrics

No quality metric is defined, measured or enforced anywhere in this repository. There is no coverage tool, no success-rate threshold, no performance objective and no gate; the whole quantitative record consists of what a single `pytest -q` invocation prints to a terminal. The metrics below are therefore split into what the artifacts *establish* and what a maintainer *should* adopt if the fixture is extended — each recommendation is keyed to an existing artifact and none introduces an invented number.

| Metric class | Measured today | Requirement stated | Enforced |
|---|---|---|---|
| Line or branch coverage | Never — no coverage tool installed or configured | None | No |
| Test success rate | Effectively zero: 1 collection error, 0 tests executed in the exercising environment | None | No |
| Performance / latency | Never — no benchmark, profiler or timing assertion | None (§4.7) | No |
| Route and feature assertion coverage | Derivable by inspection only (§6.6.1, §6.6.3) | None | No |

**Code coverage targets.** No coverage percentage can be quoted for this system, and none should be: coverage has never been instrumented, and the package it would measure is absent from the checkout. The target that the artifacts *do* support is behavioral rather than numeric, and it is stated route by route:

| Coverage target (behavioral) | Basis | Status today |
|---|---|---|
| Every evidenced route has one asserted success path | Three routes evidenced: `GET /health`, `POST /projects`, `GET /projects` | Met |
| Every protected route has one asserted refusal path | `GET /projects` → `401` is the only asserted refusal | Partially met — `POST /projects` has none (`test_api.py` L19–26) |
| Every catalogued feature has at least one executable assertion | Nine features catalogued (§2.1) | Not met — F-005, F-006 and F-007 have none |
| Every asserted behaviour is asserted at its boundary, not through a proxy | Whole-body and field-level assertions exist | Mixed — store contents are never inspected directly |

A numeric line-coverage gate would be counterproductive here for two independent reasons: the `README.md` L8 contract declares coverage incompleteness as intended, so a percentage target would contradict the fixture's purpose; and any `--cov` run today fails at import, producing no report to gate on. If a package is restored and coverage is later adopted, the defensible first target is "no evidenced route falls below one success and one refusal assertion", from which a percentage follows as a consequence rather than as an arbitrary floor.

**Test success rate requirements.** The only requirement the artifacts imply is that `pytest -q` run without error in an environment built from the documented steps (`README.md` L13–22) — an expectation the checkout does not meet.

| Run attribute | Observed state | Evidence |
|---|---|---|
| Collected tests | 0 — collection aborted at module import | `python -m pytest -q` in the checkout; `.pytest_cache/v/cache/nodeids` is empty |
| Outcome | 1 error, 0 passed, 0 failed, 0 skipped | pytest summary in the exercising environment |
| Failure class | Import error: `ModuleNotFoundError: No module named 'fastapi'`; the absent `app` package is the next blocker behind it | `test_api.py` L1–2 |
| Persisted record | `{"test_api.py": true}` in `.pytest_cache/v/cache/lastfailed` | `.pytest_cache/v/cache/lastfailed` |

The success-rate requirement to adopt is unambiguous and needs no threshold: three of three tests passing on a clean environment, with collection succeeding. Skips and xfails are not a concern — the suite contains no marker, skip condition or expected-failure declaration, so a skip could only appear if one were added.

**Performance test thresholds.** None exist, and none can be honestly proposed from this repository: no latency, throughput, availability or resource objective is stated anywhere (§4.7), no load tool appears in the tree, and no request timing is asserted. Two constraints should govern any future threshold. The in-process `TestClient` transport excludes the socket and the server, so a threshold derived from it would understate a served deployment and would be measuring the interpreter rather than the service (§6.1.3.4). And the data tier is unbounded process memory with no eviction, so a soak test would measure the host's memory ceiling rather than a designed limit (§6.1.3.5). The interim requirement that *is* supported is negative and worth stating: no assertion may become time-sensitive, because a timing assertion against this suite would manufacture the flakiness that the per-test reset currently prevents.

**Quality gates.** No gate exists at any layer (§3.6.4). The following are the minimum gates that would be consistent with the artifacts if automation were introduced; each is expressed as a pass criterion on an existing artifact rather than as a new number.

| Gate | Pass criterion | Would pass today | Basis |
|---|---|---|---|
| Environment reproducible | `pip install -r requirements.txt` completes from a clean virtual environment | No — no manifest exists | `README.md` L13–15 |
| Collection succeeds | `pytest -q` collects 3 tests | No — import error | `test_api.py` L14–26 |
| Suite green | 3 passed, 0 failed, 0 errors | No — not collected | `test_api.py` |
| Contract preserved | The `401` refusal and the body-equal health response still hold | Unverifiable until collection works | `test_api.py` L15, L26 |

A coverage gate, a lint gate and a security-scan gate are deliberately omitted from that list: no tool supports them in the tree, and adding one would change the fixture's declared character rather than protect it.

**Documentation requirements.** Documentation of testing is limited to two lines of README and the tests themselves. `README.md` L20–23 names the single command; `README.md` L8 states the coverage gap; the module carries no docstrings, no comments and no markers, so a test's intent is carried entirely by its name and body. There is no test plan, no traceability matrix, no coverage report artifact and no changelog — the traceability that does exist lives in section §2.1 of this specification, where each feature cites the assertions that cover it.

The documentation requirement to adopt follows from that pattern and is cheap to meet: every added test states, in its name or a one-line docstring, the route or feature it covers and the outcome it pins, and any behaviour the README declares but no test covers is recorded as a known gap. On that standard the current suite documents F-001 to F-004 well enough to be read as a specification and leaves F-005 to F-007 undocumented by omission — which is exactly the state §4.2.6 and §2.1.9 record.


### 6.6.4 Required Diagrams

Three diagrams record the test apparatus: how a run executes, what the environment contains and does not contain, and how inline literal data reaches the process-global stores and comes back as an assertion. All three are drawn from `test_api.py` and `README.md` only; the absent `app.main` appears in them as a referenced-but-missing module, which is the accurate picture of this checkout.

**Figure 6.6.1 — Test execution flow.** The observed path is the failure branch: collection aborts at the first import. The lower branch is the intended path once the dependency manifest and the application package are restored.

```mermaid
flowchart TD
    Dev["Developer shell<br/>venv activated - README.md L13-14"] --> Cmd["pytest -q<br/>README.md L22"]
    Cmd --> Discovery["Collection: test_*.py at rootdir<br/>pytest defaults, no config file"]
    Discovery --> Import1{"fastapi.testclient importable?<br/>test_api.py L1"}
    Import1 -->|"no - observed today"| Err1["Collection error<br/>ModuleNotFoundError: fastapi<br/>0 tests executed"]
    Import1 -->|"yes"| Import2{"app.main importable?<br/>test_api.py L2"}
    Import2 -->|"no"| Err2["Collection error<br/>absent app package"]
    Import2 -->|"yes"| Bind["Module scope<br/>TestClient(app) - L4<br/>OWNER header mapping - L5"]
    Bind --> Hook["setup_function<br/>PROJECTS.clear, TASKS.clear<br/>USAGE used set to 0 - L8-11"]
    Hook --> T1["test_health_endpoint - L14"]
    Hook --> T2["test_owner_can_create_and_list_project - L18"]
    Hook --> T3["test_missing_token_is_rejected - L25"]
    T1 --> Dispatch["TestClient dispatches over ASGI<br/>no socket, no server"]
    T2 --> Dispatch
    T3 --> Dispatch
    Dispatch --> Asserts["5 assertions evaluated<br/>L15, L20, L21, L22, L26"]
    Asserts --> Report["Quiet terminal output<br/>no report artifact, no gate"]
```

**Figure 6.6.2 — Test environment architecture.** Everything the suite needs lives in one virtual environment on one host. The dashed edges are the elements that would exist in a conventional setup and are provably absent here.

```mermaid
flowchart TD
    subgraph Host["Developer host - single machine"]
        subgraph VEnv["Virtual environment .venv - README.md L13-14"]
            Py["CPython interpreter<br/>3.12 observed, no pin"]
            PytestRunner["pytest 9.2.0 observed<br/>no version declared"]
            Plugins["pytest-asyncio and pytest-xdist present<br/>never configured or used"]
            Deps["fastapi, httpx, starlette<br/>required by test_api.py L1"]
        end
        subgraph Subject["Subject under test - in process only"]
            AppMod["app.main<br/>app, PROJECTS, TASKS, USAGE<br/>referenced, absent from every commit"]
        end
        subgraph Missing["Environment elements that do not exist"]
            Manifest["requirements.txt<br/>named at README.md L15"]
            Runner["CI runner, job, or workflow"]
            CovTool["coverage or reporting tool"]
            Services["database, broker, container, port"]
        end
    end
    Deps --> PytestRunner
    PytestRunner --> Py
    PytestRunner --> AppMod
    Manifest -.->|"would populate"| Deps
    Runner -.->|"would invoke"| PytestRunner
    CovTool -.->|"would instrument"| AppMod
    Services -.->|"not required - README.md L9, L28"| AppMod
```

**Figure 6.6.3 — Test data flow.** Inline literals enter through the client, pass the credential guard, mutate the process-global stores, and return as decoded responses compared by five assertions. `TASKS` and `USAGE` are reset and then never touched again — the visible shape of the untested workflows.

```mermaid
flowchart LR
    subgraph Literals["Inline literals - test_api.py"]
        Tok["OWNER header<br/>Bearer owner-token - L5"]
        Body["request body<br/>name equal to Release QA - L19"]
        Reset["setup_function<br/>clear PROJECTS, TASKS<br/>set USAGE used to 0 - L8-11"]
    end
    subgraph Stack["In-process ASGI stack"]
        Client["TestClient(app) - L4"]
        Route["Route match"]
        Guard["Bearer-token guard"]
        Handler["Route handler"]
    end
    subgraph Stores["Process-global containers - L2"]
        Projects[("PROJECTS")]
        Tasks[("TASKS<br/>cleared, never exercised - L10")]
        Usage[("USAGE used<br/>zeroed, never asserted - L11")]
    end
    subgraph Checks["Assertions on decoded responses"]
        A1["body equals status ok - L15"]
        A2["status 200 and name echoed - L20-21"]
        A3["id at index 0 matches created id - L22"]
        A4["status 401 - L26"]
    end
    Reset --> Projects
    Reset --> Tasks
    Reset --> Usage
    Tok --> Client
    Body --> Client
    Client --> Route
    Route --> Guard
    Guard -->|"credential admitted"| Handler
    Guard -->|"header absent"| A4
    Handler --> Projects
    Projects -.->|"read back by listing"| Handler
    Handler --> Client
    Client --> A1
    Client --> A2
    Client --> A3
```

Read together, the three diagrams locate the testing gap precisely: the apparatus itself is coherent and deterministic (Figures 6.6.1 and 6.6.3), while the environment that would let it run is incomplete (Figure 6.6.2). Neither diagram shows a second process, a network hop, a provisioned service or a persistent store in the test path — the property that makes this suite the cheapest possible verification layer for the service, and the property that keeps it from being a strategy rather than a smoke test.


### 6.6.5 Security Testing Requirements

Security testing requirements are largely unaddressable in this repository, and the reason is the same as everywhere else in this section: the code that would be attacked is absent. The checkout has no SAST, DAST, dependency-audit, secret-scanning or fuzz tool, no abuse-case assertion beyond one `401`, and no manifest to audit. The prompt's note is therefore answered by recording, control by control, what a security test would have to assert and whether anything asserts it today.

| Control to test | Required assertion | Asserted today | Evidence |
|---|---|---|---|
| Missing credential on a protected route | Refusal with a client-error status on every protected route, not just one | Partially — `GET /projects` only, and only the status code | `test_api.py` L25–26 |
| Malformed `Authorization` value | A malformed or non-`Bearer` value is refused, not treated as anonymous-allowed | No — no case exists | Term sweep: no `Bearer ` variant, no malformed-header test |
| Wrong or insufficient role | A valid token without the route's role is refused with a distinct status (`403`) | No — no second role is even named | `test_api.py` L5 is the only credential; `403` appears nowhere |
| Refusal response disclosure | Error body carries no internals and no token echo | No — body and `WWW-Authenticate` header are unasserted | `test_api.py` L26 |
| Credential hygiene | No real secret in the tree; the demo token is fixture data only | Declared, not tested — the literal is intentional and the README prohibits real credentials | `README.md` L31; `test_api.py` L5 |
| Input handling on request bodies | Malformed, empty, oversized and duplicate payloads produce defined refusals rather than `5xx` | No — only one well-formed body is submitted | `test_api.py` L19; §4.5.1 |
| Injection and unsafe deserialization surface | No SQL, shell, template, path or file handling is reachable from a request | Not applicable in evidence — no such operation appears in either artifact | Term sweep of both files |
| Transport and exposure | The listener is loopback-only and no TLS or CORS policy is claimed | Declared — loopback documentation URL only; no security configuration exists | `README.md` L18; §3.6.5 |
| Dependency and supply-chain risk | Pinned, audited dependencies | Impossible — no manifest, therefore nothing to pin or audit | §3.2.3, §3.6.2 |
| Abuse resistance | Rate limiting or quota enforcement exists and is tested | No — the simulated billing limit has no evidenced enforcement point (F-007) | `README.md` L7; §4.2.6 |

Two conclusions for anyone using this fixture for scan evaluation. First, the access-control gap is the intended subject: one credential, one asserted denial, no role model in evidence, and an `401` whose body is never inspected — so a security review must read the absent branches as untested, not as passing. Second, the security test surface cannot be enlarged without the implementation package; every row above that says "No" is a test that needs a route or handler to exist before it can be written.


### 6.6.6 References

- `test_api.py` — the sole executable specification: the two imports that fix the toolchain and subject (`fastapi.testclient.TestClient` L1, `app.main` L2), the module-level client and owner credential (L4–5), the xunit-style reset hook (L8–11), and the three tests with their five assertions — health body equality (L14–15), create-then-list round trip with status `200` and echoed name (L18–22), and the `401` refusal on a missing credential (L25–26). Every observed testing practice in this section derives from this file.
- `README.md` — declared the run command `pytest -q` (L20–23), the virtual-environment install loop (L13–15), the uvicorn run mode and `/docs` surface (L16, L18), the intentionally incomplete test coverage (L8), the absence of any external database or service and the in-memory data tier (L9), the self-contained/no-environment contract (L28), and the prohibition on deployment with real credentials (L30–31).
- `app.main` (module `app`, referenced at `test_api.py` L2 and `README.md` L16) — named as the subject under test holding `app`, `PROJECTS`, `TASKS` and `USAGE`; absent from every commit, which is why collection fails and why no handler-level test can be described.
- `.pytest_cache/v/cache/nodeids` and `.pytest_cache/v/cache/lastfailed` — the only persisted execution record: no collected node IDs and `{"test_api.py": true}`, confirming a module-level collection failure rather than a per-test failure.
- `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` — artifacts naming the interpreter and runner actually used (CPython 3.12, pytest 9.2.0), evidence that no version is declared anywhere in the tree.
- Repository root (path `""`) — contained exactly the two files above with no `app/` package, no `requirements.txt`, no `tests/` directory, no `conftest.py`, no pytest/tox/setup configuration, no coverage configuration, no container definition and no `.github` or other pipeline directory, establishing the absence of every automation, coverage, gate and environment artifact this section reports.
- Repository history (`git log`, `git ls-files`) — two commits on a single `main` branch, with no file ever deleted, establishing that no test suite, manifest or pipeline existed earlier and was removed.
- Sections of this specification relied on for consistency: §2.1 (feature identifiers F-001–F-009 and their evidence basis), §3.2 (framework and transitive-dependency facts, including the `httpx` requirement beneath `TestClient`), §3.6 (absence of build, containerization and CI/CD), §4.2 (the evidenced owner journey and the declared-but-unrouted workflows), §4.7 (absence of timing and SLA objectives) and §6.1 (single-process architecture, process-global state and its effects on concurrent test execution).
- No external web source was consulted for this section; the only upstream packaging claim (Starlette's `TestClient` requiring `httpx`) is taken from §3.2.2, and every other statement rests on the two repository files or on a command executed directly in the checkout.


# 7. User Interface Design

## 7.1 No User Interface Required

**No user interface required.**

This repository defines no user interface. It contains two files — `README.md` and `test_api.py` — and neither authors presentation markup, styling, client-side code, or a route that returns HTML. The UI concerns this section would otherwise document are recorded below as a disposition table with the check that establishes each, followed by the one browser-rendered surface the repository does reference and the HTTP/JSON contract that any future client would consume.

### 7.1.1 Determination and Scope of the Finding

`README.md` L3 describes the project as "A compact FastAPI service", and its "What is included" list (L5–9) enumerates an API with bearer tokens and role checks, project and task workflows with team membership and a simulated billing limit, a small test suite, and in-memory storage. No bullet, sentence or command in either file mentions a screen, page, form, view, widget, theme, stylesheet or browser application. The service is headless: its only interaction surface is HTTP with JSON payloads.

The absence is a property of the checked-in artifacts, not of the runtime alone. The implementation package the tests import — `app.main`, holding the application object `app` and the containers `PROJECTS`, `TASKS`, `USAGE` (`test_api.py` L2) — is absent from the checkout, so no handler source exists here that could declare an HTML response. §1.3 places "any user interface beyond FastAPI's generated `/docs` page" outside the supported scope of the artifacts as they stand, and §5.1 lists component **C-7**, the OpenAPI documentation surface at `/docs`, as the system's only human-facing interface.

### 7.1.2 Evidence Basis

The finding rests on four independent checks over the whole checkout, not on a sample.

| Check | How it was performed | Result |
|---|---|---|
| Tracked file set | `git ls-files` at the repository root | Exactly two files: `README.md`, `test_api.py` |
| Directory inventory | `find . -type d`, excluding `.git` | No application sub-folders; only the untracked tool caches `__pycache__/` and `.pytest_cache/` |
| UI asset sweep | `find` for `package.json`, `*.html`, `*.css`, `*.js`, `*.jsx`, `*.ts`, `*.tsx`, `*.vue`, `*.svelte`, `*.jinja*` | Zero matches; also no `requirements.txt` or `pyproject.toml` |
| Text sweep | Case-insensitive `grep` for `HTMLResponse`, `StaticFiles`, `Jinja2Templates`, `response_class`, `mount(`, `@app.`, `APIRouter`, `redirect`, `/docs`, `/redoc`, `/openapi`, and for `html`, `template`, `jinja`, `static`, `css`, `javascript`, `typescript`, `react`, `vue`, `svelte` | One hit in project content: `README.md` L18. The only other matches are pytest's own untracked cache files (`.pytest_cache/CACHEDIR.TAG`, `.pytest_cache/README.md`) |
| History | `git log --all --name-only` across both commits (`55b28c2` "Initial commit", `6206151` "Add files via upload") | `README.md` and `test_api.py` are the only paths ever tracked, so no UI file was deleted or renamed away |
| Branches | `git branch -a` | A single branch, `main`; no feature or frontend branch exists |

### 7.1.3 The Sole Browser-Rendered Surface: `/docs`

The one browser-facing artifact in the repository is an instruction, not an implementation:

```bash
uvicorn app.main:app --reload        # README.md L16
# then open http://127.0.0.1:8000/docs   # README.md L18
```

That page is FastAPI's autogenerated Swagger UI, produced at runtime from the OpenAPI schema the application object publishes. The repository neither authors nor configures it: no custom title, description, favicon, logo, theme override, documentation URL, or static-file mount appears anywhere in the checkout, and the underlying schema is derived from route and model declarations inside the absent `app.main`, so its content cannot be inspected here. Because the page belongs to the framework rather than to the project's design, it does not make the UI items below applicable — it is a development convenience for a reviewer exercising the API, and §5.1 records it as a read-only, `README`-only surface.

```mermaid
flowchart LR
    Reviewer["Reviewer browser<br/>127.0.0.1:8000/docs<br/>README.md L18"]
    Client["Any other HTTP client<br/>JSON over loopback"]
    subgraph Process["Single Python process - app.main:app"]
        Swagger["Swagger UI assets<br/>bundled with the framework,<br/>not authored here"]
        Schema["OpenAPI schema generated<br/>from route and model declarations"]
        Routes["Health and project routes<br/>plus declared task, membership<br/>and billing behaviour"]
    end
    Reviewer -->|"HTML and JSON"| Swagger
    Swagger -->|"fetches schema"| Schema
    Schema -->|"derived from"| Routes
    Client -->|"HTTP plus JSON"| Routes
```

### 7.1.4 Disposition of the Enumerated UI Concerns

| Concern | Disposition | Basis |
|---|---|---|
| **Core UI technologies** | Not applicable. The only client technology evidenced is the framework's built-in Swagger UI, whose assets ship with FastAPI and are unpinned because no dependency manifest exists in the checkout | `README.md` L18; absence of any `requirements.txt` |
| **UI use cases** | None defined. Every workflow in the repository is a programmatic HTTP round trip, not an on-screen task: the owner project round trip, the anonymous refusal, and the liveness probe | `test_api.py` L14–26 |
| **UI / backend interaction boundary** | No UI side exists, so there is no browser-to-service boundary to specify. The boundary a future client would consume is the HTTP/JSON contract in §7.1.5 | `test_api.py` L14–26; §5.1.4 |
| **UI schemas** | No view model, form schema, component contract or client-side state shape exists. The only schemas in evidence are the wire shapes in §7.1.5 | `test_api.py` L15, L19–22 |
| **Screens required** | None. There is no screen inventory, route table, navigation model or view hierarchy; the single referenced page is framework-generated | `README.md` L18; repository tree |
| **User interactions** | None authored. The three interactions that are specified are issued by `TestClient` in pytest, not by a person | `test_api.py` L4, L15, L19–26 |
| **Visual design considerations** | None. The checkout holds no stylesheet, design token, typography, colour, iconography, layout, grid, responsive breakpoint, theme, accessibility attribute or localisation resource | UI asset and text sweeps in §7.1.2 |

### 7.1.5 Interaction Boundary and Wire Shapes

Although no UI consumes them, the request and response shapes a client would bind to are the only schema-like definitions the repository contains. They are asserted verbatim by the test suite.

| Endpoint | Request | Response | Evidence |
|---|---|---|---|
| `GET /health` | No credential, no body | Body exactly `{"status": "ok"}`; whole body compared, status code not asserted | `test_api.py` L14–15 |
| `POST /projects` | JSON body `{"name": "<text>"}` with header `Authorization: Bearer owner-token` | `200`; body carries the echoed `name` and a generated `id` | `test_api.py` L19–21 |
| `GET /projects` | Header `Authorization: Bearer owner-token`; no body | JSON array of project objects; the created project appears at index `0` with the same `id` | `test_api.py` L22 |
| `GET /projects` (no header) | No `Authorization` header | `401`; body not asserted | `test_api.py` L25–26 |

Three properties of this contract constrain any future presentation layer. Credentials travel in a bearer header rather than a session cookie, so a browser client would need to attach the token itself. Project records are wider than their payload — the body supplies `name`, the stored record adds `id` — so a client cannot render an identifier it did not receive in the creation response. And no error body, validation message or status code beyond `200` and `401` is evidenced, so no error-presentation design could be derived from the artifacts today.

Anything that did add a user interface would also have to respect the fixture's stated operating contract: `README.md` L28 requires that a scanner configure no environment because the project is self-contained, and L31 forbids deploying it or using real credentials. No second process, asset pipeline or build step is evidenced anywhere, so any such UI would have to be served by the same ASGI application.


## 7.2 References

- `README.md` — sole project description: declared the service as a FastAPI application (L3), enumerated the included capabilities with no UI among them (L5–9), supplied the `uvicorn app.main:app --reload` command (L16), and named the only browser-rendered surface, `http://127.0.0.1:8000/docs` (L18), plus the self-contained (L28) and non-deployable (L31) constraints.
- `test_api.py` — the only executable contract: the `app.main` import of `app`, `PROJECTS`, `TASKS`, `USAGE` (L2), the in-process `TestClient` (L4), and the three endpoint assertions that define every wire shape a client could bind to (L14–26).
- `app/` (module `app.main`) — referenced by both files but absent from every commit; its absence is what prevents inspection of any HTML response declaration or of the published OpenAPI schema behind `/docs`.
- `.pytest_cache/`, `__pycache__/` — untracked tool output; the only text matches for general web terms (`CACHEDIR.TAG`, `.pytest_cache/README.md`) came from pytest's own files, confirming that no project content contains UI tooling.
- Git history and refs (`git ls-files`, `git log --all --name-only`, `git branch -a`) — established that `README.md` and `test_api.py` are the only files ever tracked on the single `main` branch, so no UI was removed or parked on another branch.
- Technical Specification §1.3 Scope — records that any user interface beyond the generated `/docs` page is unsupported by the artifacts.
- Technical Specification §3.2 Frameworks & Libraries — establishes that FastAPI supplies the `/docs` page and that no dependency manifest exists to pin or configure it.
- Technical Specification §5.1 High-Level Architecture — identifies component C-7, the OpenAPI documentation surface, as the system's only human-facing interface, alongside the HTTP/JSON interface inventory reused in §7.1.5.


# 8. Infrastructure

## 8.1 Infrastructure Applicability Determination

**Determination.** `Detailed Infrastructure Architecture is not applicable for this system.`

The checkout contains two tracked files — `README.md` and `test_api.py` — that document and test a single-process FastAPI fixture which the same README forbids deploying: *"This is a synthetic QA fixture, not a production application ... Do not deploy it or use real credentials"* (`README.md` L30–L31). No commit contains a `Dockerfile`, a compose file, a Kubernetes or Helm manifest, a Terraform or CloudFormation template, an Ansible playbook, a CI workflow, a dependency manifest, or any environment configuration, and `git log --all --name-only` shows that nothing of the kind was ever tracked and later removed. There is therefore no infrastructure artifact to document, and no provisioned resource anywhere in the system for an infrastructure architecture to describe.

Six properties, each observable in the checkout, remove the subject matter of a conventional infrastructure section.

| Property | Observation | Evidence |
|---|---|---|
| One runnable process, on loopback | The only documented start command is `uvicorn app.main:app --reload`; the only address given is `http://127.0.0.1:8000/docs` | `README.md` L16, L18 |
| The runnable code is absent | `app.main` is imported at `test_api.py` L2 and named at `README.md` L16, but `app/` exists in no commit; `pip show fastapi` reports the package is not installed in this checkout's environment | `git ls-files`; repository tree |
| No provisioned dependency | "No external database or service is required; data is held in memory" — no database, broker, cache, object store or identity provider is referenced | `README.md` L9 |
| No environment to configure | No `.env`, settings module, `os.environ` read or `getenv` call exists; the fixture must run under "do not configure an environment" | `README.md` L25–L28 |
| Deployment prohibited in writing | The README's closing section forbids deployment and real credentials | `README.md` L30–L31 |
| No host, cluster or account is named | Neither file names a provider, region, hostname, image registry, cluster or secret store | Term sweep of both files |

**What this section documents instead.** Two things, both fully: the narrow build and distribution requirements the artifacts actually impose (§8.10), and — topic by topic, so that no reader infers a capability from silence — where each conventional infrastructure area has no subject matter in this repository (§8.2 through §8.8). The scope of what follows is stated here so that it is not mistaken for the rest of an enterprise outline.

| Conventional area | Position in this repository | Documented in |
|---|---|---|
| Deployment environment, sizing, geography | A single developer workstation on loopback; no target environment exists | §8.2 |
| IaC, configuration management, promotion, backup/DR | All absent; recovery is a restore of absent artifacts | §8.3 |
| Cloud services | Not used, and excluded by the operating contract | §8.4 |
| Containerization | Not used; no container artifact in any commit | §8.5 |
| Orchestration, scaling, resource allocation | Not applicable; one non-replicated process | §8.6 |
| CI/CD, quality gates, release management | Absent by design; the run and test commands are manual | §8.7 |
| Resource, performance, cost, security monitoring | Absent; consolidated in §6.5 | §8.8 |
| Cost and resource sizing | Incremental infrastructure cost is zero; sizing is a workstation estimate | §8.10 |

The determination is not an omission in the documentation but a property of the artifact: an infrastructure architecture describes hosts, networks, provisions and deployment topologies, and this system is designed to require none of them. The build and distribution requirements in §8.10 are the complete infrastructure surface this repository supports.


## 8.2 Target Environment Assessment

**Environment type.** The system's only documented environment is a single developer workstation running one CPython process on the loopback interface. It is not on-premises data-centre infrastructure, not cloud, not hybrid and not multi-cloud: no provider, region, host, cluster or account is named in either tracked file, and no provisioning artifact of any kind exists (`README.md` L11–L18; `git ls-files`).

| Environment dimension | Finding | Evidence |
|---|---|---|
| Environment type | Local, single-host, single-process; developer workstation only | `README.md` L11–L18 |
| Environments defined | Exactly one. No dev, staging, production, QA or sandbox tier exists, and none may be configured | `README.md` L25–L28 |
| Geographic distribution | None. The service binds loopback (`127.0.0.1`), so no region, zone, edge location or latency-placement decision arises | `README.md` L18 |
| Tenancy | Single user on one machine; no shared or multi-tenant runtime is described | `README.md` L13–L16 |
| Availability target | None stated; no SLA, SLO, uptime objective or redundancy requirement appears anywhere (§4.7) | Term sweep of both files |
| Scaling model | Vertical only, and implicitly: a larger host for the one process. No horizontal replica is contemplated | `README.md` L9, L16 |

The absence of an environment tier is a stated contract rather than an unfinished one. `README.md` L25–L28 instructs the scanner to "not configure an environment; this fixture is self-contained", which rules out the configuration surface that environment tiers exist to vary. Everything the process needs is either a constant in the absent `app.main` module or a literal in `test_api.py` L5.

**Geographic distribution requirements.** None. The documented URL `http://127.0.0.1:8000/docs` (`README.md` L18) resolves to the loopback interface, which is reachable only from the same host and never crosses a network boundary. There is consequently no data-residency question, no cross-region replication requirement, no latency-based placement and no edge distribution: no byte of application data leaves the process, and none is written to a durable medium from which a region could matter.

**Resource requirements.** Requirements below are the smallest set consistent with the artifacts. Where a figure is not derivable from the repository it is labelled as a sizing guideline rather than a measurement.

| Resource | Requirement | Basis | Evidence |
|---|---|---|---|
| CPU | One core is sufficient for the documented single-user loop; no parallelism, worker count or thread pool is configured | One process, one client, sequential requests in the suite | `README.md` L16; `test_api.py` L4 |
| Memory | Unbounded in principle: `PROJECTS` and `TASKS` are process globals with no eviction, expiry or delete path, so footprint grows with retained records | In-memory data tier, restart-to-reset only | `README.md` L9; `test_api.py` L2, L8–L11 |
| Storage | The checkout itself (57 lines of tracked content) plus a virtual environment; no data volume, no log file, no persistent path | No durable store, no mounted volume, no log destination | `README.md` L9, L13–L15 |
| Network | Loopback only. Egress is required once, for `pip install -r requirements.txt`; no ingress rule, TLS terminator or DNS name is documented | Documented address is `127.0.0.1`; install step reaches a package index | `README.md` L15, L18 |
| Ports | One listener at the uvicorn default `8000`, implied by the `/docs` URL; no port is configured in either file | Nothing sets a host or port | `README.md` L16, L18 |
| Accelerators | None; no GPU, TPU or hardware dependency is referenced | Term sweep | — |
| Operating system | Unconstrained. Both POSIX activation (`source .venv/bin/activate`) and Windows (`.venv\Scripts\activate`) are documented, so the loop is intended to work on either | Only cross-platform instruction in the repository | `README.md` L14 |

**Sizing guideline.** For the fixture's review-only use the defensible sizing is one workstation with one core, a Python 3.12-capable interpreter and disk for a virtual environment, on the loopback interface with no exposed port. Two cautions belong with that figure. No dependency is pinned, so the environment's disk and memory footprint cannot be derived from the repository — `requirements.txt` is named at `README.md` L15 but exists in no commit. And because retained records are never evicted, memory is a function of how long the process runs and how much is posted to it, not of a designed ceiling (§6.1.3.5).

**Compliance and regulatory requirements.** No compliance regime is claimed, required or applicable, and the artifacts justify that position more strongly than a declaration would.

| Requirement class | Position | Evidence |
|---|---|---|
| Personal or regulated data | None processed. The data model in evidence holds a project name and an identifier; the only credential is the fixture literal `Bearer owner-token` | `test_api.py` L5, L19 |
| Credential handling | Real credentials are prohibited; the token in the tree is demo data by declaration | `README.md` L31 |
| Data residency, retention, deletion | Not applicable: no durable store exists, so retention equals process lifetime and no deletion path is required | `README.md` L9; `test_api.py` L8–L11 |
| Audit and access records | No audit trail exists to retain or produce; the guard's decisions are unlogged (§6.4.3.5) | Term sweep; §6.5.2.2 |
| Supply-chain attestation | No manifest, lock file, hash pin or SBOM exists, so nothing can be pinned, verified or attested | `README.md` L15; repository tree |
| Distribution obligations | No licence, NOTICE or third-party attribution file exists, and nothing is distributed | Repository tree; `git ls-files` |
| Frameworks (SOC 2, ISO 27001, PCI DSS, HIPAA, GDPR) | None claimed, none scoped, none applicable to a non-deployed fixture | `README.md` L30–L31 |

The one control that stands in place of a compliance programme is the README's own prohibition: the fixture must not be deployed and must not be used with real credentials (`README.md` L30–L31). That constraint, not a certification, is what keeps every row above out of scope — and it is also the constraint that makes any deployment tier in §8.3 a documented non-requirement rather than a deferred task.


## 8.3 Environment Management

**Infrastructure as Code.** There is no infrastructure as code. The repository contains no declarative provisioning artifact of any format — no Terraform (`.tf`), CloudFormation, ARM or Bicep template, no Kubernetes or Helm manifest, no Ansible playbook or inventory, no Packer template, no Nix expression and no YAML, TOML or INI file at all — and none appears in any commit.

| IaC dimension | State in this repository | Evidence |
|---|---|---|
| Declarative provisioning | None. A filename scan for `*.tf`, `Chart.yaml`, `*.yaml`, `*.yml`, `*.toml`, `*.cfg`, `*.ini`, `*.sh`, `Makefile`, `Procfile` returns nothing | Repository tree; `git log --all --name-only` |
| Imperative provisioning | Two documented commands only: `python -m venv .venv` and `pip install -r requirements.txt` | `README.md` L13–L15 |
| Idempotency and drift control | None. The environment is whatever the developer's interpreter resolves, and the second command cannot succeed because its input file is absent | `README.md` L15; §8.10 |
| State management | None. No state file, remote backend, lock or plan artifact exists | No provisioning tool present |

The nearest thing to codified provisioning is the four-line bash block at `README.md` L12–L17. It is prose to a human, not an executable definition: no tool reads it, nothing verifies it still works, and half of it cannot complete in this checkout (§8.7.1).

**Configuration management strategy.** None exists, and the absence is itself the strategy. No `.env` file, settings module, feature flag, `os.environ` read or `getenv` call appears in either tracked file; no environment variable is named anywhere; and `README.md` L25–L28 makes the absence contractual by instructing that no environment be configured. The single runtime flag in evidence is `--reload`, which enables uvicorn's file watcher for the edit-and-refresh loop (`README.md` L16). Host and port are not configured either — they are uvicorn defaults, surfaced to the reader only as the `127.0.0.1:8000` URL at `README.md` L18.

| Configuration concern | Mechanism in this repository | Consequence |
|---|---|---|
| Application settings | None. Values are constants in the absent `app.main` module or literals in `test_api.py` | Changing behaviour requires editing code, not configuration |
| Secrets | None injected and none permitted. The only credential is the demo literal `Bearer owner-token` (`test_api.py` L5) | There is no secret store, rotation path or injection surface to manage |
| Environment variables | Not read anywhere; no variable is named | The process must run with a bare environment (§3.6.5) |
| Host, port, worker count | Uvicorn defaults; `--reload` is the only documented flag | No per-environment override point exists |
| Logging, telemetry, tracing config | None of any format (§6.5.2) | No destination, level or exporter can be set |

**Environment promotion strategy.** There is no promotion: one environment exists, and deployment beyond it is prohibited rather than staged. The table records each tier a conventional pipeline would carry and its state here.

| Tier | State | Basis |
|---|---|---|
| Development | Present, and it is the only tier: the developer's activated virtual environment on loopback | `README.md` L13–L16 |
| Staging / pre-production | Absent. No second host, namespace, cluster, image or configuration set exists to define one | Repository tree |
| Production | Prohibited in writing: "Do not deploy it or use real credentials" | `README.md` L30–L31` |

What a promotion would require today is therefore not a workflow change but a rebuild of the artifact's character: a dependency manifest, the absent `app` package, a container or host target, a configuration layer, a durable store to replace process memory, and a reversal of the README's prohibition. §8.9.3 draws that flow with the blocking constraint on each edge.

**Backup and disaster recovery.** No backup exists, because there is no durable state to back up: `PROJECTS`, `TASKS` and `USAGE` are ordinary module-level objects in the process heap (`test_api.py` L2), and a restart or a `--reload` cycle empties them (`.pytest_cache` records only the last run's outcome, not application data). Recovery is therefore measured in what can be recreated or re-fetched, and it is bounded on one side by an unrecoverable gap.

| Asset | Backup mechanism | Recovery procedure | Gap |
|---|---|---|---|
| Project and task records | None. No snapshot, export, dump or replica exists | Re-create by hand with `POST /projects` and `Authorization: Bearer owner-token` | All records since process start are lost |
| Billing counter `USAGE["used"]` | None | Reset to `0` by `setup_function` or by restart; no true value can be restored | Historical usage unrecoverable |
| Source code | Git only: two commits on `main`, `origin` remote | Re-clone or `git checkout` | Complete for tracked content |
| Dependency environment | None. `requirements.txt` is in no commit | Cannot be restored from this repository | **Unrecoverable from the checkout** |
| Application package `app.main` | None. Present in no commit | Must be supplied from outside the repository | **Unrecoverable from the checkout** |

Two conclusions follow and both are recorded elsewhere in this specification. Recovery of *data* is not a design goal, since the fixture's in-memory storage is declared intentional (`README.md` L9, L31; §6.1.4.2). Recovery of the *runtime* is a restore, not a repair: the dependency manifest and the `app` package were never tracked, so no git operation can bring them back (§6.6.1.2, runbook RB-3 in §6.5.7.3). In recovery-point terms, RPO is the process lifetime and RTO is the time to re-type the records or to rebuild the environment from external sources.

**Maintenance procedures.** Maintenance is limited to four manual actions, none automated and none scheduled.

| Procedure | Action | Source |
|---|---|---|
| Rebuild the environment | Create and activate a virtual environment, then install dependencies from a manifest that must be supplied | `README.md` L13–L15 |
| Restart to reset state | Stop the process, or touch a source file so `--reload` restarts it; the data tier is then empty | `README.md` L16; §6.1.4.2 |
| Verify behaviour | `pytest -q` in a second shell; three assertions and a non-zero exit status as the verdict | `README.md` L20–L23 |
| Change the source | Commit and push to `main` on the `origin` remote; no tag, release, changelog or version string exists | `git log`; no `CHANGELOG` |


## 8.4 Cloud Services

**Determination.** The system does not use cloud services. No cloud provider is named, selected or justified anywhere in the repository, no provider SDK or CLI is imported, installed or configured, no account, subscription, project, region or credential exists, and no cloud resource definition appears in any commit. A case-insensitive scan of both tracked files for `aws`, `gcp`, `azure`, `cloud`, `s3`, `lambda`, `rds`, `sqs`, `sns` and `iam` returns zero hits. The omission is deliberate: `README.md` L9 states that "no external database or service is required", and `README.md` L30–L31 prohibits deployment, which removes the account and network boundary a cloud service would occupy.

| Cloud concern | Position in this repository | Evidence |
|---|---|---|
| Provider selection and justification | None. There is no provider to select from and no workload to place | Term sweep; `README.md` L9 |
| Core services and versions | None. No managed database, queue, object store, identity provider, secret manager, registry or CDN is referenced | Term sweep |
| High availability design | Not applicable: one process on one host, serving loopback only, with an in-memory data tier that a restart destroys | `README.md` L9, L16, L18; §6.1.4.2 |
| Cost optimization | Nothing is provisioned, so there is no cloud spend to optimize (§8.10) | — |
| Security and compliance | No account, IAM policy, VPC, TLS endpoint, KMS key or audit trail exists; the operative control is the written prohibition on deployment and real credentials | `README.md` L30–L31 |

Because the answer is not a choice but an exclusion, the remaining cloud topics — region strategy, multi-AZ or multi-region replication, reserved capacity, savings plans, cloud-native security scanning and provider-specific compliance attestations — have no subject in this repository and are not documented here. The prerequisites that would have to be met before any of them acquired a subject are enumerated in §8.9.3 and §8.10: a dependency manifest, the absent `app` package, a durable store in place of process memory, a configuration layer, and a reversal of the README's deployment prohibition.


## 8.5 Containerization

**Determination.** The system does not use containers. No `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `compose.yaml`, `Containerfile`, Podman configuration, Kubernetes manifest, Helm chart or image reference appears in the checkout, and none was ever tracked (`git log --all --name-only`). A case-insensitive search of both files for `docker`, `container`, `kubernetes`, `helm`, `podman` and `image:` returns zero hits, consistent with §3.6.3.

The absence is coherent with the run model rather than an oversight. The documented start command launches a development server in place — `uvicorn app.main:app --reload` (`README.md` L16) — with the reloader watching the developer's working copy; an image would freeze exactly the source tree the loop depends on editing. There is also nothing for an image to package: no dependency manifest exists to install from, and the application package the entrypoint names is in no commit, so an image built today would fail at its first instruction that needs either.

| Containerization concern | Position in this repository | Why the concern has no subject |
|---|---|---|
| Container platform selection | None. No engine, registry, orchestrator or image name is referenced | Nothing is containerized |
| Base image strategy | None. No `FROM`, no tag, no digest, no distro pin | No image definition exists |
| Image versioning approach | None. No image is built, tagged or pushed; git holds two commits and no tag or release | No artifact to version |
| Build optimization | None. No multi-stage build, layer ordering, cache mount or build context exists to optimize | No build exists |
| Security scanning requirements | None. No image scanner, SBOM step, base-image patch policy or signature check is configured, and no CI pipeline could run one | No image to scan |

**What would be required to containerize.** Four artifacts, none present: a dependency manifest to install (`requirements.txt` is named at `README.md` L15 but never tracked), the `app` package containing `app.main`, a `Dockerfile` with a pinned base interpreter and an entrypoint that does not use `--reload`, and a configuration layer for the host and port an image would need to receive. Any of them would also require reversing the README's prohibition on deployment, since an image exists to be run somewhere other than the loopback interface it is documented on (`README.md` L18, L30–L31).


## 8.6 Orchestration

**Determination.** The system does not require orchestration. No Kubernetes manifest, Helm chart, Docker Swarm stack, Nomad job, ECS task definition or Cloud Run service exists in any commit; no cluster, namespace, replica count, deployment object, service mesh, ingress controller or autoscaler is referenced anywhere; and no process supervisor — `systemd` unit, `supervisord` config, `Procfile` or init script — is present. The only runtime in evidence is a single `uvicorn` process started by hand in a terminal (`README.md` L16).

Two properties of the design make orchestration not merely absent but inappropriate. The system has **no replica to schedule**: its entire state lives in module-level objects inside one interpreter (`PROJECTS`, `TASKS`, `USAGE` at `test_api.py` L2), so a second replica would hold a second, disjoint copy of the data rather than share it — horizontal orchestration would silently partition state rather than provide redundancy. And the system has **no load to scale against**: no concurrency, throughput or latency objective is stated anywhere (§4.7), and the documented client is a browser or a single in-process test client.

| Orchestration concern | Position in this repository | Basis |
|---|---|---|
| Platform selection | None. No orchestrator is named, and no container image exists for one to run management | §8.5; repository tree |
| Cluster architecture | None. No control plane, node pool, namespace, network policy or RBAC object exists | Repository tree |
| Service deployment strategy | None. No rolling, blue-green or canary mechanism is defined; the only "deploy" is starting the process locally | `README.md` L16 |
| Auto-scaling configuration | None, and not applicable. No CPU/memory target, replica bounds or queue-depth trigger exists; replicating the process would duplicate rather than share the in-memory stores | `test_api.py` L2, L8–L11 |
| Resource allocation policies | None. No CPU or memory request, limit, QoS class, priority class or affinity rule exists, and no configuration file could carry one | §8.3; file sweep |

**Process supervision in place of orchestration.** Restart behaviour today is manual: if the process exits, nothing restarts it; if a source file changes, the `--reload` watcher restarts it and empties the data tier (`README.md` L16; §6.1.4.2). There is no health-gated restart, no readiness or liveness probe consumed by anything (§6.5.3.1), and no crash-loop or back-off policy. For a fixture that must run only on a developer's loopback interface, that is the correct level of supervision — the operator is the supervisor, and the terminal is the log.


## 8.7 CI/CD Pipeline

There is no CI/CD pipeline. No `.github` directory exists, hence no Actions workflow, and there is no `.gitlab-ci.yml`, `Jenkinsfile`, `azure-pipelines.yml`, `bitbucket-pipelines.yml`, `.circleci` config or `pre-commit` hook in any commit. Every stage a pipeline would automate is performed by a human typing a documented command in an activated virtual environment, and the repository's own README defines the entire automation surface in two headings: "Run locally" and "Run tests" (`README.md` L11–L23).

| Pipeline stage | Present | Nearest equivalent in the repository |
|---|---|---|
| Trigger | No | A developer deciding to run a command |
| Isolated build/runner | No | The developer's own `.venv` |
| Dependency resolution | No | `pip install -r requirements.txt`, whose input file does not exist |
| Automated test execution | No | `pytest -q`, run by hand |
| Quality gates | No | None — no lint, type, coverage, security or dependency-audit step |
| Artifact build and publish | No | No artifact is built; "build" is install-then-run |
| Environment promotion | No | One environment, and deployment is prohibited (`README.md` L30–L31) |

### 8.7.1 Build Pipeline

**Source control triggers.** None. The repository is a git checkout with a single `main` branch, an `origin` remote, two commits (`55b28c2` "Initial commit", `6206151` "Add files via upload"), no tags and no releases (`git log`, `git log --all --name-only`). Nothing observes a push, pull request, tag or schedule, and no server-side or client-side hook is configured.

| Trigger type | State | Evidence |
|---|---|---|
| Push / pull request | Not wired to anything | No pipeline file of any format |
| Tag or release | None exist, so none can trigger | `git tag` empty; two commits |
| Schedule | None | No scheduler or workflow definition |
| Manual | The only real trigger: a developer runs the documented commands | `README.md` L13–L16, L22 |
| Pre-commit hook | None. No `.pre-commit-config.yaml`, no `.git/hooks` configuration, no formatter or linter to run | Repository tree |

**Build environment requirements.** The build is an interpreter plus a virtual environment; nothing is compiled.

| Requirement | Specification | Evidence |
|---|---|---|
| Interpreter | CPython. Version 3.12 is the one actually observed, from the bytecode file `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc`; no pin exists anywhere | `README.md` L13; `.pyc` filename |
| Isolation | `python -m venv .venv`, activated as `source .venv/bin/activate` (POSIX) or `.venv\Scripts\activate` (Windows) | `README.md` L13–L14 |
| Package installer | `pip`, invoked as `pip install -r requirements.txt` | `README.md` L15 |
| Test runner | pytest; 9.2.0 is the version in the recorded run, undeclared | `README.md` L22; `.pyc` filename |
| Server | uvicorn, invoked as `uvicorn app.main:app --reload` | `README.md` L16 |
| Build tool | None. No `pyproject.toml`, `setup.py`, `setup.cfg`, `Makefile`, `tox.ini`, `noxfile.py` or `MANIFEST.in` exists, so the project is not installable as a package and carries no version string (§3.6.2) | Repository tree |

**Dependency management.** Absent in full. `requirements.txt` is named at `README.md` L15 and exists in no commit, so there is no declared dependency set, no version pin, no lock file, no hash verification, no index configuration, no extras or groups, and no audit surface. Three packages are required by the artifacts without being declared: `fastapi` and `httpx` through the `fastapi.testclient` import (`test_api.py` L1) and `pytest` through the documented invocation (`README.md` L22). In the environment where this section was verified, `pip show fastapi` reported the package as not found, so the suite cannot even be collected — the state pytest recorded in `.pytest_cache/v/cache/lastfailed` as `{"test_api.py": true}` with an empty `nodeids` list.

**Artifact generation and storage.** None. No wheel, sdist, zip, container image, binary or `.tar.gz` is produced, and no registry, bucket or package index is referenced; nothing is published. The only outputs of a "build" are the virtual environment on the developer's disk and the bytecode and pytest cache directories, both untracked and disposable. Build hygiene is minimal: no `.gitignore` exists at the root, so `git status` reports `?? __pycache__/` and a first `git add .` would commit bytecode and cache files.

**Quality gates.** None. No linter, formatter, type checker, coverage tool, secret scanner, dependency auditor or image scanner is installed, configured or referenced, and no configuration file could carry their settings. The gates the artifacts would support — and their state today — are the ones §6.6.3 records: environment reproducible (fails, no manifest), collection succeeds (fails, import error), suite green (fails, nothing collected), contract preserved (unverifiable until collection works).

**Minimal reproducible build sequence.** The four documented commands are the complete build. Two of the six steps cannot complete in this checkout, and neither gap is repairable from the repository.

| Step | Command | Resolves today | Blocker |
|---|---|---|---|
| 1. Clone | `git clone <origin>` | Yes | — |
| 2. Create environment | `python -m venv .venv` | Yes, given CPython on the host | None |
| 3. Activate | `source .venv/bin/activate` | Yes | None |
| 4. Install dependencies | `pip install -r requirements.txt` | **No** | `requirements.txt` is in no commit (`README.md` L15) |
| 5. Start the service | `uvicorn app.main:app --reload` | **No** | `app.main` is in no commit (`README.md` L16; `test_api.py` L2) |
| 6. Verify | `pytest -q` | **No** | Collection error: `ModuleNotFoundError: No module named 'fastapi'`, then the absent `app` package |

### 8.7.2 Deployment Pipeline

**Deployment strategy.** None is defined, and deployment is prohibited in writing: "This is a synthetic QA fixture, not a production application ... Do not deploy it or use real credentials" (`README.md` L30–L31). There is no blue-green, canary, rolling or shadow mechanism, no traffic split, no deployment object and no target host. The only start procedure in existence is a developer launching uvicorn on loopback (§8.9.2, Figure 8.9.2).

| Deployment concern | Position in this repository | Basis |
|---|---|---|
| Strategy (blue-green / canary / rolling) | None | No deployment artifact of any kind |
| Target | Loopback only, `127.0.0.1:8000`, on the developer's machine; no remote target exists | `README.md` L16, L18 |
| Release cadence | Undefined; two commits, no tags, no releases | `git log` |
| Change approval | None; whoever runs the command is the approver | No ownership or review artifact |

**Environment promotion workflow.** None, because there is one environment. A change reaches "production" only by a developer running it locally, which the README forbids extending further. Figure 8.9.3 in §8.9 draws the promotion flow with each stage's blocking constraint.

**Rollback procedures.** No rollback procedure is documented, no versioned artifact exists to roll back to, and no previous release is retained. Git is the only mechanism available and it covers source code alone:

| Rollback scenario | Available action | Limitation |
|---|---|---|
| A bad source change | `git revert` or check out a previous commit; the working tree returns to an earlier state | Two commits exist, so the rollback depth is one step |
| A bad dependency state | None | Nothing is pinned, so no previous dependency set can be reconstructed |
| Lost or corrupted runtime state | Restart the process; the in-memory stores reinitialize empty | Destroys any records created, and no record of the loss is produced (§6.1.4.2) |
| A missing manifest or application package | None — this is the current state | Both were never tracked, so no git operation can restore them (RB-3, §6.5.7.3) |

**Post-deployment validation.** No automated validation runs after a start. The documented checks are manual and there are three of them: open `http://127.0.0.1:8000/docs` to confirm the process answers and the OpenAPI surface renders (`README.md` L18); request `GET /health` and compare the body to `{"status": "ok"}` (`test_api.py` L15); and run `pytest -q` to confirm the three asserted behaviours (`README.md` L20–L23; `test_api.py` L14–L26). The health check is a liveness signal only — it reads no state, so it cannot distinguish a healthy process from one whose data tier has just been emptied by a restart (§6.5.3.1).

**Release management process.** None. There is no version string (the project carries no package metadata, §3.6.2), no semantic versioning, no changelog, no release notes, no tag, no approval step, no release branch and no distribution channel. The whole release record is the git history: two commits on `main`, the second of which added `test_api.py` and expanded the README (`git log --stat`). For a fixture that is never released, the absence is the correct design; it also means nothing in the repository can answer "which version is this" beyond a commit hash.


## 8.8 Infrastructure Monitoring

**Determination.** No infrastructure monitoring of any kind exists. There is no metrics client, agent, exporter, scrape target, log shipper, tracer, alert rule, dashboard, cost hook, audit sink or vulnerability scanner in either tracked file or in any commit, and a sweep of both files for the telemetry vocabulary (`prometheus`, `opentelemetry`, `statsd`, `sentry`, `grafana`, `logging`, `metric`, `counter`, `histogram`, `trace`, `span`, `alert`, `slo`, `dashboard`, `audit`) returns zero hits. §6.5 records this determination in full and §5.4.1 reaches the same conclusion from the cross-cutting side; this sub-section records only the infrastructure half — the resource, cost, security and compliance views — and does not restate the metric, log, trace, alert and dashboard design analysis.

| Monitoring domain | Signal available today | Collection mechanism | Status |
|---|---|---|---|
| Resource utilisation (CPU, memory, disk, network) | Host-level only, from outside the repository | None inside the system; the developer's own OS tooling, unmanaged and unrecorded | Absent |
| Performance (latency, throughput, error rate) | None. No timing code, counter or access-log parser exists | None | Absent (§4.7) |
| Cost | None. Nothing is provisioned, so no spend exists to observe | None | Not applicable (§8.10) |
| Security events (admitted and refused requests, role decisions) | None. The bearer-token guard emits nothing, so a refusal leaves no trace | None | Absent (§6.4.3.5) |
| Compliance auditing (who did what, when) | None. No audit log, no retention, no control evidence | None | Absent (§6.4.3.5) |

**Resource monitoring.** Nothing samples the process. There is no container or orchestrator to supply a resource metric (§8.5, §8.6), no agent to scrape one, and no configuration file to hold a scrape target or a threshold. What an operator can see is the host's own tooling and the terminal running uvicorn (`README.md` L16). The resource that would matter most is also the one least observable: `PROJECTS` and `TASKS` are process globals with no eviction, so memory grows monotonically with retained records and is visible only by importing the module in the same interpreter (`test_api.py` L2; §6.5.3.5).

**Performance metrics collection.** None. Neither file contains a timestamp, an elapsed-time computation or a request counter, and no benchmark, profiler or load generator exists (§4.7). The only request record is the per-request access line uvicorn prints by default to the terminal that started it — unparsed, unshipped and unstored (inferred framework default behaviour; §5.4.2). Under test there is no access line at all, because `TestClient(app)` drives the ASGI application in process without a server (`test_api.py` L1, L4).

**Cost monitoring and optimization.** There is no cost to monitor and therefore no optimization programme. No cloud account, compute instance, managed service, storage bucket or egress path exists (§8.4), so the run-rate attributable to this system is zero in every dimension a cost tool would report (§8.10). One artifact can be mistaken for a cost signal and should not be: `USAGE["used"]` in `test_api.py` L2 is the *simulated billing limit* the README advertises as a product feature (`README.md` L7), not a consumption metric of the infrastructure. It is an in-memory integer that the test hook resets to `0` (L11), it has no declared limit value to compare against (§4.5.1), and it is never exported.

**Security monitoring.** Absent. No authentication failure is counted or logged, no access-control decision is recorded, no anomaly rule exists, no WAF, IDS or rate limiter is configured, and no dependency or image vulnerability scanner runs (§6.6.5). The one security-relevant control in the repository is preventive rather than detective: the README's prohibition on deployment and on real credentials (`README.md` L30–L31). A wrong-role admission or an unauthenticated success would produce no signal at all — the guard's refusal branch emits nothing (§6.4.3.5), so the only way to detect such a defect is to add an assertion to the suite.

**Compliance auditing.** No audit trail exists: no request record, no credential-to-role mapping record, no store-mutation record and no retention policy. Retention equals process lifetime, and a `--reload` restart erases every record without leaving a trace (§6.1.4.2). For a fixture that processes no personal or regulated data (§8.2), that absence is acceptable; it also means no control in this system can be evidenced retrospectively.

**What monitoring exists instead.** Four manual, pull-based practices, each supported by an artifact rather than by tooling: the manual `GET /health` ping, whose whole body must equal `{"status": "ok"}` (`test_api.py` L15); the `pytest -q` exit status as the only automated verdict (`README.md` L20–L23); direct observation of uvicorn's console output; and in-process inspection of the three containers by importing them (`test_api.py` L2). None records that it happened, and none would detect a failure the observer was not already looking for (§6.5.1.3).


## 8.9 Infrastructure Diagrams

Four diagrams record the infrastructure that exists and, with equal weight, the infrastructure that does not. Every node and edge derives from `README.md` and `test_api.py`; the absent `app.main` module appears in them as referenced-but-missing, which is the accurate picture of this checkout. Solid edges are paths a developer can take today; dashed edges either record a documented step that cannot complete or terminate in a component that no commit contains.

| Figure | Subject | What it establishes |
|---|---|---|
| 8.9.1 | Infrastructure architecture as it exists | One host, one process, one loopback listener; every provisioned-infrastructure layer is absent |
| 8.9.2 | Deployment workflow | The documented start path and the two points at which it fails in this checkout |
| 8.9.3 | Environment promotion flow | One environment; promotion ends at local review because no artifact is produced to promote |
| 8.9.4 | Network architecture | Loopback-only exposure, one implied port, no ingress from any other host and no outbound call |

**Figure 8.9.1 — Infrastructure architecture.** The realized topology is a single process inside one virtual environment on one machine. Nothing in the lower band exists in any commit.

```mermaid
flowchart TD
    subgraph HostZone["Developer host - single machine"]
        subgraph VEnvZone["Virtual environment .venv"]
            Py["CPython interpreter<br/>3.12 observed, not pinned"]
            Uvi["uvicorn server"]
            Pyt["pytest runner"]
            Deps["fastapi, httpx, pytest<br/>required, undeclared"]
        end
        subgraph ProcZone["One process on loopback"]
            App["app.main:app FastAPI application<br/>referenced, absent from every commit"]
            Mem[("PROJECTS / TASKS / USAGE<br/>process memory, no eviction")]
        end
        Dev["Developer shell<br/>pip install -r requirements.txt"]
        Brw["Browser<br/>127.0.0.1:8000/docs"]
        TC["TestClient app<br/>in-process, no socket"]
    end
    subgraph AbsentZone["Infrastructure that does not exist"]
        CloudN["No cloud account, region or managed service"]
        ContN["No container image, registry or runtime"]
        OrchN["No cluster, orchestrator or replica"]
        StoreN["No database, broker, cache or volume"]
        PipeN["No CI runner, pipeline or quality gate"]
        IacN["No IaC, config layer or environment tier"]
    end
    Dev --> Uvi
    Py --> Uvi
    Py --> Pyt
    Deps --> Py
    Uvi --> App
    Brw -->|"HTTP on loopback"| Uvi
    Pyt --> TC
    TC -->|"ASGI call in process"| App
    App --> Mem
    App -.-> CloudN
    App -.-> ContN
    App -.-> OrchN
    Mem -.->|"no persistence"| StoreN
    Pyt -.->|"never invoked by a runner"| PipeN
    Dev -.->|"no definition to apply"| IacN
```

**Figure 8.9.2 — Deployment workflow.** The observed path is the failure branch, recorded in §8.7.1: step 4 cannot resolve because `requirements.txt` is in no commit, and step 5 would fail next because `app.main` is in no commit. The intended path is shown in full so that a reader restoring the two artifacts knows where the sequence resumes.

```mermaid
flowchart TD
    S1["git clone origin, branch main"] --> S2["python -m venv .venv"]
    S2 --> S3["activate the virtual environment"]
    S3 --> S4{"requirements.txt present?"}
    S4 -->|"no - observed today"| F1["pip install fails<br/>manifest in no commit"]
    S4 -->|"yes"| S5["pip install -r requirements.txt"]
    S5 --> S6{"app.main importable?"}
    S6 -->|"no - observed today"| F2["uvicorn exits with an import error<br/>package in no commit"]
    S6 -->|"yes"| S7["uvicorn app.main:app --reload<br/>127.0.0.1:8000"]
    S7 --> S8["open /docs to confirm the process answers"]
    S7 --> S9["GET /health, body equals status ok"]
    S8 --> Done["Running locally, loopback only"]
    S9 --> Done
    F1 --> Blocked["Deployment aborted<br/>unrecoverable from the checkout"]
    F2 --> Blocked
    Done -.->|"prohibited by README.md L31"| ProdN["No production target exists"]
```

**Figure 8.9.3 — Environment promotion flow.** Promotion has exactly one stage. A change is verified in the developer environment and reviewed locally — the README's scan setup is the review procedure — and stops there, because no artifact exists to promote and no further environment is defined.

```mermaid
flowchart LR
    Code["Source change committed to main<br/>then pushed to origin"] --> Local["Developer environment<br/>venv plus uvicorn on loopback"]
    Local --> Verify{"pytest -q<br/>three assertions"}
    Verify -->|"pass"| Review["Scanner review against the checkout<br/>README.md L25-L28"]
    Verify -->|"fail"| Fix["Fix the change or revert the commit"]
    Fix --> Code
    Review --> Stop["Promotion ends at local review<br/>nothing is published or tagged"]
    Local -.->|"blocked - no image, no manifest"| Staging["Staging<br/>not defined"]
    Staging -.->|"blocked - README.md L31"| ProdN["Production<br/>prohibited"]
```

**Figure 8.9.4 — Network architecture.** There is no VPC, subnet, load balancer, ingress controller, DNS name or TLS terminator to draw. The entire network surface is the loopback interface and one implied port.

```mermaid
flowchart TB
    subgraph HostNet["Host network stack"]
        Loop["Loopback interface 127.0.0.1"]
        Port["TCP 8000<br/>uvicorn default, not configured"]
    end
    subgraph ProcNet["Single process"]
        ASGI["ASGI application app.main:app"]
        Guard["Bearer-token guard"]
        Routes["/health, POST /projects, GET /projects"]
    end
    Brw["Local browser"] -->|"plain HTTP, no TLS"| Loop
    Loop --> Port
    Port --> ASGI
    ASGI --> Guard
    Guard --> Routes
    TC["TestClient app<br/>in-process transport"] -->|"no socket opened"| ASGI
    Install["pip install step"] -.->|"only egress, once, at build time"| Index["Package index<br/>not named in the repository"]
    Ext["Other hosts on the network"] -.->|"no route to the listener"| Port
    Routes -.->|"no outbound call"| Deps["Database, queue or third party<br/>none exists"]
```

Read together, the four figures locate the infrastructure position precisely: the runtime is coherent and self-contained (Figures 8.9.1 and 8.9.4), the documented workflow is correct in its intended path but blocked in two places in this checkout (Figure 8.9.2), and the promotion capability is not merely unimplemented but excluded by the artifact's own contract (Figure 8.9.3). No figure could show a second host, a provisioned service or a stored data path, because none exists.


## 8.10 Build and Distribution Requirements, Resource Sizing and Cost Estimates

**Build requirements.** The complete build is an interpreter, a virtual environment, a dependency install and a test run. Nothing is compiled, bundled or packaged, and two of its inputs are not in the repository.

| Build element | Requirement | State in this repository |
|---|---|---|
| Interpreter | CPython with `venv` and `pip`; version 3.12 observed, no pin declared | Documented at `README.md` L13; version named only by `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` |
| Isolation | `python -m venv .venv`, activated per platform | `README.md` L13–L14 |
| Dependency manifest | A `requirements.txt` that pins FastAPI, uvicorn, pytest and their transitive dependencies | **Missing** — referenced at `README.md` L15, present in no commit |
| Application package | A package `app` exposing `main:app`, `PROJECTS`, `TASKS`, `USAGE` | **Missing** — imported at `test_api.py` L2, present in no commit |
| Build tool | None required; no compile, bundle or packaging step exists | No `pyproject.toml`, `setup.py`, `setup.cfg`, `Makefile` or `tox.ini` |
| Verification | `pytest -q`, three assertions, exit status as verdict | `README.md` L20–L23; `test_api.py` L14–L26 |
| Hygiene | A `.gitignore` covering `__pycache__/` and `.pytest_cache/` | **Missing** — `git status` reports `?? __pycache__/` |

**Distribution requirements.** Nothing is distributed today: there is no package, image, archive, version string, registry or channel. What a consumer receives is the git checkout, and the two artifacts the documented workflow needs must be supplied alongside it.

| Distribution aspect | Requirement | State |
|---|---|---|
| Distribution channel | `git clone` of the `origin` remote, branch `main` | Only channel; two commits, no tags, no releases |
| Package artifact | A wheel or sdist built from package metadata | None — no packaging metadata exists, so the project is not installable as a package |
| Version identifier | A version string in metadata or a git tag | None (the `.pyc` filename is the only version-shaped string in the tree) |
| Runtime bundle | A container image or an environment lock | None (§8.5) |
| Consumer instructions | Bootstrap, start and test commands | `README.md` L11–L23, complete for the intended state and blocked for the actual state |
| Out-of-band prerequisites | `requirements.txt` and the `app` package | Must be supplied from outside the repository; no git operation can recover them |

**External dependencies.** Three direct dependencies are evidenced by the artifacts and none is declared; the versions in the right-hand column were observed in the environment where this section was verified and are indicative only, not a specification.

| Dependency | Required by | Declared | Version observed |
|---|---|---|---|
| FastAPI (with Starlette and Pydantic) | `test_api.py` L1 import; the application object at `README.md` L16 | No | FastAPI absent from the verification environment; Starlette 1.10.0 and Pydantic 2.14.2 present |
| httpx | `fastapi.testclient.TestClient` transport (`test_api.py` L1) | No | 0.28.1 |
| uvicorn | The documented server command (`README.md` L16) | No | 0.56.0 |
| pytest | The documented test command (`README.md` L22) | No | 9.2.0 |
| pip and a package index | `pip install -r requirements.txt` (`README.md` L15) | — | Transient build-time egress; no index is named in the repository |

No other external dependency exists: there is no database driver, message broker client, cache client, cloud SDK, telemetry agent, authentication library or system package requirement in either file.

**Resource sizing guidelines.** The fixture has one documented profile, and it is a developer workstation. The second column is the recommendation for that profile; the sizing driver is the in-memory data tier, not the request rate.

| Profile | Compute | Memory | Storage |
|---|---|---|---|
| Documented use: local review by one developer | 1 vCPU, single process, no accelerator | Interpreter and framework footprint plus retained records; no ceiling is designed or enforced | Checkout (57 lines of tracked content) plus virtual environment and pip cache; no data volume |
| Extended use: multi-hour session with many records | Still 1 vCPU; memory dominates | Grows monotonically with `PROJECTS` and `TASKS` because no eviction, expiry or delete path exists; restart is the only lever | Still no persistent volume; state is lost on restart by design |

Two cautions belong to any sizing exercise here. The per-record memory cost cannot be computed from the repository, because the record schema lives in the absent `app.main`; the only fields in evidence are a project `name` and an `id` (`test_api.py` L19–L22). And the documented start command enables the reloader (`README.md` L16), so memory measured across an editing session reflects restarts as much as growth (§6.5.3.5).

**Infrastructure cost estimates.** The infrastructure run-rate attributable to this system is **zero**. Every line a cost report would carry is empty, and the reason is structural rather than budgetary.

| Cost item | Estimate | Basis |
|---|---|---|
| Compute, storage, network for a deployed service | $0 | Nothing is provisioned; the only runtime is a process on a developer's own machine |
| Cloud services (managed database, queue, storage, identity) | $0 | None used (§8.4) |
| Container registry, image storage and scanning | $0 | No image is built (§8.5) |
| Orchestration, cluster or scheduling capacity | $0 | None exists (§8.6) |
| CI runner minutes and pipeline infrastructure | $0 | No pipeline exists (§8.7) |
| Monitoring, logging and telemetry backends | $0 | No agent, exporter or backend exists (§8.8) |
| Licence and seat costs | $0 attributable | No licence file, subscription or per-seat entitlement appears in the repository; the dependencies are resolved from a public index at install time |
| **Total recurring cost of running this system** | **$0** | The only costs are the developer's existing workstation and one-off package downloads at install |

A monetary estimate for a *hypothetical* deployment is deliberately not given. No provider, region, instance class or rate card is cited anywhere in the repository, so any figure would be invented; a future revision that promotes this service must derive its estimate from a named provider's published rates and from the two artifacts this section identifies as missing — a pinned dependency manifest and a durable store to replace process memory.

**Minimum work to make the build reproducible.** Four changes, in dependency order, would bring the documented workflow into a state where every step in §8.7.1 resolves. They are stated as requirements because they are the only infrastructure work this repository actually needs.

| Requirement | Effect | Fixes |
|---|---|---|
| Supply and commit a pinned `requirements.txt` (FastAPI, uvicorn, pytest, httpx) | Makes `pip install -r requirements.txt` and therefore every documented command resolvable | §8.7.1 step 4; §6.6.1.2 |
| Supply and commit the `app` package containing `app.main` | Makes the server start and lets the suite collect | §8.7.1 steps 5 and 6 |
| Add a `.gitignore` for `__pycache__/` and `.pytest_cache/` | Keeps generated bytecode and cache out of the tracked tree | Build hygiene; `git status` currently shows `?? __pycache__/` |
| Optionally add one pipeline job that installs the manifest and runs `pytest -q` | Turns the manual verdict into a gate; no artifact promotion is implied or permitted | §8.7; §8.9.3 |

No further infrastructure work is warranted: hosts, clusters, containers, cloud accounts, monitoring backends, backup schedules and promotion tiers would all contradict the operating contract in `README.md` L28–L31, and none of them has a workload to serve in this repository.


## 8.11 References

- `README.md` — the only documentation artifact, and the source of every declared operating property this section rests on: the fixture's purpose (L3), the declared project/task, membership and simulated billing features (L6–L7), the deliberately incomplete test suite (L8), the absence of any external database or service with all data in memory (L9), the bootstrap and start sequence `python -m venv .venv` / activate / `pip install -r requirements.txt` / `uvicorn app.main:app --reload` (L12–L16), the loopback documentation origin `http://127.0.0.1:8000/docs` (L18), the single test command `pytest -q` (L20–L23), the no-environment scan contract (L25–L28), and the prohibition on deployment and real credentials (L30–L31) that bounds every absence recorded in §8.2 through §8.8.
- `test_api.py` — the only executable artifact, and the source of the runtime facts used here: the `fastapi.testclient` import establishing the FastAPI and httpx dependency (L1), the `app.main` import naming the application object and the in-memory stores `PROJECTS`, `TASKS` and `USAGE` (L2), the module-level `TestClient(app)` that drives the ASGI stack without a socket (L4), the fixture credential `Bearer owner-token` (L5), the per-test state reset that makes the data tier provably non-durable (L8–L11), the `GET /health` body assertion used as the liveness check (L14–L15), the create-then-list journey with the literal payload `{\"name\": \"Release QA\"}` (L18–L22), and the `401` refusal used as the only observed security signal (L25–L26).
- `app.main` (module `app`, referenced at `test_api.py` L2 and `README.md` L16) — named as the home of the application object, the bearer-token guard, the routes and the three in-memory containers; absent from every commit, which is why the documented start command and the test suite both fail in this checkout and why no handler-level infrastructure concern could be described.
- Repository root (path `\"\"`) — contained exactly two tracked files and no sub-folders; established the absence of every artifact this section reports: no `requirements.txt`, no `pyproject.toml`/`setup.py`/`setup.cfg`/`Makefile`/`tox.ini`, no `.gitignore`, no `Dockerfile`/compose file, no Kubernetes, Helm, Terraform, CloudFormation or Ansible definition, no `.yaml`/`.yml`/`.toml`/`.ini`/`.cfg`/`.env` file, no `.github` or other pipeline directory, no `tests/` directory, no `docs/` directory and no licence, changelog or ownership file.
- `.pytest_cache/` — held the only persisted execution record: `v/cache/nodeids` empty and `v/cache/lastfailed` containing `{\"test_api.py\": true}`, confirming a module-level collection failure with zero tests collected, which is why the documented verification step cannot serve as a build gate today.
- `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` — named the interpreter and runner actually used for the last local run (CPython 3.12, pytest 9.2.0) and is the only version-shaped identifier in the tree, evidence that no dependency, interpreter or artifact version is declared anywhere.
- `.git/` (repository history: `git ls-files`, `git log --stat`, `git log --all --name-only`, `git branch -a`, `git status`, `git tag`) — two commits, `55b28c2` "Initial commit" and `6206151` "Add files via upload", 57 insertions across the two files (32 in `README.md`, 26 in `test_api.py`), one local branch `main` with `origin/main`, no tags, no releases and no file ever deleted; established that no infrastructure, pipeline, container or manifest artifact once existed and was removed, and showed `__pycache__/` untracked for want of a `.gitignore`.
- Verification commands executed in the checkout (`find` for ignore files and for every non-git file, filename and full-text scans for infrastructure vocabulary, `pip show fastapi`, `pip list`, `python3 -V`) — established the two-file inventory, the empty result of every manifest/IaC/CI scan, the zero-hit infrastructure token sweep of both files, and the observed toolchain versions (CPython 3.12.3, pytest 9.2.0, uvicorn 0.56.0, Starlette 1.10.0, Pydantic 2.14.2, httpx 0.28.1) with FastAPI itself absent. Those versions are indicative of the verification environment only; the repository declares none of them.
- Sections of this specification relied on for consistency: §3.6 (absence of build system, containerization, CI/CD and environment configuration, and the git history facts), §4.7 (absence of latency, throughput and availability objectives), §5.4 (cross-cutting logging and observability absence), §6.1 (single-process architecture, process-global state, restart-to-reset behaviour and capacity limits), §6.4 (the guard's silence on refused and admitted requests), §6.5 (the full monitoring and incident-response determination, including runbooks RB-1 to RB-4), §6.6 (test environment, collection failure and the coverage and quality-gate positions) and §8.1 (this section's own applicability determination, which the areas above extend rather than repeat).
- No web source was consulted for this section. Every quantitative statement is either read from the two tracked files, produced by a command run directly in the checkout, or labelled as a sizing guideline or recommendation; the cost figures are zeros derived from the absence of any provisioned resource, not prices from a provider rate card.


# 9. Appendices

## 9.1 Additional Technical Information

This appendix holds the technical detail that supports the specification but belongs to no single earlier chapter: the repository's provenance record, a complete inventory of what the checkout holds and lacks, a one-page reference for the only contract the artifacts pin, the register that ties every identifier used in this document to its defining section, the commands that reproduce every runtime claim, and an explicit statement of what the checkout cannot answer. Every statement rests on the two tracked files, on git metadata, or on a command executed in the checkout; no external source was consulted. Where a row restates a finding, it cites the chapter that argued it rather than reopening the argument.

### 9.1.1 Repository Provenance Record

The project is two commits on one branch, written within eighty seconds of each other by a single committer identity, with no tag, release, pull request or review artifact anywhere in the history.

| Commit | Timestamp (UTC−05:00) | Message | Content |
|---|---|---|---|
| `55b28c2` | 2026-12-07 14:37:38 | Initial commit | `README.md` added, 1 line |
| `6206151` | 2026-12-07 14:38:57 | Add files via upload | `README.md` rewritten to 31 lines, `test_api.py` added, 26 lines |

`6206151` is `HEAD`, and `origin/main` points at the same commit. The single remote is `origin` → `https://github.com/irinakwulf/GHWulf_dec07.git`, configured for both fetch and push; `git tag -l` returns nothing. The initial commit therefore carried a one-line README and no code, and the entire current tree — both files — arrived in the second commit.

| Path | Git mode | Blob SHA-1 | Size |
|---|---|---|---|
| `README.md` | 100644 | `789d0cf096194291dd7914560ea7e096c7d8ce61` | 1140 bytes, 31 lines |
| `test_api.py` | 100644 | `0d2204d0f468744225d5590b66a096f75272cff7` | 743 bytes, 26 lines |

Two provenance facts follow from object inspection rather than from reading the files, and both matter for how every absence in this document is worded. `git log --all --diff-filter=A --name-only` lists exactly those two paths, so the `app` package and `requirements.txt` that `test_api.py` L2 and `README.md` L15–L16 name were never tracked in any commit — they were not deleted, renamed or stashed. `git log --all --diff-filter=D` is empty, so no file has ever been removed from the history either. The documented application therefore never existed in this checkout, which is the fact §1.1 and §3.2.3 build on.

### 9.1.2 Artifact Inventory: Tracked, Generated and Absent

Three classes of file exist in the working tree. Only the first is part of the project; the second is residue from a local run; the third is the set of artifacts a reader might reasonably expect and will not find.

| Artifact | State | What it establishes |
|---|---|---|
| `README.md`, `test_api.py` | Tracked at `HEAD` | The complete declared and executable definition of the system (§1.1.1) |
| `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` | Untracked, generated | Names the interpreter and runner of the last local run: CPython 3.12 and pytest 9.2.0 (md5 `f4e33f426484b1e93500af19ca52e478`) |
| `.pytest_cache/v/cache/lastfailed` | Untracked, generated | 25 bytes holding `{"test_api.py": true}` — a module-level failure, consistent with a collection error rather than a per-test failure |
| `.pytest_cache/v/cache/nodeids` | Untracked, generated | 2 bytes holding `[]` — no test was ever collected in that run |
| `app/` package | Absent from every commit | Routing, handlers, validation models and role enforcement are unreadable; behaviour is known only through `test_api.py` |
| `requirements.txt` | Absent from every commit | No declared dependency set, version pin or lock file exists (§3.3, §8.7.1) |
| `.gitignore` | Absent | `git status --short` reports `?? __pycache__/`; a first `git add .` would commit bytecode |
| `LICENSE`, `pyproject.toml`, `setup.py`, `pytest.ini`, `tox.ini`, `conftest.py` | Absent | No licence, no packaging metadata, no test configuration, no shared fixtures (§3.6.2, §6.6.1.1) |
| `Dockerfile`, compose file, Kubernetes or Helm manifest, CI workflow, `.env` | Absent | No containerization, orchestration, pipeline or configuration layer (§3.6.3–3.6.5, §8.5–8.7) |

One repository detail explains a working-tree observation that would otherwise look like an omission. `git status` shows exactly one untracked entry — `?? __pycache__/` — even though `.pytest_cache/` is also present and untracked, because pytest writes its own `.pytest_cache/.gitignore` containing a single `*` line, which excludes the cache from git's view. The absence of a root `.gitignore` is therefore real, while the absence of a cache entry in `git status` is pytest's doing.

### 9.1.3 Canonical Contract Quick Reference

The executable contract is four request/response pairs. The credential is one literal header, `Authorization: Bearer owner-token` (`test_api.py` L5), carrying the `owner` role that `README.md` L6 declares; no second credential, role or scheme appears anywhere in the checkout.

| Operation | Credential | Asserted outcome | Anchor |
|---|---|---|---|
| `GET /health` | None sent | Decoded body equals `{"status": "ok"}` exactly; status code not asserted | `test_api.py` L14–L15 |
| `POST /projects` with body `{"name": "Release QA"}` | `Bearer owner-token` | `200` (not `201`), body echoes `name`, body carries an `id` | L19–L21 |
| `GET /projects` | `Bearer owner-token` | JSON array whose element `0` carries the `id` returned by the create call | L22 |
| `GET /projects` | Header absent | `401`; body, headers and wording unasserted | L25–L26 |

Four limits of that contract are worth stating here because a quick-reference reader will otherwise assume more than the artifacts support. The only HTTP status codes in the entire repository are `200` and `401`; `201`, `400`, `403`, `404`, `422` and `429` appear nowhere, so no other outcome — validation failure, role denial, unknown route, exhausted quota — has a defined status. No request carries an `Accept` or `Content-Type` assertion, so content negotiation is unpinned. No query parameter, pagination, filtering or version prefix appears in any request. And no response header, error envelope or `WWW-Authenticate` challenge is inspected, so refusal bodies are entirely unspecified (§4.5, §6.3.3.2).

### 9.1.4 Identifier Register and Evidence-Grade Legend

Every claim in this document carries one of four grades. The grades are defined in §5.1 and applied consistently from §6.1 onward, and the figure below shows where each comes from.

| Grade | Meaning | How it is established |
|---|---|---|
| Asserted | A test in `test_api.py` exercises the behaviour | Executable assertion with a line anchor |
| Declared | `README.md` states the behaviour with no executable trace | Prose in one of four README bullets or a run instruction |
| Inferred | A conclusion drawn from framework behaviour or artifact structure, not from a repository statement | Reasoning over imports, file names or upstream defaults, labelled as inference |
| Absent | The capability has no artifact at all | File inventory plus a case-insensitive term sweep of both tracked files |

```mermaid
flowchart LR
    subgraph Sources["Evidence sources in the checkout"]
        RM["README.md<br/>31 lines, 1140 bytes"]
        TA["test_api.py<br/>26 lines, 743 bytes"]
        GM["Git metadata<br/>2 commits, 1 branch, 0 tags"]
        LR["Local run artifacts<br/>.pyc and .pytest_cache"]
    end
    subgraph Grades["Evidence grades"]
        AS["Asserted<br/>executable assertion"]
        DC["Declared<br/>README prose only"]
        IN["Inferred<br/>framework or structural reasoning"]
        AB["Absent<br/>inventory and term sweeps"]
    end
    subgraph Survives["Where the grades are applied"]
        SEC["Chapters 1 to 8<br/>evidence columns"]
        APP["Chapter 9<br/>registers and references"]
    end
    RM --> DC
    TA --> AS
    GM --> AB
    LR --> IN
    AS --> SEC
    DC --> SEC
    IN --> SEC
    AB --> SEC
    AS --> APP
    DC --> APP
    IN --> APP
    AB --> APP
```

**Figure 9.1.1 — Evidence sources and grades.** Local run artifacts support inferences only: the `.pyc` filename names an interpreter and runner that the repository never declares, and the pytest cache records an outcome rather than a specification.

| Family | Form | Defined in |
|---|---|---|
| Features | `F-001` … `F-009` | §2.1, one subsection per feature |
| Requirements | `F-XXX-RQ-YYY` | §2.2; 38 identifiers, 24 asserted and 14 declared but unverified |
| Components | `C-1` … `C-8` | §5.1.2, elaborated in §5.2 |
| Security zones and trust boundaries | `Z1`–`Z6`, `TB-1`–`TB-4` | §6.4.6 |
| Incident runbooks | `RB-1` … `RB-4` | §6.5 |
| Figures | `Figure <chapter>.<sub>.<n>` | Per-section registers, convention set in §6.1.1 |

| Feature | Name | Evidence basis | Defined in |
|---|---|---|---|
| `F-001` | Health Probe | Asserted — body equality on `GET /health` | §2.1 |
| `F-002` | Project Creation | Asserted — one happy-path create returning `200` | §2.1 |
| `F-003` | Project Listing | Asserted — one-record listing plus the `401` refusal | §2.1 |
| `F-004` | Bearer-Token Authentication and Role Checks | Asserted for an absent header only; role model declared | §2.1, §6.4 |
| `F-005` | Task Workflow | Declared — `TASKS` imported and cleared, never exercised | §2.1, §4.2.6 |
| `F-006` | Team Membership | Declared — one README bullet, no store, route or field | §2.1, §4.2.6 |
| `F-007` | Simulated Billing Limit | Declared — `USAGE["used"]` zeroed, never read or asserted | §2.1, §4.2.6 |
| `F-008` | In-Memory State Stores | Asserted by dependence — the reset hook mutates all three stores | §2.1, §6.2 |
| `F-009` | In-Process Test Harness and State Isolation | Asserted — the module is the harness | §2.1, §6.6 |

| Component | Identity | Where it is evidenced | Defined in |
|---|---|---|---|
| `C-1` | FastAPI application object `app` served as `app.main:app` | `test_api.py` L2, L4; `README.md` L16 | §5.1.2 |
| `C-2` | Bearer-token and role guard, route-scoped | L5, L19, L22, L26; `README.md` L6 | §5.1.2, §6.4 |
| `C-3` | `PROJECTS` store | L2, L9 | §5.1.2 |
| `C-4` | `TASKS` store | L2, L10 | §5.1.2 |
| `C-5` | `USAGE` billing counter, key `"used"` | L2, L11 | §5.1.2 |
| `C-6` | `GET /health` probe route | L14–L15 | §5.1.2, §6.5 |
| `C-7` | `/docs` OpenAPI documentation surface | `README.md` L18 | §5.1.2, §6.3.3.6 |
| `C-8` | `test_api.py` harness: `TestClient`, reset hook, three tests | L1–L26 | §5.1.2, §6.6 |

### 9.1.5 Reproduction Log

Every runtime claim in this document can be reproduced from a shell in the checkout root. The commands and their observed results are recorded once here so that later readers do not have to reconstruct them.

| Command | Purpose | Observed result |
|---|---|---|
| `git ls-files` | Tracked inventory | `README.md`, `test_api.py` |
| `git log --oneline --all` | History | `6206151 Add files via upload`; `55b28c2 Initial commit` |
| `git log --all --diff-filter=A --name-only` | Files ever added | The same two paths, nothing else |
| `git ls-tree -r -l HEAD` | Blob identities and sizes | Two 100644 blobs: 1140 and 743 bytes |
| `git tag -l \| wc -l` | Releases | `0` |
| `python3 -V` | Interpreter | `Python 3.12.3` |
| `python3 -m pytest -q` | Suite execution | Collection error, `1 error in 0.10s`, zero tests executed |
| `python3 -c "import fastapi"` | Framework installed? | `ModuleNotFoundError: No module named 'fastapi'` |
| `python3 -c "import app"` | Application present? | `ModuleNotFoundError: No module named 'app'` |
| Package version query | Undeclared toolchain | pytest 9.2.0, httpx 0.28.1, starlette 1.10.0, uvicorn 0.56.0, pydantic 2.14.2 |

The suite fails before the first test is collected, and the import order fixes which failure a reader sees first:

```text
test_api.py:1: in <module>
    from fastapi.testclient import TestClient
E   ModuleNotFoundError: No module named 'fastapi'
ERROR test_api.py — 1 error in 0.10s
```

Because `test_api.py` L1 imports the framework before L2 imports the application, the framework error masks the second blocker. Two restorations are needed before the documented loop of `README.md` L13–L22 can complete: a dependency manifest supplying FastAPI and httpx, and the `app` package that would satisfy L2. After the run, `.pytest_cache/v/cache/nodeids` holds `[]` and `lastfailed` holds `{"test_api.py": true}` — the persisted form of the same conclusion (§6.6.1.2).

The versions in the last row describe the machine on which this specification was verified, not the project's requirements. No manifest exists in any commit, so the project declares no dependency set, holds no version floor and cannot reproduce any specific environment from its own contents (§3.1.1, §3.3).

### 9.1.6 Documentation Boundary and Open Items

The specification is complete about the artifacts and silent where the artifacts are silent. The table below is the authoritative list of questions the checkout cannot answer, so that no reader mistakes an absence for an oversight in this document.

| Open question | What the checkout can answer | Consequence recorded in |
|---|---|---|
| How handlers route, inject dependencies and validate bodies | Nothing — the `app` package exists in no commit | §1.1.1, §3.2.3 |
| Which dependencies and versions the service needs | Nothing beyond the three imports in `test_api.py` and the four documented commands | §3.3, §8.7.1 |
| Which task endpoints, payloads and status codes exist | Nothing — `TASKS` is imported and cleared only | §2.1, §4.2.6 |
| How team membership authorises a caller | Nothing — one README bullet and no store, route or field | §2.1, §6.4.3 |
| What the billing threshold is and how it is enforced | Nothing — `USAGE["used"]` is only ever set to `0` | §4.2.6, §5.4.3 |
| What a refusal body contains and whether a challenge header is sent | Nothing — only the `401` status is asserted | §4.5, §6.3.3.2 |
| How malformed or duplicate input is rejected | Nothing — no `422` or `400` appears anywhere | §4.6, §6.6.5 |
| What the project `id` format, ordering and uniqueness rules are | Nothing — the `id` is compared only to itself | §6.2.2 |
| How concurrent callers and process restarts are handled | Absence by design — process memory, single process, no durability | §6.1.2.1, §6.2.3 |

These are evidence gaps, not documentation gaps, and each closes the same way: restoring the `app` package and declaring the dependency manifest named at `README.md` L15. Until then a scan of this repository should read every unasserted branch as unknown rather than as passing (§6.6.5).

### 9.1.7 Cross-Section Index

The specification is organised in nine chapters; the index below maps each to its scope so a reader can move directly to the relevant argument.

| Chapter | Scope | Sections |
|---|---|---|
| 1 | Introduction: purpose, system overview, scope | 1.1–1.4 |
| 2 | Product requirements: features, requirements, relationships, implementation considerations | 2.1–2.5 |
| 3 | Technology stack: languages, frameworks, dependencies, third-party services, storage, development and deployment | 3.1–3.8 |
| 4 | Process flows: business and integration workflows, state, errors, validation, timing | 4.1–4.8 |
| 5 | System architecture: high-level architecture, components, technical decisions, cross-cutting concerns | 5.1–5.5 |
| 6 | Runtime and quality architecture: core services, database, integration, security, monitoring, testing | 6.1–6.6 |
| 7 | User interface design: no user interface required | 7.1–7.2 |
| 8 | Infrastructure: applicability, environments, cloud, containers, orchestration, CI/CD, monitoring, diagrams, build and cost | 8.1–8.11 |
| 9 | Appendices: supplementary detail, glossary, acronyms, references | 9.1–9.4 |


## 9.2 Glossary

The glossary defines every term whose meaning in this document is narrower than its general use, plus the fixture-specific terms a reader needs in order to read the evidence columns correctly. Definitions are scoped to this system; where a term names a capability the repository does not implement, the definition says so.

| Term | Meaning in this document | Anchored in |
|---|---|---|
| Absent | Evidence grade for a capability with no artifact at all: no file, no import, no term match anywhere in the checkout | §9.1.4; term sweeps of `README.md` and `test_api.py` |
| Asserted | Evidence grade for behaviour a test in `test_api.py` actually exercises with an assertion | `test_api.py` L15, L20–L22, L26 |
| Bearer token | Credential carried in the `Authorization` header as `Bearer <value>`; here the single literal `Bearer owner-token`, a demo string rather than a secret | `test_api.py` L5; `README.md` L6, L31 |
| Billing limit, simulated | The usage-based cap `README.md` L7 advertises, tracked only by the `USAGE["used"]` counter, with no threshold, enforcement point or test | `test_api.py` L2, L11 |
| Checkout | The working copy at `HEAD` of branch `main`: two tracked files, plus untracked bytecode and pytest cache directories | `git ls-tree -r HEAD` |
| Collection error | Failure while pytest imports a test module, before any test runs; this checkout's state, caused by the missing `fastapi` package and then the missing `app` package | `python3 -m pytest -q`; `.pytest_cache/v/cache/lastfailed` |
| Component | A named architectural element, `C-1` to `C-8`, defined in §5.1.2 | §5.1.2, §5.2 |
| Declared | Evidence grade for behaviour `README.md` states with no executable trace | `README.md` L6–L9 |
| Demo token | A placeholder credential such as `owner-token`, valid only because the fixture is never deployed | `README.md` L31; `test_api.py` L5 |
| Evidence grade | One of the four labels — asserted, declared, inferred, absent — applied to every claim to show how strongly the artifacts support it | §5.1; §9.1.4 |
| Feature | A catalogued capability, `F-001` to `F-009`, with an evidence basis recorded per feature | §2.1 |
| Fixture | A small, self-contained repository built to be scanned, whose weaknesses are planted deliberately rather than accidental | `README.md` L3, L8, L31 |
| Happy path | The single successful request sequence a test covers: create a project with a valid credential, then list it | `test_api.py` L18–L22 |
| In-memory store | A module-level Python object holding state for the life of the process; `PROJECTS`, `TASKS` and `USAGE` | `test_api.py` L2, L8–L11; `README.md` L9 |
| Inferred | Evidence grade for a conclusion drawn from framework behaviour, import structure or artifact naming rather than from a repository statement | §6.3.3.2; §9.1.1 |
| Module-level singleton | An object created once at import time and shared by every request and test in the process, which is why tests reset it rather than rebuilding the application | `test_api.py` L2, L4 |
| OpenAPI documentation surface | The interactive `/docs` page FastAPI generates from handler annotations; the only human-viewable page in the system | `README.md` L18 |
| Planted gap | A deficiency left in the fixture on purpose — in-memory storage, demo tokens, unasserted workflows, absent non-functional checks — so that a scanner's findings can be scored against a known answer key | `README.md` L8, L31 |
| Proactive insights | The analysis product this repository exists to exercise: a scanner that inspects a repository and reports risks without being pointed at them | `README.md` L3, L31 |
| Project | The primary domain object: created by `POST /projects` with a `name` and a server-assigned `id`, listed by `GET /projects` | `test_api.py` L18–L22 |
| Refusal path | A request the service rejects rather than serves; exactly one is asserted — a protected route called with no `Authorization` header returns `401` | `test_api.py` L25–L26 |
| Requirement identifier | The form `F-<feature>-RQ-<n>` under which each requirement is traceable to a feature | §2.2 |
| Role check | Evaluation of the caller's role after token acceptance; only the `owner` role is evidenced, and only for the project routes | `README.md` L6; `test_api.py` L5 |
| Round trip | Reading a created record back through a second request, used to prove the write took effect despite no direct store inspection | `test_api.py` L19–L22 |
| Runbook | A numbered recovery procedure `RB-1` to `RB-4`, documented for a system that has no automated recovery | §6.5 |
| `setup_function` | The pytest xunit-style hook resolved before each test; it clears `PROJECTS` and `TASKS` and sets `USAGE["used"]` to `0` | `test_api.py` L8–L11 |
| Task | A unit of work belonging to a project, held in the `TASKS` store; declared in the README, never exercised by any test | `README.md` L7; `test_api.py` L2, L10 |
| Team membership | The association between users and projects that the README advertises as an authorisation basis; no store, field, route or test exists for it | `README.md` L7 |
| `TestClient` | FastAPI's in-process client over the ASGI application; it dispatches requests as function calls with no socket and no server | `test_api.py` L1, L4 |
| Tracked / untracked | Whether git records a file at `HEAD`; the two source files are tracked, while bytecode and pytest cache are untracked generated residue | `git status --short`; `git ls-files` |
| Trust boundary | A numbered crossing between security zones, `TB-1` to `TB-4`, used to describe where a credential or data changes hands | §6.4.6 |
| uvicorn `--reload` | The documented development run mode: an ASGI server with a file watcher that restarts the process on change, discarding all in-memory state each time | `README.md` L16 |
| Usage counter | `USAGE["used"]`, the numeric store behind the simulated billing limit; only ever assigned `0` by the test hook, never read by any assertion | `test_api.py` L11 |
| Virtual environment | The per-checkout `.venv` created by `python -m venv`, activated before installing dependencies and running tests | `README.md` L13–L14 |
| Working tree | The files on disk, tracked and untracked, as opposed to the committed tree; here it holds two tracked files and two generated directories | `git status --short` |


## 9.3 Acronyms

Acronyms fall into two groups. The first is used by the artifacts themselves, so it describes the running system. The second belongs to the technical vocabulary the specification needs in order to say what is missing: an acronym in that group names a mechanism the fixture does not implement, and its presence in this table implies no such capability. The repository's own wording is `FastAPI`, `uvicorn`, `pytest`, `pip` and `venv`, none of which is an acronym.

| Acronym | Expansion | Where it appears in this specification |
|---|---|---|
| API | Application Programming Interface | Repository purpose statement (`README.md` L3); §1.2, §6.3 |
| ASGI | Asynchronous Server Gateway Interface | §1.2.2, §3.1.3, §6.6.1.1 — the interface uvicorn serves and `TestClient` drives |
| CI/CD | Continuous Integration / Continuous Delivery | §3.6.4, §8.7 — absent; no pipeline file exists in any commit |
| CLI | Command-Line Interface | §3.1.3 — no CLI entry point exists beyond `pytest` and `uvicorn` commands |
| CORS | Cross-Origin Resource Sharing | §6.6.5 — no policy exists; the documented address is loopback only |
| CPython | The C reference implementation of Python | §6.6.1.1, §8.7.1 — version 3.12 observed from the `.pyc` filename, never declared |
| DAST | Dynamic Application Security Testing | §6.6.5 — no tool, no target to scan dynamically |
| DR | Disaster Recovery | §8.1, §8.3 — absent; recovery is a process restart |
| E2E | End-to-End | §6.6.1.3 — one in-process journey, no browser or second component |
| FFI | Foreign Function Interface | §3.1.3 — not applicable; the project is single-language |
| GDPR | General Data Protection Regulation | §6.4.4.5 — compliance controls assessed and found absent |
| HTML | HyperText Markup Language | §6.6.1.3 — the only rendered page is the framework-generated `/docs` |
| HTTP | Hypertext Transfer Protocol | §1.2.2, §6.3 — the sole transport; three operations evidenced |
| IaC | Infrastructure as Code | §8.1 — absent; no Terraform, CloudFormation or Ansible artifact |
| JSON | JavaScript Object Notation | §1.2.2, §6.3.3 — the only response encoding evidenced |
| JWT | JSON Web Token | §5.4.4 — named as absent; the credential is an opaque demo string |
| KPI | Key Performance Indicator | §1.2.3 — no numeric target exists, so the indicators are structural |
| MFA | Multi-Factor Authentication | §6.4.2.2 — absent; one static token is the whole credential model |
| OAuth | Open Authorization | §5.4.4 — absent; no authorisation server or token endpoint exists |
| OIDC | OpenID Connect | §5.4.4 — absent; no identity provider exists |
| ORM | Object-Relational Mapping | §6.2, §6.6.1.2 — absent; state is plain Python objects |
| PII | Personally Identifiable Information | §6.4.4.3 — no field in evidence carries personal data; masking rules are not applicable |
| POSIX | Portable Operating System Interface | §3.1.3, §8.7.1 — the documented shell dialect; Windows appears only as an activation comment |
| QA | Quality Assurance | Repository disclaimer (`README.md` L31, "synthetic QA fixture") |
| RBAC | Role-Based Access Control | §6.4.3.1 — one role (`owner`) is evidenced, so no role model is in force |
| RPO | Recovery Point Objective | §5.4.6, §8.3 — collapses to the process lifetime; state is lost on exit |
| RTO | Recovery Time Objective | §5.4.6, §8.3 — also collapses to the process lifetime; recovery is a restart |
| SAST | Static Application Security Testing | §6.6.5 — no tool, no source package to analyse |
| SLA | Service Level Agreement | §4.7, §5.4.5 — none stated anywhere in the repository |
| SLI | Service Level Indicator | §5.4.5, §6.5 — none defined; `GET /health` is a liveness signal only |
| SLO | Service Level Objective | §5.4.5 — none stated; no latency, throughput or availability target exists |
| SQL | Structured Query Language | §6.2, §6.6.5 — no database, driver or query surface exists |
| TLS | Transport Layer Security | §6.6.5 — no secure-transport configuration is claimed; the documented URL is plain `http` on loopback |
| UI | User Interface | §7.1 — no user interface is required; `/docs` is framework-generated |
| WSGI | Web Server Gateway Interface | §3.1.3 — not used; the application is ASGI-only |
| XML | eXtensible Markup Language | §6.6.2 — only as a report format (JUnit XML) that no run produces |


## 9.4 References

- `README.md` — the declaration artifact: purpose as "a compact FastAPI service ... test fixture for repository-level proactive insights" (L3), the four capability bullets including bearer tokens and role checks, task and project workflows, team membership and the simulated billing limit (L6–L9), the in-memory data tier (L9), the bootstrap commands naming `requirements.txt` and `uvicorn app.main:app --reload` (L13–L16), the `/docs` address (L18), `pytest -q` (L22), the scan configuration (L25–L28), and the synthetic-fixture disclaimer that forbids deployment and real credentials (L30–L31). It supplies every declared statement this appendix grades.
- `test_api.py` — the executable contract: the two imports that fix the toolchain and the subject (L1–L2), the module-level `TestClient` and the `Bearer owner-token` credential (L4–L5), the xunit reset hook that clears `PROJECTS` and `TASKS` and zeroes `USAGE["used"]` (L8–L11), and the three tests with five assertions — health body equality (L14–L15), the create-then-list round trip with status `200` and the echoed name (L18–L22), and the `401` refusal on a missing credential (L25–L26). It supplies every asserted statement this appendix grades.
- Repository root (path `""`) — held exactly two tracked files and no sub-directories, establishing that no `app/` package, `requirements.txt`, `pyproject.toml`, `.gitignore`, `LICENSE`, `conftest.py`, `pytest.ini`, `tox.ini`, container definition, CI workflow or environment file exists in the working tree.
- `__pycache__/test_api.cpython-312-pytest-9.2.0.pyc` — the untracked bytecode artifact naming CPython 3.12 and pytest 9.2.0 as the interpreter and runner of the last local execution (md5 `f4e33f426484b1e93500af19ca52e478`), which is the only evidence of those versions anywhere in the repository.
- `.pytest_cache/v/cache/lastfailed` and `.pytest_cache/v/cache/nodeids` — the persisted execution record: `{"test_api.py": true}` with an empty node list, confirming a module-level collection failure rather than a per-test failure.
- `.pytest_cache/.gitignore` — contains a single `*` line, which is why `git status --short` reports only `?? __pycache__/` in a checkout that has no root `.gitignore`.
- Git history and objects (`git log --oneline --all`, `git log --all --diff-filter=A --name-only`, `git ls-tree -r -l HEAD`, `git ls-files`, `git tag -l`, `git remote -v`) — two commits (`55b28c2` "Initial commit", `6206151` "Add files via upload") on the single branch `main`, no tags, no file ever deleted, and no path ever tracked other than `README.md` and `test_api.py`; blob `789d0cf096194291dd7914560ea7e096c7d8ce61` (1140 bytes) and blob `0d2204d0f468744225d5590b66a096f75272cff7` (743 bytes).
- Local command executions in the checkout (this appendix's reproduction log, §9.1.5) — `python3 -V` returning `Python 3.12.3`; `python3 -m pytest -q` failing at collection with `ModuleNotFoundError: No module named 'fastapi'` and `1 error in 0.10s`; `import fastapi` and `import app` both failing; and an installed-package query reporting pytest 9.2.0, httpx 0.28.1, starlette 1.10.0, uvicorn 0.56.0 and pydantic 2.14.2 in the verifying environment only.
- Sections of this specification relied on for the registers and cross-references in this chapter: §2.1 (features `F-001`–`F-009`), §2.2 (requirement identifiers `F-XXX-RQ-YYY`), §5.1.2 and §5.2 (components `C-1`–`C-8`), §5.4 (cross-cutting determinations), §6.1.1 (figure-register convention), §6.4.6 (zones `Z1`–`Z6`, boundaries `TB-1`–`TB-4`), §6.5 (runbooks `RB-1`–`RB-4`), §6.6 (testing apparatus and the collection failure), §8.1 and §8.7 (infrastructure determination and pipeline absence).
- No external web source was consulted for this chapter. Every version claim is either an observation of the verifying environment or a filename in the checkout; no upstream documentation was relied on to establish a fact about this repository.


