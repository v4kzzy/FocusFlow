# Development record

## 1. Understand

Students need to balance assignments with limited study time. The product goal is a usable local planner that exposes deadlines and work that cannot be scheduled.

## 2. Plan

Model tasks with course, due date, priority, estimated blocks, completed blocks and prerequisites. Model weekly availability as a start, end, enabled flag and block limit per day. Keep the engine independent of the DOM.

## 3. Design

Create a dashboard, task library, weekly planner and insights view. Provide a timer, editable availability and portable data exports. Use a responsive sidebar and a consistent visual system.

## 4. Build

Implement two deterministic scheduling heuristics. Balanced mode uses daily pacing, priority, urgency and prerequisite leverage. Deadline mode orders eligible tasks by due date. Both produce blocks that pass an independent validator. A task can remain unplanned when capacity, dependencies or the planning horizon prevent placement.

## 5. Test

Run node test.cjs. The initial suite passed 34 of 34 checks, including 150 seeded randomized workspaces under both strategies. Checks cover invalid dates, dependency cycles, missing prerequisites, capacity, breaks, deadlines, completion history, CSV escaping and empty workspaces.

## 6. Review

Browser checks in headless Edge verified the dashboard, task creation and search, weekly planner, strategy comparison, availability dialog, timer controls, data dialog and mobile layout. A timer-label issue found during review was corrected and the browser checks passed on rerun. The screenshot shows the sample workspace.

## 7. Release

Open index.html from the extracted release ZIP. The application requires no server or external package installation.

## 8. Automate

The GitHub Actions checks workflow runs the test suite on pushes and pull requests. The release workflow tests tagged versions and packages the static application into a ZIP.

## Limitations

The heuristics do not guarantee optimality. Planning uses a 90-day horizon and local calendar dates. Browser storage and timer state have the limitations described in README.md.

## Codex evidence

Codex assisted with design, implementation, tests, browser review, documentation and release preparation. The accompanying evidence PDF records observed outcomes. Exact model, reasoning effort and token usage were unavailable in the visible conversation record.
