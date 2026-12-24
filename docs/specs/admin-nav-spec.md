# Admin Nav: two-tier workspace navigation

Navigation shell for admin.linnium.com. Three parts: a persistent main nav, a contextual secondary nav, and a header strip showing current location.

## Layout

- **Main nav.** A persistent vertical rail, always visible, same items no matter where you are in the app. Top-level sections so far: Dashboard, Workspaces, AI Center (placeholder for agents and chats). Room to grow into a full site map as more sections get built (Clients, Leads/CRM, Content, Settings/Team are likely candidates, not yet locked).
- **Secondary nav.** A second vertical bar directly to the right of the main nav. Empty or hidden for most main nav sections. Only populates once the user is inside a specific workspace, and its contents are entirely different per workspace. This is the "role specific" nav.
- **Header strip.** Sits above the content area, shows current location. Outside a workspace it shows the section name (Dashboard, AI Center). Inside a workspace it always reads "[Name] Workspace" (e.g. "Sales Workspace"), so there is never ambiguity about which space is active.

## Flow

1. Clicking Workspaces in the main nav does not open a secondary nav. It loads a Workspace Gallery in the content area: a grid of cards, one per workspace (Sales, Marketing, HR, plus an Add Workspace card).
2. Clicking a workspace card navigates into that workspace, e.g. `/workspaces/sales`. On entry: the header updates to "Sales Workspace," the secondary nav populates with that workspace's own nav items, and the content area defaults to that workspace's Overview (the widget-based dashboard already designed: stat tiles, lists, charts, activity feed, quick actions).
3. Leaving the workspace (a different main nav item, or Workspaces again to return to the gallery) clears the secondary nav and resets the header.

## Config, not hardcoded layout

Each workspace's secondary nav should come from a config object keyed by workspace, not a hardcoded component per team, so adding a workspace or changing its nav items never touches the shell's layout code. Seed data:

- **Sales:** Overview, Pipeline, Leads, Forecast, Reports
- **Marketing:** Overview, Content Calendar, Campaigns, Audience, Analytics
- **HR:** Overview, Roster, Openings, Onboarding, Reviews

Each workspace's Overview item is the widget-dashboard from the Workspaces Dashboard design (see the widget library artboard prompt), assembled from the same widget types (stat tile, chart, list, table, activity feed, quick actions), populated with that workspace's own data.

## Routing

Route the active workspace and its active secondary nav item into the URL (`/workspaces/:workspaceSlug/:section`) so a teammate can be sent a direct link into a specific view, the same pattern used for the Client View's shareable URL.

## Open

- Full list of main nav sections beyond Dashboard, Workspaces, and AI Center is not locked. Candidates: Clients (the Client View spec), Leads/CRM, Content (blog CMS + social scheduling), Settings/Team.
- Whether Dashboard and AI Center ever get their own secondary nav, or stay flat, is undecided.
