# Buzz — static HTML/CSS prototype

The **Kazam Buzz** solar‑energy trading onboarding flow as a plain, dependency‑free
static site — no React, no build step, no framework. Just HTML, CSS, and a little
vanilla JavaScript.

## Files

| File         | What it is                                                                 |
| ------------ | -------------------------------------------------------------------------- |
| `index.html` | All screens + bottom sheets in one page, plus inline SVG icon symbols      |
| `styles.css` | Design tokens (CSS variables) and all styling, dark theme `#0E0E0E`        |
| `app.js`     | Vanilla‑JS screen switching and interactions (no library)                  |
| `assets/images/` | Brand + illustration art exported from Figma                           |

## Run it

It's a static site, so any web server works. From this folder:

```bash
python3 -m http.server 8090
```

Then open <http://localhost:8090/index.html>. (Opening `index.html` directly as a
`file://` URL also works.)

## Flow

Splash → phone login → OTP verify → name ("What should we call you?") → email
("Nice to meet you, …") → "What brings you to buzz?"
selection → a 3‑second **"Setting up your home"** loading screen (rotating
starburst) → **home dashboard**. The kebab (⋮) on the login/OTP screens opens
**Change Language**, which leads to the language grid and a confirmation sheet.
The buzz logo on the home screen is decorative (not clickable).

## Mock behaviour

- Any **10‑digit** phone number enables **Continue**.
- Any **6‑digit** OTP passes; entering **`000000`** shows the "Invalid code" state.
- The resend countdown runs from **00:30**; at zero, **Resend code** is tappable.
- The name step needs 2+ characters; the email step needs a valid email, to enable **Continue**. The email screen greets the user by their first name.
- Picking a non‑English language shows the confirmation sheet.
- **Restart demo** on the final screen resets everything.

## Fidelity notes

- **Fonts:** the app uses **Aeonik** (the brand typeface from the Figma),
  embedded via `@font-face` from `assets/fonts/` (Regular 400, Medium 500,
  Bold 700) and set as `--font` in `styles.css`. Aeonik is a licensed font;
  the files are included for this prototype — check your license before
  distributing the site publicly.
- **Icons:** generic UI icons are inline `<symbol>` SVGs in `index.html`. Brand /
  illustration art (buzz mark & wordmark, the 3D solar house, the Sell/Buy/Both
  illustrations) is in `assets/images/`.
- Design tokens (colors, radii, spacing) are the CSS variables under `:root` in
  `styles.css`, extracted from the Figma variables.
