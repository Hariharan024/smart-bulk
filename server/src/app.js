import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config.js";
import { plain } from "./lib/json.js";
import { AppError } from "./lib/http.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { communitiesRouter } from "./routes/communities.js";
import { catalogRouter } from "./routes/catalog.js";
import { cartRouter } from "./routes/cart.js";
import { ordersRouter } from "./routes/orders.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { addressesRouter } from "./routes/addresses.js";
import { servicesRouter } from "./routes/services.js";
import { adminRouter } from "./routes/admin.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const allowLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      if (config.corsOrigins.includes(origin) || (!config.isProduction && allowLocal)) {
        return callback(null, true);
      }
      callback(new AppError(403, "This origin is not allowed by CORS."));
    },
  })
);
app.use(express.json({ limit: "200kb" }));

// Serialize Prisma decimals as numbers and dates as ISO strings everywhere.
app.use((req, res, next) => {
  const send = res.json.bind(res);
  res.json = (body) => send(plain(body));
  next();
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "smart-bulk-api", time: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/communities", communitiesRouter);
app.use("/api", catalogRouter);
app.use("/api/cart", cartRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/campaigns", campaignsRouter);
app.use("/api/addresses", addressesRouter);
app.use("/api/services", servicesRouter);
app.use("/api/admin", adminRouter);

app.use(notFound);
app.use(errorHandler);
