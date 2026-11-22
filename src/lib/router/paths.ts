// The router balance address on this host. Its own module so the browser can read it without
// bundling the server relay (relay.ts) and the Buffer polyfill that came with it.
export const ROUTER_BALANCE_PATH = "/api/router/customers/balance";
