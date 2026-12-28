# Claude Code Context for OmniAds

**IMPORTANT: Read these files FIRST before any development work:**

## 🚨 MANDATORY Reading (Start Here)

1. **`.specify/memory/constitution.md`** - THE SOURCE OF TRUTH
   - All development rules and principles
   - Tech stack requirements
   - Quality gates and testing requirements
   - Non-negotiable practices

2. **`.specify/AI_AGENT_INSTRUCTIONS.md`** - Your workflow guide
   - Step-by-step instructions for feature implementation
   - Validation checklists
   - Forbidden practices
   - Quick reference for common scenarios

3. **`README.md`** - Project overview
   - Architecture
   - Features implemented
   - Tech stack details
   - Getting started guide

## 🔒 Global Workflow Rules (Speckit-First)

**CRITICAL: These rules apply to EVERY coding or refactoring task. NO EXCEPTIONS.**

### Before ANY Code Changes:

1. **Always read these files first:**
   - `.specify/memory/constitution.md` - The source of truth
   - `.specify/AI_AGENT_INSTRUCTIONS.md` - Your workflow guide
   - `README.md` - Project overview

2. **Detect the current git branch name:**
   ```bash
   git branch --show-current
   ```

3. **If the branch name starts with a numeric feature ID (e.g., `001-feature-name`, `042-analytics`):**

   a. **Extract the feature number** (e.g., `001`, `042`)

   b. **Locate the matching folder** under `specs/NNN-*/`

   c. **Read ALL of these files:**
      - `specs/NNN-*/spec.md` - Feature specification
      - `specs/NNN-*/plan.md` - Implementation plan
      - `specs/NNN-*/tasks.md` - Task breakdown

   d. **If the spec folder OR any of these files do NOT exist:**
      - ❌ **DO NOT write or modify ANY code**
      - ✅ **STOP and propose creating the missing Speckit artifacts**
      - ✅ Use templates from `.specify/templates/`
      - ✅ Create the complete spec/plan/tasks structure
      - ✅ **ONLY THEN** proceed with code changes

4. **Never modify `backend/src/` or `frontend/src/` in ways that are not explicitly covered by the current spec/plan/tasks.**
   - If the user requests something outside the spec, first update the spec/plan/tasks
   - Then implement the changes

5. **Respect the Husky pre-commit checks:**
   - The `.husky/pre-commit` hook enforces Speckit compliance and test quality
   - ❌ **NEVER suggest using `git commit --no-verify`** to bypass checks
   - ✅ If the hook fails, fix the issues it identifies
   - ✅ The hook is there to protect code quality and workflow compliance

### Non-Compliant Branch Names:

If the branch name does NOT follow the `NNN-feature-name` pattern:
- The Speckit validation will be skipped (informational message will be shown)
- However, tests and build checks will still run
- Consider creating a proper feature branch with Speckit documentation for non-trivial changes

## 📋 Workflow Summary

### For ANY Feature Implementation:

```
1. Check: Does specs/XXX-feature/spec.md exist? → If NO, create it
2. Check: Does specs/XXX-feature/plan.md exist? → If NO, create it
3. Check: Does specs/XXX-feature/tasks.md exist? → If NO, create it
4. Implement: Follow tasks.md step-by-step
5. Test: Write unit tests (80%+ coverage MANDATORY)
6. Quality Gates: Run build + tests + docker validation
7. Document: Update README.md
8. Commit: With descriptive message
```

**NO EXCEPTIONS. NO SHORTCUTS.**

## ⚠️ Before Every Commit

The pre-commit hook (`.husky/pre-commit`) automatically validates:
- ✅ Speckit compliance (spec.md, plan.md, tasks.md exist)
- ✅ All backend tests pass
- ✅ Test coverage meets 80%+ threshold
- ✅ No forbidden practices

**You CANNOT commit if these checks fail.**

## 🎯 Tech Stack (DO NOT DEVIATE)

**Backend:** Python 3.11+ + FastAPI + PostgreSQL + SQLAlchemy + pytest
**Frontend:** React + TypeScript + Vite + Tailwind + Vitest
**Infrastructure:** Docker + Docker Compose

See `.specify/memory/constitution.md` for complete list.

## 📚 Reference Example

**Best example to follow:** `specs/006-unmock-ai-integration/`
- Complete spec.md with user stories
- Detailed plan.md with architecture
- Comprehensive tasks.md with 58 tasks

## 🚫 NEVER Do These

- ❌ Implement without spec.md, plan.md, tasks.md
- ❌ Use `any` type in TypeScript
- ❌ Skip tests or use `git commit --no-verify`
- ❌ Use tech stack not approved in constitution
- ❌ Skip updating README.md
- ❌ Hardcode secrets or API keys
- ❌ Use console.log in production code

## 🤖 AI-Specific Instructions

### When User Says:
- **"Implement feature X"** → Check for spec/plan/tasks first, create if missing
- **"Is this done?"** → Run validation checklist from AI_AGENT_INSTRUCTIONS.md
- **"What's next?"** → Check tasks.md or next feature in priority order
- **"Fix tests"** → Fix tests, NEVER suggest --no-verify
- **"Deploy"** → Verify Docker Compose works first

### Always:
- Read constitution.md at session start
- Create spec/plan/tasks before coding
- Write tests alongside implementation
- Run quality gates before saying "done"
- Update documentation

### Never:
- Skip reading constitution.md
- Implement without documentation
- Suggest bypassing hooks or tests
- Use unapproved tech stack
- Commit without quality gates passing

## 📊 Quality Standards

**Test Coverage (Enforced):**
- Statements: 80%+
- Branches: 75%+
- Functions: 80%+
- Lines: 80%+

**Build Success:** Backend + Frontend builds must succeed with no errors

**Docker:** `docker compose up` must succeed with all services healthy

## 🔄 Sequential Development

Features must be implemented **one at a time** in priority order:

1. Feature 001 → complete → quality gates → commit
2. Feature 002 → complete → quality gates → commit
3. Feature 003 → ...

**Auto-continue:** If user requests "implement all features", automatically proceed to next after completing current one.

## 📁 File Structure Reference

```
omniads/
├── .specify/
│   ├── memory/
│   │   └── constitution.md         ← Read this FIRST
│   ├── AI_AGENT_INSTRUCTIONS.md    ← Your workflow guide
│   ├── scripts/
│   │   └── bash/
│   │       └── generate-spec-docs.sh
│   └── templates/
│       ├── spec-template.md
│       ├── plan-template.md
│       └── tasks-template.md
├── specs/
│   ├── 001-feature/
│   │   ├── spec.md    ← REQUIRED
│   │   ├── plan.md    ← REQUIRED
│   │   └── tasks.md   ← REQUIRED
│   └── 006-unmock-ai-integration/  ← REFERENCE EXAMPLE
├── backend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

## 💡 Pro Tips

1. **Use TodoWrite tool** to track progress through tasks.md
2. **Reference feature 006** when unsure about structure
3. **Run quality gates frequently** during development
4. **Commit small, logical chunks** rather than big bang commits
5. **Ask user** if something is unclear, but constitution takes precedence

## 🚀 Getting Started (New Session)

```bash
# 1. Read these files in order:
cat .specify/memory/constitution.md
cat .specify/AI_AGENT_INSTRUCTIONS.md
cat README.md

# 2. Check current branch and feature
git branch --show-current

# 3. Check if feature has documentation
ls specs/XXX-feature-name/

# 4. If missing, create from templates
cp .specify/templates/spec-template.md specs/XXX-feature-name/spec.md
cp .specify/templates/plan-template.md specs/XXX-feature-name/plan.md
cp .specify/templates/tasks-template.md specs/XXX-feature-name/tasks.md

# 5. Start implementation following tasks.md
```

## ⚡ Quick Commands

```bash
# Generate spec docs for a feature
./.specify/scripts/bash/generate-spec-docs.sh 001

# Run backend tests
cd backend && npm test

# Run frontend tests
cd frontend && npm run test:run

# Build everything
cd backend && npm run build && cd ../frontend && npm run build

# Start with Docker
docker compose up --build -d
docker compose ps  # Check health
```

## 📞 Help & Support

- **Workflow questions?** → See `.specify/AI_AGENT_INSTRUCTIONS.md`
- **Tech stack questions?** → See `.specify/memory/constitution.md`
- **Example needed?** → See `specs/006-unmock-ai-integration/`
- **Docker help?** → See `DOCKER.md`

---

**Last Updated:** 2025-11-06
**Enforcement:** Mandatory via pre-commit hooks
**Non-Compliance:** Commit will be blocked

## UI conventions
The design system is `.tastemaker/style-lock.md`. Never print stored values raw: format them with the helpers in `src/lib/utils.ts`.

## Agency data
- Money columns are `numeric`; do invoice maths only through `src/lib/invoice-math.ts` (integer cents). Show client money with `formatMoney(amount, currency)`.
- Sent invoices are immutable and invoices are never deleted.
- Only `ADMIN_EMAILS` can register. Tests create non-admins with `signUp(email)`, which inserts directly.
- `drizzle/meta` has no snapshot for 0006; if `pnpm db:generate` repeats its `budget_*` statements, delete them from the new SQL.
