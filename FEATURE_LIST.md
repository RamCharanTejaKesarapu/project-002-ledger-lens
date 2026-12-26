# FEATURE LIST — LedgerLens (P365-002-2026-12-27)

| ID | Feature | Priority | Interactive Mechanism | Verification Method |
|---|---|---|---|---|
| F-01 | Primary user workflow for Freelancers rarely know how irregular invoices affect tax reserves and cash runway month by month. | P0 | Real stateful UI / API | Automated test + browser check |
| F-02 | Responsive navigation & mobile menu | P0 | Keyboard-accessible nav | Viewport sweep (375–1920px) |
| F-03 | Empty / error / validation states | P0 | Deterministic state handling | Unit & form validation tests |
| F-04 | Accessible theme & reduced-motion support | P1 | CSS tokens + `prefers-reduced-motion` | Contrast & media query check |
| F-05 | Export / share / persistence (where relevant) | P1 | LocalStorage or backend API | Round-trip integration test |
