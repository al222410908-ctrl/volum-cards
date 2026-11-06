import type { Plugin } from "vite";
import { handleApiRequest } from "./api";

export function volumApiVitePlugin(): Plugin {
  return {
    name: "volum-backend-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) {
          return next();
        }

        try {
          const protocol = req.headers["x-forwarded-proto"] || "http";
          const host = req.headers.host || "localhost:3000";
          const fullUrl = `${protocol}://${host}${req.url}`;

          // Leer el body si es POST / PATCH
          let bodyBuffer = Buffer.alloc(0);
          if (req.method !== "GET" && req.method !== "HEAD") {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
            }
            bodyBuffer = Buffer.concat(chunks);
          }

          const webRequest = new Request(fullUrl, {
            method: req.method,
            headers: req.headers as Record<string, string>,
            body: req.method !== "GET" && req.method !== "HEAD" && bodyBuffer.length > 0 ? bodyBuffer : undefined,
          });

          const webResponse = await handleApiRequest(webRequest);

          res.statusCode = webResponse.status;
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });

          if (webResponse.body) {
            const reader = webResponse.body.getReader();
            const pump = async () => {
              const { done, value } = await reader.read();
              if (done) {
                res.end();
                return;
              }
              res.write(value);
              await pump();
            };
            await pump();
          } else {
            res.end();
          }
        } catch (err) {
          console.error("[API Middleware Error]:", err);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: false, error: "Internal Server Error" }));
        }
      });
    },
  };
}
