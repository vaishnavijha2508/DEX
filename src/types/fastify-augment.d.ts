// src/types/fastify-augment.d.ts
import "fastify";

declare module "fastify" {
  // Extend route options to include websocket flag
  interface RouteShorthandOptions {
    websocket?: boolean;
  }
}
