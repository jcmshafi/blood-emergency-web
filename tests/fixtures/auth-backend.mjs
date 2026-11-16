import http from "node:http";
const calls = [];
http
  .createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/health") return res.end("{}");
    if (req.url === "/__calls") return res.end(JSON.stringify(calls));
    let text = "";
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : {};
    calls.push({ path: req.url, method: req.method, body });
    function send(data, status = 200) {
      res.statusCode = status;
      res.end(
        JSON.stringify(
          status >= 400
            ? { success: false, message: "Rejected", errors: [] }
            : { success: true, message: "OK", data },
        ),
      );
    }
    if (req.url === "/api/v1/auth/logout") return send(null, 503);
    if (req.url === "/api/v1/auth/login" || req.url === "/api/v1/auth/register")
      return send({
        user: {
          id: "fixture-donor",
          name: "Fixture",
          email: "fixture@example.com",
          role: "DONOR",
          status: "ACTIVE",
        },
        accessToken: "fixture-access",
        refreshToken: "fixture-refresh",
      });
    if (req.url === "/api/v1/auth/refresh-token") {
      if (body.refreshToken !== "fixture-refresh") return send(null, 401);
      return send({
        accessToken: "fixture-access",
        refreshToken: "fixture-refresh",
      });
    }
    if (req.url === "/api/v1/users/me") {
      const token = req.headers.authorization?.replace(/^Bearer /, "");
      if (token === "fixture-blocked") return send(null, 403);
      const roles = {
        "fixture-access": "DONOR",
        "admin-access": "ADMIN",
        "recipient-access": "RECIPIENT",
      };
      const role = roles[token];
      if (!role) return send(null, 401);
      return send({
        id: `fixture-${role.toLowerCase()}`,
        name: "Fixture",
        email: "fixture@example.com",
        role,
        status: "ACTIVE",
        password: "never-expose",
        donorProfile: { private: true },
      });
    }
    send(null, 404);
  })
  .listen(13035, "127.0.0.1");
