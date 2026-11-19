// Builds the Spring Boot backend and copies the jar into src-tauri/resources
// so `tauri build` can bundle it into the installer.
import { execSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const backendDir = path.resolve(root, "..", "..", "backend")
const targetDir = path.join(backendDir, "target")
const outDir = path.join(root, "src-tauri", "resources", "backend")

execSync("mvn -q -DskipTests package", { cwd: backendDir, stdio: "inherit", shell: true })

const jar = fs
  .readdirSync(targetDir)
  .find((name) => name.endsWith(".jar") && !name.endsWith("-plain.jar") && !name.endsWith(".original"))
if (!jar) throw new Error(`No backend jar found in ${targetDir}`)

fs.mkdirSync(outDir, { recursive: true })
fs.copyFileSync(path.join(targetDir, jar), path.join(outDir, "autocare-backend.jar"))
console.log(`Bundled ${jar} -> src-tauri/resources/backend/autocare-backend.jar`)
