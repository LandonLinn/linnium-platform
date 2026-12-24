# AI Center

Internal, secure AI hub inside admin.linnium.com, for every employee, not just one team. Multi-model chat, prebuilt and buildable agents, and team-specific agent spaces (RevOps/Sales enablement building agents for the Sales team is the first concrete case).

Distinct from Flexient's own AI decisions (Flexient was previously called Momentum): FLE-07 in the ADR covers AI features in Flexient, the customer-facing product. The AI Center is internal tooling for Linnium's own team, so it does not conflict with FLE-07, it just runs on a separate timeline.

## Secondary nav

Chat, Agents, Build, Team Spaces, Knowledge, Usage & Budget.

## Chat

Default landing. Model selector front and center: Claude, ChatGPT, Gemini, switchable per conversation. Switching mid-thread replays prior messages to the new model rather than silently carrying "memory" over, and the UI should make that clear. Text input by default, a mic button for voice input, and a toggle to read responses back out loud. File attachments. Pin or save a thread. Share a thread with a teammate or into a team space instead of it living only in one person's history.

## Agents

A gallery of prebuilt, ready-to-use agents organized by department (an email follow-up agent, a call-summary agent, an "Ask Linnium" agent grounded in the company's own docs). Each agent card shows what it does, which model backs it, who maintains it, and usage, so the library stays trustworthy instead of collecting abandoned experiments.

## Build

The agent builder: name, description, base model, instructions, connected knowledge sources and tools, a test sandbox before publishing, version history, and a visibility setting (private, team space, or company-wide). Anything published company-wide, especially anything touching client data, goes through a lightweight review before it's live, matching the "no black box" ethos the company already sells externally.

## Team Spaces

Same gallery pattern as the Workspaces feature: a card per team space (Sales Enablement, Marketing, Support, HR), each a home base where that team builds and organizes its own agents. Cross-links with Workspaces: an agent RevOps builds in the Sales Enablement space can also surface as a quick action inside the actual Sales Workspace, so the tool lives where the work happens instead of being a separate destination.

## Knowledge

Connected sources that ground agents and the Ask Linnium experience: internal docs, the ADR, product roadmaps. Its own section because answer trust depends entirely on what's feeding it.

## Usage & Budget

A personal token meter, used against allotted this cycle, visible to the employee. An alert before someone runs dry instead of a silent cutoff mid-task. Admin rollups by team, agent, and model, so cost is as visible internally as billing is promised to be for gym clients externally.

## Security and governance

Role-based access to agents and model providers, reusing the Owner/Marketing/Developer/Support role system already planned for Admin. An audit log of agent runs and chat sessions. A clear, visible statement of what each provider does or doesn't do with data sent to it, since choosing Claude vs. ChatGPT vs. Gemini is a different data handling agreement each time, not just a preference toggle.

## What makes it stand out

Every response in Chat and every agent run shows its work: which model answered, what knowledge it drew from, and roughly what it cost, visible in the moment rather than buried in a settings page. Same transparency instinct as the rest of the product, pointed inward.
