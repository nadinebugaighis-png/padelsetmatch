// Handler unit tests need the original functions, not TanStack's SSR RPC transform.
export default {
  resolve: { alias: { "@": new URL("../src", import.meta.url).pathname } },
};