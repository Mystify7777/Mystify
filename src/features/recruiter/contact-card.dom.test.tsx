// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecruiterContactCard } from "@/features/recruiter/contact-card";

const respond = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status });

function stubFetch(...responses: Response[]) {
  const fetchMock = vi.fn();
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function openForm() {
  const user = userEvent.setup();
  render(<RecruiterContactCard />);
  await user.click(screen.getByRole("button", { name: "Start Conversation" }));
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
  await user.type(screen.getByLabelText("Email"), "ada@example.com");
  await user.type(
    screen.getByLabelText("Message"),
    "We would like to talk about a role.",
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("contact card: disclosure", () => {
  it("keeps aria-controls pointing at a real element in both states", async () => {
    const user = userEvent.setup();
    render(<RecruiterContactCard />);
    const toggle = screen.getByRole("button", { name: "Start Conversation" });
    const target = () =>
      document.getElementById(toggle.getAttribute("aria-controls") ?? "");

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(target()).not.toBeNull();
    expect(target()?.hidden).toBe(true);

    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent).toBe("Hide form");
    expect(target()?.hidden).toBe(false);

    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(target()).not.toBeNull();
    expect(target()?.hidden).toBe(true);
  });

  it("keeps typed values when the visitor collapses and reopens the form", async () => {
    const user = await openForm();
    await user.type(screen.getByLabelText("Name"), "Ada");
    const toggle = screen.getByRole("button", { name: "Hide form" });

    await user.click(toggle);
    await user.click(toggle);

    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe(
      "Ada",
    );
  });

  it("marks every field natively required", async () => {
    await openForm();

    for (const label of ["Name", "Email", "Message"]) {
      expect((screen.getByLabelText(label) as HTMLInputElement).required).toBe(
        true,
      );
    }
  });
});

describe("contact card: validation", () => {
  it("shows field errors, links them to the fields, and focuses the first invalid one", async () => {
    const fetchMock = stubFetch();
    const user = await openForm();

    await user.click(screen.getByRole("button", { name: "Send message" }));

    const name = screen.getByLabelText("Name");
    expect(document.activeElement).toBe(name);
    for (const label of ["Name", "Email", "Message"]) {
      const field = screen.getByLabelText(label);
      expect(field.getAttribute("aria-invalid")).toBe("true");
      const errorId = field.getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(errorId)?.textContent).toBeTruthy();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears errors and sends once the input is corrected", async () => {
    const fetchMock = stubFetch(respond(200));
    const user = await openForm();
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Message sent.");
    expect(screen.getByRole("status").textContent).toContain(
      "Typically within 48 hours",
    );
  });

  it("surfaces server-side field errors and focuses the field", async () => {
    stubFetch(
      respond(422, { errors: { email: "That email is not accepted." } }),
    );
    const user = await openForm();
    await fillValid(user);

    await user.click(screen.getByRole("button", { name: "Send message" }));

    await screen.findByText("That email is not accepted.");
    expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  });
});

describe("contact card: delivery failure and retry", () => {
  it.each([
    [502, "That didn't go through."],
    [503, "Message delivery isn't available right now."],
    [429, "Too many messages were sent from this connection."],
  ])(
    "explains a %i honestly and never claims success",
    async (status, text) => {
      stubFetch(respond(status));
      const user = await openForm();
      await fillValid(user);

      await user.click(screen.getByRole("button", { name: "Send message" }));

      const alert = await screen.findByRole("alert");
      expect(alert.textContent).toContain(text);
      expect(alert.textContent).toContain("LinkedIn or GitHub");
      expect(screen.getByRole("status").textContent).not.toContain("sent");
    },
  );

  it("keeps the entered message and lets the visitor retry after a failure", async () => {
    const fetchMock = stubFetch(respond(502), respond(200));
    const user = await openForm();
    await fillValid(user);

    await user.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByRole("alert");

    // Values survive the failure and the button is usable again.
    expect(
      (screen.getByLabelText("Message") as HTMLTextAreaElement).value,
    ).toBe("We would like to talk about a role.");
    const retry = screen.getByRole("button", { name: "Send message" });
    expect(retry.getAttribute("aria-disabled")).toBe("false");

    await user.click(retry);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Message sent.");
  });

  it("treats a network error as a failed delivery that can be retried", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(respond(200));
    vi.stubGlobal("fetch", fetchMock);
    const user = await openForm();
    await fillValid(user);

    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      "That didn't go through.",
    );

    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Message sent."),
    );
  });

  it("ignores a second submit while one is in flight", async () => {
    let finish: (response: Response) => void = () => undefined;
    const fetchMock = vi.fn().mockReturnValue(
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = await openForm();
    await fillValid(user);
    const send = screen.getByRole("button", { name: "Send message" });

    await user.click(send);
    await user.click(send);

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(send.getAttribute("aria-disabled")).toBe("true");
    // Still focusable while sending, so keyboard focus is never dropped.
    expect((send as HTMLButtonElement).disabled).toBe(false);

    finish(respond(200));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Message sent."),
    );
  });
});

describe("contact card: success lifecycle", () => {
  async function sendSuccessfully() {
    const fetchMock = stubFetch(respond(200));
    const user = await openForm();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Message sent."),
    );
    return { user, fetchMock };
  }

  it("replaces the form with an announced confirmation", async () => {
    await sendSuccessfully();

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("Typically within 48 hours");
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    expect(screen.queryByLabelText("Message")).toBeNull();
  });

  it("keeps showing the confirmation after collapsing and reopening, never a fresh form", async () => {
    const { user, fetchMock } = await sendSuccessfully();
    const toggle = screen.getByRole("button", { name: "Hide form" });

    await user.click(toggle);
    await user.click(toggle);

    expect(screen.getByRole("status").textContent).toContain("Message sent.");
    expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("leaves the live region present but empty once opened, before anything happens", async () => {
    await openForm();

    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    expect(status.getAttribute("aria-live")).toBe("polite");
  });
});

describe("contact card: keyboard", () => {
  it("submits from the keyboard with Enter in a field", async () => {
    const fetchMock = stubFetch(respond(200));
    const user = await openForm();
    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(
      screen.getByLabelText("Message"),
      "We would like to talk about a role.",
    );

    screen.getByLabelText("Email").focus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  });

  it("activates the send button with Enter and Space, and rejects a repeat while sending", async () => {
    let finish: (response: Response) => void = () => undefined;
    const fetchMock = vi.fn().mockReturnValue(
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = await openForm();
    await fillValid(user);
    screen.getByRole("button", { name: "Send message" }).focus();

    await user.keyboard("{Enter}");
    await user.keyboard("{Enter}");
    await user.keyboard(" ");

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Send message" }),
    );

    finish(respond(200));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Message sent."),
    );
  });

  it("opens and closes the card from the keyboard", async () => {
    const user = userEvent.setup();
    render(<RecruiterContactCard />);
    const toggle = screen.getByRole("button", { name: "Start Conversation" });

    toggle.focus();
    await user.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    await user.keyboard(" ");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });
});

it("reuses the inbox submission ID only for unchanged retries", async () => {
  const mock = stubFetch(respond(503), respond(503), respond(200));
  const user = userEvent.setup();
  render(<RecruiterContactCard defaultOpen delivery="inbox" />);
  await fillValid(user);
  const button = screen.getByRole("button", { name: "Send message" });
  await user.click(button);
  await screen.findByRole("alert");
  await user.click(button);
  await user.type(screen.getByLabelText("Message"), " Revised");
  await user.click(button);
  await screen.findByText(/Message sent/);
  const ids = mock.mock.calls.map(
    (call) => JSON.parse(call[1].body).submissionId,
  );
  expect(ids[0]).toBeTruthy();
  expect(ids[1]).toBe(ids[0]);
  expect(ids[2]).not.toBe(ids[1]);
});
