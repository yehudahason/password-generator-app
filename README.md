# Frontend Mentor - Password Generator App

This is my solution to the [Password generator app challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/password-generator-app-Mr8CLycqjh).

A responsive, accessible password generator built with vanilla HTML, CSS, and JavaScript. Passwords are generated locally in the browser using the Web Crypto API, without a backend or runtime dependencies.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [Accessibility](#accessibility)
  - [What I learned](#what-i-learned)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Author](#author)

## Overview

### The challenge

Users can:

- Generate passwords from 1 to 20 characters with a length slider.
- Include uppercase letters, lowercase letters, numbers, and symbols.
- Generate passwords containing every selected character type.
- View a four-level strength estimate that updates with the selected settings.
- Copy a generated password to the clipboard with visible confirmation.
- Receive clear validation messages for invalid settings.
- Use the app on mobile and desktop devices with a keyboard or assistive technology.

### Screenshot

![Screenshot of the password generator app](./screenshot.png)

### Links

- [Live site](https://yehudahason.github.io/password-generator-app/)
- [GitHub repository](https://github.com/yehudahason/password-generator-app)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/password-generator-app-Mr8CLycqjh)

## My process

### Built with

- Semantic HTML5
- CSS custom properties, Flexbox, Grid, and media queries
- Vanilla JavaScript and ES modules
- Locally hosted JetBrains Mono font
- Web Crypto API
- Clipboard API
- Node.js test runner
- Playwright and axe-core for browser and accessibility tests
- GitHub Pages for deployment

### Accessibility

- Native range, checkbox, and button controls with accessible names.
- Keyboard navigation and visible focus indicators.
- Screen-reader announcements for password generation, estimated strength, and clipboard feedback.
- Inline validation associated with invalid controls and focus moved to the first invalid control.
- A read-only, selectable password field for manual copying if clipboard access fails.
- Windows forced-colors support and reduced-motion preferences.
- Text labels alongside colored strength indicators.

### What I learned

This project was an opportunity to practice:

- **Secure randomness:** using `crypto.getRandomValues()` instead of `Math.random()` and applying rejection sampling to avoid modulo bias.
- **Input validation:** considering edge cases such as zero-length passwords, missing character types, and lengths too short to include every selected type.
- **Asynchronous browser APIs:** handling clipboard errors, feedback timers, and outdated asynchronous responses.
- **Accessible form design:** using semantic controls, live regions, focus management, and meaningful error messages.
- **Responsive CSS:** styling native controls, handling long passwords, and supporting different viewport sizes and high-contrast environments.
- **Separation of concerns:** keeping password-generation and validation logic separate from DOM interactions in reusable JavaScript modules.
- **Automated testing:** combining unit tests for application logic with browser tests for user interactions and accessibility.

The strength meter uses a length-and-character-type heuristic rather than a comprehensive password security assessment.

## Getting started

Clone the repository:

```bash
git clone https://github.com/yehudahason/password-generator-app.git
cd password-generator-app
```

Serve the project using a local HTTP server, such as VS Code Live Server, or Python:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser. No build step is required. Clipboard access requires a secure context, such as HTTPS or localhost.

## Testing

Install the development dependencies and Playwright's Chromium browser:

```bash
npm ci
npx playwright install chromium
```

Run the unit tests:

```bash
npm test
```

Run browser and accessibility tests:

```bash
npm run test:browser
```

The unit suite covers password length, all character-type combinations, validation, strength thresholds, and secure random sampling.

The browser suite covers keyboard interaction, focus management, clipboard success and failure (using a test stub), responsive layouts, forced colors, and automated WCAG A/AA checks with axe-core. Automated checks complement, rather than replace, manual accessibility testing.

## Author

Coded by **Yehuda Hason**.

- [GitHub](https://github.com/yehudahason)
- [Frontend Mentor](https://www.frontendmentor.io/profile/yehudahason)
