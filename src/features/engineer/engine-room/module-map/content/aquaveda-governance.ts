import type { ModuleMap } from "../types";

/**
 * A slice, not a folder: the two services behind sign-in and account
 * restrictions, and every file they depend on. Links come from
 * `scripts/module-imports.mjs`, run on a checkout of AquaVeda v2 at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> server/src --reach \
 *     services/account-governance.service.js services/auth.service.js
 *
 * The script follows runtime imports and re-exports, and stops with an error
 * on anything it cannot follow, including a dependency outside `server/src`.
 * Packages (mongoose, jsonwebtoken and so on) are not listed.
 *
 * Descriptions are written from reading each file at that revision.
 * Re-run both before changing the revision.
 */
export const aquavedaGovernanceMap: ModuleMap = {
  projectId: "aquaveda-v2",
  scope: "sign-in and account governance on the server",
  folder: "server/src",
  revision: "d2dc6d4e5ee83b974076a33ed1e6f28c411dc187",
  modules: [
    {
      id: "auth.service",
      file: "services/auth.service.js",
      description:
        "Registers users, logs them in, refreshes and ends sessions, and handles password-reset requests.",
    },
    {
      id: "account-governance.service",
      file: "services/account-governance.service.js",
      description:
        "Mutes and suspends accounts and lifts or expires those restrictions, each as one conditional update of the User record followed by an audit event.",
    },
    {
      id: "auth-tokens",
      file: "services/auth-tokens.js",
      description:
        "Password hashing, and the signing and checking of access and refresh tokens.",
    },
    {
      id: "password-reset-email",
      file: "services/password-reset-email.js",
      description:
        "Sends the password-reset email through SMTP; outside production it only logs a warning when SMTP is not set up.",
    },
    {
      id: "PasswordResetCredential",
      file: "models/PasswordResetCredential.js",
      description:
        "The stored password-reset credential: a token hash and an expiry, deleted automatically after it.",
    },
    {
      id: "governance-audit",
      file: "services/governance-audit.js",
      description:
        "The single place that records the audit event for an account-state change.",
    },
    {
      id: "authorization",
      file: "services/authorization.js",
      description:
        "Shared checks that the caller is signed in and has the required role.",
    },
    {
      id: "Session",
      file: "models/Session.js",
      description: "The stored refresh-token session of a signed-in user.",
    },
    {
      id: "env",
      file: "config/env.js",
      description:
        "Reads the shared environment settings: token secrets and lifetimes, and cookie settings.",
    },
    {
      id: "governance-event.service",
      file: "services/governance-event.service.js",
      description:
        "Appends governance audit events and reads one by id; there is no update or delete.",
    },
    {
      id: "actor",
      file: "domain/actor.js",
      description: "The one rule for whether an actor has a given role.",
    },
    {
      id: "errors",
      file: "services/errors.js",
      description:
        "The error types the service layer throws, each with a code.",
    },
    {
      id: "GovernanceEvent",
      file: "models/GovernanceEvent.js",
      description:
        "The append-only audit record of a governance action; updates and deletes are rejected.",
    },
    {
      id: "User",
      file: "models/User.js",
      description:
        "The user record: identity and role, plus the account state and restriction that governance changes.",
    },
    {
      id: "governance-event",
      file: "domain/governance-event.js",
      description:
        "The vocabulary of governance actions and the check that an event's fields are valid.",
    },
    {
      id: "account-restriction",
      file: "domain/account-restriction.js",
      description:
        "Which combinations of account state and restriction may be stored, and when a restriction has expired.",
    },
    {
      id: "expert-application-submission",
      file: "domain/expert-application-submission.js",
      description:
        "The limits and validation of an expert application's details, also shared with the frontend.",
    },
    {
      id: "account-state",
      file: "domain/account-state.js",
      description:
        "The account lifecycle states and which of them are blocked.",
    },
  ],
  links: [
    { from: "account-governance.service", to: "User" },
    { from: "account-governance.service", to: "Session" },
    { from: "account-governance.service", to: "account-state" },
    { from: "account-governance.service", to: "account-restriction" },
    { from: "account-governance.service", to: "governance-event" },
    { from: "account-governance.service", to: "authorization" },
    { from: "account-governance.service", to: "governance-audit" },
    { from: "account-governance.service", to: "errors" },
    { from: "auth.service", to: "User" },
    { from: "auth.service", to: "account-state" },
    { from: "auth.service", to: "account-restriction" },
    { from: "auth.service", to: "account-governance.service" },
    { from: "auth.service", to: "Session" },
    { from: "auth.service", to: "PasswordResetCredential" },
    { from: "auth.service", to: "password-reset-email" },
    { from: "auth.service", to: "errors" },
    { from: "auth.service", to: "auth-tokens" },
    { from: "User", to: "expert-application-submission" },
    { from: "User", to: "account-state" },
    { from: "User", to: "account-restriction" },
    { from: "account-restriction", to: "account-state" },
    { from: "governance-event", to: "account-state" },
    { from: "authorization", to: "actor" },
    { from: "authorization", to: "errors" },
    { from: "governance-audit", to: "governance-event.service" },
    { from: "governance-audit", to: "errors" },
    { from: "auth-tokens", to: "env" },
    { from: "governance-event.service", to: "GovernanceEvent" },
    { from: "governance-event.service", to: "governance-event" },
    { from: "governance-event.service", to: "errors" },
    { from: "governance-event.service", to: "User" },
    { from: "GovernanceEvent", to: "governance-event" },
  ],
};
