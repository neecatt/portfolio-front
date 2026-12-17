# Agent instructions: portfolio-front

Personal portfolio site with a small admin panel for editing projects, experience and
the résumé. This is its own Git repo (`HorrorOTB/portfolio-front`). When it's checked out
inside `../portfolio`, the root AGENTS.md there explains the Docker stack and the API
contract.

## Stack

React 18, strict TypeScript, Vite 4, React Router 6, Chakra UI 2 (with Emotion),
Tailwind CSS 3 + Flowbite, Framer Motion, Three.js via React Three Fiber/Drei, Zustand,
axios. No linter and no test runner are set up.

## Paths

- `src/pages/`: route pages (Home, Projects, ProjectDetail, Experience, Admin, Error).
- `src/components/`: site components; `src/components/Admin/`: admin forms, lists and dialogs.
- `src/components/Routes.tsx`: every route. `/admin` is wrapped in `ProtectedRoute`.
- `src/services/api.service.ts`: the `apiService` axios client. Make all API calls through it.
- `src/services/aws.service.ts`: R2 uploads and downloads through backend presigned URLs.
- `src/api/`: older one-off axios helpers. Don't add new ones; use `apiService`.
- `src/types/`: hand-written copies of the backend shapes (`TProject`, `TJob`, `TProfile`).
- `src/context/`: `AuthContext` (admin login) and `ResumeContext`. `src/hooks/`: shared hooks.

## Commands

| Task         | Command                                                     |
| ------------ | ----------------------------------------------------------- |
| Install      | `npm install --legacy-peer-deps`                            |
| Dev server   | `npm run dev` (http://localhost:5173)                       |
| Type check   | `npx tsc --noEmit`                                          |
| Build        | `npm run build` (runs `tsc`, then `vite build`)             |
| Preview      | `npm run preview`                                           |

- `npm run build` is the main check, since there's no lint or tests. It must pass
  before you call a change done.
- If a dev server is already running, use it. Don't start another one on a different port.
- Use npm. `package-lock.json` is what Docker and Vercel install from; don't regenerate
  `bun.lockb`. Keep the `react-chrono` 2.4.2 pin and override: newer versions break
  with React 18.

## Environment

- `VITE_APP_API_URL`: API base URL, fixed at build time.
- `VITE_ADMIN_USERNAME` / `VITE_ADMIN_PASSWORD`: the admin login. Every `VITE_*` value
  is bundled into the public JavaScript, so these are visible to anyone.
- `src/.env.example` also lists `VITE_AWS_*` keys. Never fill them in or read them:
  an AWS secret in a `VITE_*` variable is public. Uploads must go through the
  backend's presigned URLs.
- Never commit, print, overwrite or delete `.env`.

## Known security gap

The admin login is client-side only: `AuthContext` compares the input with the bundled
`VITE_ADMIN_*` values and stores a fake token in `localStorage`. The backend checks
nothing. Don't copy this pattern into new features. Don't present it as real security.
Fix it only when asked; the fix needs real authentication on the backend.

## Code

- Strict TypeScript. In new or edited code: no `any`, no `@ts-nocheck`/`@ts-ignore`,
  and no non-null assertions used just to silence errors. About 25 files already break
  this rule; don't add more, and don't clean up unrelated files.
- Function components with typed props; hooks with complete dependency lists. Derive
  values during render instead of syncing them with an effect. Clean up listeners,
  timers, animation frames and Three.js resources in effect cleanups.
- Keep frontend types in step with the backend DTOs. When a field changes, update
  `src/types/`, `apiService`, and the admin form that edits it.
- Every API call handles its loading, empty and error states, and shows the user a
  readable message.
- Use React Router `Link`/`useNavigate` for internal pages; plain `<a>` for external
  links, `mailto:` links and file downloads.
- Match the surrounding file's style: 2-space indent, double quotes.

## Styling

- Chakra UI, Tailwind and Flowbite are all in use. Use whatever the surrounding
  component already uses; don't mix a second system into the same component.
- Reuse the existing colours (e.g. the `#64ffda` accent) and spacing. Write complete
  Tailwind class names, never built like `bg-${color}`.
- Build mobile first. Check phone (375 px), tablet (768 px) and laptop (1440 px), and
  avoid horizontal overflow.

## Accessibility

- Semantic elements and a logical heading order. Real buttons for actions, labelled
  form fields, and accessible names on icon-only buttons (social icons, close buttons).
- Keep keyboard access and visible focus. Chakra modals and dialogs already trap
  focus; don't break that.
- Meaningful images get descriptive alt text; decorative ones get `alt=""`. The
  background video is decorative and muted.
- Respect `prefers-reduced-motion` for Framer Motion, the typing and terminal effects,
  Lottie and the Three.js scenes.

## Performance

- The Three.js scenes, the background video and Lottie files are heavy. Lazy-load them,
  pause them when offscreen or in a hidden tab, and keep them out of the first load on
  pages that don't need them.
- Pages are lazy-loaded in `Routes.tsx`; keep new pages lazy too.
- Animate `transform` and `opacity`, not layout properties.
- Size images so they reserve their space, and lazy-load images below the fold.

## Validation

- Run `npm run build`. For UI changes, also open the page in the running app at the
  three widths above, try the changed interactions, and check the console for errors.
  If you can't check in a browser, say so.
- For admin changes, try create, edit and delete against the local API (Docker stack
  or the backend dev server).
- Report what you ran and what failed, and say which failures already existed.

## Git

- Branch from `dev-latest` with a name like `feat/kebab-name` or `fix/kebab-name`.
  `dev-latest` goes into `master` by pull request.
- Conventional Commits with a scope (`fix(ui): …`, `feat(admin): …`), grouped by
  feature. No AI attribution or `Co-Authored-By` trailers.
- Don't merge, push or deploy unless asked. `master` deploys to Vercel.
