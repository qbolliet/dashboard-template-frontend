## The project

This site is the demonstration of the **dashboard-template-frontend** template:
dashboards on French national accounts and public finances, generated from a manifest
rather than written page by page. The data shown is demonstration data.

## How the pages are made

Every navigation entry is a node of `config/site.config.json`, which declares its path,
its label and its page type:

| Type | What the page shows |
|---|---|
| `home` | the home page: a banner and link cards |
| `indicator` | an indicator: key figures, filters and a chart |
| `indicator_group` | a group, which lists its sub-pages |
| `content` | written prose, like this page |

Adding a page means adding a node: no component to write.

## Data sources

The data comes from the GraphQL API set by `NEXT_PUBLIC_API_URL`. Without one, the site
serves local demonstration datasets — as it does here. For an example, see the
[GDP](/comptabilite-nationale/france/pib) page.

## Writing a page like this one

This page is a Markdown file, `config/content/pages/about.en.md`, named by the `source`
field of its node; its French version is a sibling file. An internal link is written
as a manifest path, without a language: the page's language is added at render time.
