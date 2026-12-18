import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecruiterContactCard } from "@/features/recruiter/contact-card";
import { RecruiterDashboard } from "@/features/recruiter/recruiter-dashboard";
import { RECRUITER_CONTACT } from "@/features/recruiter/recruiter-content";

describe("recruiter dashboard", () => {
  const markup = renderToStaticMarkup(<RecruiterDashboard />);

  it("has one title and exactly the three modules", () => {
    expect(markup.match(/<h1/g)).toHaveLength(1);
    expect(
      [...markup.matchAll(/data-module="([a-z]+)"/g)].map((match) => match[1]),
    ).toEqual(["profile", "projects", "contact"]);
  });

  it("lists the four featured projects in order, from the registry", () => {
    expect(
      [...markup.matchAll(/data-flagship="([a-z0-9-]+)"/g)].map((m) => m[1]),
    ).toEqual(["aquaveda-v2", "halotask", "cybershield", "stocksphere"]);
  });

  it("gives each featured project a description, a role and a stack", () => {
    const entries = markup
      .split('data-flagship="')
      .slice(1)
      .map((chunk) => chunk.split("</li>")[0]);
    expect(entries).toHaveLength(4);
    for (const entry of entries) {
      expect(entry).toContain("data-stack");
      expect(entry).toContain("data-role");
    }
    expect(entries[0]).toContain("A civic water platform");
    expect(entries[0]).toContain("Product and technical lead");
    expect(entries[1]).toContain("including while offline");
    expect(entries[1]).toContain("Sole developer");
    expect(entries[2]).toContain("Project lead and primary developer");
    expect(entries[3]).toContain("Built the full-stack platform");
  });

  it("keeps the full case study out of the card", () => {
    expect(markup).not.toMatch(
      /Contribution and evidence|Decisions that shaped|Used AI agents/,
    );
  });

  it("describes each project button by its detail text", () => {
    for (const id of [
      "aquaveda-v2",
      "halotask",
      "cybershield",
      "stocksphere",
    ]) {
      expect(markup).toContain(`aria-describedby="flagship-${id}-detail"`);
      expect(markup).toContain(`id="flagship-${id}-detail"`);
    }
  });

  it("states only recorded profile facts", () => {
    expect(markup).toContain("CGPA 8.4");
    expect(markup).toContain("B.Tech CSE · BCET Durgapur · 2026");
    expect(markup).not.toMatch(/CPU|operational|encrypted|Skills Matrix/i);
  });

  it("offers the resume to view and to download", () => {
    expect(markup).toMatch(/href="\/resume\.pdf" target="_blank"/);
    expect(markup).toMatch(/href="\/resume\.pdf" download=""/);
  });
});

describe("recruiter contact card", () => {
  const markup = renderToStaticMarkup(<RecruiterContactCard />);

  it("is collapsed by default with a valid aria-controls target", () => {
    expect(markup).toContain("Start Conversation");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-controls="recruiter-contact-form"');
    expect(markup).toMatch(/<div id="recruiter-contact-form" hidden=""/);
  });

  it("can start open, for the Contact window", () => {
    expect(
      renderToStaticMarkup(<RecruiterContactCard defaultOpen />),
    ).toContain('aria-expanded="true"');
  });

  it("states the locked 48-hour response expectation", () => {
    expect(markup).toContain("Typically within 48 hours");
  });

  it("links LinkedIn and GitHub as secondary routes without mailto", () => {
    for (const link of RECRUITER_CONTACT.links) {
      expect(markup).toContain(`href="${link.href}"`);
    }
    expect(markup).not.toContain("mailto:");
  });
});
