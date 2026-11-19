I have an existing React + TypeScript frontend that interacts with a Spring Boot backend. I want to package this into a native Windows desktop app using **Tauri (v2)**. 

Please guide me step-by-step or write the configuration files needed to set this up. Here are the project details:
- **Frontend Framework:** React + TypeScript (using Vite as the bundler)
- **Backend Connection:** My React app fetches data from a remote Spring Boot API endpoint (or configurable environment variable).
- **Target OS:** Windows (`.exe` / installer package)

Please provide:
1. The exact terminal commands to initialize Tauri inside my existing React-Vite project.
2. The necessary configuration updates in `tauri.conf.json` (such as window title, width, height, and security/CSP settings to allow fetching data from my backend API URL).
3. Any required modifications to `package.json` scripts to build both the web assets and the Tauri desktop app concurrently.
4. Instructions on how to build and output the final Windows executable installer.