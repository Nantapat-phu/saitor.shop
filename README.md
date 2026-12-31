![SAITOR, second-hand fashion on the web](docs/images/cover.png)

# SAITOR

A second-hand fashion shop on the web. Shoppers browse, filter and open each piece. Admins log in to add, edit and delete products and admin accounts.

**[Try the demo](https://nantapat-phu.github.io/saitor.shop/)**

> **Note:** the link opens a demo. It runs in your browser on 11 sample products, with drawings in place of photos. You can browse, search and filter, but nothing is for sale, nothing is saved and admin login is off. For the full project with MySQL and the admin side, follow [Run it](#run-it).

Built by a team of five. I was the project manager: I planned the project, built the shared front-end base and the web service skeleton, and merged the database.

## A look around

![The catalog, with search and sorting](docs/images/catalog.png)

| Filter by category, price and more | One product, up close |
| --- | --- |
| ![The filter page](docs/images/filter.png) | ![A product page](docs/images/product.png) |

| Admins manage the products | And the admin accounts |
| --- | --- |
| ![The product list for admins](docs/images/manage-products.png) | ![The account list for admins](docs/images/manage-accounts.png) |

## What is inside

| Part | Folder | Runs at |
| --- | --- | --- |
| Pages in HTML, CSS and JavaScript | `frontend/` | `http://localhost:3000` |
| Web service in Node.js and Express | `api/` | `http://localhost:3001` |
| MySQL tables and sample data | `database.sql` | |

- Search by keyword, brand, category, colour, size, price, condition and rating
- Product pages with up to five pictures and a picture credit
- Admin login with sessions, passwords stored as bcrypt hashes, and a login log
- Two admin roles; only a Super Admin can delete an account
- SQL with bound values, never joined from user input

## Run it

You need Node.js 18 or newer and MySQL 8.0.16 or newer.

**1. Database**

```bash
mysql -u root -p -e "CREATE DATABASE saitor;"
```

```bash
mysql -u root -p saitor < database.sql
```

**2. Web service**

```bash
cd api && cp .env.example .env && npm install
```

Open `api/.env`, fill in your MySQL password and set `SESSION_SECRET` to a long random text. The sample accounts have no password yet, so set one:

```bash
npm run set-password -- owner "your-password"
```

```bash
npm start
```

**3. Pages**, in a second terminal

```bash
cd frontend && npm install && npm start
```

Open `http://localhost:3000`. To manage products, choose Admin Login and use `owner` with the password you set.

## Routes

Every answer has the shape `{ "success": true, "data": ..., "message": "..." }`.

| Method | Path | Login | What it does |
| --- | --- | --- | --- |
| POST | `/auth/login` | | Log in |
| POST | `/auth/logout` | yes | Log out |
| GET | `/auth/me` | yes | The admin who is logged in |
| GET | `/products` | | Search products, for example `?category=Streetwear&max_price=9000` |
| GET | `/products/:id` | | One product with its pictures |
| POST | `/products` | yes | Add a product |
| PUT | `/products/:id` | yes | Edit a product |
| DELETE | `/products/:id` | yes | Delete a product |
| GET | `/accounts` | yes | Search admin accounts |
| GET | `/accounts/:id` | yes | One admin account |
| POST | `/accounts` | yes | Add an account |
| PUT | `/accounts/:id` | yes | Edit an account |
| DELETE | `/accounts/:id` | Super Admin | Delete an account |

The product pictures here are simple drawings that stand in for the shop's photos.
