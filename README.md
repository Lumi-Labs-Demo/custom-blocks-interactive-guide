## Build Custom Blocks Interactive Guide in Notion

Copy this prompt into your coding agent. Fill in **Context** or let the agent ask for the missing details. [View the source repository](https://github.com/Lumi-Labs-Demo/custom-blocks-interactive-guide).

```text
Build and deploy a custom block in Notion. If I haven’t described what to build, ask first.

Context
- Block: Custom Blocks Interactive Guide
- Workspace ID: <your Notion workspace ID>
- Target: <existing custom block or custom page URL>
- Parent for any new databases: <Notion page URL, if needed>

Read all seven steps before starting. Use the repository in Step 7 as the source of truth, not the starter UI. Ask for missing context before making changes.

1. Set up
   Read https://developers.notion.com/custom-blocks/quickstart.
   Install the Notion CLI (ntn) if missing. Otherwise run `ntn update`.

2. Log in to the workspace
   Use `ntn login` with the workspace ID in Context. Confirm the active workspace and use it for every CLI command.

3. Build
   Create a new Worker from the custom template in a fresh directory:
   ntn workers new custom-blocks-interactive-guide --template custom
   cd custom-blocks-interactive-guide
   Read AGENTS.md in both projects. Bring over the repository’s Worker declaration, frontend, assets and required dependencies. Keep the new Worker identity. Never reuse another workspace’s workers.json, IDs, credentials or private data.
   Inspect src/index.ts and the UI for the schema and permissions. Reuse compatible databases I identify. Connect any declared page bindings. Do not add unrelated data sources. Do not overwrite existing data.

4. Verify locally
   Run the project checks and `ntn workers customblocks dev`. Test the main workflow, empty states and applicable data interactions in the dev shell using local test data.

5. Deploy
   Run `ntn workers deploy` from the new project. Connect the deployed definition to the existing target in Context and attach all required bindings. Preserve unrelated bindings and permissions.

6. Verify deploy
   Read back the deployed definition and instance bindings. Test the main workflow in Notion with the actual data sources. Use disposable records for authorized write tests and remove them afterward. Report the Notion URL, verified behavior and any remaining setup.

7. Build from this repository and verify completeness
   https://github.com/Lumi-Labs-Demo/custom-blocks-interactive-guide
   Confirm the deployed Custom Blocks Interactive Guide matches this repository’s implementation, not the template. Check that all necessary databases and pages are connected. Fix any gaps and repeat verification after changes.
   This Worker declares no database bindings. Do not create an unnecessary database.
   Bind the seven example pages in src/index.ts: Sales CRM, AI KPIs Dashboard, Product Roadmap Dashboard, Social Calendar, Org Chart, Whiteboard and Habit Tracker. Ask for missing page targets. Three embedded snapshots are empty placeholders.

Guides
SDK: https://developers.notion.com/custom-blocks/overview
Dev shell: https://developers.notion.com/custom-blocks/guides/preview
```

---

# Custom UI build simulator

A custom page for Notion that lets a viewer experience building a custom UI: pick an idea, watch the prompt type itself, press send, and follow a simulated build until the finished page is ready to open.

The demo is scripted. It does not send a prompt, run a build, or read a database. Each idea ends by opening an existing page in the workspace.

- `src/index.ts` declares the custom block.
- `blocks/build-simulator/src/demos.ts` holds the ideas, prompts, destination pages, and build steps.
- `blocks/build-simulator/src/App.tsx` is the interface. `Wireframe.tsx` draws the previews.

See `AGENTS.md` for the requirements, test steps, and known limitations.
