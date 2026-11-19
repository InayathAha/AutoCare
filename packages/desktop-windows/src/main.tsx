import React from "react"
import ReactDOM from "react-dom/client"
import { configureApi } from "@autocare/core-logic"
import App from "./App"
import { resolveApiBaseUrl } from "./config/apiBaseUrl"
import "./index.css"

configureApi({ baseUrl: resolveApiBaseUrl() })

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
