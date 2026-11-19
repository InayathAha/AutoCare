//! Starts the bundled backend (and, by default, a private MySQL server) when the
//! desktop app opens, and stops them when the app exits. The target computer
//! needs neither Java nor MySQL installed.
//!
//! - Java: the bundled runtime in `resources/jre` (falls back to `JAVA_HOME`/`PATH`).
//! - Database: a private MySQL 8.4 server from `resources/mysql`, listening only on
//!   127.0.0.1:3307, with its data in `%LOCALAPPDATA%\com.autocare.desktop\mysql-data`.
//!   On first run it creates the `autocare` database and a user with a random
//!   password (kept in `mysql-credentials.txt` next to the data folder).
//! - To use an existing MySQL server instead, set `spring.datasource.url` (and
//!   username/password) in `%APPDATA%\com.autocare.desktop\backend.properties`, or the
//!   `MYSQL_URL` environment variable.
//! - If something already listens on the backend port (e.g. `mvn spring-boot:run`),
//!   nothing is launched.
//! - Logs: `%LOCALAPPDATA%\com.autocare.desktop\logs\backend.log` and `mysql.log`.

use std::collections::hash_map::RandomState;
use std::fs::{self, File};
use std::hash::{BuildHasher, Hasher};
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Manager, path::BaseDirectory};

const BACKEND_PORT: u16 = 8080;
const MYSQL_PORT: u16 = 3307;
const MYSQL_DATABASE: &str = "autocare";
const MYSQL_USER: &str = "autocare";

const JAR_RESOURCE: &str = "backend/autocare-backend.jar";
const JRE_RESOURCE: &str = "jre";
const MYSQL_RESOURCE: &str = "mysql";

const PROPERTIES_TEMPLATE: &str = "\
# AutoCare backend settings for the desktop app.
# By default AutoCare uses its own built-in MySQL server; nothing needs to be set here.
#
# To use an existing MySQL server instead, uncomment and edit these lines, then restart AutoCare:
# spring.datasource.url=jdbc:mysql://localhost:3306/autocare?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
# spring.datasource.username=autocare
# spring.datasource.password=autocare
";

/// Processes started by this app, stopped again on exit.
#[derive(Default)]
pub struct BackendProcess(Mutex<Processes>);

#[derive(Default)]
struct Processes {
    backend: Option<Child>,
    mysql: Option<BundledMysql>,
}

struct BundledMysql {
    child: Option<Child>,
    admin: PathBuf,
    password: String,
}

/// Database connection handed to the backend through environment variables.
struct Database {
    url: String,
    username: String,
    password: String,
}

/// Starts everything on a background thread so the window opens immediately;
/// the frontend keeps retrying until the backend answers.
pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        if let Err(error) = start_blocking(&app) {
            log::error!("Could not start AutoCare server: {error}");
        }
    });
}

pub fn stop(app: &AppHandle) {
    let state = app.state::<BackendProcess>();
    let mut processes = state.0.lock().unwrap();
    if let Some(mut backend) = processes.backend.take() {
        let _ = backend.kill();
        let _ = backend.wait();
    }
    if let Some(mysql) = processes.mysql.take() {
        mysql.shutdown();
    }
}

fn start_blocking(app: &AppHandle) -> Result<(), String> {
    if port_open(BACKEND_PORT) {
        log::info!("Backend already listening on port {BACKEND_PORT}; not starting another one");
        return Ok(());
    }

    let jar = resource(app, JAR_RESOURCE).filter(|path| path.is_file()).ok_or_else(|| {
        "bundled backend jar not found; start the backend manually".to_string()
    })?;

    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let data_dir = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    let log_dir = app.path().app_log_dir().map_err(|e| e.to_string())?;
    for dir in [&config_dir, &data_dir, &log_dir] {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }

    let properties = config_dir.join("backend.properties");
    if !properties.exists() {
        let _ = fs::write(&properties, PROPERTIES_TEMPLATE);
    }

    let database = if uses_external_database(&properties) {
        log::info!("Using the MySQL server configured in backend.properties / MYSQL_URL");
        None
    } else {
        let mysql_home = resource(app, MYSQL_RESOURCE)
            .filter(|path| path.join("bin").join(exe("mysqld")).is_file())
            .ok_or("bundled MySQL server not found")?;
        let (mysql, database) = start_bundled_mysql(&mysql_home, &data_dir, &log_dir)?;
        app.state::<BackendProcess>().0.lock().unwrap().mysql = Some(mysql);
        Some(database)
    };

    let java = resource(app, JRE_RESOURCE)
        .map(|jre| jre.join("bin").join(exe("java")))
        .filter(|path| path.is_file())
        .unwrap_or_else(system_java);
    let child = spawn_backend(&java, &jar, &properties, &config_dir, &log_dir, database.as_ref())?;
    log::info!("Started backend (pid {})", child.id());
    app.state::<BackendProcess>().0.lock().unwrap().backend = Some(child);
    Ok(())
}

fn spawn_backend(
    java: &Path,
    jar: &Path,
    properties: &Path,
    working_dir: &Path,
    log_dir: &Path,
    database: Option<&Database>,
) -> Result<Child, String> {
    let (stdout, stderr) = log_files(&log_dir.join("backend.log"))?;
    let mut command = Command::new(java);
    command
        .arg("--enable-native-access=ALL-UNNAMED")
        .arg("-jar")
        .arg(jar)
        .arg(format!("--server.port={BACKEND_PORT}"))
        .arg(format!(
            "--spring.config.additional-location=optional:file:{}",
            properties.to_string_lossy().replace('\\', "/")
        ))
        // A database first set up with the dev profile has the dev-seed migration (V2)
        // recorded, which isn't on the default migration path. Don't fail validation
        // for applied-but-not-present migrations; new migrations still apply normally.
        .arg("--spring.flyway.ignore-migration-patterns=*:missing")
        // The desktop webview (http://tauri.localhost) is cross-site to the API,
        // so session and CSRF cookies must be SameSite=None; Secure.
        .env("AUTOCARE_COOKIE_SAME_SITE", "none")
        .env("AUTOCARE_COOKIE_SECURE", "true")
        .current_dir(working_dir)
        .stdin(Stdio::null())
        .stdout(stdout)
        .stderr(stderr);
    if let Some(database) = database {
        command
            .env("MYSQL_URL", &database.url)
            .env("MYSQL_USERNAME", &database.username)
            .env("MYSQL_PASSWORD", &database.password);
    }
    hide_console(&mut command);
    command
        .spawn()
        .map_err(|e| format!("could not run {}: {e}", java.display()))
}

// ---------------------------------------------------------------------------
// Bundled MySQL
// ---------------------------------------------------------------------------

fn start_bundled_mysql(
    mysql_home: &Path,
    app_data: &Path,
    log_dir: &Path,
) -> Result<(BundledMysql, Database), String> {
    let mysqld = mysql_home.join("bin").join(exe("mysqld"));
    let admin = mysql_home.join("bin").join(exe("mysqladmin"));
    let data_dir = app_data.join("mysql-data");
    let credentials = app_data.join("mysql-credentials.txt");

    if !data_dir.join("mysql.ibd").exists() || !credentials.exists() {
        initialize_mysql(&mysqld, mysql_home, &data_dir, &credentials, app_data, log_dir)?;
    }
    let password = fs::read_to_string(&credentials)
        .map_err(|e| format!("could not read {}: {e}", credentials.display()))?
        .trim()
        .to_string();

    // A server left running by an earlier session (e.g. after a crash) holds the
    // data folder; reuse it rather than starting a second one that would fail.
    let child = if port_open(MYSQL_PORT) {
        log::warn!("Port {MYSQL_PORT} already in use; assuming it is AutoCare's MySQL server");
        None
    } else {
        let mut command = Command::new(&mysqld);
        command
            .arg("--no-defaults")
            .arg(format!("--basedir={}", mysql_home.display()))
            .arg(format!("--datadir={}", data_dir.display()))
            .arg(format!("--port={MYSQL_PORT}"))
            .arg("--bind-address=127.0.0.1")
            .arg("--mysqlx=OFF")
            .arg(format!("--log-error={}", log_dir.join("mysql.log").display()))
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        hide_console(&mut command);
        let child = command
            .spawn()
            .map_err(|e| format!("could not start MySQL: {e}"))?;
        log::info!("Started bundled MySQL (pid {})", child.id());
        Some(child)
    };

    let mysql = BundledMysql { child, admin, password: password.clone() };
    if !wait_for_port(MYSQL_PORT, Duration::from_secs(60)) {
        mysql.shutdown();
        return Err(format!("bundled MySQL did not start; see {}", log_dir.join("mysql.log").display()));
    }

    let database = Database {
        url: format!(
            "jdbc:mysql://127.0.0.1:{MYSQL_PORT}/{MYSQL_DATABASE}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
        ),
        username: MYSQL_USER.to_string(),
        password,
    };
    Ok((mysql, database))
}

/// First run: creates the data folder, the `autocare` database and its user.
/// The root account is locked; AutoCare only ever uses its own user.
fn initialize_mysql(
    mysqld: &Path,
    mysql_home: &Path,
    data_dir: &Path,
    credentials: &Path,
    app_data: &Path,
    log_dir: &Path,
) -> Result<(), String> {
    log::info!("Setting up the bundled MySQL database (first run)");
    let _ = fs::remove_dir_all(data_dir);
    let password = random_secret();
    let init_file = app_data.join("mysql-init.sql");
    fs::write(
        &init_file,
        format!(
            "CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;\n\
             CREATE USER '{MYSQL_USER}'@'%' IDENTIFIED BY '{password}';\n\
             GRANT ALL PRIVILEGES ON `{MYSQL_DATABASE}`.* TO '{MYSQL_USER}'@'%';\n\
             GRANT SHUTDOWN ON *.* TO '{MYSQL_USER}'@'%';\n\
             ALTER USER 'root'@'localhost' ACCOUNT LOCK;\n"
        ),
    )
    .map_err(|e| e.to_string())?;

    let mut command = Command::new(mysqld);
    command
        .arg("--no-defaults")
        .arg(format!("--basedir={}", mysql_home.display()))
        .arg(format!("--datadir={}", data_dir.display()))
        .arg("--initialize-insecure")
        .arg(format!("--init-file={}", init_file.display()))
        .arg(format!("--log-error={}", log_dir.join("mysql-init.log").display()))
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());
    hide_console(&mut command);
    let status = command.status().map_err(|e| format!("could not run mysqld: {e}"));
    let _ = fs::remove_file(&init_file);

    match status {
        Ok(status) if status.success() => {
            fs::write(credentials, &password).map_err(|e| e.to_string())?;
            Ok(())
        }
        Ok(status) => {
            let _ = fs::remove_dir_all(data_dir);
            Err(format!(
                "MySQL setup failed ({status}); see {}",
                log_dir.join("mysql-init.log").display()
            ))
        }
        Err(error) => {
            let _ = fs::remove_dir_all(data_dir);
            Err(error)
        }
    }
}

impl BundledMysql {
    /// Clean shutdown through mysqladmin, so InnoDB doesn't need crash recovery
    /// next time; kills the process if that doesn't work.
    fn shutdown(mut self) {
        let mut command = Command::new(&self.admin);
        command
            .arg(format!("--user={MYSQL_USER}"))
            .arg("--host=127.0.0.1")
            .arg(format!("--port={MYSQL_PORT}"))
            .arg("shutdown")
            .env("MYSQL_PWD", &self.password)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null());
        hide_console(&mut command);
        let clean = command.status().map(|s| s.success()).unwrap_or(false);

        if let Some(mut child) = self.child.take() {
            let deadline = Instant::now() + Duration::from_secs(20);
            while clean && Instant::now() < deadline {
                if let Ok(Some(_)) = child.try_wait() {
                    return;
                }
                std::thread::sleep(Duration::from_millis(200));
            }
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/// True when the user points AutoCare at their own MySQL server.
fn uses_external_database(properties: &Path) -> bool {
    if std::env::var("MYSQL_URL").map(|v| !v.trim().is_empty()).unwrap_or(false) {
        return true;
    }
    fs::read_to_string(properties)
        .map(|text| {
            text.lines()
                .map(str::trim)
                .any(|line| line.starts_with("spring.datasource.url"))
        })
        .unwrap_or(false)
}

fn resource(app: &AppHandle, relative: &str) -> Option<PathBuf> {
    app.path().resolve(relative, BaseDirectory::Resource).ok()
}

fn system_java() -> PathBuf {
    if let Ok(home) = std::env::var("JAVA_HOME") {
        let candidate = PathBuf::from(home).join("bin").join(exe("java"));
        if candidate.is_file() {
            return candidate;
        }
    }
    PathBuf::from("java")
}

fn exe(name: &str) -> String {
    if cfg!(windows) { format!("{name}.exe") } else { name.to_string() }
}

fn port_open(port: u16) -> bool {
    let address = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&address, Duration::from_millis(300)).is_ok()
}

fn wait_for_port(port: u16, timeout: Duration) -> bool {
    let deadline = Instant::now() + timeout;
    while Instant::now() < deadline {
        if port_open(port) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(250));
    }
    false
}

fn log_files(path: &Path) -> Result<(File, File), String> {
    let file = File::create(path).map_err(|e| e.to_string())?;
    let copy = file.try_clone().map_err(|e| e.to_string())?;
    Ok((file, copy))
}

/// 256-bit random password from the OS-seeded hasher keys (no extra crates).
fn random_secret() -> String {
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or_default();
    (0..4u64)
        .map(|i| {
            let mut hasher = RandomState::new().build_hasher();
            hasher.write_u64(i);
            hasher.write_u128(nanos);
            format!("{:016x}", hasher.finish())
        })
        .collect()
}

fn hide_console(command: &mut Command) {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(not(windows))]
    let _ = command;
}
