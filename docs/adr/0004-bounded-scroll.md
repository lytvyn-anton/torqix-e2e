# 4. Bounded scrolling instead of `UiScrollable`

Status: accepted. Written 2026-12-17 from decisions made earlier in the project.

## Context

Elements below the fold must be scrolled into view. `UiScrollable.scrollIntoView` was tried first, and on a React Native list that re-renders while it scrolls it can run for minutes.

## Decision

`Fragment.scrollTo` swipes the container down and then up with the platform's scroll gesture (`mobile: scrollGesture` on Android), at most 10 swipes each way and only while the container can still move, checking after every swipe whether the element is on screen. A missing element fails fast with a message naming the screen and the id.

"Not rendered" is asserted through `isReachable`, which scrolls through the whole container: an element below the fold is also "not displayed", so a plain `not.toBeDisplayed()` would pass for it.

## Consequences

- A list longer than 10 swipes needs a search or filter, or a different locator, not a bigger limit.
- Scroll behaviour is in one place, so a change for one platform does not touch specs.
