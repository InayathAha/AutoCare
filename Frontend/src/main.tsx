import React from "react"
import ReactDOM from "react-dom/client"
import { configureApi } from "@autocare/core-logic"
import { resolveApiBaseUrl } from "../../packages/desktop-windows/src/config/apiBaseUrl"
import App from "./ConnectedApp"
import "../../packages/desktop-windows/src/index.css"

configureApi({ baseUrl: resolveApiBaseUrl() })

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
