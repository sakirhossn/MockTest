# UI/UX Design System Notes & Accessibility Rationale

**Project:** MockMaster AI Competitive Exam Portal  
**Frameworks:** React 18, Tailwind CSS, KaTeX, Recharts  
**Design Philosophy:** Education & Assessment-First Design — High focus, zero-distraction examination interface modeled on official TCS iON and NTA CBT interfaces, paired with clean analytical scorecards.

---

## 1. Visual Hierarchy & Color Palette

### 1.1 Palette Architecture
- **Primary / Brand Action:** Indigo (`indigo-600` / `indigo-700`)
  - Used for key navigation anchors, test initiation, and active category tags.
  - WCAG AAA contrast against dark backgrounds and white text.
- **Success / Attempt Confirmation:** Emerald (`emerald-600` / `emerald-700`)
  - Used for "Save & Next", "Answered" palette state, and qualified cut-off badges.
- **Critical / Danger / Wrong:** Rose (`rose-600` / `rose-700`)
  - Used for negative marking alerts, "Unanswered" count, and critical timer countdown warnings (< 5 minutes).
- **Review / Bookmark:** Purple (`purple-600` / `purple-700`)
  - Used for "Mark for Review" and "Answered & Marked" statuses.
- **Neutral Backgrounds:**
  - Light Mode: Slate 50 (`#f8fafc`) page background, crisp pure white cards (`#ffffff`), subtle borders (`slate-200`).
  - Dark Mode: Slate 950 (`#020617`) canvas, Slate 900 (`#0f172a`) elevation, borders (`slate-800`).

---

## 2. Typography & Scalability

- **Base Font Family:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif`
- **Numerical & Timing Data:** Tabular font figures (`font-mono`) on the countdown timer to prevent layout shifts during seconds tick.
- **Font-Size Accessibility Control:**
  - In `ExamPortal`, users can toggle:
    - Normal (14px - 16px)
    - Large (16px - 18px)
    - Extra Large (18px - 20px)
  - Options and question text dynamically scale up without clipping or layout breakage.
- **Mathematical Typography:** KaTeX LaTeX equations enclosed in `$..$` or `$$..$$`, with horizontal scrolling safeguard on mobile screens.

---

## 3. Touch Target & Mobile Ergonomics

- **44px Minimum Touch Targets**: Mobile buttons, option radio items, and navigation headers adhere to WCAG 2.5.5 target size criteria (44px min height).
- **Sticky Actions Footer**: In `ExamPortal`, action buttons ("Save & Next", "Mark for Review", "Clear Response") remain pinned to the bottom of the viewport with adequate separation to prevent misclicks.
- **Drawer Palette**: On viewport widths `< 1024px`, the question grid collapses into a right slide-out drawer accessible via a dedicated menu trigger, preserving 100% of the screen for reading questions.

---

## 4. Reduced-Motion & Accessibility

- **Motion Safety**: Respects `prefers-reduced-motion: reduce` by dampening animations and transitions. No flashing or distracting animations are allowed inside the active exam view.
- **High-Contrast Timers**: When remaining time drops under 5 minutes (300s), the timer changes from emerald to amber/rose with subtle pulsing that avoids photosensitive frequency triggers.

---

## 5. Print & PDF Export Styling

- Specialized `@media print` rules:
  - Header, navbar, footers, and floating buttons are hidden (`display: none !important`).
  - Font size is locked to 12pt with crisp black text on white background.
  - Page breaks avoid splitting individual questions (`page-break-inside: avoid`).
  - Solutions section (in post-exam view) starts cleanly on a fresh page (`page-break-before: always`).
