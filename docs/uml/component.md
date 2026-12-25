# Component Diagram

```mermaid
flowchart LR
  subgraph Desktop[Desktop client]
    Electron[Electron shell]
    React[React pages and layouts]
    ClientAPI[Axios API client]
    Electron --> React --> ClientAPI
  end

  subgraph Backend[Spring Boot service]
    Security[Spring Security JWT filter]
    Controllers[REST controllers]
    Services[Business services]
    Repositories[Repositories and SQL]
    Security --> Controllers --> Services --> Repositories
  end

  subgraph Persistence[Persistence]
    MySQL[(MySQL 8)]
    Flyway[Flyway migrations and dev seed]
    Files[(Payment evidence files)]
    Repositories --> MySQL
    Flyway --> MySQL
    Services --> Files
  end

  ClientAPI -->|HTTPS/JSON + Bearer JWT| Security
```
