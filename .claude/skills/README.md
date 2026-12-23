# Claude Code skills

Third-party skills this project uses for design work, vendored so every Claude Code session on the repo has them. Each folder is an unmodified copy of its upstream source at the commit listed. Update a skill by replacing its folder with a newer upstream copy and updating the table.

| Skill | Use it for | Source | Version | License |
|---|---|---|---|---|
| [`impeccable`](impeccable/SKILL.md) | Design critique, audits, polish and refinements (`/impeccable critique`, `/impeccable polish`, …) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `.claude/skills/impeccable` | 4.13.20 · [`3c761b6`](https://github.com/pbakaus/impeccable/tree/3c761b60f7ef4c27c8254692b7138b63ff9a90df) | Apache-2.0 ([LICENSE](impeccable/LICENSE)) |
| [`frontend-design`](frontend-design/SKILL.md) | Aesthetic direction for new UI | [anthropics/skills](https://github.com/anthropics/skills) `skills/frontend-design` | [`719bc4d`](https://github.com/anthropics/skills/tree/719bc4d770751e89b8937629f83a2f87bcdef070) | Apache-2.0 ([LICENSE.txt](frontend-design/LICENSE.txt)) |
| [`21st`](21st/SKILL.md) | Finding reference UI components on 21st.dev | [21st-dev/skill](https://github.com/21st-dev/skill) `skills/21st` | [`3efd6cd`](https://github.com/21st-dev/skill/tree/3efd6cdaafebe328814eea1ac5f1f9d5036339b1) | Apache-2.0 ([LICENSE](21st/LICENSE)) |
| [`animate`](animate/SKILL.md) | Animation best practices (CSS and Motion) | [motiondivision/ai-kit](https://github.com/motiondivision/ai-kit) `skills/animate` | [`293de53`](https://github.com/motiondivision/ai-kit/tree/293de53a125d2f1626a5a315fe33d99b0b5349a6) | MIT, as stated by [Motion](https://motion.dev/docs/ai-kit-install) |
| [`css-spring`](css-spring/SKILL.md) | Spring and bounce easings as CSS `linear()` | [motiondivision/ai-kit](https://github.com/motiondivision/ai-kit) `skills/css-spring` | [`293de53`](https://github.com/motiondivision/ai-kit/tree/293de53a125d2f1626a5a315fe33d99b0b5349a6) | MIT, as stated by [Motion](https://motion.dev/docs/ai-kit-install) |

## Notes

- **Impeccable** downloads its engine binary from the project's [GitHub releases](https://github.com/pbakaus/impeccable/releases) on first use and verifies it against `impeccable/scripts/engine-checksums.txt`. It checks for updates daily (`IMPECCABLE_NO_UPDATE_CHECK=1` turns that off) and asks before sending any telemetry. Its automatic design hook is not installed; run `npx impeccable install` to add it.
- **21st** needs a 21st.dev account (`npx @21st-dev/cli login`) and network access to 21st.dev.
- **Motion**'s other AI Kit skills (`docs`, `add-component`, `performance-audit`, `transition-preview`, `upgrade`) rely on Motion's MCP server or Motion+, so they are not included.
- Impeccable writes working files to `.impeccable/`; the ephemeral ones are ignored in the root `.gitignore`.
