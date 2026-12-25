# Deployment Diagram

```mermaid
flowchart LR
  subgraph UserDevice[Máy người dùng]
    OS[Windows desktop]
    Electron[BlueMoon Electron app]
    BrowserRuntime[Chromium renderer: React UI]
    OS --> Electron --> BrowserRuntime
  end

  subgraph AppHost[Máy chủ ứng dụng]
    JRE[JRE]
    Spring[Spring Boot REST API]
    Env[Environment config: DB_URL, JWT_SECRET]
    JRE --> Spring
    Env -. cấu hình .-> Spring
  end

  subgraph DataHost[Máy chủ dữ liệu]
    MySQL[(MySQL 8 database)]
    Uploads[(Evidence upload storage)]
  end

  BrowserRuntime -->|HTTP/HTTPS JSON + JWT| Spring
  Spring -->|JDBC| MySQL
  Spring -->|File storage| Uploads
```
