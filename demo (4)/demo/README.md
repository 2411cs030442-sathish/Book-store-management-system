# Book Store Management System

A simple inventory REST API for managing books available for sale. Each book has a title, author, price, and stock quantity.

## Setup

1. Start MySQL and ensure the username/password in `src/main/resources/application.properties` are correct.
2. Run `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`).
3. Open the user interface at `http://localhost:8080`. The API is available at `http://localhost:8080/api/books`.

## Accounts and access

BookNest requires a signed-in account. On the first startup it creates an administrator at `admin@booknest.local` and prints a temporary password in the server console. For a controlled password, set it before startup:

```powershell
$env:BOOTSTRAP_ADMIN_PASSWORD = "Use-a-long-unique-password"
.\mvnw.cmd spring-boot:run
```

Providing `BOOTSTRAP_ADMIN_PASSWORD` also resets the matching bootstrap administrator account if it already exists.

Administrators can create and disable Staff or Admin accounts from **Team access**. Staff can view inventory and record sales; only administrators can change books, suppliers, or user accounts.

## Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/books` | List all books |
| GET | `/api/books?search=clean` | Search by title or author |
| GET | `/api/books/{id}` | Get one book |
| POST | `/api/books` | Add a book |
| PUT | `/api/books/{id}` | Update book details |
| PUT | `/api/books/{id}/stock` | Update stock quantity |
| DELETE | `/api/books/{id}` | Delete a book |

### Example: add a book

```json
{
  "title": "Clean Code",
  "author": "Robert C. Martin",
  "price": 599.00,
  "stockQuantity": 15
}
```
