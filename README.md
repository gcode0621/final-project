# Database final project: app template

A small web app that shows the results of your Supabase views as tables you can sort and search. There is one page per project question.

You write SQL in Supabase. The only file you edit here is `config.js`.

## Students: how to use this template

1. Click **Use this template**, then **Create a new repository**. Set the owner to your own GitHub account and keep the repository public.
2. Open `config.js` in your new repository and click the pencil icon.
3. Fill in the four settings:
   - `STUDENT_NAME`: your name.
   - `SUPABASE_URL`: your Project URL from Supabase.
   - `SUPABASE_PUBLISHABLE_KEY`: your publishable key from Supabase. It starts with `sb_publishable_`. Never use a secret key.
   - `SCENARIO`: `"airline"` or `"ecommerce"`.
4. Click **Commit changes**.
5. In Vercel, click **Add New**, then **Project**, import this repository, leave every setting as it is, and click **Deploy**.

The app looks for views with these exact names.

| # | Airline | E-commerce |
| --- | --- | --- |
| 1 | `route_popularity` | `top_products` |
| 2 | `frequent_flyers` | `category_revenue` |
| 3 | `flight_occupancy` | `top_customers` |
| 4 | `revenue_by_class` | `monthly_sales` |
| 5 | `monthly_bookings` | `product_ratings` |
| 6 | `airport_traffic` | `restock_list` |
| 7 | `tier_behavior` | `order_status_summary` |
| 8 | `aircraft_performance` | `sales_by_state` |
| Stretch | `top_route_per_origin` | `best_in_category` |

If a page shows an error, it also says how to fix it. After you change a view in Supabase, click **Load latest data** in the app.

## Files

| File | Purpose | Edit it? |
| --- | --- | --- |
| `config.js` | Your name, Supabase settings and scenario | Yes |
| `index.html` | The page | No |
| `app.js` | Fetches each view and draws the tables | No |
| `style.css` | Colors and layout | No |

To preview without deploying, download the repository and open `index.html` in a browser.

## Instructors: publishing the template

1. Create a new public repository in your own GitHub account and upload these files.
2. In the repository's **Settings**, tick **Template repository**.
3. Share the repository link with the class.

To change the questions or view names, edit the `SCENARIOS` list at the top of `app.js`.

The app only reads data. It sends the publishable key with each request, so each student's database must grant read access as described in the project guide (a `GRANT SELECT` to the `anon` role and a read policy on each table).
