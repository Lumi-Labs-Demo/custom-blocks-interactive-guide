# Custom UI build simulator

A custom page for Notion that lets a viewer experience building a custom UI: pick an idea, watch the prompt type itself, press send, and follow a simulated build until the finished page is ready to open.

The demo is scripted. It does not send a prompt, run a build, or read a database. Each idea ends by opening an existing page in the workspace.

- `src/index.ts` declares the custom block.
- `blocks/build-simulator/src/demos.ts` holds the ideas, prompts, destination pages, and build steps.
- `blocks/build-simulator/src/App.tsx` is the interface. `Wireframe.tsx` draws the previews.

See `AGENTS.md` for the requirements, test steps, and known limitations.
