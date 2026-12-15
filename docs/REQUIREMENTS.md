# DySi — Business Requirements Document

## 1. What is DySi?
**DySi (Dynamic Site)** is a multi-business website-building and hosting platform.
- Business owners sign in with Google and submit their website requirements.
- The DySi team reviews the request, builds the website, and shares a live preview under the DySi address (for example: `dysi.web.app/mani`).
- Once approved and paid, the website can be launched on the customer's own domain (for example: `www.mani.com`).
- One single DySi platform hosts both the **Official DySi Website** and **unlimited isolated customer websites**.

---

## 2. User Roles & Access
- **Public Visitors:** Browse the official DySi website or any live customer website, view services/products, book tickets/appointments, and submit feedback.
- **Customers:** Sign in with Google, submit and edit website requirements, track their projects, browse starter templates, contact support, and manage their own website's admin panel.
- **Admins:** Manage website pages, menus, themes, templates, products, bookings, feedback, and AI assistant settings for their assigned website (limited to sections permitted by Super Admin).
- **Super Admins:** Manage the entire platform — control user roles and account restrictions, review and manage all customer project requirements, and control when customer websites go live.

---

## 3. Sign-In & Account Security
- **Google Sign-In Only:** Users sign in and sign out easily using their Google account (no separate password registration required).
- **Automatic Account Setup:** First-time users automatically get a DySi profile linked to their permanent Google account ID, preventing duplicate accounts even if their email changes.
- **Privacy & Isolation:** Every user can only view and edit their own data. Each customer's website and admin area is completely isolated from all other customers.
- **Blocked Accounts:** Restricted users are immediately blocked from accessing protected screens and actions.

---

## 4. Official DySi Website & Customer Website Addresses
- **Official Website:** Opening the main website automatically goes to `/official`. All official DySi pages (Admin, Super Admin, Profile, Services, Booking, Feedback, Gym) use the `/official/...` address.
- **Official Branding & Navigation:** Displays DySi's brand (*"Your Vision. Our Development. Your Website."*), services (Static Website, Content-Managed Website, Business Application), why choose DySi, portfolio, how it works, feedback, contact details, and Sign In.
- **Dynamic Customer Addresses:** Every customer website gets its own unique, short, lowercase address (for example: `/mani`, `/mani/about`, `/mani/services`, `/mani/contact`, `/mani/admin`) without manual setup for each customer.
- **Original Domain Kept Separate:** The customer's requested domain (e.g., `www.mani.com`) is stored separately from their DySi preview name (`mani`) so custom domains can be connected later.
- **When a Customer Website Goes Live (Two-Step Check):**
  - A customer website is visible to the public **only** when **both**:
    1. Its project status is **In Progress** or **Completed**, **and**
    2. It is marked **Published**.
  - Websites in **Draft, Pending, Rejected, or Cancelled** status show: *"This website is not currently available."*
  - Unknown or invalid website addresses show a clear **Website Not Found (404)** page and never redirect to the official DySi site.

---

## 5. Customer Portal (My Profile, My Requirements, My Projects & Support)
- **My Profile:** Customers fill in personal contact details, **Project Name**, business type, preferred primary & alternative domains, budget, expected completion date, starter template, and detailed project description.
- **My Requirements:**
  - Customers can create, edit, save as draft, submit, search, filter, or delete their website requirements.
  - All saved changes remain intact after refreshing the browser for every user.
- **My Projects (Automatic Sync):**
  - Submitting a new requirement automatically adds it to **My Requirements** **and** creates a matching project in **My Projects**.
  - Updating the requirement keeps the project name and details in sync.
  - Customers can track project status, releases, feature checklists, and notes.
- **Templates & Support Center:** Customers can preview/select starter templates and chat with the AI assistant or escalate tickets to the DySi support team with saved chat history.

---

## 6. Website Manager (Admin Portal)
- **Default Screen:** Opens directly to **Settings** so admins can start editing website content right away.
- **Content & Section Editor:**
  - **Add Section** button next to **Save Section** to create new sections with ready-made default values.
  - **Title** field appears first, followed by **Subtitle**.
  - Choosing a **Layout** automatically fills in matching starter data for that layout.
  - Supports editing descriptions, uploading or linking images, buttons, dark/light styling, visibility, menus (add/edit/delete), header, footer, colors/fonts, and AI assistant settings.
  - No "Seed Sample Content" clutter; clear toast notifications confirm every save or delete.
- **Templates Library:** Ready-to-use website templates across industries — Portfolio, Gym, Lodge/Rooms Booking, E-commerce, Catering Service, Hospital, Home Made Food, Beauty, Garments & Tailoring, IT Service, Marriage Hall Booking, and more.
- **Content History, Backup & Restore:**
  - Selecting a template or a past backup shows a warning popup: *"This Template content will replace your existing Content are you sure. If you want to backup existing content to restore later click the backup & Proceed button"* with 3 options: **Backup & Proceed**, **Proceed Without Backup**, and **Cancel**.
  - **Content History** keeps saved snapshots and lets admins restore everything together (Sections, Menus, Theme, Header, Footer, and AI Assistant config) in one click.

---

## 7. Built-In Business Modules
- **Products & Services:** Showcase products or service packages and manage customer orders.
- **Online Booking:** Ticket, seat, or service booking with customizable booking forms, temporary seat holds, booking management, and customer notifications.
- **Customer Feedback:** Customizable feedback questions, public submission form, and visual feedback analytics.
- **Gym & Fitness Member Portal:** Dedicated member area for fitness plans, workouts, and nutrition/diet tracking.

---

## 8. Super Admin Portal
- **Users & Access Management:**
  - View, search, filter, and export all registered users.
  - Turn **Admin** and **Super Admin** access on/off and **Restrict** or **Allow** any user account.
  - Control which specific Admin sections each admin is allowed to use.
  - View, filter, and export the **Security Activity Log** of all role and permission changes.
- **Project Requirements Management:**
  - View all customer project requirements across the platform with summary metrics (total requests, new, in progress, completed, unique users, total budget).
  - Search (including by **Project Name**), filter by status or business type, inspect full details, and export to CSV.
  - Assign team members, add internal admin comments, and update project status (`New`, `Under Review`, `In Progress`, `Completed`) — which automatically creates and updates the customer's website preview address.
  - **Delete Requirement:** Delete any user project requirement (from the list row or details panel) with a confirmation prompt.

---

## 9. Data Storage & Reliability
- All application data is stored reliably in one central database (no legacy Firebase storage or login dependencies).
- Local testing and live production environments are kept completely separate, with all sensitive credentials stored securely outside the source code.
