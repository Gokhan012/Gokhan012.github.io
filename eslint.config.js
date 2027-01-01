import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["legacy/", "build/", "build-dev/", ".react-router/", "playwright-report/", "test-results/"] },
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,
  {
    files: ["src/**/*.{ts,tsx}", "admin/ui/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended],
  },
);
