# FocusFlow development guide

## Scope

Keep FocusFlow runnable by opening index.html. Preserve the dependency-free browser application and Node.js test suite.

## Conventions

- Put scheduling rules and independent validation in engine.js.
- Keep DOM operations, browser storage and timer behavior in app.js.
- Escape user-supplied text before inserting it into HTML.
- Preserve local date semantics, prerequisite ordering, daily limits and breaks.
- Report unplanned work honestly when the heuristic cannot fit it.
- Run node test.cjs after engine changes.
- Update README.md and DEVELOPMENT.md when behavior or verification changes.
- Never commit private workspace data, credentials or tokens.

## Delivery workflow

Understand the problem, plan the data model, design the interface, build the features, test constraints, review browser behavior, release a runnable archive and automate checks. These are the project’s chosen stages. Record actual results and limitations in DEVELOPMENT.md.
