# FocusFlow

FocusFlow is a private, local-first study workspace that turns assignments, deadlines and weekly availability into a practical focus-block plan. It helps students see what fits, what needs attention and what to work on next.

![FocusFlow dashboard](screenshot.png)

## Run

1. Download the release ZIP and extract it, or clone this repository.
2. Open **index.html** in a modern browser.
3. Use **Add task** to enter a course, deadline, priority, estimated 25-minute blocks and optional prerequisites.
4. Set your weekly study windows under **Availability**.
5. Select **Study planner** to review the schedule. Mark completed blocks as you finish them.
6. Open the **Focus timer** to run a 25-minute session. Export a CSV or back up your workspace from the download button.

No installation, account, server or internet connection is required to run the app. The initial workspace contains fictional sample tasks. Use the download button to clear them and start your own workspace. Press **N** to add a task.

## Features

- Editable tasks, courses, deadlines, priorities and prerequisite chains
- Weekly availability, daily block limits and five-minute breaks
- Balanced pacing and earliest-deadline-first scheduling strategies
- Independent plan validation and clear reporting for unplanned work
- Workload dashboard, strategy comparison, focus timer and progress history
- CSV export, JSON backup and restore, and local browser persistence
- Responsive layouts for desktop and mobile

## Engineering

The engine creates available time slots for a 90-day horizon. Balanced mode distributes flexible work across available days and gives prerequisites extra room. Deadline mode fills the earliest slots by due date. Both respect task dependencies, availability, deadlines and daily limits. The planner is a heuristic and does not guarantee a globally optimal schedule.

| File | Responsibility |
| --- | --- |
| engine.js | Data validation, scheduling, plan validation and CSV generation |
| app.js | Browser interaction, timer, storage and views |
| index.html / style.css | Accessible page structure and responsive styling |
| test.cjs | Dependency-free automated checks |
| DEVELOPMENT.md | Development stages and verification record |
| AGENTS.md | Project conventions for Codex and contributors |

## Test and release

With Node.js 18 or newer, run **npm test** or **node test.cjs**. No package installation is needed. The suite includes 34 checks and 150 seeded randomized workspaces tested with both strategies.

GitHub Actions runs the tests on pushes and pull requests. Pushing a version tag beginning with v runs the tests and creates a GitHub release with a runnable ZIP.

## Privacy and limitations

Workspace data stays in browser storage when available. Local-file storage behavior varies by browser, so export a JSON backup for portability. The app has no accounts, cloud synchronization or notification service. Timer state lasts only while the page is open. Deadlines are local calendar dates and include the full due day.

## Codex assistance

Codex assisted with planning, implementation, testing, browser review, documentation and release setup. See DEVELOPMENT.md for observed outcomes and limitations.
