# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Running Quorb

Run `run.bat` to start the API and the website. The **Admin** dashboard is embedded from the site navigation. Open **Account** to reach the user dashboard, or **Merchant** to open the seller dashboard (available to merchant profiles). All three dashboards stay inside Quorb and follow its light/dark theme.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
