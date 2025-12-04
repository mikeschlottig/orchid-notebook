# Orchid Notebook

[![Deploy to Cloudflare]([![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mikeschlottig/orchid-notebook))](https://deploy.workers.cloudflare.com/?url=${repositoryUrl})

A polished, Obsidian-like markdown notebook with a left GitHub-style file tree and a right pop-out AI assistant cabinet. Orchid Notebook is a linkable, wiki-style markdown notebook designed for LLM enthusiasts. It provides a GitHub-file-tree-like left cabinet that houses Notes (markdown files), Favorite Links, a Prompt Library, Agents.md, and Claude-Skills views. The main canvas is a two-pane editor/viewer with live Markdown rendering, backlinks, and an inline graph hint. A configurable, context-aware AI assistant lives in a right-side popout cabinet (sheet) that can read the current note(s) context, answer questions, assist with refactors, generate prompts, and export configurations.

Core features include import/export (.md / .zip / JSON), auto-save, manual save, configurable export options (include linked notes, frontmatter, metadata), in-app search, lightweight local persistence (localStorage fallback), and a deterministic demo mode seeded with sample notes. The application is built on the Cloudflare Workers / Agents template; the assistant uses the existing /api/chat/:sessionId/* agent endpoints for AI interactions (streaming supported).

Default dark mode like Obsidian with a light/dark toggle. Geared for LLM enthusiasts with a 'Favorite Links' View, a 'Prompt-Library' View, an 'Agents.md', and a 'Claude-Skills' view; all views housed in the left side panel.

## Features

- **Notebook Canvas**: Main two-column editing workspace — left column is note list/file-tree; right column is editor and preview toggle. Supports live rendering, backlinks, tags, edit history, and auto-save.
- **Left Cabinet (File Tree)**: Persistent left side panel with GitHub-style file tree, Favorites, Prompt Library, Agents.md, and Claude-Skills tabs. Quick actions: new note, rename, delete, drag-reorder, import folder.
- **Right AI Cabinet**: Pop-out right sheet that holds the configurable context-aware assistant. Shows current context, tools, model selector, stream of AI answer, and export/config panels.
- **Settings & Export Modal**: Modal to configure export options (include backlinks, attachments, frontmatter) and theme, keyboard shortcuts, and storage export.
- **AI Integration**: Context-aware assistant using Cloudflare Agents for streaming responses, model selection, and tool usage (e.g., web search, weather).
- **Persistence**: Client-side localStorage with import/export support; optional server-side sync in future phases.
- **Responsive Design**: Mobile-first layout with collapsible panels and touch-friendly interactions.
- **Visual Excellence**: Modern UI with shadcn/ui components, Tailwind CSS, dark/light themes, smooth animations via Framer Motion.

## Technology Stack

- **Frontend**: React 18, Vite (build tool), TypeScript
- **Styling**: Tailwind CSS, shadcn/ui (Radix UI primitives), Framer Motion (animations)
- **State Management**: Zustand (local stores)
- **AI/Backend**: Cloudflare Workers, Agents SDK (Durable Objects), OpenAI SDK via Cloudflare AI Gateway
- **Markdown**: react-markdown with remark-gfm and rehype-highlight
- **Utilities**: Lucide React (icons), Sonner (toasts), React Hook Form, Zod (validation)
- **Other**: Hono (routing), Immer (immutable updates), UUID, Date-fns

## Installation

This project uses Bun as the package manager for faster performance. Ensure you have Bun installed (version 1.0+).

### Prerequisites

- Bun: Install from [bun.sh](https://bun.sh)
- Node.js: Not required, but Vite uses ES modules
- Cloudflare Account: For deployment and AI Gateway setup

### Setup Steps

1. **Clone the Repository**:
   ```
   git clone <repository-url>
   cd orchid-notebook
   ```

2. **Install Dependencies**:
   ```
   bun install
   ```

3. **Environment Configuration**:
   - Copy `.env.example` to `.env` (if present) or set variables directly in `wrangler.jsonc`.
   - Required for AI features:
     - `CF_AI_BASE_URL`: Your Cloudflare AI Gateway URL (e.g., `https://gateway.ai.cloudflare.com/v1/{account_id}/{gateway_id}/openai`)
     - `CF_AI_API_KEY`: Your Cloudflare API key
     - Optional: `SERPAPI_KEY` for web search tools
     - Optional: `OPENROUTER_API_KEY` for additional models

4. **Generate TypeScript Types** (for Workers):
   ```
   bun run cf-typegen
   ```

## Usage

### Local Development

1. **Start the Development Server**:
   ```
   bun run dev
   ```
   The app will be available at `http://localhost:3000` (or the port specified in `PORT` env var). Hot module replacement is enabled for fast iteration.

2. **Build for Production**:
   ```
   bun run build
   ```
   Outputs to `dist/` folder.

3. **Preview Production Build**:
   ```
   bun run preview
   ```

### Key User Flows

- **Creating a Note**: Use the left cabinet's "New Note" button to add a markdown file. Edit in the central pane with live preview toggle.
- **Linking Notes**: Type `[[Note Title]]` in markdown; the app auto-detects and suggests creation, building backlinks.
- **AI Assistant**: Open the right cabinet, configure context (current note + links), and query the assistant. Responses stream in real-time.
- **Import/Export**: Drag-drop .md or .zip files in the left cabinet for import. Use the export modal for configurable downloads (single .md, .zip with backlinks, JSON).
- **Views**: Switch between Notes, Favorite Links, Prompt Library, Agents.md, and Claude-Skills in the left panel.
- **Theme Toggle**: Use the sun/moon icon to switch between light/dark modes.

For demo mode, the app seeds sample notes on first load. All data persists in localStorage.

### AI Usage Notes

- The assistant integrates with Cloudflare Agents via `/api/chat/:sessionId/*` endpoints.
- Models: Gemini variants (default: gemini-2.5-flash). Switch in the right cabinet.
- Tools: Built-in web search, weather, and MCP servers for advanced queries.
- **Rate Limits**: AI requests are limited across all users/apps. Monitor usage to avoid throttling.

## Development

### Project Structure

- `src/`: React frontend (pages, components, hooks, lib)
  - `pages/`: Main views (e.g., HomePage.tsx – rewrite for custom logic)
  - `components/ui/`: shadcn/ui primitives
  - `lib/chat.ts`: Client-side API for AI interactions
- `worker/`: Cloudflare Workers backend
  - `agent.ts`: Core ChatAgent Durable Object
  - `userRoutes.ts`: Custom API routes (extend here)
  - Do **not** modify `index.ts` or core bindings.
- Config: Tailwind (`tailwind.config.js`), TypeScript (`tsconfig.*.json`), Vite (`vite.config.ts`)

### Adding Features

- **Frontend**: Use shadcn/ui for new components. Import from `@/components/ui/*`.
- **AI Extensions**: Extend `worker/userRoutes.ts` for new endpoints. Use existing ChatAgent for persistence.
- **MCP Tools**: Add servers in `worker/mcp-client.ts` for new integrations (e.g., D1, R2).
- **Zustand Stores**: Create modular stores for state (e.g., notebook data in localStorage).
- **Linting**: Run `bun run lint` to check code quality.
- **Testing**: Add unit tests with Vitest (not included; extend as needed).

### Common Commands

- Type Check: `bun tsc --noEmit`
- Lint Fix: `bun run lint --fix`
- Clean: `rm -rf node_modules/.vite dist`

## Deployment

Deploy to Cloudflare Workers for global edge runtime with Durable Objects for state.

### Steps

1. **Install Wrangler CLI** (if not installed):
   ```
   bun add -g wrangler
   ```

2. **Login to Cloudflare**:
   ```
   wrangler login
   ```

3. **Configure Secrets**:
   - Set environment variables:
     ```
     wrangler secret put CF_AI_API_KEY
     wrangler secret put SERPAPI_KEY  # Optional
     ```
   - Update `wrangler.jsonc` with your account/gateway IDs.

4. **Deploy**:
   ```
   bun run deploy
   ```
   Or use the button below for one-click deployment.

[![Deploy to Cloudflare]([![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mikeschlottig/orchid-notebook))](https://deploy.workers.cloudflare.com/?url=${repositoryUrl})

### Post-Deployment

- Access at `<your-worker>.<your-subdomain>.workers.dev`.
- Monitor logs: `wrangler tail`.
- AI Gateway: Ensure bindings in dashboard for AI models.
- Custom Domain: Add via Wrangler or dashboard.

For production, set `NODE_ENV=production` and configure CORS/security headers if needed.

## Contributing

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit changes (`git commit -m 'Add amazing feature'`).
4. Push to branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request.

Follow the code style (ESLint + Prettier) and add tests for new features.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Support

- Issues: Open a GitHub issue for bugs/features.
- Discussions: Use GitHub Discussions for questions.
- Note: AI features depend on Cloudflare quotas; contact support for enterprise limits.

Built with ❤️ using Cloudflare Workers and Agents.