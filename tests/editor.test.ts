import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Dashboard from "@/components/dashboard/Dashboard";
import type { Site, Group, Row } from "@/modules/site/types";
import {
  PortfolioEditor,
  editGroup,
  matchingGroups,
} from "@/components/dashboard/PortfolioEditor";

const row: Row = {
  template: 0,
  fields: [
    { label: "Heading", kind: "text", value: "Hello" },
    { label: "Portrait", kind: "image", value: "/assets/avatar-hero.png" },
  ],
};
const group: Group = {
  id: "intro",
  label: "Introduction",
  hidden: false,
  repeatable: true,
  rows: [row],
  templates: [row],
};
const site: Site = { version: 1, groups: [group] };
test("dashboard has URL-based navigation and a portfolio submenu", () => {
  const html = renderToStaticMarkup(
    createElement(Dashboard, {
      initialPosts: [],
      initialProjects: [],
      initialFiles: [],
      initialSite: site,
    }),
  );
  assert.ok(html.includes('href="/dashboard/portfolio"'));
  assert.ok(html.includes("Portfolio"));
  assert.ok(html.includes('href="/dashboard/portfolio/intro"'));
});
test("editing a duplicated item never alters its source or templates", () => {
  const copy = editGroup(group, { type: "duplicate", index: 0 });
  const edited = editGroup(copy, {
    type: "field",
    index: 1,
    field: 0,
    value: "Updated",
  });
  assert.deepEqual(
    edited.rows.map((r) => r.fields[0].value),
    ["Hello", "Updated"],
  );
  assert.equal(edited.templates[0].fields[0].value, "Hello");
  assert.equal(group.rows.length, 1);
});
test("repeatable rows can move, be removed and restored from a specific default", () => {
  const second = {
    template: 1,
    fields: [{ ...row.fields[0], value: "Second" }],
  };
  const both = editGroup(
    { ...group, templates: [row, second] },
    { type: "add", index: 1 },
  );
  const moved = editGroup(both, { type: "up", index: 1 });
  assert.deepEqual(moved.rows, [second, row]);
  assert.deepEqual(editGroup(moved, { type: "down", index: 0 }), both);
  const empty = [0, 0].reduce(
    (g) => editGroup(g, { type: "remove", index: 0 }),
    moved,
  );
  assert.deepEqual(empty.rows, []);
  assert.deepEqual(editGroup(empty, { type: "add", index: 0 }).rows, [row]);
  const fixed = { ...group, repeatable: false };
  assert.deepEqual(editGroup(fixed, { type: "remove", index: 0 }), fixed);
});
test("search finds hidden sections by name, field or live value but not unused defaults", () => {
  const hidden = { ...group, hidden: true };
  const groups = [hidden, { ...group, id: "empty", label: "Empty", rows: [] }];
  for (const term of ["intro", " Portrait ", "HELLO"])
    assert.deepEqual(matchingGroups(groups, term), [hidden]);
  assert.deepEqual(matchingGroups(groups, "xyz"), []);
});
test("editor exposes content, image preview, library and publishing controls", () => {
  const html = renderToStaticMarkup(
    createElement(PortfolioEditor, {
      initialSite: site,
      files: [],
      onDirty: () => {},
    }),
  );
  for (const label of [
    "Introduction",
    "Hide section",
    "Hello",
    "<img",
    "/assets/avatar-hero.png",
    "Media library",
    "Save changes",
    "Duplicate",
    "Search sections",
  ])
    assert.ok(html.includes(label), label);
});
test("repeatable rows can be hidden individually without hiding siblings", () => {
  const second = {
    ...row,
    fields: row.fields.map((field, i) =>
      i === 0 ? { ...field, value: "Second" } : field,
    ),
  };
  const both = editGroup(
    { ...group, templates: [row, second] },
    { type: "add", index: 1 },
  );
  const hidden = editGroup(both, { type: "visibility", index: 1 });
  assert.equal(hidden.rows[0].hidden, undefined);
  assert.equal(hidden.rows[1].hidden, true);
  assert.equal(
    editGroup(hidden, { type: "visibility", index: 1 }).rows[1].hidden,
    false,
  );
  const html = renderToStaticMarkup(
    createElement(PortfolioEditor, {
      initialSite: { version: 1, groups: [hidden] },
      files: [],
      onDirty: () => {},
    }),
  );
  assert.ok(html.includes('aria-label="Hide item"'));
  assert.ok(html.includes("(hidden)"));
});
test("a non-HTTPS remote image remains editable without loading an invalid preview", () => {
  const invalid = editGroup(group, {
    type: "field",
    index: 0,
    field: 1,
    value: "http://example.org/photo.jpg",
  });
  const html = renderToStaticMarkup(
    createElement(PortfolioEditor, {
      initialSite: { ...site, groups: [invalid] },
      files: [],
      onDirty: () => {},
    }),
  );
  assert.ok(html.includes("http://example.org/photo.jpg"));
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("Preview unavailable"));
});
