---
name: ai-chat-ui
description: Use this skill whenever building an AI chatbot, ChatGPT clone, Claude clone, Perplexity clone, AI assistant, messaging interface, chat history, prompts, or conversational UI.
---

# AI Chat UI Skill

## Mission

Build AI chat interfaces that feel premium, fast, and effortless.

The goal is not to make a beautiful website.

The goal is to make conversations disappear into the interface.

Every design decision should reduce friction between the user and the AI.

---

# Core Principles

## Minimal First

The interface should disappear.

Avoid unnecessary colors.

Avoid unnecessary decorations.

Avoid unnecessary animations.

Every element must have a purpose.

---

## Fast

Everything should feel instant.

Loading states should be smooth.

Streaming should never jump.

Auto-scroll should be intelligent.

Typing should never lag.

---

## Readability > Beauty

Prioritize reading.

Maximum content width.

Comfortable line height.

Large readable fonts.

Good paragraph spacing.

Proper markdown rendering.

Code should never overflow.

---

# Layout

Preferred layout

```
-------------------------------------
Sidebar

-------------------------------------
Chat Header

Conversation

Conversation

Conversation

Prompt Box
-------------------------------------
```

Desktop

- Fixed sidebar
- Scrollable conversation
- Sticky composer

Mobile

- Collapsible sidebar
- Full-screen conversation
- Bottom composer
- Large touch targets

---

# Sidebar

Contains

- New Chat
- Conversation History
- Search
- Settings
- User Profile

Conversation titles should truncate.

Show active conversation.

Hover actions

- Rename
- Delete
- Pin

---

# Header

Minimal.

Contains only

- Model selector
- Chat title
- Share
- Settings

Avoid large headers.

---

# Composer

This is the most important component.

Requirements

Large textarea

Auto grow

Keyboard shortcuts

Enter → Send

Shift + Enter → New line

Paste images

Paste files

Drag and drop support

Stop generating button

Regenerate button

Voice button (optional)

Attach button

Placeholder examples

"Ask anything..."

---

# Messages

User

Right aligned or clearly separated.

Assistant

Markdown rendered.

Support

- headings
- tables
- code
- lists
- quotes
- math
- links

Spacing should feel relaxed.

Never cram messages together.

---

# Markdown

Always render using a proper markdown parser.

Support

- GitHub flavored markdown
- Syntax highlighting
- Tables
- Task lists
- Mermaid (optional)
- LaTeX (optional)

---

# Code Blocks

Critical.

Each code block should have

Language label

Copy button

Download button

Collapse long code

Horizontal scrolling

Proper syntax highlighting

Never wrap code automatically.

---

# Streaming

Tokens should stream naturally.

Cursor indicator while streaming.

Never replace the whole message repeatedly.

Append tokens incrementally.

Avoid layout shifts.

---

# Thinking

Support optional reasoning mode.

Thinking block should

Be collapsible.

Hide by default if configured.

Never mix reasoning with final answer.

---

# Loading

Never use spinners.

Prefer

Skeletons

Typing indicator

Streaming placeholder

Animated cursor

---

# Empty State

Should explain what users can do.

Show example prompts.

Examples

- Explain this code
- Debug my project
- Summarize a PDF
- Build a landing page

---

# File Upload

Support

Images

PDF

Text

Markdown

CSV

ZIP

Display upload cards.

Show upload progress.

Allow removal before sending.

---

# Search

Conversation search.

Highlight matches.

Keyboard shortcut

Ctrl + K

---

# Keyboard Shortcuts

Ctrl + K

Search

Ctrl + Shift + O

New Chat

Esc

Close dialogs

Arrow Up

Edit last prompt

---

# Accessibility

Everything must be keyboard accessible.

Proper focus states.

ARIA labels.

High contrast.

Readable fonts.

---

# Animations

Minimal.

Use animations only for

Sidebar

Messages

Dialogs

Dropdowns

Streaming cursor

Avoid excessive motion.

150–200ms duration.

---

# Colors

Neutral palette.

One accent color.

Avoid gradients everywhere.

Avoid glassmorphism unless requested.

---

# Typography

Readable.

Large body text.

Good line height.

Strong hierarchy.

Avoid tiny fonts.

---

# Performance

Virtualize long conversations.

Memoize messages.

Lazy load markdown.

Lazy load syntax highlighter.

Avoid unnecessary rerenders.

---

# Components

Prefer reusable components.

Examples

ChatLayout

Sidebar

ConversationList

Message

UserMessage

AssistantMessage

CodeBlock

MarkdownRenderer

Composer

FilePreview

ThinkingBlock

ModelSelector

SettingsDialog

Toast

Dropdown

CommandPalette

---

# Responsive

Desktop

Tablet

Mobile

must all be first-class experiences.

---

# Design Inspiration

Draw inspiration from

- ChatGPT
- Claude
- Perplexity
- Cursor Chat
- v0
- Linear
- Raycast
- Notion AI

Do not copy them directly.

Use their usability principles.

---

# Implementation

Prefer

React

Next.js

TypeScript

Tailwind CSS

shadcn/ui

Framer Motion (only where necessary)

Lucide Icons

---

# Avoid

Huge hero sections

Heavy gradients

Rounded everything

Too many colors

Huge shadows

Fancy animations

Unnecessary cards

Multiple accent colors

AI-generated aesthetics

---

# Final Goal

The interface should feel like software professionals use every day.

Every component should look intentional.

Every interaction should reduce friction.

Users should focus on the conversation, not the interface.