import "dotenv/config";
import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { registerSocketHandlers } from "./src/server/socket";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);
const hostname = "localhost";

const httpServer = createServer((req, res) => {
  void handle(req, res);
});
const app = next({ dev, hostname, port, httpServer });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const io = new Server(httpServer);
  registerSocketHandlers(io);
  httpServer.listen(port, () => {
    console.log(`> Pixel Office on http://${hostname}:${port} (${dev ? "dev" : "production"})`);
  });
});