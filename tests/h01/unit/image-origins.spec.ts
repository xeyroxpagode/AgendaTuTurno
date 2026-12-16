import { expect, it } from "vitest";
import { legacyImageOrigins } from "../../../apps/web/src/lib/image-origins";

it("CSP autoriza únicamente los orígenes HTTPS exactos del catálogo histórico", () => {
  expect(legacyImageOrigins("https://media.example.test/, https://media.example.test:443, https://foto.example.test:8443")).toEqual([
    "https://media.example.test", "https://foto.example.test:8443",
  ]);
  expect(legacyImageOrigins("https:,https://*.example.test,https://%2a.example.test,http://media.example.test,https://user:pass@media.example.test,https://media.example.test/private,https://media.example.test/?token=x")).toEqual([]);
  expect(legacyImageOrigins(undefined)).toEqual([]);
});
