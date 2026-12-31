import { compute } from "./Demo";
test("console parses quantities and rejects unsupported syntax", () => {
  expect(compute("C6H12O6")).toBe("180.156 g/mol");
  expect(compute("NaCl")).toBe("58.440 g/mol");
  expect(compute("H2O!")).toMatch(/Unsupported/);
});
