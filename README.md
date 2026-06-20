# RESTful Blog API (Authors & Posts)

A production-ready, highly optimized RESTful API for a blog platform managing authors and posts. This project is built using **Node.js**, **Express**, **TypeScript**, and **Prisma ORM** with a **SQLite** database.

This project demonstrates core backend engineering principles including database normalization, referential integrity, query optimization (e.g., eager loading to prevent the $N+1$ query problem), database-level cascading deletions, and centralized error handling.

---

## 🛠️ Tech Stack
*   **Runtime**: Node.js (v24.11.1+)
*   **Framework**: Express.js with TypeScript
*   **ORM**: Prisma ORM
*   **Database**: SQLite (embedded, zero configuration required)
*   **Testing**: Jest & Supertest

---

## 📊 Entity-Relationship Diagram (ERD)

The database schema consists of a **One-to-Many (1:N)** relationship between `authors` and `posts`.

```mermaid
erDiagram
    authors {
        Int id PK
        String name
        String email UK
    }
    posts {
        Int id PK
        String title
        String content
        Int author_id FK
    }
    authors ||--o{ posts : "writes (ON DELETE CASCADE)"
```

### 🔒 Relational Integrity & Schema Design Constraints
1.  **Unique Email Constraint**: The `email` column in the `authors` table is marked as `UNIQUE` at the database schema level. Attempts to register duplicate emails will fail at the database level, preventing dirty records.
2.  **Cascade Delete**: The `author_id` in the `posts` table points to `authors.id` with an **`ON DELETE CASCADE`** database constraint. When a parent author is deleted, all their child posts are automatically and atomically deleted by the SQLite database engine, ensuring no orphaned records exist.

---

## 🚀 Setup & Execution

### Prerequisites
*   Node.js (v18+) and npm installed.

### ⚡ Single-Command Setup
You can install dependencies, configure environment variables, setup the database, generate Prisma clients, and start the development server in a single command sequence:

```bash
npm install && copy .env.example .env && npx prisma db push && npm run dev
```

*(For macOS/Linux, replace `copy` with `cp`)*

### Step-by-Step Instructions

1.  **Clone the repository and install dependencies**:
    ```bash
    npm install
    ```
2.  **Configure environment variables**:
    Copy `.env.example` to `.env`.
    ```bash
    copy .env.example .env
    ```
    *The default `DATABASE_URL` is configured to use the local SQLite file `file:./dev.db`.*

3.  **Synchronize Schema & Initialize Database**:
    Prisma will automatically create the SQLite database (`dev.db`), run table migrations, and compile the Prisma client:
    ```bash
    npx prisma db push
    ```

4.  **Run Development Server**:
    Start the Express server on port `3000`:
    ```bash
    npm run dev
    ```

5.  **Run Integration Tests**:
    Verify the endpoints, cascade deletes, error handling, and N+1 query prevention:
    ```bash
    npm test
    ```

---

## ⚡ Eager Loading & $N+1$ Query Prevention

The **$N+1$ query problem** is a common ORM performance pitfall where fetching $N$ posts leads to executing $1$ query for the list of posts and then $N$ additional query roundtrips to fetch the author details for each post individually (totalling $N+1$ database queries).

To prevent this, our API implements **Eager Loading** using Prisma's relation inclusion (`include`). In the `GET /posts` and `GET /posts/:id` controllers, the author relation is joined at the database layer:

```typescript
const posts = await prisma.post.findMany({
  include: {
    author: {
      select: {
        name: true,
        email: true,
      },
    },
  },
});
```

This ensures that regardless of the number of posts returned, the database executes **only a single SQL JOIN query** ($O(1)$ query complexity), optimizing network roundtrips and minimizing database load.

---

## 📖 API Documentation

All request and response payloads use JSON format. 

### 👥 Author Resource

#### 1. Create Author
*   **Method**: `POST`
*   **Path**: `/authors`
*   **Request Body**:
    ```json
    {
      "name": "Jane Doe",
      "email": "jane.doe@example.com"
    }
    ```
*   **Responses**:
    *   `201 Created` (Success):
        ```json
        {
          "id": 1,
          "name": "Jane Doe",
          "email": "jane.doe@example.com"
        }
        ```
    *   `400 Bad Request` (Validation/Unique Constraint Violation):
        ```json
        {
          "error": {
            "message": "A record with this email already exists.",
            "status": 400
          }
        }
        ```

#### 2. List Authors
*   **Method**: `GET`
*   **Path**: `/authors`
*   **Responses**:
    *   `200 OK`:
        ```json
        [
          {
            "id": 1,
            "name": "Jane Doe",
            "email": "jane.doe@example.com"
          }
        ]
        ```

#### 3. Retrieve Author
*   **Method**: `GET`
*   **Path**: `/authors/:id`
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "id": 1,
          "name": "Jane Doe",
          "email": "jane.doe@example.com"
        }
        ```
    *   `404 Not Found`:
        ```json
        {
          "error": {
            "message": "Author not found.",
            "status": 404
          }
        }
        ```

#### 4. Update Author
*   **Method**: `PUT`
*   **Path**: `/authors/:id`
*   **Request Body** (Supports partial updates):
    ```json
    {
      "name": "Jane Smith"
    }
    ```
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "id": 1,
          "name": "Jane Smith",
          "email": "jane.doe@example.com"
        }
        ```
    *   `404 Not Found` or `400 Bad Request` (validation failures)

#### 5. Delete Author (Triggers Cascade Delete)
*   **Method**: `DELETE`
*   **Path**: `/authors/:id`
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "message": "Author deleted successfully."
        }
        ```
    *   `404 Not Found`

#### 6. List Author's Posts (Nested Resource)
*   **Method**: `GET`
*   **Path**: `/authors/:id/posts`
*   **Responses**:
    *   `200 OK` (with matching posts):
        ```json
        [
          {
            "id": 1,
            "title": "Introduction to REST",
            "content": "REST stands for Representational State Transfer...",
            "author_id": 1
          }
        ]
        ```
    *   `200 OK` (if author exists but has zero posts): `[]`
    *   `404 Not Found` (if author does not exist)

---

### 📝 Post Resource

#### 7. Create Post
*   **Method**: `POST`
*   **Path**: `/posts`
*   **Request Body**:
    ```json
    {
      "title": "Introduction to REST",
      "content": "REST stands for Representational State Transfer...",
      "author_id": 1
    }
    ```
*   **Responses**:
    *   `201 Created`:
        ```json
        {
          "id": 1,
          "title": "Introduction to REST",
          "content": "REST stands for Representational State Transfer...",
          "author_id": 1
        }
        ```
    *   `400 Bad Request` (If validation fails, or if `author_id` does not exist in the database):
        ```json
        {
          "error": {
            "message": "Author does not exist",
            "status": 400
          }
        }
        ```

#### 8. List Posts (Eager Loaded & Filterable)
*   **Method**: `GET`
*   **Path**: `/posts`
*   **Query Parameters**: `?author_id={id}` (Optional, filters posts by specific author)
*   **Responses**:
    *   `200 OK`:
        ```json
        [
          {
            "id": 1,
            "title": "Introduction to REST",
            "content": "REST stands for Representational State Transfer...",
            "author_id": 1,
            "author": {
              "name": "Jane Smith",
              "email": "jane.doe@example.com"
            }
          }
        ]
        ```

#### 9. Retrieve Post (Eager Loaded)
*   **Method**: `GET`
*   **Path**: `/posts/:id`
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "id": 1,
          "title": "Introduction to REST",
          "content": "REST stands for Representational State Transfer...",
          "author_id": 1,
          "author": {
            "name": "Jane Smith",
            "email": "jane.doe@example.com"
          }
        }
        ```
    *   `404 Not Found`:
        ```json
        {
          "error": {
            "message": "Post not found.",
            "status": 404
          }
        }
        ```

#### 10. Update Post
*   **Method**: `PUT`
*   **Path**: `/posts/:id`
*   **Request Body** (Supports partial updates):
    ```json
    {
      "content": "Updated content goes here..."
    }
    ```
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "id": 1,
          "title": "Introduction to REST",
          "content": "Updated content goes here...",
          "author_id": 1
        }
        ```
    *   `404 Not Found`

#### 11. Delete Post
*   **Method**: `DELETE`
*   **Path**: `/posts/:id`
*   **Responses**:
    *   `200 OK`:
        ```json
        {
          "message": "Post deleted successfully."
        }
        ```
    *   `404 Not Found`
