# Accessibility (WCAG 2.2 AA target)

The primary user is an elderly parent who never has to use the app at all: protection happens on the phone line.
The web app is used by family members, often on a phone, sometimes in a hurry.

- Base font 18px, headings up to 36px, line-height relaxed; no information conveyed by colour alone (icon + text on every verdict).
- High-contrast palette (white on red-700/green-700/blue-800, black on amber-300).
- Skip-to-content link, one `h1`, ordered headings, labelled form controls, `aria-live` region for results, `role="alert"` for errors.
- Stage bar has screen-reader text for "Reached / Not reached".
- Touch targets ≥ 48px; works at 200% zoom; `prefers-reduced-motion` honoured.
- Plain English, one instruction per sentence ("Do not pay. Hang up. Call 1930.").
