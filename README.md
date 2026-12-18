# Multi-User To-Do List Web Application

A clean, responsive, multi-user to-do list web application that allows users to securely sign up, log in, manage multiple named task lists, and track open vs. completed items across devices.

## Features Built
- **User Authentication:** Sign up, log in, log out, session persistence across page refreshes, and clear validation/error messages.
- **Strict Data Isolation:** Powered by database Row-Level Security (RLS) so each user can only view, create, edit, or delete their own lists and tasks.
- **List Management:** Create named lists, rename existing lists, view live counts of open items per list, and delete lists with a confirmation prompt.
- **Task Management:** Add tasks, edit task text, mark tasks as done/open with distinct visual styling, and delete tasks.
- **Responsive Design:** Adapts cleanly across mobile phones and desktop screens.

## Tech Stack & Hosting
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend & Database:** Supabase (PostgreSQL Database + Supabase Auth + Row-Level Security)
- **Hosting:** Netlify

## How to Run Locally
1. Clone or download this repository.
2. Open the project folder in a code editor (such as VS Code).
3. Launch `index.html` using a local development server (e.g., the VS Code **Live Server** extension) or open `index.html` directly in a web browser.

## Known Issues & Limitations
- Uses standard browser `prompt()` and `confirm()` dialogs for renaming items and confirming list deletions rather than custom HTML modals.
- Requires an active internet connection to communicate with the Supabase backend.
