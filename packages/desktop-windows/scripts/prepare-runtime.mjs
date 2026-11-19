// Gathers the runtimes the desktop app ships with, so the target computer
// needs neither Java nor MySQL installed:
//   src-tauri/resources/jre/    trimmed Java runtime built with jlink
//   src-tauri/resources/mysql/  minimal MySQL server (mysqld, mysqladmin, DLLs, share, ICU data)
//
// Sources (override with env vars):
//   JAVA_HOME   JDK 21+ that contains bin/jlink   (default: the JDK of `java` on PATH)
//   MYSQL_HOME  MySQL 8.4 server install           (default: C:\Program Files\MySQL\MySQL Server 8.4)
//
// Existing outputs are reused; pass --force to rebuild them.
import { execFileSync, spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const resources = path.join(root, "src-tauri", "resources")
const force = process.argv.includes("--force")
const exe = process.platform === "win32" ? ".exe" : ""

// Modules a Spring Boot + Hibernate + MySQL Connector/J app needs at runtime.
const WANTED_MODULES = [
  "java.base", "java.compiler", "java.desktop", "java.instrument", "java.logging",
  "java.management", "java.naming", "java.net.http", "java.prefs", "java.rmi",
  "java.scripting", "java.security.jgss", "java.security.sasl", "java.sql",
  "java.transaction.xa", "java.xml", "jdk.charsets", "jdk.crypto.cryptoki", "jdk.crypto.ec",
  "jdk.jfr", "jdk.localedata", "jdk.management", "jdk.naming.dns", "jdk.net",
  "jdk.unsupported", "jdk.zipfs",
]

/** Runs a command and returns stdout+stderr (java prints -XshowSettings to stderr). */
function run(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: "utf8" })
  if (result.error) throw result.error
  return `${result.stdout ?? ""}${result.stderr ?? ""}`
}

function javaHome() {
  if (process.env.JAVA_HOME) return process.env.JAVA_HOME
  const match = /java\.home = (.+)/.exec(run("java", ["-XshowSettings:properties", "-version"]))
  if (!match) throw new Error("Could not find the JDK; set JAVA_HOME")
  return match[1].trim()
}

function buildJre() {
  const out = path.join(resources, "jre")
  if (fs.existsSync(path.join(out, "bin", `java${exe}`)) && !force) {
    console.log("Java runtime already present (use --force to rebuild)")
    return
  }
  fs.rmSync(out, { recursive: true, force: true })

  const home = javaHome()
  const java = path.join(home, "bin", `java${exe}`)
  const jlink = path.join(home, "bin", `jlink${exe}`)
  if (!fs.existsSync(jlink)) throw new Error(`jlink not found at ${jlink}; set JAVA_HOME to a JDK 21+`)

  const available = new Set(
    run(java, ["--list-modules"])
      .split(/\r?\n/)
      .map((line) => line.split("@")[0].trim())
      .filter(Boolean),
  )
  const modules = WANTED_MODULES.filter((name) => available.has(name))

  execFileSync(jlink, [
    "--add-modules", modules.join(","),
    "--include-locales", "en",
    "--strip-debug", "--no-header-files", "--no-man-pages",
    "--output", out,
  ], { stdio: "inherit" })
  console.log(`Built Java runtime from ${home} -> src-tauri/resources/jre`)
}

function copyMysql() {
  const out = path.join(resources, "mysql")
  if (fs.existsSync(path.join(out, "bin", `mysqld${exe}`)) && !force) {
    console.log("MySQL server already present (use --force to rebuild)")
    return
  }
  fs.rmSync(out, { recursive: true, force: true })

  const home = process.env.MYSQL_HOME || "C:\\Program Files\\MySQL\\MySQL Server 8.4"
  const bin = path.join(home, "bin")
  if (!fs.existsSync(path.join(bin, `mysqld${exe}`))) {
    throw new Error(`mysqld not found in ${bin}; set MYSQL_HOME to a MySQL 8.4 server install`)
  }

  fs.mkdirSync(path.join(out, "bin"), { recursive: true })
  for (const name of fs.readdirSync(bin)) {
    const keep =
      name === `mysqld${exe}` ||
      name === `mysqladmin${exe}` ||
      (name.endsWith(".dll") && !name.endsWith("-debug.dll"))
    if (keep) fs.copyFileSync(path.join(bin, name), path.join(out, "bin", name))
  }
  fs.cpSync(path.join(home, "share"), path.join(out, "share"), { recursive: true })
  const icu = path.join(home, "lib", "private")
  if (fs.existsSync(icu)) fs.cpSync(icu, path.join(out, "lib", "private"), { recursive: true })
  for (const license of ["LICENSE", "README"]) {
    const file = path.join(home, license)
    if (fs.existsSync(file)) fs.copyFileSync(file, path.join(out, license))
  }
  console.log(`Copied MySQL server from ${home} -> src-tauri/resources/mysql`)
}

fs.mkdirSync(resources, { recursive: true })
buildJre()
copyMysql()
