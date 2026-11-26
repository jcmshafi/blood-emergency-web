/**
 * The shared request create/edit/detail/delete components run in two workspaces. A context only
 * names where to send mutations and where to navigate; authorization is always enforced by the
 * same-origin handlers behind `api` (role check) and by the backend.
 */
export type RequestContext = {
  /** Same-origin API prefix, resolved by `browserApi` to `/api<api>`. */
  api: string;
  /** Workspace route that lists, creates and shows requests. */
  base: string;
  /** Name of the list, used in links and messages. */
  listLabel: string;
  /** Possessive noun phrase for headings and descriptions. */
  noun: string;
  /** True when the signed-in user owns the requests shown (recipient workspace). */
  owner: boolean;
};

export const recipientContext: RequestContext = {
  api: "/blood-requests",
  base: "/recipient/requests",
  listLabel: "My requests",
  noun: "your request",
  owner: true,
};

export const adminContext: RequestContext = {
  api: "/admin/requests",
  base: "/admin/requests",
  listLabel: "Blood requests",
  noun: "this request",
  owner: false,
};
