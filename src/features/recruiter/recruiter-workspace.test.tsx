import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecruiterContactCard } from "@/features/recruiter/contact-card";
import { RecruiterCrossProjectSignal } from "@/features/recruiter/cross-project-signal";
import { RecruiterEvidenceCard } from "@/features/recruiter/evidence-card";
import { RecruiterWorkspace } from "@/features/recruiter/recruiter-workspace";
import { RECRUITER_CONTACT } from "@/features/recruiter/recruiter-content";

describe("recruiter workspace", () => {
  const markup = renderToStaticMarkup(<RecruiterWorkspace />);

  it("renders exactly three flagship cards", () => {
    expect(markup.match(/data-flagship="/g)).toHaveLength(3);
    for (const id of ["mystify", "cybershield", "halotask"]) {
      expect(markup).toContain(`data-flagship="${id}"`);
    }
    expect(markup).not.toContain('data-flagship="stocksphere"');
    expect(markup).not.toContain('data-flagship="devlens"');
  });

  it("offers a View Project action on every card", () => {
    expect(markup.match(/View Project</g)).toHaveLength(3);
  });

  it("shows the Observatory special label once", () => {
    expect(
      markup.match(/The system you(?:&#x27;|')re currently exploring/g),
    ).toHaveLength(1);
  });

  it("orders identity, flagships, why this emerged, then contact", () => {
    const positions = [
      markup.indexOf("Evidence Card"),
      markup.indexOf("Flagship projects"),
      markup.indexOf("Why this emerged"),
      markup.indexOf("Interested in working together?"),
    ];

    expect(positions.every((position) => position > -1)).toBe(true);
    expect([...positions].sort((x, y) => x - y)).toEqual(positions);
  });

  it("keeps the cross-project explanation out of the evidence card", () => {
    expect(renderToStaticMarkup(<RecruiterEvidenceCard />)).not.toContain(
      "Why this emerged",
    );
    expect(renderToStaticMarkup(<RecruiterCrossProjectSignal />)).toContain(
      "Why this emerged",
    );
  });

  it("renders the explanation target hidden, so aria-controls resolves", () => {
    expect(markup).toContain('aria-controls="cross-project-explanation"');
    expect(markup).toMatch(/<div id="cross-project-explanation" hidden=""/);
  });

  it("keeps the resume download available", () => {
    expect(markup).toContain("Download Resume");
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
