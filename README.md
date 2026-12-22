# MADD. AIM — Task Ledger

A multi-user to-do list web application styled with a **Tactile Paper & Ink** aesthetic and backed by **Supabase** for authentication and persistent storage.

## Features
- **Authentication:** Sign up, log in, log out, and persistent sessions via Supabase Auth.
- **Data Isolation:** Row-Level Security (RLS) ensures each user only accesses their own lists and tasks.
- **List Management:** Create lists, rename or delete lists via custom in-page modals, and track open item counts.
- **Task Management:** Add tasks, toggle completion with clear visual checkmarks, edit tasks inline (`Enter` to save, `Esc` to cancel), filter by **All / Open / Done**, and track list completion progress.
- **Responsive Design:** Adapts cleanly across desktop and mobile screens.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend & Auth:** Supabase (PostgreSQL + Auth + Row-Level Security)
- **Hosting:** Vercel

## Run Locally
1. Clone or download this repository.
2. Start a local static server in the project directory:
   ```bash
   python -m http.server 8000
   ```
   Or open `index.html` with the **Live Server** extension in VS Code.
3. Visit `http://localhost:8000` in your browser.

## Deploy to Vercel
```bash
vercel --prod
```
Or connect the repository in the Vercel dashboard with the root directory set to the project folder (no build command or output directory override needed for static files).
