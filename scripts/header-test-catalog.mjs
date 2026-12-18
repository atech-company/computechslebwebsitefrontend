import { createServer } from "node:http";
createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("X-WP-Total", "0");
  res.setHeader("X-WP-TotalPages", "1");
  res.end("[]");
}).listen(3101, "127.0.0.1");
