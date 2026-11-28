# Contributing to Lifeline Hybrid

Thank you for your interest in contributing to Lifeline Hybrid! This project is an offline-first EMS tactical field triage PWA built for #BuildHybridAI 2026.

## Table of Contents
- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Project Structure](#project-structure)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)
- [Deployment](#deployment)

## Code of Conduct
This project and everyone participating in it is governed by our Code of Conduct. By participating, you are expected to uphold this code. Please report unacceptable behavior to the maintainers.

## Getting Started

### Prerequisites
- Node.js 22.x or higher
- npm 10.x or higher
- Git

### Local Development Setup

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/misterA-2406/LifeLine.git
   cd LifeLine
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`

## Development Workflow

### Branch Naming Convention
- `feature/<short-description>` - New features
- `fix/<short-description>` - Bug fixes
- `docs/<short-description>` - Documentation updates
- `refactor/<short-description>` - Code refactoring
- `test/<short-description>` - Test additions/improvements

### Commit Message Convention
We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation only
- `style:` - Formatting, missing semicolons, etc.
- `refactor:` - Code change that neither fixes a bug nor adds a feature
- `perf:` - Performance improvement
- `test:` - Adding missing tests
- `chore:` - Maintenance tasks

### Before Committing
Run these checks locally:
```bash
npm run lint      # TypeScript type check
npm test          # Unit tests
npm run build     # Production build
```

## Project Structure

```
├── api/                    # Vercel serverless functions entry
├── public/                 # Static assets
├── src/
│   ├── components/         # React components
│   │   ├── ops/           # Operational components
│   │   ├── queue/         # Triage queue components
│   │   ├── shell/         # App shell components
│   │   └── triage/        # Triage-specific components
│   ├── contracts/         # TypeScript interfaces & types
│   ├── hooks/             # Custom React hooks
│   ├── lib/
│   │   ├── ai/            # AI inference logic
│   │   ├── firebase/      # Firebase client & utilities
│   │   ├── storage/       # IndexedDB storage & sync
│   │   └── triage/        # Triage protocol implementations
│   ├── App.tsx            # Root component
│   ├── main.tsx           # Entry point
│   └── index.css          # Global styles
├── .github/               # GitHub Actions, templates
├── firestore.rules        # Firestore security rules
├── server.ts              # Express development server
├── vercel.json            # Vercel configuration
├── vite.config.ts         # Vite configuration
└── tsconfig.json          # TypeScript configuration
```

## Coding Standards

### TypeScript
- Use strict TypeScript (already configured in `tsconfig.json`)
- Prefer `interface` over `type` for object shapes
- Use meaningful type names
- Avoid `any` - use `unknown` when type is uncertain
- Use Zod schemas for runtime validation

### React
- Use functional components with hooks
- Prefer composition over inheritance
- Keep components small and focused
- Use proper TypeScript props interfaces

### CSS/Tailwind
- Use Tailwind CSS utility classes
- Follow mobile-first responsive design
- Use CSS variables for theming (defined in `index.css`)

### Firebase/Firestore
- All Firestore writes must pass security rules validation
- Use the validated payload builders in `lib/firebase/firestore-payload.ts`
- Never bypass security rules

### AI/Hybrid Inference
- Cloud AI calls must go through the server endpoint (`/api/ai/triage`)
- On-device inference uses Chrome's Gemini Nano via Firebase AI Logic
- Deterministic START protocol runs locally only
- All AI outputs are sanitized before use

## Testing

### Running Tests
```bash
# All tests
npm test

# Specific test file
npx tsx --test src/lib/triage/start-protocol.test.ts
```

### Test Coverage Areas
- **Triage Protocol**: START adult protocol logic (`start-protocol.test.ts`)
- **Parser**: Deterministic clinical parser (`deterministic-parser.test.ts`)
- **Sanitizer**: Input sanitization (`sanitizer.test.ts`)
- **Adversarial Safety**: Safety testing (`adversarial-safety.test.ts`)
- **Hybrid Inference**: AI routing logic (`hybrid-inference.test.ts`)
- **Sync Engine**: IndexedDB/Firestore sync (`sync-engine.test.ts`)
- **Firestore Payload**: Payload validation (`firestore-payload.test.ts`)

### Writing Tests
- Place test files next to source files with `.test.ts` suffix
- Use descriptive test names: `should return IMMEDIATE when patient is not breathing`
- Test edge cases and error conditions
- Keep tests independent and deterministic

## Pull Request Process

1. **Create a feature branch** from `main`
2. **Make your changes** following the coding standards
3. **Run all checks locally** (`npm run lint`, `npm test`, `npm run build`)
4. **Push your branch** and open a Pull Request
5. **Fill out the PR template** completely
6. **Wait for CI checks** to pass
7. **Address review comments** if any
8. **Merge** after approval (squash and merge preferred)

### PR Requirements
- [ ] All CI checks pass
- [ ] TypeScript type check passes
- [ ] Unit tests pass
- [ ] Build succeeds
- [ ] No new ESLint warnings
- [ ] Documentation updated if needed
- [ ] Tests added for new functionality

## Deployment

### Vercel (Automatic)
- **Preview deployments**: Automatic on every PR
- **Production deployment**: Automatic on merge to `main`
- Configure environment variables in Vercel dashboard:
  - `GEMINI_API_KEY` - Required for cloud AI inference
  - `APP_URL` - Production URL
  - `VITE_FIREBASE_APPCHECK_*` - Firebase App Check (optional)

### Environment Variables
| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | Yes | Google Gemini API key for cloud inference |
| `APP_URL` | Yes | Production app URL |
| `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` | No | Firebase App Check debug token |
| `VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY` | No | Firebase App Check reCAPTCHA site key |

### Manual Deployment
```bash
# Build for production
npm run build

# Deploy to Vercel (requires Vercel CLI)
vercel --prod
```

## License
By contributing, you agree that your contributions will be licensed under the [Apache License 2.0](LICENSE).

## Questions?
Open an issue or reach out to the maintainers.