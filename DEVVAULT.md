# DEVVAULT --- Website Development Prompt

## Project Overview

Build a polished, responsive, static website named **DevVault**: a
practical knowledge library for developers, Linux users, cybersecurity
learners, and IT students.

DevVault should make technical references easy to search, understand,
and revisit. It is a documentation and learning resource, not a social
network or an online code execution service.

The website must use **HTML, CSS, and vanilla JavaScript** and work
without a backend or database. It must be suitable for GitHub Pages,
Cloudflare Pages, or other static hosting.

## Product Goals

-   Help users quickly find commands, syntax, examples, and
    troubleshooting guidance.
-   Present technical information in a consistent, searchable format.
-   Make beginner-friendly explanations available without hiding useful
    technical detail.
-   Work well on desktop and mobile.
-   Support offline access after the site and its assets have been
    cached, where practical.

## Design Direction

Use a dark, technical, premium interface inspired by modern
documentation portals and developer dashboards.

-   Background: deep navy, charcoal, or blue-black.
-   Accent colors: electric blue, violet, and subtle neon green.
-   Use restrained glow effects, thin borders, and subtle glass-like
    panels.
-   Use a readable sans-serif font for interface text and a monospace
    font for code.
-   Keep navigation clear and content density comfortable.
-   Avoid visual clutter, excessive gradients, and distracting
    animations.
-   Include dark/light theme switching, with dark mode as the default.
-   Make the design responsive and accessible.

## Main Layout

1.  **Header**
    -   DevVault logo and name.
    -   Global search field.
    -   Theme toggle.
    -   About link.
2.  **Sidebar navigation**
    -   Linux
    -   Git
    -   Web Development
    -   Programming
    -   Databases
    -   Networking
    -   Cybersecurity Fundamentals
    -   Regex
    -   Troubleshooting
    -   Roadmaps
3.  **Main content**
    -   Page title and concise introduction.
    -   Searchable topic cards or documentation entries.
    -   Code examples with syntax highlighting.
    -   "Copy command" or "Copy code" buttons.
    -   Related topics and previous/next navigation.
4.  **Home dashboard**
    -   Welcome headline: "Your technical knowledge, organized."
    -   Global search.
    -   Popular references.
    -   Recently viewed topics.
    -   Browse by category.
5.  **Footer**
    -   About DevVault.
    -   Content disclaimer.
    -   Contribution / correction guidance.
    -   Version and copyright information.

## Required Knowledge Categories

### 1. Linux Reference

Include beginner-to-intermediate references for: - File and directory
navigation. - File and directory management. - Permissions and
ownership. - Users and groups. - Package management, with
distro-specific notes for Debian/Ubuntu, Arch, and Fedora. - Processes
and services. - Disk and storage inspection. - Networking commands. -
Archives and compression. - SSH basics. - Shell pipes, redirection, and
environment variables. - Bash scripting fundamentals.

For each command, include: - Command syntax. - What it does. - A safe,
practical example. - Explanation of important flags. - Notes about
distribution differences where relevant. - A warning for commands that
can delete data or change system configuration.

### 2. Git Reference

Include: - Configuration. - Initialize and clone repositories. - Status,
add, commit, and log. - Branching and merging. - Pull, push, and
fetch. - Stash. - Remote management. - Undoing changes safely. -
`.gitignore` examples. - Common Git errors and solutions.

Clearly distinguish safe inspection commands from commands that rewrite
history or discard work.

### 3. Web Development

Include practical references for: - HTML elements and semantic
structure. - CSS selectors, layout, Flexbox, and Grid. - Responsive
design and media queries. - JavaScript variables, functions, arrays,
objects, and DOM manipulation. - Events and form validation. - Fetch API
basics. - JSON syntax and common mistakes. - Browser developer tools.

Provide concise examples and explain expected output or behavior.

### 4. Programming

Include beginner-friendly references for: - Python syntax and data
types. - Conditions and loops. - Functions and modules. - File
handling. - Exceptions. - Virtual environments and package
installation. - Basic Bash scripting. - Common programming concepts and
terminology.

Keep examples small, correct, and runnable in the stated environment.

### 5. Databases

Include: - SQL SELECT, INSERT, UPDATE, and DELETE. - WHERE, ORDER BY,
and GROUP BY. - JOIN types. - Primary and foreign keys. - Basic table
design. - SQLite and MySQL notes. - Common SQL errors.

Add warnings before destructive queries and show transaction or backup
considerations where appropriate.

### 6. Networking

Include: - IP address, subnet, gateway, and DNS concepts. - `ping`,
`ip`, `ss`, `traceroute` / `tracepath`, and DNS lookup commands. - Ports
and common protocols. - Basic HTTP and HTTPS concepts. - SSH connection
examples. - Troubleshooting steps for common connectivity problems.

### 7. Cybersecurity Fundamentals

Keep this section educational and defensive. Include: - Basic security
terminology. - Authentication and authorization. - Hashing versus
encryption. - Password hygiene and MFA. - Linux system hardening
basics. - Safe lab setup and responsible testing principles. - Defensive
network inspection. - Basic web security concepts such as input
validation, access control, and secure session handling.

Do not provide instructions for unauthorized access, credential theft,
malware deployment, persistence, evasion, or exploitation of real
targets. Use intentionally vulnerable local labs and toy examples for
security education.

### 8. Regex Library

Include: - Common regex patterns. - Character classes. - Quantifiers. -
Anchors. - Groups and captures. - Practical examples such as email-like
strings, dates, and log matching. - Clear notes that simple regex
validation is not a substitute for full standards-based validation.

### 9. Troubleshooting

Create structured guides for common issues: - Permission denied. -
Command not found. - Package installation failures. - Git authentication
and merge conflicts. - Port already in use. - DNS resolution failure. -
SSH connection errors. - Python module not found. - JSON parsing errors.

Each guide should include symptoms, likely causes, diagnostic steps,
safe fixes, and verification.

### 10. Learning Roadmaps

Provide progressive roadmaps for: - Linux beginner to intermediate. -
Web development beginner. - Python beginner. - Git and GitHub
fundamentals. - Networking fundamentals. - Cybersecurity foundations.

Each roadmap should have stages, learning objectives, practical
exercises, and clear prerequisites.

## Search & Navigation Requirements

-   Implement instant global search across titles, descriptions, tags,
    and content.
-   Add category filters.
-   Support useful tags such as `beginner`, `linux`, `networking`, and
    `reference`.
-   Show a clear no-results state.
-   Add breadcrumbs on topic pages.
-   Add related-topic links.
-   Include a table of contents for long articles.
-   Allow users to bookmark topics using localStorage.
-   Keep recently viewed topics using localStorage.
-   Add copy buttons to code blocks.
-   Show a brief confirmation after copying.
-   Include a "Back to top" control on long pages.

## Content Quality Requirements

-   Use accurate commands and syntax.
-   Explain commands in plain language without removing technical
    precision.
-   Separate examples for different Linux distributions when syntax
    differs.
-   Never present destructive commands without a clear warning and
    explanation.
-   Do not invent command flags or claim that an example is universally
    compatible.
-   Mark content that is environment-dependent.
-   Use consistent formatting for syntax, examples, notes, and warnings.
-   Avoid filler articles and duplicated content.

## Privacy & Security

-   Do not require accounts or collect personal information.
-   Store bookmarks and recent topics locally in the browser only.
-   Do not execute code or shell commands entered by visitors.
-   Render user-controlled or searchable text safely.
-   Do not include analytics or tracking by default.
-   Add a clear statement that DevVault is an educational reference and
    users must understand commands before running them.

## Technical Requirements

-   Use semantic HTML5, modern CSS, and vanilla JavaScript.
-   Organize the code into separate files, for example:
    -   `index.html`
    -   `about.html`
    -   `assets/css/style.css`
    -   `assets/js/app.js`
    -   `assets/js/search.js`
    -   `assets/js/navigation.js`
    -   `data/` for structured reference content
    -   `pages/` for topic pages, if using separate pages
-   Keep content separate from presentation where practical, using JSON
    or Markdown data files if suitable.
-   Use syntax highlighting with a lightweight library only if
    necessary; provide readable code blocks if it fails to load.
-   Use CSS variables for colors, typography, spacing, and layout.
-   Respect `prefers-reduced-motion`.
-   Ensure keyboard navigation and visible focus indicators.
-   Avoid unnecessary frameworks and build tools.
-   Do not leave buttons or navigation links non-functional.

## Suggested Pages

-   `index.html` --- home dashboard.
-   `linux.html` --- Linux command reference.
-   `git.html` --- Git reference.
-   `web-development.html` --- HTML, CSS, and JavaScript.
-   `programming.html` --- programming references.
-   `databases.html` --- SQL and database basics.
-   `networking.html` --- networking reference.
-   `cybersecurity.html` --- defensive security fundamentals.
-   `regex.html` --- regex library.
-   `troubleshooting.html` --- common errors and solutions.
-   `roadmaps.html` --- learning roadmaps.
-   `about.html` --- project information and disclaimer.

## Deliverables

1.  Complete working static website source code.
2.  Searchable documentation and reference pages.
3.  Functional navigation, bookmarks, recent topics, and copy buttons.
4.  Responsive desktop and mobile layouts.
5.  A `README.md` covering project structure, local preview, content
    updates, and deployment.
6.  No fake content, placeholder interactions, or unfinished controls.

## Acceptance Checklist

-   [ ] The website works without a backend or database.
-   [ ] Global search returns relevant topics.
-   [ ] Category navigation and breadcrumbs work.
-   [ ] Code copy buttons work.
-   [ ] Bookmarks and recent topics persist locally.
-   [ ] Technical examples are accurate and clearly explained.
-   [ ] Destructive commands have warnings.
-   [ ] Cybersecurity content remains educational and defensive.
-   [ ] Layout is responsive and accessible.
-   [ ] The site can be deployed to static hosting.
