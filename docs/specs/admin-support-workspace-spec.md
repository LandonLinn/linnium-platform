# Support Workspace

A Support workspace inside admin.linnium.com, following the same workspace pattern as Sales/Marketing/HR (see admin-nav-spec.md): entering it sets the header to "Support Workspace" and populates the secondary nav with Support-specific items. It handles two distinct ticket types, internal (staff reporting problems with internal systems) and external (clients reporting problems with a Linnium product), in one unified queue.

## Secondary nav

Overview, Tickets, Clients, Knowledge Base, Escalations, Reports.

## Ticket data model

Every ticket has a Type: Internal or External. The two branches carry different linked context.

- **External:** linked organization (the same Client record used everywhere else in Admin), linked product (Flexient today, Pulse/Combine/Edge later), requester (a contact at that org), category (billing, technical, account access, cancellation/dispute), channel (email, in-app, phone).
- **Internal:** linked internal system (Admin, Client VPN, Blog CMS, Analytics, Social Scheduling, Auth, Infra), requester (a staff member), category, channel.

Both share: priority, status (open, pending, waiting on requester, resolved, closed), assigned agent, SLA timer, created/updated timestamps, tags.

## Reuse the Client View, do not rebuild it

An external ticket's header shows a linked-client chip with the org name. Clicking it opens the same Client View component already built (see admin-client-view-spec.md): the drawer for a quick check, the full-screen modal with its left-rail tabs for anything deeper, pulling up Overview, Billing & Invoices, Subscription History, and so on. An agent working a billing dispute should never need to leave the ticket to see whether an invoice actually failed or a card just expired. This is the same drawer/modal, not a second lookup built for Support.

The Clients tab in Support's own secondary nav is a support-scoped client search, so an agent can pull up the same Client View starting from a phone call or an inbound question, without a ticket already existing.

## Ticket detail page sections

- Context header: for external, the client org and product; for internal, the staff member and system
- Conversation thread with the requester
- Internal notes, private to staff, never shown to the requester
- Status, priority, assignee, and SLA countdown, editable inline
- Attachments and tags/category
- Related or linked tickets
- For external tickets, a shortcut straight into the linked client's Billing & Invoices tab, since disputed or failed charges are the most common reason a gym contacts support
- Resolution notes captured on close

## Streamlining features

- Macros/canned responses for repetitive replies
- Saved views: "My open tickets," "Breached SLA," "Unassigned external tickets," filterable by product or internal system
- Bulk actions on the ticket table: assign, tag, close
- Escalations section: tickets nearing or past SLA breach, sorted by urgency, since letting a client-facing ticket quietly age out cuts against Flexient's "no black box" positioning

## Overview (workspace default landing)

Built from the same widget library as the other workspaces: stat tiles for open tickets, SLA breaches, average first response time, and tickets resolved today; a chart widget for ticket volume trend; a list widget for tickets assigned to me or needing attention; an activity feed; quick actions for new ticket and client search.

## Reports

Ticket volume over time, resolution time, breakdown by product and by internal system, agent workload, CSAT if tracked.
