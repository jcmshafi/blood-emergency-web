import http from "node:http";
const calls = [];
const requestQueries = [];
const historyQueries = [];
const donorEdits = {};
const donorPatches = [];
const edits = {};
const profileEdits = {};
// Donor lifecycle state. Assignment ids are UUIDs like the real backend.
const donorAssignments = [];
const acceptCalls = [];
const donorToken = (req) => req.headers.authorization?.replace(/^Bearer /, "");
const historyId = (n) => `950e8400-e29b-41d4-a716-${String(n).padStart(12, "0")}`;
const historyStatuses = ["COMPLETED", "ASSIGNED", "CANCELLED", "COMPLETED", "COMPLETED", "ASSIGNED", "COMPLETED", "CANCELLED", "COMPLETED", "ASSIGNED", "COMPLETED", "COMPLETED"];
const baseStatus = (id) => {
  const index = historyStatuses.findIndex((_, i) => historyId(i + 1) === id);
  if (index >= 0) return historyStatuses[index];
  return donorAssignments.find(row => row.id === id)?.status;
};
const donorBase = (token) => ({
  bloodGroup: token === "donor-empty" ? null : "O_POSITIVE", isAvailable: true, lastDonationDate: null, totalDonations: 0,
  phone: token === "donor-empty" ? null : "01711111111", address: token === "donor-empty" ? null : "Dhanmondi, Dhaka",
  latitude: token === "donor-empty" ? null : 23.75, longitude: token === "donor-empty" ? null : 90.37,
});
// Admin moderation state. User IDs are UUIDs like the real backend (except the signed-in admin).
const adminSelf = { id: "fixture-admin", name: "Fixture", email: "fixture@example.com", role: "ADMIN" };
const seedAdminUsers = () => [
  { id: "fixture-admin", name: "Fixture", email: "fixture@example.com", role: "ADMIN", status: "ACTIVE" },
  { id: "a50e8400-e29b-41d4-a716-000000000001", name: "Dana Donor", email: "dana.donor@example.test", role: "DONOR", status: "ACTIVE", token: "donor-access" },
  { id: "a50e8400-e29b-41d4-a716-000000000002", name: "Rafi Recipient", email: "rafi@example.test", role: "RECIPIENT", status: "ACTIVE" },
  { id: "a50e8400-e29b-41d4-a716-000000000003", name: "Bella Blocked", email: "bella@example.test", role: "DONOR", status: "BLOCKED" },
  ...Array.from({ length: 22 }, (_, index) => ({
    id: `a50e8400-e29b-41d4-a716-${String(index + 10).padStart(12, "0")}`,
    name: `Member ${String(index + 1).padStart(2, "0")}`, email: `member${index + 1}@example.test`,
    role: ["DONOR", "RECIPIENT"][index % 2], status: "ACTIVE",
  })),
].map((user, index) => ({ ...user, createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(), updatedAt: new Date(Date.UTC(2026, 1, index + 1)).toISOString() }));
const seedAuditLogs = () => Array.from({ length: 26 }, (_, index) => ({
  id: `b50e8400-e29b-41d4-a716-${String(index + 1).padStart(12, "0")}`,
  action: index % 3 === 0 ? "USER_BLOCKED" : index % 3 === 1 ? "USER_ACTIVATED" : "BLOOD_REQUEST_DELETED",
  resource: index % 3 === 2 ? "BloodRequest" : "User", resourceId: `a50e8400-e29b-41d4-a716-${String(index + 10).padStart(12, "0")}`,
  details: index % 3 === 2 ? { reason: "Spam request" } : { previousStatus: index % 3 === 0 ? "ACTIVE" : "BLOCKED", newStatus: index % 3 === 0 ? "BLOCKED" : "ACTIVE", reason: `Seed reason ${index + 1}`, targetUserEmail: `member${index + 1}@example.test`, targetUserRole: "DONOR", internalNote: "never-expose" },
  ipAddress: "10.0.0.1", createdAt: new Date(Date.UTC(2026, 2, index + 1, 9, 30)).toISOString(), user: adminSelf,
}));
let adminUsers = seedAdminUsers();
let auditLogs = seedAuditLogs();
const adminQueries = [];
const adminModerations = [];
const blockedTokens = new Set();
const resetAdmin = () => { adminUsers = seedAdminUsers(); auditLogs = seedAuditLogs(); adminQueries.length = 0; adminModerations.length = 0; blockedTokens.clear(); };
const pageOf = (rows, params, defaultLimit) => {
  const limit = Number(params.get("limit") || defaultLimit), page = Number(params.get("page") || 1);
  return { meta: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) }, result: rows.slice((page - 1) * limit, page * limit) };
};
const sortRows = (rows, params, fields) => {
  const sortBy = fields.includes(params.get("sortBy")) ? params.get("sortBy") : "createdAt";
  const direction = params.get("sortOrder") === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => ((a[sortBy] < b[sortBy] ? -1 : a[sortBy] > b[sortBy] ? 1 : 0) * direction) || a.id.localeCompare(b.id));
};
// Stripe checkout fixture: attempts are idempotent per token + key like the real backend.
const paymentCalls = [];
const paymentAttempts = new Map();
// Stored payment records (7B). recipient-access owns all of them; #5 is a legacy bKash row.
const paymentId = (n) => `d50e8400-e29b-41d4-a716-${String(n).padStart(12, "0")}`;
const paymentOverrides = {};
const paymentQueries = [];
const paymentCancels = [];
const paymentRecords = () => Array.from({ length: 12 }, (_, index) => {
  const n = index + 1;
  const status = ["PENDING", "COMPLETED", "FAILED", "CANCELLED"][index] ?? "COMPLETED";
  const legacy = n === 5;
  return {
    id: paymentId(n), requestId: "550e8400-e29b-41d4-a716-446655440000", status: paymentOverrides[paymentId(n)] ?? status,
    paymentMethod: legacy ? "BKASH" : "STRIPE", currency: "BDT", amountMinor: n * 10000, amount: `${n * 100}.00`,
    paymentId: legacy ? "BKASH_LEGACY" : `cs_test_REC${n}`, transactionId: status === "COMPLETED" ? (legacy ? "TRX-LEGACY" : `pi_REC${n}`) : null,
    failureReason: status === "FAILED" ? "Checkout session expired" : null,
    createdAt: new Date(Date.UTC(2026, 10, n, 6)).toISOString(),
    request: { id: "550e8400-e29b-41d4-a716-446655440000", bloodGroup: "O_POSITIVE", hospitalName: `Payment hospital ${n}`, patientName: "Payment patient" },
  };
});
const resetPayments = () => { paymentCalls.length = 0; paymentAttempts.clear(); paymentQueries.length = 0; paymentCancels.length = 0; for (const key of Object.keys(paymentOverrides)) delete paymentOverrides[key]; };
let homeMode = "data";
let authenticatedName = "Fixture";
let authenticatedRole = "DONOR";
http
  .createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/health") return res.end("{}");
    // Like the real auth middleware: a blocked account is refused on every protected call, even with a valid token.
    if (req.url?.startsWith("/api/v1/") && blockedTokens.has(req.headers.authorization?.replace(/^Bearer /, ""))) {
      res.statusCode = 403;
      return res.end(JSON.stringify({ success: false, message: "Your account has been blocked", errors: [] }));
    }
    if (req.method === "PATCH" && req.url?.startsWith("/api/v1/donations/")) {
      let text = ""; for await (const chunk of req) text += chunk;
      const body = JSON.parse(text); calls.push({ path: req.url, method: req.method, body });
      const id = req.url.split("/").at(-2);
      const token = donorToken(req);
      const donorRow = baseStatus(id);
      const code = homeMode === "assignment-denied" ? 403 : homeMode === "assignment-field" ? 400 : homeMode === "assignment-error" ? 503 : 200;
      res.statusCode = code;
      if (code !== 200) return res.end(JSON.stringify({ success: false, message: "Assignment update rejected", errors: code === 400 ? [{ field: "body.notes", message: "Check assignment notes" }] : [] }));
      // Donor-owned assignments are terminal once completed or cancelled (backend returns 400).
      const current = edits[id]?.status ?? donorRow;
      if (donorRow && current !== "ASSIGNED") {
        res.statusCode = 400;
        return res.end(JSON.stringify({ success: false, message: `Donation assignment has already been ${current === "COMPLETED" ? "completed" : "cancelled"} and cannot be modified.`, errors: [] }));
      }
      await new Promise(resolve => setTimeout(resolve, 350));
      if (donorRow && body.status === "COMPLETED") {
        const previous = donorEdits[token] ?? {};
        donorEdits[token] = { ...previous, isAvailable: false, lastDonationDate: new Date().toISOString(), totalDonations: (previous.totalDonations ?? 0) + 1 };
      }
      edits[id] = { status: body.status, notes: body.notes || "Private assignment note", completedAt: body.status === "COMPLETED" ? "2026-11-24T00:00:00.000Z" : null };
      if (body.status === "CANCELLED") edits["550e8400-e29b-41d4-a716-446655440000"] = { status: "OPEN", unitsFulfilled: 0 };
      return res.end(JSON.stringify({ success: true, message: "OK", data: { id, status: body.status, donor: { email: "never-expose" } } }));
    }
    if (req.url === "/__edit-reset") { for (const key of Object.keys(edits)) delete edits[key]; for (const key of Object.keys(profileEdits)) delete profileEdits[key]; for (const key of Object.keys(donorEdits)) delete donorEdits[key]; donorPatches.length = 0; donorAssignments.length = 0; acceptCalls.length = 0; resetPayments(); resetAdmin(); return res.end("{}"); }
    if (["PATCH", "DELETE"].includes(req.method) && /^\/api\/v1\/blood-requests\/[^/]+$/.test(req.url || "")) {
      let text = ""; for await (const chunk of req) text += chunk;
      const body = text ? JSON.parse(text) : {}; calls.push({ path: req.url, method: req.method, body });
      const id = req.url.split("/").at(-1);
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const status = !["recipient-access", "admin-access"].includes(token) || homeMode === "action-denied" ? 403 : homeMode === "edit-field" ? 400 : homeMode === "error" ? 503 : 200;
      res.statusCode = status;
      if (status !== 200) return res.end(JSON.stringify({ success: false, message: "Update rejected", errors: status === 400 ? [{ field: "body.contactNumber", message: "Check this contact number" }] : [] }));
      await new Promise(resolve => setTimeout(resolve, 350));
      edits[id] = { ...edits[id], ...body, ...(req.method === "DELETE" ? { deleted: true } : {}) };
      if (req.method === "DELETE") return res.end(JSON.stringify({ success: true, message: "Deleted", data: null }));
      return res.end(JSON.stringify({ success: true, message: "Updated", data: { id, requester: { password: "never-expose" } } }));
    }
    if (req.url === "/__calls") return res.end(JSON.stringify(calls));
    if (req.url === "/__donor-patches") return res.end(JSON.stringify(donorPatches));
    if (req.url === "/__admin-queries") return res.end(JSON.stringify(adminQueries));
    if (req.url === "/__admin-moderations") return res.end(JSON.stringify(adminModerations));
    if (req.url === "/__payments") return res.end(JSON.stringify(paymentCalls));
    if (req.url === "/__payment-queries") return res.end(JSON.stringify(paymentQueries));
    if (req.url === "/__payment-cancels") return res.end(JSON.stringify(paymentCancels));
    if (req.url?.startsWith("/__payment-status/")) { const [id, status] = req.url.split("/").slice(2); paymentOverrides[id] = status; return res.end("{}"); }
    if (req.url === "/__accepts") return res.end(JSON.stringify(acceptCalls));
    if (req.url === "/__history-queries") return res.end(JSON.stringify(historyQueries));
    if (req.url === "/__request-queries") return res.end(JSON.stringify(requestQueries));
    if (req.url?.startsWith("/__home-mode/")) {
      homeMode = req.url.split("/").at(-1);
      return res.end("{}");
    }
    if (req.url?.startsWith("/api/v1/blood-requests?")) {
      if (homeMode === "offline") return res.destroy();
      if (homeMode === "slow") await new Promise((resolve) => setTimeout(resolve, 2000));
      if (homeMode === "error") {
        res.statusCode = 503;
        return res.end(JSON.stringify({ success: false, message: "Unavailable" }));
      }
      let result = homeMode === "empty" ? [] : [{
        id: "550e8400-e29b-41d4-a716-446655440000", patientName: "Preview patient",
        bloodGroup: "O_POSITIVE", unitsNeeded: 2, unitsFulfilled: 0,
        hospitalName: "Preview hospital", hospitalAddress: "Dhaka",
        urgency: "URGENT", status: "OPEN", createdAt: "2026-11-18T00:00:00.000Z",
        updatedAt: "2026-11-18T00:00:00.000Z",
      }];
      const params = new URL(req.url, "http://fixture.test").searchParams;
      requestQueries.push(Object.fromEntries(params));
      const limit = Number(params.get("limit"));
      if (homeMode === "pagination") {
        const base = result[0];
        result = Array.from({ length: 23 }, (_, index) => ({
          ...base, id: `550e8400-e29b-41d4-a716-${String(index + 1).padStart(12, "0")}`,
          patientName: `Patient ${String(index + 1).padStart(2, "0")}`,
          createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
          updatedAt: new Date(Date.UTC(2026, 1, index + 1)).toISOString(),
          unitsNeeded: index + 1, bloodGroup: index % 2 ? "A_POSITIVE" : "O_POSITIVE",
          urgency: ["NORMAL", "URGENT", "CRITICAL"][index % 3], status: "OPEN",
        }));
      } else if (limit === 10 && result.length) {
        result = ["OPEN", "MATCHED", "FULFILLED", "CANCELLED"].map((status, index) => ({
          ...result[0], id: `550e8400-e29b-41d4-a716-44665544000${index}`,
          patientName: `${status} patient`, status,
        }));
      }
      result = result.filter((row) => !edits[row.id]?.deleted).map((row) => (edits[row.id]?.patientName ? { ...row, patientName: edits[row.id].patientName } : row));
      result = result.filter((row) => {
        for (const key of ["bloodGroup", "urgency", "status"]) {
          if (params.get(key) && row[key] !== params.get(key)) return false;
        }
        const search = (params.get("searchTerm") || "").toLowerCase();
        return !search || [row.patientName, row.hospitalName, row.hospitalAddress].some(value => value.toLowerCase().includes(search));
      });
      const sortBy = params.get("sortBy") || "createdAt";
      const direction = params.get("sortOrder") === "asc" ? 1 : -1;
      const urgencyRank = { NORMAL: 0, URGENT: 1, CRITICAL: 2 };
      result.sort((a, b) => {
        const left = sortBy === "urgency" ? urgencyRank[a.urgency] : a[sortBy];
        const right = sortBy === "urgency" ? urgencyRank[b.urgency] : b[sortBy];
        return (left < right ? -1 : left > right ? 1 : 0) * direction || a.id.localeCompare(b.id);
      });
      const total = result.length;
      const page = Number(params.get("page") || 1);
      result = result.slice((page - 1) * limit, page * limit);
      return res.end(JSON.stringify({ success: true, message: "OK", data: {
        result, meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      } }));
    }
    if (req.url === "/api/v1/admin/dashboard-stats") {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (token !== "admin-access") {
        res.statusCode = token ? 403 : 401;
        return res.end(JSON.stringify({ success: false, message: token ? "Forbidden" : "Unauthorized" }));
      }
      if (homeMode === "slow") await new Promise(resolve => setTimeout(resolve, 1500));
      if (homeMode === "admin-stats-forbidden") { res.statusCode = 403; return res.end(JSON.stringify({ success: false, message: "Forbidden" })); }
      if (homeMode === "error" || homeMode === "admin-stats-error") { res.statusCode = 503; return res.end(JSON.stringify({ success: false, message: "Unavailable" })); }
      const empty = homeMode === "admin-stats-empty";
      return res.end(JSON.stringify({ success: true, message: "OK", data: empty ? {
        totalUsers: 3, totalDonors: 1, availableDonors: 0, totalBloodRequests: 0, activeEmergencies: 0, fulfilledRequests: 0,
        totalDonationsCompleted: 0, totalPaymentsVolume: 0, totalSuccessfulPayments: 0, requestsByBloodGroup: {}, requestsByUrgency: {},
      } : {
        totalUsers: 1234, totalDonors: 456, availableDonors: 321, totalBloodRequests: 78, activeEmergencies: 12, fulfilledRequests: 40,
        totalDonationsCompleted: 55, totalPaymentsVolume: 98765.5, totalSuccessfulPayments: 21,
        requestsByBloodGroup: { O_POSITIVE: 30, A_POSITIVE: 20, B_NEGATIVE: 10, AB_POSITIVE: 5, O_NEGATIVE: 13, UNKNOWN_GROUP: 99 },
        requestsByUrgency: { NORMAL: 40, URGENT: 28, CRITICAL: 10 }, passwordHash: "never-expose",
      } }));
    }
    if (req.method === "GET" && /^\/api\/v1\/admin\/(users|audit-logs)\?/.test(req.url || "")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const users = req.url.startsWith("/api/v1/admin/users");
      const deny = (code, message) => { res.statusCode = code; return res.end(JSON.stringify({ success: false, message })); };
      if (token !== "admin-access") return deny(token ? 403 : 401, token ? "Forbidden" : "Unauthorized");
      if (homeMode === "slow") await new Promise(resolve => setTimeout(resolve, 1500));
      if (homeMode === "admin-list-forbidden") return deny(403, "Forbidden");
      if (homeMode === "admin-list-error") return deny(503, "Unavailable");
      const params = new URL(req.url, "http://fixture.test").searchParams;
      adminQueries.push({ path: users ? "users" : "audit-logs", ...Object.fromEntries(params) });
      if (users) {
        const term = (params.get("searchTerm") || "").toLowerCase();
        let rows = adminUsers.filter(user => (!params.get("role") || user.role === params.get("role")) && (!params.get("status") || user.status === params.get("status"))
          && (!term || [user.name, user.email].some(value => value.toLowerCase().includes(term))));
        rows = sortRows(rows, params, ["createdAt", "updatedAt", "name", "email", "role", "status"]);
        const data = pageOf(rows, params, 10);
        data.result = data.result.map(user => ({ ...user, token: undefined, password: "never-expose", donorProfile: { private: "never-expose" } }));
        return res.end(JSON.stringify({ success: true, message: "OK", data }));
      }
      const contains = (value, term) => !term || value.toLowerCase().includes(term.toLowerCase());
      let rows = auditLogs.filter(log => contains(log.action, params.get("action")) && contains(log.resource, params.get("resource")));
      rows = sortRows(rows, params, ["createdAt", "action", "resource"]);
      return res.end(JSON.stringify({ success: true, message: "OK", data: pageOf(rows, params, 20) }));
    }
    if (req.method === "PATCH" && /^\/api\/v1\/admin\/users\/[^/]+\/status$/.test(req.url || "")) {
      let text = ""; for await (const chunk of req) text += chunk;
      const body = text ? JSON.parse(text) : {};
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const reject = (code, message, errors = []) => { res.statusCode = code; return res.end(JSON.stringify({ success: false, message, errors })); };
      if (token !== "admin-access") return reject(token ? 403 : 401, token ? "Forbidden" : "Unauthorized");
      adminModerations.push({ id: req.url.split("/").at(-2), ...body });
      await new Promise(resolve => setTimeout(resolve, 350));
      if (homeMode === "admin-moderate-error") return reject(503, "Unavailable");
      if (homeMode === "admin-moderate-denied") return reject(403, "Access denied");
      if (homeMode === "admin-moderate-field") return reject(400, "Validation Error", [{ field: "body.reason", message: "Reason is not allowed here" }]);
      const target = adminUsers.find(user => user.id === req.url.split("/").at(-2));
      if (!target) return reject(404, "Target user not found or deleted");
      if (target.id === "fixture-admin" && body.status === "BLOCKED") return reject(400, "Admins are not permitted to block their own active account");
      const previousStatus = target.status;
      target.status = body.status;
      target.updatedAt = new Date().toISOString();
      if (target.token) { if (body.status === "BLOCKED") blockedTokens.add(target.token); else blockedTokens.delete(target.token); }
      auditLogs.unshift({
        id: `b50e8400-e29b-41d4-a716-${String(900 + auditLogs.length).padStart(12, "0")}`,
        action: body.status === "BLOCKED" ? "USER_BLOCKED" : "USER_ACTIVATED", resource: "User", resourceId: target.id,
        details: { previousStatus, newStatus: body.status, reason: body.reason || "Administrative moderation action", targetUserEmail: target.email, targetUserRole: target.role, internalNote: "never-expose" },
        ipAddress: "127.0.0.1", createdAt: new Date().toISOString(), user: adminSelf,
      });
      return res.end(JSON.stringify({ success: true, message: "OK", data: { ...target, token: undefined, password: "never-expose", donorProfile: { private: "never-expose" } } }));
    }
    if (req.url?.startsWith("/api/v1/donations/my-history?")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!["fixture-access", "donor-access", "donor-empty"].includes(token)) {
        res.statusCode = 401;
        return res.end(JSON.stringify({ success: false, message: "Unauthorized" }));
      }
      if (homeMode === "slow") await new Promise(resolve => setTimeout(resolve, 2000));
      if (["error", "donor-forbidden"].includes(homeMode)) {
        res.statusCode = homeMode === "error" ? 503 : 403;
        return res.end(JSON.stringify({ success: false, message: "Unavailable" }));
      }
      const params = new URL(req.url, "http://fixture.test").searchParams;
      historyQueries.push(Object.fromEntries(params));
      const empty = token === "donor-empty";
      const seeded = empty ? [] : historyStatuses.map((status, index) => ({
        id: historyId(index + 1), requestId: `550e8400-e29b-41d4-a716-${String(index + 1).padStart(12, "0")}`,
        status, notes: null, completedAt: status === "COMPLETED" ? new Date(Date.UTC(2026, 0, index + 2)).toISOString() : null,
        createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(), updatedAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
        request: {
          id: `550e8400-e29b-41d4-a716-${String(index + 1).padStart(12, "0")}`, patientName: `History patient ${index + 1}`,
          bloodGroup: "O_POSITIVE", unitsNeeded: 2, unitsFulfilled: 1, hospitalName: "History hospital", hospitalAddress: "Dhaka",
          urgency: "URGENT", status: "MATCHED", createdAt: "2026-01-01T00:00:00.000Z",
        },
      }));
      // Newly accepted assignments (newest first) and donor-made status changes apply on top.
      const own = donorAssignments.filter(row => row.token === token).map(row => ({ ...row, token: undefined }));
      const all = [...own, ...seeded]
        .map(row => (edits[row.id]?.status && baseStatus(row.id) ? { ...row, ...edits[row.id], updatedAt: "2026-11-25T00:00:00.000Z" } : row));
      const donorState = donorEdits[token] ?? {};
      const completedAt = donorState.lastDonationDate;
      let rows = all.filter(row => !params.get("status") || row.status === params.get("status"));
      const sortBy = params.get("sortBy") || "createdAt";
      const direction = params.get("sortOrder") === "asc" ? 1 : -1;
      rows.sort((a, b) => ((a[sortBy] ?? "") < (b[sortBy] ?? "") ? -1 : (a[sortBy] ?? "") > (b[sortBy] ?? "") ? 1 : 0) * direction);
      const limit = Number(params.get("limit") || 10), page = Number(params.get("page") || 1);
      const count = status => all.filter(row => row.status === status).length;
      return res.end(JSON.stringify({ success: true, message: "OK", data: {
        meta: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) },
        summary: {
          totalDonations: count("COMPLETED"), totalAssigned: all.length, totalCompleted: count("COMPLETED"),
          totalCancelled: count("CANCELLED"), totalActive: count("ASSIGNED"), isAvailable: donorState.isAvailable ?? !empty,
          lastDonationDate: completedAt ?? (empty ? null : "2026-01-13T00:00:00.000Z"),
          nextEligibleDate: completedAt ? new Date(Date.parse(completedAt) + 90 * 86400000).toISOString() : empty ? null : "2026-04-13T00:00:00.000Z",
          isEligibleNow: !completedAt, daysUntilEligible: completedAt ? 90 : 0,
        },
        donations: rows.slice((page - 1) * limit, page * limit),
      } }));
    }
    if (req.url?.startsWith("/api/v1/blood-requests/mine?")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (!["recipient-access", "recipient-second", "fixture-access"].includes(token)) {
        res.statusCode = 401;
        return res.end(JSON.stringify({ success: false, message: "Unauthorized" }));
      }
      if (homeMode === "slow") await new Promise(resolve => setTimeout(resolve, 2000));
      if (["error", "recipient-forbidden"].includes(homeMode)) {
        res.statusCode = homeMode === "error" ? 503 : 403;
        return res.end(JSON.stringify({ success: false, message: "Unavailable" }));
      }
      const empty = homeMode === "empty" || token === "recipient-second";
      let result = empty ? [] : [0, 1, 2].map(index => ({
        id: `550e8400-e29b-41d4-a716-44665544000${index}`,
        patientName: edits[`550e8400-e29b-41d4-a716-44665544000${index}`]?.patientName ?? `Owned patient ${index + 1}`, bloodGroup: "O_POSITIVE",
        unitsNeeded: 2, unitsFulfilled: 0, hospitalName: "Owned hospital", hospitalAddress: "Dhaka",
        urgency: "URGENT", status: "OPEN", createdAt: "2026-11-18T00:00:00.000Z", updatedAt: "2026-11-18T00:00:00.000Z",
      }));
      result = result.filter(row => !edits[row.id]?.deleted);
      if (homeMode === "owned-pagination") {
        const params = new URL(req.url, "http://fixture.test").searchParams;
        requestQueries.push(Object.fromEntries(params));
        result = empty ? [] : Array.from({ length: 12 }, (_, index) => ({
          ...result[0], id: `550e8400-e29b-41d4-a716-${String(index + 1).padStart(12, "0")}`,
          patientName: `Owned patient ${index + 1}`, status: index < 7 ? "OPEN" : "FULFILLED",
          unitsNeeded: index + 1, createdAt: new Date(Date.UTC(2026, 0, index + 1)).toISOString(),
        }));
        result = result.filter(row => ["status", "bloodGroup", "urgency"].every(key => !params.get(key) || row[key] === params.get(key)) && (!params.get("searchTerm") || row.patientName.toLowerCase().includes(params.get("searchTerm").toLowerCase())));
        const sortBy = params.get("sortBy") || "createdAt";
        const direction = params.get("sortOrder") === "asc" ? 1 : -1;
        result.sort((a, b) => (a[sortBy] < b[sortBy] ? -1 : a[sortBy] > b[sortBy] ? 1 : 0) * direction);
        const total = result.length, limit = Number(params.get("limit") || 10), page = Number(params.get("page") || 1);
        return res.end(JSON.stringify({ success: true, message: "OK", data: {
          meta: { page, limit, total, totalPages: Math.ceil(total / limit) }, result: result.slice((page - 1) * limit, page * limit),
          summary: { total: empty ? 0 : 12, open: empty ? 0 : 7, matched: 0, fulfilled: empty ? 0 : 5, cancelled: 0 },
        } }));
      }
      return res.end(JSON.stringify({ success: true, message: "OK", data: {
        meta: { page: 1, limit: 3, total: empty ? 0 : 12, totalPages: empty ? 0 : 4 }, result,
        summary: empty ? { total: 0, open: 0, matched: 0, fulfilled: 0, cancelled: 0 }
          : { total: 12, open: 5, matched: 2, fulfilled: 3, cancelled: 2 },
      } }));
    }
    if (req.url?.startsWith("/__stripe/checkout")) {
      res.setHeader("Content-Type", "text/html");
      return res.end("<!doctype html><title>Stripe test checkout</title><h1>Stripe test checkout</h1>");
    }
    if (/^\/api\/v1\/payments\/(mine\?|[0-9a-f-]{36}(\/cancel)?$)/.test(req.url || "")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const reply = (code, data, message = "OK") => { res.statusCode = code; return res.end(JSON.stringify(code < 400 ? { success: true, message, data } : { success: false, message, errors: [] })); };
      if (!["recipient-access", "recipient-second", "admin-access"].includes(token)) return reply(token ? 403 : 401, null, "Denied");
      if (homeMode === "pay-history-error") return reply(503, null, "Unavailable");
      const url = new URL(req.url, "http://fixture.test");
      const own = token === "recipient-access" ? paymentRecords() : [];
      if (url.pathname.endsWith("/mine")) {
        const params = url.searchParams;
        paymentQueries.push(Object.fromEntries(params));
        let rows = homeMode === "pay-history-empty" ? [] : own.filter(row => !params.get("status") || row.status === params.get("status"));
        rows = sortRows(rows, params, ["createdAt", "amountMinor", "status"]);
        const limit = Number(params.get("limit")), page = Number(params.get("page"));
        return reply(200, { meta: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) }, result: rows.slice((page - 1) * limit, page * limit).map(row => ({ ...row, payerId: "never-expose" })) });
      }
      const id = url.pathname.split("/")[4];
      const row = paymentRecords().find(item => item.id === id);
      if (!row) return reply(404, null, "Payment record not found");
      if (token !== "admin-access" && !own.some(item => item.id === id)) return reply(403, null, "You do not have permission to view this payment record");
      if (req.method === "POST") {
        paymentCancels.push({ id, token });
        if (homeMode === "pay-cancel-outage") return reply(502, null, "Gateway unavailable");
        // Like the backend: a session Stripe reports as paid is completed, never cancelled.
        if (row.status === "PENDING") paymentOverrides[id] = homeMode === "pay-cancel-paid" ? "COMPLETED" : "CANCELLED";
        return reply(200, { outcome: "x", payment: { ...paymentRecords().find(item => item.id === id), payerId: "never-expose" } });
      }
      return reply(200, { ...row, payer: { email: "never-expose@example.com" }, payerId: "never-expose" });
    }
    if (req.method === "POST" && req.url === "/api/v1/payments/stripe/checkout") {
      let text = ""; for await (const chunk of req) text += chunk;
      const body = text ? JSON.parse(text) : {};
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const key = req.headers["idempotency-key"];
      paymentCalls.push({ token, key, body });
      const reject = (code, message, errors = []) => { res.statusCode = code; return res.end(JSON.stringify({ success: false, message, errors })); };
      if (!["recipient-access", "admin-access"].includes(token)) return reject(403, "You do not have permission to access this resource");
      if (typeof key !== "string" || !/^[A-Za-z0-9_-]{16,64}$/.test(key)) return reject(400, "A valid Idempotency-Key header is required");
      if (!/^\d{1,6}(\.\d{1,2})?$/.test(String(body.amount)) || Number(body.amount) < 10 || Number(body.amount) > 500000) {
        return reject(400, "Validation Error", [{ field: "body.amount", message: "Amount must be a BDT value between 10.00 and 500,000.00" }]);
      }
      await new Promise(resolve => setTimeout(resolve, 400));
      const existing = paymentAttempts.get(`${token}:${key}`);
      const summary = (status, n) => ({ id: `c50e8400-e29b-41d4-a716-${String(n).padStart(12, "0")}`, requestId: body.requestId, status, paymentMethod: "STRIPE", currency: "BDT", amount: Number(body.amount).toFixed(2), paymentId: `cs_test_FX${n}`, createdAt: "2026-11-26T00:00:00.000Z", payer: { email: "never-expose" } });
      if (existing) {
        if (existing.requestId !== body.requestId || existing.amount !== body.amount) return reject(422, "This Idempotency-Key was already used with a different request or amount");
        res.statusCode = 200;
        return res.end(JSON.stringify({ success: true, message: "Payment attempt already exists", data: existing.result }));
      }
      if (homeMode === "pay-unavailable") return reject(503, "Payments are temporarily unavailable");
      if (homeMode === "pay-garbled") return res.end("not json");
      const n = paymentAttempts.size + 1;
      if (homeMode === "pay-fail") {
        paymentAttempts.set(`${token}:${key}`, { requestId: body.requestId, amount: body.amount, result: { payment: summary("FAILED", n), checkoutUrl: null } });
        return reject(502, "The payment gateway could not start checkout. Please try again.");
      }
      const result = homeMode === "pay-preparing"
        ? { payment: summary("PENDING", n), checkoutUrl: null }
        : homeMode.startsWith("pay-untrusted")
          ? { payment: summary("PENDING", n), checkoutUrl: homeMode === "pay-untrusted-api" ? "http://127.0.0.1:13035/anything" : "https://checkout.stripe.com.evil.example.com/pay" }
          : { payment: summary("PENDING", n), checkoutUrl: `http://localhost:13035/__stripe/checkout?session=cs_test_FX${n}` };
      paymentAttempts.set(`${token}:${key}`, { requestId: body.requestId, amount: body.amount, result });
      res.statusCode = 201;
      return res.end(JSON.stringify({ success: true, message: "Stripe checkout started successfully", data: result }));
    }
    if (req.method === "POST" && /^\/api\/v1\/blood-requests\/[^/]+\/accept$/.test(req.url || "")) {
      let text = ""; for await (const chunk of req) text += chunk;
      const body = text ? JSON.parse(text) : {};
      const token = donorToken(req);
      const requestId = req.url.split("/").at(-2);
      acceptCalls.push({ requestId, ...body });
      const reject = (code, message, errors = []) => { res.statusCode = code; return res.end(JSON.stringify({ success: false, message, errors })); };
      if (!["donor-access", "donor-empty", "fixture-access"].includes(token)) return reject(403, "You do not have permission to access this resource");
      await new Promise(resolve => setTimeout(resolve, 500));
      const modes = {
        "accept-unavailable": [400, "You are currently marked as unavailable for donations."],
        "accept-cooldown": [400, "Medical cooldown in effect: You last donated blood 10 days ago. You must wait 80 more days before donating again."],
        "accept-incompatible": [400, "Your blood group (A_POSITIVE) is not biologically compatible with this request (O_POSITIVE)."],
        "accept-closed": [409, "This blood request has already been fulfilled or closed by other donors."],
        "accept-duplicate": [409, "You have already accepted this blood request."],
        "accept-profile": [403, "You must set up your donor profile before accepting blood requests."],
        "accept-error": [503, "Unavailable"],
      };
      if (modes[homeMode]) return reject(...modes[homeMode]);
      if (homeMode === "accept-field") return reject(400, "Validation Error", [{ field: "body.notes", message: "Notes cannot exceed 500 characters" }]);
      const index = [0, 1, 2, 3].find(value => requestId === `550e8400-e29b-41d4-a716-44665544000${value}`);
      if (index === undefined) return reject(404, "Blood request not found");
      if (index >= 2) return reject(409, "This blood request has already been fulfilled or closed by other donors.");
      if (donorAssignments.some(row => row.token === token && row.requestId === requestId && row.status !== "CANCELLED")) return reject(409, "You have already accepted this blood request.");
      const id = historyId(900 + donorAssignments.length);
      const now = new Date().toISOString();
      donorAssignments.unshift({
        token, id, requestId, status: "ASSIGNED", notes: body.notes ?? null, completedAt: null, createdAt: now, updatedAt: now,
        request: { id: requestId, patientName: `${["OPEN", "MATCHED"][index]} patient`, bloodGroup: "O_POSITIVE", unitsNeeded: 2, unitsFulfilled: 1,
          hospitalName: "Preview hospital", hospitalAddress: "Dhaka", urgency: "URGENT", status: "MATCHED", createdAt: "2026-11-18T00:00:00.000Z" },
      });
      res.statusCode = 201;
      return res.end(JSON.stringify({ success: true, message: "Blood request accepted", data: { id, requestId, status: "ASSIGNED", donor: { email: "never-expose", phone: "never-expose" }, request: { contactNumber: "never-expose" } } }));
    }
    if (/^\/api\/v1\/blood-requests\/[^/]+\/workspace$/.test(req.url || "")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const id = req.url.split("/").at(-2);
      const index = [0, 1, 2, 3].find(value => id === `550e8400-e29b-41d4-a716-44665544000${value}`);
      const status = homeMode === "error" ? 503 : homeMode === "recipient-forbidden" ? 403 : !["recipient-access", "admin-access"].includes(token) || index === undefined || edits[id]?.deleted ? 404 : 200;
      if (homeMode === "slow") await new Promise(resolve => setTimeout(resolve, 1500));
      res.statusCode = status;
      if (status !== 200) return res.end(JSON.stringify({ success: false, message: "Request unavailable" }));
      const timestamp = "2026-11-18T00:00:00.000Z";
      return res.end(JSON.stringify({ success: true, message: "OK", data: {
        id, requesterId: "650e8400-e29b-41d4-a716-446655440000", patientName: "Owner detail patient",
        bloodGroup: "O_POSITIVE", unitsNeeded: 2, unitsFulfilled: index === 2 ? 2 : 0,
        hospitalName: "Owned hospital", hospitalAddress: "Dhaka", latitude: 0, longitude: 90.41,
        urgency: "URGENT", status: ["OPEN", "MATCHED", "FULFILLED", "CANCELLED"][index],
        contactNumber: "PRIVATE-OWNER-CONTACT", notes: "Private request note", createdAt: timestamp, updatedAt: timestamp,
        ...edits[id], requester: { password: "never-expose" },
        assignments: homeMode === "empty" ? [] : ["ASSIGNED", "COMPLETED", "CANCELLED"].map((status, i) => ({
          id: `750e8400-e29b-41d4-a716-44665544000${i}`, donorId: `850e8400-e29b-41d4-a716-44665544000${i}`,
          status, notes: i === 0 ? "Private assignment note" : null, completedAt: i === 1 ? timestamp : null,
          createdAt: timestamp, updatedAt: timestamp, ...edits[`750e8400-e29b-41d4-a716-44665544000${i}`],
          donor: { id: `850e8400-e29b-41d4-a716-44665544000${i}`, name: `Assigned donor ${i + 1}`,
            phone: i === 1 ? "DONOR-FALLBACK-CONTACT" : null,
            donorProfile: i === 0 ? { bloodGroup: "O_POSITIVE", phone: "DONOR-PROFILE-CONTACT" } : null,
            email: "NEVER-RENDER-EMAIL", password: "never-expose",
          },
        })),
      } }));
    }
    if (req.url?.includes("/matching-donors")) {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      const status = token !== "recipient-access" || homeMode === "matching-denied" ? 404 : homeMode === "matching-error" ? 503 : 200;
      res.statusCode = status;
      if (status !== 200) return res.end(JSON.stringify({ success: false, message: "Matching unavailable" }));
      const query = new URL(req.url, "http://fixture.test").searchParams;
      requestQueries.push(Object.fromEntries(query));
      let donors = [0, 5, null].map((distanceKm, index) => ({ donorUserId: `850e8400-e29b-41d4-a716-44665544000${index}`,
        name: `Matching donor ${index + 1}`, phone: index === 0 ? "MATCH-CONTACT" : null, bloodGroup: "O_POSITIVE", distanceKm, totalDonations: index,
        email: "MATCH-PRIVATE-EMAIL", latitude: 23.81, longitude: 90.41,
      }));
      if (homeMode === "matching-empty") donors = [];
      if (query.has("maxDistanceKm")) donors = donors.filter(donor => donor.distanceKm !== null && donor.distanceKm <= Number(query.get("maxDistanceKm")));
      return res.end(JSON.stringify({ success: true, message: "OK", data: { compatibleBloodGroups: ["O_POSITIVE", "O_NEGATIVE"], totalMatchingDonors: donors.length, donors } }));
    }
    if (req.url?.startsWith("/api/v1/blood-requests/")) {
      if (homeMode === "offline") return res.destroy();
      if (homeMode === "slow") await new Promise((resolve) => setTimeout(resolve, 2000));
      const id = req.url.split("/").at(-1);
      const index = [0, 1, 2, 3].find(value => id === `550e8400-e29b-41d4-a716-44665544000${value}`);
      if (homeMode === "error" || index === undefined) {
        res.statusCode = homeMode === "error" ? 503 : 404;
        return res.end(JSON.stringify({ success: false, message: "Request unavailable" }));
      }
      const status = ["OPEN", "MATCHED", "FULFILLED", "CANCELLED"][index];
      return res.end(JSON.stringify({ success: true, message: "OK", data: {
        id, patientName: `${status} patient`, bloodGroup: "O_POSITIVE",
        unitsNeeded: 2, unitsFulfilled: 0, hospitalName: "Preview hospital",
        hospitalAddress: "Dhaka", urgency: "URGENT", status,
        createdAt: "2026-11-18T00:00:00.000Z", updatedAt: "2026-11-18T00:00:00.000Z",
        contactNumber: "PRIVATE-CONTACT-SENTINEL", notes: "PRIVATE-NOTES-SENTINEL",
        requester: { email: "PRIVATE-EMAIL-SENTINEL" }, assignments: ["PRIVATE-ASSIGNMENT-SENTINEL"],
      } }));
    }
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    calls.push({ path: req.url, method: req.method, body });
    function send(data, status = 200) {
      res.statusCode = status;
      res.end(
        JSON.stringify(
          status >= 400
            ? { success: false, message: data?.message ?? "Rejected", errors: data?.errors ?? [] }
            : { success: true, message: "OK", data },
        ),
      );
    }
    if (req.url === "/api/v1/auth/logout") return send(null, 503);
    if (req.url === "/api/v1/blood-requests" && req.method === "POST") {
      if (homeMode === "create-field") return send({ message: "Validation Error", errors: [{ field: "body.contactNumber", message: "Check this contact number" }] }, 400);
      if (homeMode === "error") return send(null, 503);
      await new Promise(resolve => setTimeout(resolve, 500));
      return send({ id: "550e8400-e29b-41d4-a716-446655440000", requester: { password: "never-expose" } }, 201);
    }
    if (req.url === "/api/v1/auth/login") {
      if (body.email === "wrong@example.com")
        return send({ message: "Invalid email or password", errors: [] }, 401);
      const demoRoles = {
        "admin@bloodemergency.org": "ADMIN",
        "donor@bloodemergency.org": "DONOR",
        "recipient@bloodemergency.org": "RECIPIENT",
        "demo-admin@example.test": "ADMIN",
        "demo-donor@example.test": "DONOR",
        "demo-recipient@example.test": "RECIPIENT",
      };
      const role = demoRoles[body.email] || "DONOR";
      const demoPasswords = {
        "admin@bloodemergency.org": "Admin@123456",
        "donor@bloodemergency.org": "Donor@123456",
        "recipient@bloodemergency.org": "Recipient@123456",
      };
      if (demoPasswords[body.email] && body.password !== demoPasswords[body.email])
        return send({ message: "Invalid email or password", errors: [] }, 401);
      const accessToken = role === "ADMIN" ? "admin-access" : role === "RECIPIENT" ? "recipient-access" : "fixture-access";
      authenticatedName = "Fixture";
      authenticatedRole = role;
      return send({
        user: {
          id: `fixture-${role.toLowerCase()}`,
          name: "Fixture",
          email: body.email,
          role,
          status: "ACTIVE",
        },
        accessToken,
        refreshToken: "fixture-refresh",
      });
    }
    if (req.url === "/api/v1/auth/register") {
      if (body.email === "exists@example.com")
        return send({ message: "User with this email already exists", errors: [] }, 409);
      const role = body.role || "RECIPIENT";
      authenticatedName = body.name;
      authenticatedRole = role;
      return send({
        user: {
          id: `fixture-${role.toLowerCase()}`,
          name: body.name,
          email: body.email,
          role,
          status: "ACTIVE",
        },
        accessToken: "fixture-access",
        refreshToken: "fixture-refresh",
      });
    }
    if (req.url === "/api/v1/auth/refresh-token") {
      if (!body.refreshToken?.endsWith("-refresh")) return send(null, 401);
      return send({
        accessToken: body.refreshToken.replace("-refresh", "-access"),
        refreshToken: body.refreshToken,
      });
    }
    if (req.method === "PATCH" && req.url === "/api/v1/users/donor-profile") {
      const patch = body;
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      donorPatches.push(patch);
      if (!["donor-access", "donor-empty"].includes(token)) { res.statusCode = 403; return res.end(JSON.stringify({ success: false, message: "Only donors can manage a donor profile", errors: [] })); }
      await new Promise(resolve => setTimeout(resolve, 600));
      if (homeMode === "donor-profile-error") { res.statusCode = 503; return res.end(JSON.stringify({ success: false, message: "Unavailable" })); }
      if (homeMode === "donor-profile-denied") { res.statusCode = 403; return res.end(JSON.stringify({ success: false, message: "Access denied", errors: [] })); }
      if (homeMode === "donor-profile-field") { res.statusCode = 400; return res.end(JSON.stringify({ success: false, message: "Validation Error", errors: [{ field: "body.latitude", message: "Latitude is outside the supported area" }] })); }
      donorEdits[token] = { ...donorEdits[token], ...patch };
      return res.end(JSON.stringify({ success: true, message: "OK", data: { ...donorBase(token), ...donorEdits[token], userId: "never-expose" } }));
    }
    if (req.url === "/api/v1/users/me") {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (token === "fixture-blocked") return send(null, 403);
      if (blockedTokens.has(token)) return send(null, 403);
      const roles = {
        "fixture-access": "DONOR",
        "admin-access": "ADMIN",
        "recipient-access": "RECIPIENT",
        "recipient-second": "RECIPIENT",
        "donor-empty": "DONOR",
        "donor-access": "DONOR",
      };
      const role = token === "fixture-access" ? authenticatedRole : roles[token];
      if (!role) return send(null, 401);
      if (req.method === "PATCH") {
        if (homeMode === "profile-field") return send({ message: "Validation Error", errors: [{ field: "body.name", message: "Name is not allowed" }] }, 400);
        if (homeMode === "profile-error") return send(null, 503);
        await new Promise(resolve => setTimeout(resolve, 350));
        if (token?.startsWith("recipient-")) profileEdits[token] = { ...profileEdits[token], ...body };
      }
      return send({
        ...(token?.startsWith("recipient-") ? { phone: "01700000000", address: "Dhaka", ...profileEdits[token] } : {}),
        id: token === "recipient-second" ? "fixture-recipient-second" : `fixture-${role.toLowerCase()}`,
        name: profileEdits[token]?.name ?? authenticatedName,
        email: "fixture@example.com",
        role,
        status: "ACTIVE",
        password: "never-expose",
        donorProfile: token?.startsWith("donor-") ? { ...donorBase(token), ...donorEdits[token] } : { private: true },
      });
    }
    send(null, 404);
  })
  .listen(13035, "127.0.0.1");
