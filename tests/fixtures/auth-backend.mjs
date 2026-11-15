import http from "node:http";
const calls = [];
const user = {
  id: "fixture-user",
  name: "Fixture",
  email: "fixture@example.com",
  role: "DONOR",
  status: "ACTIVE",
  password: "never-expose",
  donorProfile: { private: true },
};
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
        user,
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
    if (req.url === "/api/v1/users/me")
      return req.headers.authorization === "Bearer fixture-access"
        ? send(user)
        : send(null, 401);
    send(null, 404);
  })
  .listen(13035, "127.0.0.1");
