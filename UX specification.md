# Meridian Bank – UX specification

Twelve screens, described one by one. Build any page from its own description plus design.md. Colors, type, radii, shadows, animation timing and component styling come from design.md; this document says what is on each page, where it sits, what it says and what happens when you use it.

## 1. Homepage (public marketing page)

### Purpose

- The public landing page for Meridian, a business bank. A visitor learns what the bank offers, sees pricing and is nudged toward “Open account”.
- No sign-in. White page background. The page is one long scroll made of a hero, five content sections and a footer.
- Content sits in a centered column 1160px wide with 24px side padding. The hero, the card-fan stage and the rounded dark and gray sections run wider (16–24px from the screen edges).

### Floating navbar (fixed)

- Fixed to the top of the viewport and centered, floating 8px below the top edge (plus the device safe area). It stays above all content while scrolling.
- A glass pill as in design.md (translucent white, blur, soft shadow, no border), padding 8px 8px 8px 24px, 12px from the screen edges on small screens.
- Left: logo “Meridian” in 20px bold gray ink, with a 12px blue dot 8px before the word.
- Centre: four text links, 15px semibold muted gray, each a pill with 10px 16px padding: Products, Payments, Growth, Pricing. Each jumps to its section. Hover adds a soft gray tint and darkens the text.
- Right: primary blue pill button “Open account”.
- Below 860px the four links are hidden and only the logo and the button remain.

### Section 1 – Hero

- Full viewport height (minimum 640px), white background, two equal columns (50% / 50%) stretched to the full height.
- **Left column, dark brand panel.** Flat dark surface with the homepage glow: a soft blue glow centered at 70% across and 50% down, fading out by 68%. Only the bottom-right corner is rounded (32px). Content is vertically centered and left aligned. Padding: 96px top, 48px bottom, and sides of 4vw (minimum 26px, maximum 56px).
  - Heading (h1): “Business banking that keeps up with your cash flow”. White, bold, fluid 32–50px (3.6vw), tight letter spacing, max width 490px.
  - Paragraph, 16px under the heading: “Open an account online, pay suppliers anywhere, and see every balance in one place.” 18px, light gray for dark surfaces, max width 430px.
  - Two buttons, 28px under the paragraph, 12px apart: primary blue “Open an account” and a white pill “See pricing” that jumps to the pricing section.
- **Right column, photo card.** White background. Padding: 76px top, 14px right, 16px bottom. The card is right aligned and vertically centered.
  - The card is about 671px wide (610px plus 10%), and its left edge is pulled left by 10% of its width so it overlaps the edge of the dark panel. Height: the smaller of 580px or 86% of the viewport height. 32px radius, overflow hidden, standard card shadow, light-blue backdrop behind the image.
  - Photo: a smiling business account manager in a modern office, covering the card, focal point about 22% from the top.
  - Chip over the photo, 20px from the top and left: a glass white pill (88% white with blur), padding 10px 18px 10px 12px, 14px semibold ink text, containing a 12px blue dot and the words “Your dedicated account manager”.
- Below 860px the columns stack. The dark panel comes first (padding 112px 24px 52px, bottom-right radius kept). The photo card sits below it, centered, max 460px wide, aspect ratio about 4 : 3.6, with no overlap.
- Motion: the heading blur-rises first, then the paragraph 0.12s later, then the buttons.

### Section 2 – Card fan (id “products”)

- A tall scroll zone, 260% of the viewport height, containing a stage that stays pinned to the top of the screen while you scroll through the zone.
- Stage: full viewport height (minimum 640px), 32px radius, white, with a very faint blue glow (about 8%) rising from the bottom centre.
- Heading block, centered, placed 14% of the viewport height from the top of the stage (minimum 88px, maximum 130px). Heading h2: “Everything your business needs to move money” (30–44px, bold, ink). Lead 14px under it: “Three products, one login. Keep scrolling to lay them out.” 18px muted, centered, max width 540px.
- Three dark cards, each 340px wide (max 72% of the screen width) and 280px tall, 28px radius, 30px padding, 1px border of 14% white, large soft shadow. They keep the dark-card inner glow (blue at 70% across, 40% down) because they are homepage cards.
  - At the start of the zone the three cards sit stacked in the lower centre of the stage (horizontally centered, top edge at 66% of the stage height), each slightly rotated and offset like a hand of cards.
  - As the user scrolls through the zone the cards spread out smoothly (eased) until they sit side by side across the stage with equal gaps and no rotation. Scrolling back folds them up again.
  - Card contents, top to bottom: a 36px by 6px light-blue pill bar; an h3 in white (20px bold); a paragraph 10px below in light gray (15px); a link in light blue, semibold, 18px below the paragraph.
    1. Business accounts: “Multi-currency accounts with sub-accounts for teams, projects and taxes.” Link: Explore accounts.
    2. Payments: “Pay suppliers and get paid by clients with clear fees and live exchange rates.” Link: Explore payments.
    3. Cards and spend: “Physical and virtual cards with limits, receipts and approvals built in.” Link: Explore cards.
- Below 860px the scroll-linked fan is replaced by a simple static layout: heading first, then the three cards stacked vertically (each up to 340px wide, 16px apart), stage height about 700px or auto.

### Section 3 – Sticky showcase (id “payments”)

- White background, 96px padding top and bottom (68px on mobile). Inside the 1160px column, two columns: left 1.38fr and right 0.82fr, 56px gap, aligned to the top.
- **Left, pinned photo panel.** It sticks 96px below the top of the viewport so it never touches the navbar. Max width 672px, height 610px. Frame: 32px radius, 1px line border, standard shadow, gray canvas backdrop, overflow hidden.
  - Three photos are stacked inside. Only the active one is visible (full opacity, scale 1); the others are invisible at scale 1.04. Switching cross-fades opacity over 0.65s and settles scale over 0.75s. Photos: finance team reviewing global supplier transfers; analytics and approval workflow on a screen; accounting reconciliation on a laptop.
  - Caption bar inside the frame, 20px from the left, right and bottom: glass white (88%), 14px radius, 12px 18px padding, 1px line border, space-between layout. Left: label in 13px semibold ink that changes with the step (“01 · Global Batch Payments”, “02 · Smart Team Approvals”, “03 · Automated Bookkeeping”). Right: three 8px gray dots; the active dot stretches to 24px and turns blue.
- **Right, scrolling text steps.** Three steps, each at least 76% of the viewport height with its content vertically centered and 40px padding above and below. The step closest to the middle of the screen is active at full opacity; the others sit at 35%.
  - Each step has a badge pill (light blue background, dark blue 13px semibold text, 6px 14px padding), an h2, a lead paragraph (18px muted) and a bullet list (12px solid blue dots, 14px between items, ink-soft text).
  - Step 1. Badge “Step 01 · Global Transfers”. Heading “Pay anyone, anywhere, without the surprise fees”. Lead: “See the exact cost and live FX rate before you send, then upload a batch of international supplier invoices and settle them in a single click.” Bullets: “Send payments in 40+ currencies at transparent mid-market rates”; “Upload CSV or PDF invoices and pay dozens of vendors at once”.
  - Step 2. Badge “Step 02 · Spend Controls”. Heading “Set custom approval rules by amount and department”. Lead: “Keep every outgoing transfer safe with role-based permissions, dual-signoff thresholds, and instant mobile notifications for finance leads.” Bullets: “Require multi-level sign-off on high-value wire transfers”; “Assign dedicated virtual cards with automatic monthly caps”.
  - Step 3. Badge “Step 03 · Live Reconciliation”. Heading “Sync every transaction directly with your accounting stack”. Lead: “Eliminate manual month-end data entry. Every receipt, tax code, and settlement status flows automatically into Xero, QuickBooks, or NetSuite.” Bullets: “Real-time two-way ledger sync with zero duplicate entries”; “Instant audit-ready PDF statements and payment proofs”.
- The active step drives the photo, the caption label and the dots together.
- Below 860px the photo is not pinned: it sits above the text, 420px tall, 24px gap. Steps stack normally at full opacity with 28px padding.

### Section 4 – Growth (dark rounded section, id “growth”)

- A dark rounded section inset 24px from both screen edges (16px on mobile), 32px radius on all four corners, 104px padding top and bottom (68px on mobile). Flat dark surface with a blue glow centered at 75% across and 50% down, fading by 62%.
- Two equal columns, 64px gap, vertically centered.
- **Left, white forecast panel.** White card, 20px radius, 28px padding, deep dark shadow. It slides in from the left on scroll.
  - Label “Expected cash in 90 days” (14px muted).
  - Big value “$164,900” in 40px bold ink with “.00” smaller (20px, muted).
  - A small blue-tinted tag pill: “+$36,450 vs today”.
  - A bar chart of eight rounded bars at heights 38, 46, 52, 60, 66, 74, 82 and 92 percent of the chart height.
  - Two label-and-value rows with dividers: “Invoices due to you” “+$42,300.00”; “Bills due from you” “−$18,950.00”.
- **Right, text.** Dissolves in (blur clears, slight rise). White h2 “Know where your money will be before it moves”; lead in light gray “Forecast cash weeks ahead and set aside tax and savings automatically, so growth never catches you short.”; three bullets with light-blue dots: “Automatic pots for tax, payroll and savings”; “Alerts when a balance will run low”; “One-click reports for your accountant”; primary button “See how it works”.
- Below 860px the columns stack, 40px gap, panel first.

### Section 5 – Pricing (id “pricing”)

- A light gray rounded section (canvas gray), inset 24px from the screen edges (16px on mobile), 32px radius, 96px padding top and bottom (68px on mobile).
- Centered heading block: h2 “Simple pricing that scales with you” and lead “No setup fees. Change plans whenever your business changes.”
- Three plan cards in three equal columns with 16px gaps (single column below 860px). Each card: white, 20px radius, 1px line border, 32px padding, flex column with the button pinned to the bottom.
  - Contents: plan name (h3), price in 44px bold ink with “ / month” in 15px muted, a one-line description in muted, a bullet list (22px above, 30px below, 10px gaps, muted text) and a primary button.
  - Starter: $0 / month. “For new and small businesses.” Bullets: One business account; Two team cards; Domestic payments. Button: Get started.
  - Growth (featured): $29 / month. “For teams that pay across borders.” Bullets: Multi-currency accounts; Unlimited virtual cards; Batch payments and approvals. Button: Choose Growth. This card has a 2px blue border instead of the 1px line border.
  - Scale: $99 / month. “For finance teams with custom needs.” Bullets: Dedicated account manager; Custom approval flows; API access. Button: Talk to us.
- Motion: cards reveal one after another (blur 6px, rise 32px, scale .97, 0.1s stagger).

### Section 6 – Security call to action (id “security”)

- Dark rounded section, same inset and radius as Section 4, centered text, 120px padding top and bottom (68px on mobile), glow centered in the middle fading by 68%.
- Content, centered, max width 760px: h2 “Bank with a team that protects your money”; lead “Two-step sign-in, payment approvals and real-time alerts come on every plan.”; below it (32px gap) a white pill search bar max 520px wide with padding 8px 8px 8px 28px, standard shadow, holding a borderless email input (placeholder “Work email”, 16px) and a primary button “Get started” (14px 26px padding).
- Motion (“dust reassemble”): the block starts blurred 16px, offset up and to the right, scaled .95 and invisible, with a dotted particle layer covering it. On scroll it settles into place while the particles fade, 0.95s on the shared ease.

### Footer

- White, 1px line border on top, 56px padding above and 40px below, 14px muted text.
- Four columns (1.4fr, 1fr, 1fr, 1fr), 32px gap. Column 1: logo (ink) and the line “Business banking for growing companies.” (10px below, max 260px wide). Column 2 “Products”: Accounts, Payments, Cards. Column 3 “Company”: About, Careers, Pricing. Column 4 “Support”: Help centre, Security, Contact us. Column titles are 14px bold ink; links are muted with 4px vertical padding and darken and underline on hover.
- Under the columns, 40px gap, a divider and the line “© 2026 Meridian. All rights reserved. Privacy · Terms” (13px muted).
- Motion: each column rises 18px and unblurs as it enters view, staggered 0.06s per column; the legal line last. On mobile the columns become two per row.

### Responsive and motion summary

- Below 860px: navbar links hide, hero stacks, the card fan and sticky showcase become static stacked layouts, grids become single column, rounded sections inset 16px.
- Reduced motion: every reveal shows immediately and the card fan and sticky behaviour fall back to the static layouts.

## 2. Login (public)

### Purpose

- One sign-in screen for Customer, Bank staff and Admin. After success each role lands on its own home page. It is not part of the signed-in frame, so there is no sidebar and no navbar.
- Full viewport height (minimum 100svh), no scrolling on desktop.

### Layout

- Two equal columns (50% / 50%).
- **Left, brand panel.** Dark surface with the homepage glow (blue, centered at 70% across and 50% down, fading by 68%). Only the bottom-right corner is rounded (32px). Padding 48px, sides fluid between 26px and 64px. Logo pinned to the top-left of the panel (white 20px bold with a light-blue 12px dot). The rest of the content is vertically centered and left aligned:
  - Heading: “Welcome back to your money” (white, bold, 32–50px fluid, max width 490px).
  - Paragraph 16px below: “Check balances, send transfers and track loans from one secure place.” 18px, light gray, max width 430px.
  - Three bullets 28px below, light-blue 12px dots, light gray text, 14px apart: “Two-step confirmation on sensitive actions”; “Instant alerts when money moves”; “Every action checked on the server”.
- **Right, form side.** White, the form is centered both ways in a column up to 400px wide. A text link “Back to homepage” sits in the top-right corner, 24px from the edges (15px semibold muted gray, darker on hover).

### The form, top to bottom

- Title “Sign in” (28px bold ink), with the line “Choose your role and enter your details.” 6px below in muted gray, then 24px of space.
- “Sign in as” rounded dropdown (design.md custom dropdown) with options Customer (selected by default), Bank staff and Admin.
- “Email” input (pill, 15px). Empty by default.
- “Password” input (pill) with a small text button at its right end that toggles between “Show” and “Hide” (13px semibold blue).
- 16px between fields.
- An error area (hidden until needed) between the password field and the button: rounded 14px box, soft red background, red 13px text, 12px 16px padding.
- Primary button “Sign in”, full width, 15px vertical padding, 15px semibold.
- 28px below the button, a divider and the heading “Demo credentials” (13px semibold muted). Under it three small ghost pills in a row: “Customer”, “Bank staff”, “Admin”. Below the pills a muted 13px list: Customer – amina@demo.meridian.bank; Bank staff – nadia@demo.meridian.bank; Admin – farid@demo.meridian.bank; “Password for all demo accounts: Demo@1234”.

### Behaviour

- Clicking a demo pill fills in the role dropdown, the email and the password in one move (the fields briefly pulse with the blue focus ring) so a reviewer can sign in with two clicks.
- Submitting with an empty email or password shows a 13px red message under that field and gives the field a soft red border. No page reload.
- While the request runs the button reads “Signing in…”, is disabled and cannot be pressed twice.
- Wrong email or password: the error box fades in with “Email or password is incorrect.”
- Role mismatch: “This account isn’t a Bank staff account.” (naming the chosen role).
- Five failed attempts: “Too many attempts. Try again in 5 minutes.” and the button stays disabled for that time.
- Deactivated or blocked customer: “Your account isn’t active. Please contact the bank.”
- Success: customers go to Overview, bank staff to Review queue, admins to Bank overview. Someone already signed in who opens this page is sent straight to their home.
- Pressing Enter in any field submits the form. Tab order: role, email, password, show/hide, Sign in, demo pills, Back to homepage.

### Responsive

- Below 860px the columns stack. The dark panel becomes a header block (about 44% of the screen height, minimum 260px, padding 64px 24px 32px) holding only the logo, the heading (32px) and the paragraph; the three bullets are hidden. The “Back to homepage” link moves into the top-right of this dark header in white. The form sits underneath on white with 32px padding and fills the width up to 400px.

### Motion

- Heading blur-rises, paragraph follows 0.12s later, bullets rise one after another 0.1s apart. The form card enters with the card reveal. The error box fades in over 0.3s. The button lifts 1px on hover and darkens on press.

## 2a. Registration (public)

### Purpose

- Public self-service account opening at `/register`. No sign-in, sidebar or navbar; the visitor supplies only an email, username and password, then is signed in automatically after success.
- Remaining customer details are completed by server defaults: the username becomes the display name, a `SAVINGS` account opens automatically, a temporary PIN is created, and phone/national ID stay empty.
- The new customer starts `ACTIVE` with verification `PENDING` and `mustChangePin: true`. Pending verification does not gate login. Staff can verify the identity later through customer management.
- Full viewport height with vertical scrolling on small screens.

### Layout

- The same two-column shell as the login page: dark brand panel on the left with only the bottom-right corner rounded, white form panel on the right, centered form column up to 400px wide.
- Left panel: white logo pinned top-left, heading “Your account starts here”, white paragraph “Enter your email and username, choose a password, and start banking in minutes.”, and three white bullets: “Your account details are completed automatically”; “Identity review can follow after you sign in”; “Your password is hashed on the server”. No gray text on the dark panel.
- Right panel: title “Create your account” with the line “Enter your details and choose a password.” A “Back to homepage” link sits in the top-right and a “Sign in” link sits below the form.

### Form, top to bottom

- Email pill input.
- Username pill input.
- Password pill input with a Show/Hide text button and the hint “At least 8 characters.”
- Re-enter password pill input sharing the password visibility toggle.
- Full-width primary button “Create account” with 15px vertical padding.
- 16px between fields. Server validation messages appear in red under the matching field with a soft red border; general failures appear in the same soft red error box as the login page, between the form fields and the button.

### Behaviour

- `?callbackUrl=` is accepted only when it is a same-site internal path; otherwise the customer goes to `/customer/overview`.
- Submitting sends `POST /api/auth/register` with only `email`, `username`, `password` and `confirmPassword`. While either the request or automatic sign-in runs, the button reads “Creating account…”, is disabled and cannot be pressed twice.
- Validation errors are rendered from `error.fieldErrors`; `EMAIL_EXISTS` shows “A user with this email already exists.” under Email. A missing seeded system actor or network failure shows a clear general error and leaves the form filled in.
- On success the page calls `signIn('credentials', { redirect: false, email, password, role: 'CUSTOMER' })`, then replaces the current history entry with the internal callback URL or `/customer/overview` and refreshes the route.
- If registration succeeds but sign-in fails, the form stays visible with “Your account was created, but automatic sign-in failed. Please sign in.” and a link to `/login`; no customer data is silently discarded.
- Pressing Enter in any field submits the form. Tab order follows the visual field order, then Show/Hide buttons, Create account, Sign in and Back to homepage.

### Responsive and motion

- Below 860px the columns stack: dark header first with logo, heading and paragraph, then the white form with 32px padding at up to 400px wide; the bullet list is hidden and “Back to homepage” moves to the dark header in white.
- Reveal and error animations match the login page; reduced motion shows everything immediately.

## 3. Customer – Overview (signed in, role: Customer)

### Purpose

- The customer’s home page. In one screen it shows how much money they have, where it came from and went, the state of their loan and their latest transactions.
- Only a Customer can open it, and only their own accounts and transactions are ever shown (enforced on the server, not just hidden). Page title: “Overview · Meridian”.

### Page frame

- Canvas-gray page. A two-column grid: a 264px sidebar and the content, 20px gap, 16px outer padding (12px on small screens). The content column is centered and up to 1160px wide.
- **Sidebar** (design.md sidebar). A floating dark panel, sticky 16px from the top and bottom of the viewport, 32px radius, 28px top and bottom padding and 16px side padding. It has one soft blue glow, vertically centered and anchored to the right edge so about a fifth of it is cut off. Top: logo “Meridian” in white 20px bold with a light-blue 12px dot, 22px of space below it. Then four full-width white-text pill links 6px apart (11px 16px padding, 15px semibold): Overview, Payments, Transactions, Loans. The current page (Overview) is a solid blue pill; hover on the others is a 12% white tint. Pinned to the bottom, above a thin divider: name “Amina Rahman” (white 14px bold), role “Customer” (white 13px) and a full-width solid white pill button “Sign out”.
- **Navbar** (glass pill, sticky 12px below the top of the content, centered, max width 860px, padding 8px 8px 8px 24px, 28px of space below it). Left: logo “Meridian” in gray ink with a blue dot. Centre: four anchor links, 15px semibold muted gray, pill shaped: Balance, Spending, Loan, Activity. They scroll smoothly to the matching card and leave room under the sticky bar. Right: primary blue button “Send money” that opens Payments.
- **Heading row.** A two-column row (title area left, control right), 32px of space below. Left: h1 “Overview” (32px bold gray ink) and a 17px muted line “Your balances and recent activity.” Right, aligned with the top of the title: an account switcher (rounded custom dropdown, 320px wide) showing “Savings · 1002 4471 9083”. Options: Savings · 1002 4471 9083; Current · 1002 5520 1174; Business · 1002 8830 5561.

### Layout, top to bottom

1. Heading row (above).
2. Stat row: four equal cards, 16px gap.
3. Row A: dark balance card (1fr) and Monthly spending card (1.6fr).
4. Row B: Monthly deposits card (1fr) and Transaction distribution card (1fr).
5. Row C: Active loan card (1fr) and Recent transactions card (1.6fr).

- 16px gap between all rows and between cards in a row. Every card except the stat cards has 24px padding.

### Stat cards (design.md stat card: white, 8px radius, no border, orange glow above and below)

- Each has a small label with an 8px orange dot, a 30px bold value and a 13px muted caption.
  1. Label “Total balance”, value $40,460.75, caption “All accounts”. This one does not change when the account switcher changes.
  2. “Total deposits”, $18,400.00, caption “Savings · last 6 months”.
  3. “Total withdrawals”, $5,970.00, caption “Savings · last 6 months”.
  4. “Active loans”, 1, caption “$7,600.00 remaining”.
- Deposits and withdrawals count only completed transactions of the selected account.

### Row A

- **Balance card (dark, flat, no gradient, 20px radius, white 14% border).** Label “Savings balance” (13px light gray). Value $24,860.50 (40px bold white, 6px below the label, 10px above the rows). Then three label-and-value rows with 14%-white dividers: Account number – 1002 4471 9083; Account type – Savings; Status – a small translucent white pill “Active”. Label and value are the account’s own, so the label changes to “Current balance” or “Business balance” when switched.
- **Monthly spending card.** Title “Monthly spending” (h3) on the left and the six-month total “$5,970.00” on the right. Sub line “June to November, completed payments” (13px muted). Under it a bar chart 170px high with six bars 10px apart and a month label row below (Jun to Nov, 12px muted). Bars are blue with rounded tops (8px top corners, 4px bottom). Sample amounts and heights: Jun $820 (55%), Jul $1,150 (78%), Aug $960 (65%), Sep $1,480 (100%), Oct $710 (48%), Nov $850 (57%). The last bar (the current month) is light blue. Heights are relative to the largest month, with a 3% minimum.

### Row B

- **Monthly deposits card.** Same structure as spending. Title “Monthly deposits”, total “$18,400.00”, sub line “June to November, money received”. Amounts and heights: Jun $2,400 (62%), Jul $3,100 (79%), Aug $2,650 (68%), Sep $3,350 (86%), Oct $3,900 (100%), Nov $3,000 (77%).
- **Transaction distribution card.** Title “Transaction distribution” and sub line “Share of completed activity by type”. A single segmented bar 14px high with fully rounded segments 3px apart, widths proportional to value, 18px above and 8px below. Segment colors: blue, light blue, pale blue, neutral gray. Under it a legend of four rows with dividers, each with a 10px colored dot, the type and a right-aligned “share · amount”: Deposit 53% · $12,900.00; Withdrawal 12% · $2,870.00; Fund transfer 30% · $7,300.00; Loan repayment 5% · $1,300.00.

### Row C

- **Active loan card.** Title “Active loan”, sub line “Business expansion · 36 months”. Big value “$7,600.00 left” (28px bold, 10px below). A 10px progress bar (light-blue track, blue fill, fully rounded) showing 47% paid, with 14px above and below. Two rows: Monthly payment – $400.00; Next payment – 05 Dec 2026. A small ghost button “View loan details” (14px above) opens the Loans page.
- **Recent transactions card.** Title “Recent transactions” with a small ghost button “View all” at the right (opens Transactions). A table below: columns Transaction ID, Description, Date, Status, Amount (amount right aligned, tabular numbers). Five newest rows of the selected account:
  - TXN-48091 · Transfer to Rahim Traders · 22 Nov 2026 · Completed · −$250.00
  - TXN-48077 · Salary credit · 20 Nov 2026 · Completed · +$3,000.00
  - TXN-48064 · ATM withdrawal · 18 Nov 2026 · Completed · −$200.00
  - TXN-48052 · Cash deposit · 15 Nov 2026 · Pending · +$1,500.00
  - TXN-48040 · Transfer from Lamia Chowdhury · 12 Nov 2026 · Completed · +$750.00
- Status is a pill badge: Completed green, Pending amber, Failed red, Reversed gray. Money in is green and bold with a plus; money out is gray ink with a minus sign.

### Interactions

- Changing the account in the switcher recalculates everything that belongs to one account: the two stat cards for deposits and withdrawals, the balance card, both bar charts, the distribution bar and legend and the five rows. Numbers count up over about 0.65s; bars grow up from the baseline over 1s; the distribution segments widen over 0.9s. The total-balance card and the loan card do not change.
- Hovering a bar lightens it to the hover blue and shows a tooltip with the month and amount.
- Table rows highlight on hover (light blue tint, 3px blue bar at the left edge, avatar-like row marker not required here).
- The navbar anchors scroll to the cards: Balance (balance card), Spending (spending card), Loan (loan card), Activity (recent transactions).
- “View all” and “Send money” are normal links to Transactions and Payments.

### States

- Loading: each card shows soft gray placeholder blocks with a gentle fade until data arrives.
- Frozen or inactive selected account: a calm banner appears under the heading row (light amber tint, 14px radius, text “This account is frozen. You can see your balance but can’t send money. Contact the bank for help.”), the status row in the balance card reads “Frozen”, and the “Send money” button is disabled.
- No loan: the loan card shows “You have no active loan.” and a primary button “Apply for a loan”; the fourth stat card reads 0 with caption “No active loans”.
- No transactions: the table area shows the centered muted line “No transactions yet. Money you send or receive will show up here.” Charts show flat 3% stubs.
- Failed load: a soft red banner with “We couldn’t load your overview” and a ghost “Try again” button.

### Responsive

- Below 1000px the stat row becomes two columns and rows A, B and C stack into single columns. Below 520px the stat row is one column.
- Below 860px the sidebar is hidden. A 40px round burger button appears at the left of the navbar, next to the logo. It opens the same sidebar as a panel sliding in from the left (280px wide, over a blurred backdrop). The panel holds Overview, Payments, Transactions and Loans, then a thin divider and a small heading “On this page” with the four navbar links (Balance, Spending, Loan, Activity), then the name, role and Sign out button at the bottom. The navbar links are hidden at this size. The burger lines turn into an X while open. The panel closes when you choose a link, tap the backdrop or press Escape.
- The table scrolls sideways inside its card (minimum width about 620px).

### Motion

- Cards reveal one after another on load (rise 32px, scale .97, blur 6px to clear, 0.8s) with a 0.1s stagger in a four-step loop. After the reveal finishes, cards switch to quick hover transitions.
- Stat cards lift 4px on hover and the orange glow strengthens. Row hover and button hover as in design.md.

## 4. Customer – Payments (signed in, role: Customer)

### Purpose

- One place to move money: transfer between own accounts or to another Meridian customer, and request a deposit or a withdrawal (which staff or an admin must approve).
- Only a Customer can open it. All checks (balance, limits, PIN, recipient, ownership) are repeated on the server; the page checks only to give quick feedback. Page title: “Payments · Meridian”.

### Page frame

- Canvas-gray page with the same two-column shell: 264px sidebar, 20px gap, content up to 1160px, 16px outer padding.
- **Sidebar.** The floating dark panel as in design.md (32px radius, one soft blue glow centered vertically and anchored at the right edge). Logo “Meridian” at the top in white. Links, all white text: Overview, Payments (current page, solid blue pill), Transactions, Loans. Bottom: “Amina Rahman”, “Customer” and a solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: three tab links, Transfer (selected), Deposit, Withdraw. The selected tab is a light-blue pill with dark blue text; the others are muted gray. Right: primary button “History” that opens Transactions. Choosing a tab swaps the form below with a soft blur-in; it does not reload the page. The address can also carry #deposit or #withdraw to open that tab directly.
- **Heading row.** h1 “Payments” with the line “Send money, or request a deposit or withdrawal.” No control on the right.

### Layout, top to bottom

1. Heading row.
2. Stat row, four glow cards.
3. Main row: a wide form card on the left (1.5fr) and a stack of three cards on the right (1fr), 16px gap.

### Stat cards (orange glow above and below, 8px radius, no border)

1. “Total balance” – $40,460.75 – “All accounts”.
2. “Sent today” – $0.00 – “Transfers out”.
3. “Daily limit left” – $10,000.00 – “Resets at midnight”.
4. “Pending requests” – 1 – “Awaiting approval”.

### Left card: the form (white card, 24px padding)

**Transfer tab (default).**

- Title “Transfer money” (22px bold) and the line “Move money between your accounts or send it to another Meridian customer.” (muted, 20px below).
- “From account” rounded dropdown listing every account with its balance: “Savings · 1002 4471 9083 · $24,860.50”, “Current · 1002 5520 1174 · $3,120.00”, “Business · 1002 8830 5561 · $12,480.25”.
- A two-button pill toggle on a light gray track: “My accounts” (selected, white raised pill) and “Another customer”.
- Under the toggle, one of two fields: with My accounts a dropdown “To account” listing the other accounts; with Another customer an input “Recipient account number” (placeholder “12 digit account number”). As the 12th digit is typed a muted line under the field says “Recipient: Rahim Traders” or “No account found with this number.” A red message line sits under this block for recipient errors.
- “Amount” number input (placeholder 0.00) with its own error line below.
- “Description” input (placeholder “What is this for?”, max 60 characters).
- “Transaction PIN” password input (4 digits, placeholder “4 digits”) with the muted hint “Demo PIN: 1234” and an error line.
- Primary button “Review transfer” (14px 28px padding), 16px below the last field.
- Demo recipients: 1002 7781 0042 Rahim Traders; 1002 9014 2276 Lamia Chowdhury; 1002 6643 8830 Nusrat Jahan.

**Deposit tab.** Title “Request a deposit”, line “A staff member or admin approves deposits before your balance changes.” Fields: Account (dropdown), Amount (with error line), Request date (date input, today by default), Description (placeholder “Optional note for the approver”). Button “Submit request”.

**Withdraw tab.** Title “Request a withdrawal”, line “Withdrawals stay pending until a staff member or admin approves them.” Same fields and button as Deposit.

### Right stack

1. **Dark card “Available to send”** (flat dark, 20px radius): label, balance of the account chosen in “From account” in 40px bold white ($24,860.50), a divider row “Account – 1002 4471 9083”.
2. **Limits and fees card.** Title “Limits and fees”. Row “Daily limit – $10,000.00” followed by a 10px progress bar showing how much of today’s limit is used (0% at the start). Then rows: Per transfer – $5,000.00; Fee – $0.00; Minimum balance – $100.00.
3. **My requests card.** Title “My requests”. Up to four rows, each with the request on the left (“Deposit $3,000.00” with a 13px muted line “Savings · 10 Nov 2026”) and a status pill on the right, vertically centered. Samples: Deposit $3,000.00 · Savings · 10 Nov 2026 · Pending (amber); Withdrawal $800.00 · Current · 02 Nov 2026 · Rejected (red); Deposit $5,000.00 · Business · 21 Oct 2026 · Approved (green).

### Transfer behaviour

- Pressing “Review transfer” checks the form and shows every problem at once as small red text under the field and a soft red border on that input:
  - “Choose an account to send to.”
  - “Enter the 12 digit account number.”
  - “You can’t send money to the same account.”
  - “No account found with this number.”
  - “Enter an amount greater than $0.00.”
  - “The limit per transfer is $5,000.00.”
  - “Not enough available balance. You can send up to $24,760.50.” (balance minus the $100 minimum)
  - “This passes your daily limit. You have $X left today.”
  - “Enter your 4 digit PIN.” and “That PIN is incorrect.”
- With no problems, a confirmation dialog opens (white, 32px radius, 32px padding, up to 440px wide, blurred backdrop). Title “Confirm transfer”, line “Check the details. A completed transfer can’t be undone.” Rows: From (account and number), To (name and number), Amount, Fee, Total. Buttons right aligned: ghost “Cancel” and primary “Send money”.
- Pressing “Send money” turns the button into “Sending…” and disables it (so a double click cannot send twice). After about 0.7s the transfer is made in one step: sender is debited and, for own accounts, the receiver is credited, both with a record sharing one new transaction ID (for example TXN-48092). If the balance changed in the meantime and the transfer is no longer allowed, nothing moves and a toast says “Transfer failed. Your balance changed.”
- On success the form card is replaced by a completed panel: a 56px light-blue circle with a check mark (it pops in), title “Transfer completed”, the line “$250.00 is on its way to Rahim Traders.”, rows Transaction ID, From, To, Date and Status (green “Completed”), then buttons “New transfer” (primary) and “View transactions” (ghost). A toast “Transfer completed” appears. The dark card, the stat cards and the limit bar update at once, counting up.
- “New transfer” clears the form and returns to the Transfer tab.
- Changing “From account” updates the dark card and removes that account from the “To account” list.

### Deposit and withdrawal behaviour

- “Submit request” checks the amount (greater than zero; for a withdrawal also not more than balance minus $100, with the message “You can request up to $X from this account.”). On success a new Pending request appears at the top of My requests, the pending count in the stat card rises by one, the amount and note fields clear and a toast says “Deposit request submitted for approval” (or “Withdrawal request submitted for approval”). The balance does not change until approval. A customer can never approve their own request.

### States

- A frozen or inactive account is shown in dropdowns with the word “Frozen” after its name and cannot be chosen as a source; if all accounts are frozen the Review button is disabled and a banner explains why.
- Loading: gray placeholder blocks in the stat cards and right stack.
- Network failure on submit: the dialog closes and a toast says “Something went wrong. Nothing was sent.”
- My requests empty: “No requests yet.” in muted text.

### Responsive

- Below 1000px the main row stacks (form first, then the right stack) and the stat row has two columns; below 520px one column.
- Below 860px the sidebar becomes the burger panel at the left of the navbar. The panel holds the four page links, then “On this page” with Transfer, Deposit and Withdraw (they switch the tab and close the panel; the selected one is highlighted), then the user block with Sign out. The navbar tab links are hidden at this size.
- Dialog and success panel fill the width minus 32px.

### Motion

- Card reveal on load with 0.1s stagger. Switching tabs, or showing the success panel, blur-rises the new panel over 0.6s. The check mark circle pops in over 0.5s. The dialog pops in (scale .95, blur 6px to clear, 0.45s). The limit bar and stat numbers animate when values change. The toggle’s raised white pill slides to the chosen side over 0.25s. Reduced-motion users get all of this instantly.

## 5. Customer – Transactions (signed in, role: Customer)

### Purpose

- The full history of money in and out of the customer’s accounts, with search, filters, a detail view for every transaction, downloadable receipts and statement export.
- Only a Customer can open it and only sees their own transactions (the server filters by the signed-in owner, never by an id sent from the page). Page title: “Transactions · Meridian”.

### Page frame

- Canvas-gray page; two-column shell with a 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel (32px radius, one soft blue glow vertically centered and anchored to the right edge). Logo “Meridian” in white at the top. White-text pill links: Overview, Payments, Transactions (current page, solid blue pill), Loans. Bottom: “Amina Rahman”, “Customer”, solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: four quick-filter links: All (selected), Money in, Money out, Pending. The selected one is a light-blue pill with dark blue text. Right: primary button “Export statement”.
- **Heading row.** Left: h1 “Transactions” and the line “Every payment in and out of your accounts.” Right: a 320px rounded account dropdown. Options: All accounts; Savings · 1002 4471 9083 (default); Current · 1002 5520 1174; Business · 1002 8830 5561.

### Layout, top to bottom

1. Heading row.
2. Four stat cards (orange glow above and below, 8px radius, no border).
3. Filter card, then the table card (they can be one white card with the filters on top, 24px padding).
4. Pagination under the table.

### Stat cards

1. “Money in” – $3,750.00 – “This month”.
2. “Money out” – $850.00 – “This month”.
3. “Transactions” – 7 – “This month”.
4. “Pending” – 1 – “Awaiting approval”.

- They follow the account dropdown and count only completed transactions, except the Pending card.

### Filters

- One wrapping row of controls above the table, 10px gaps, each at least 160px wide:
  - Search input (twice as wide as the others), placeholder “Search by transaction ID”, with a small magnifier at the left inside the pill.
  - “Type” dropdown: All types, Deposit, Withdrawal, Fund transfer, Loan disbursement, Loan repayment.
  - “Status” dropdown: All statuses, Pending, Completed, Failed, Reversed.
  - “From” date input and “To” date input.
  - A ghost pill “Clear filters” that appears only when any filter is active.
- Filters apply as you type or choose, with a short 0.25s fade of the table body. The navbar quick filters work together with these: Money in shows amounts above zero, Money out shows amounts below zero, Pending shows pending only, All shows everything.

### Table

- Columns: Transaction ID (tabular figures), Description (name plus a 13px muted second line with the account name), Type, Date, Status (pill) and Amount (right aligned, green with a plus for money in, gray ink with a minus sign for money out). 14px text, 14px 12px cell padding, 1px row dividers, a muted header row (13px semibold). The whole row is clickable and shows a pointer.
- Ten rows per page. Sample rows (Savings account, newest first):
  1. TXN-48091 · Transfer to Rahim Traders · Fund transfer · 22 Nov 2026 · Completed · −$250.00
  2. TXN-48077 · Salary credit · Deposit · 20 Nov 2026 · Completed · +$3,000.00
  3. TXN-48064 · ATM withdrawal · Withdrawal · 18 Nov 2026 · Completed · −$200.00
  4. TXN-48052 · Cash deposit · Deposit · 15 Nov 2026 · Pending · +$1,500.00
  5. TXN-48040 · Transfer from Lamia Chowdhury · Fund transfer · 12 Nov 2026 · Completed · +$750.00
  6. TXN-48033 · Business expansion repayment · Loan repayment · 05 Nov 2026 · Completed · −$400.00
  7. TXN-48021 · Transfer to Nusrat Jahan · Fund transfer · 03 Nov 2026 · Failed · −$900.00
  8. TXN-47998 · Transfer to Current account · Fund transfer · 28 Oct 2026 · Completed · −$500.00
  9. TXN-47985 · Salary credit · Deposit · 20 Oct 2026 · Completed · +$3,000.00
  10. TXN-47960 · ATM withdrawal · Withdrawal · 14 Oct 2026 · Completed · −$150.00
- Failed amounts are shown in muted gray with the amount struck through softly (no color change) because no money moved. Reversed rows show “Reversed” in a gray pill.
- Pagination under the table, 16px padding on top: on the left a 13px muted line “Showing 1–10 of 48 transactions”; on the right a ghost small “Previous” (disabled on page 1), numbered round-corner page buttons 1 to 5 (current one light blue), and a primary small “Next”.

### Transaction detail drawer

- Clicking a row opens a drawer from the right (up to 440px wide, 12px from the screen edges, 32px radius, 28px padding) over a blurred backdrop. Content dissolves in a moment after the panel arrives.
- Top: a ghost small “Close” button at the right. Under it: type label in 13px muted (for example “Fund transfer”), the amount in 34px bold (−$250.00), and the status pill.
- A flat dark mini card is not used here. Details are label-and-value rows with dividers: Transaction ID (with a small blue text button “Copy”); Type; From account (name and number); To account (name and number, or “Rahim Traders · 1002 7781 0042”); Fee ($0.00); Date and time (22 Nov 2026, 14:32); Description; Reference (MRD-20261122-48091).
- Buttons at the bottom, 22px above: primary “Download receipt” and ghost “Close”.
- Status variants: Pending shows a soft amber note “Waiting for approval by the bank.” and no receipt button. Failed shows a soft red note with the reason (for example “This passed your daily limit, so no money moved.”) and no receipt button. Reversed shows a gray note “This transaction was reversed on 24 Nov 2026.” and keeps the receipt button.
- The receipt is a one-page PDF: Meridian logo top left, the words “Payment receipt”, the unique reference, a large amount, then rows for from, to, date and time, fee, status and description, and a footer “Generated by Meridian. Keep this receipt for your records.” Downloading shows a toast “Receipt downloaded”.

### Export statement dialog

- Opened by the navbar button. White, 32px radius, 440px wide. Title “Export statement” and the line “Choose what to include.” Fields: “Account” dropdown (All accounts, Savings, Current, Business); “Period” dropdown (This month, Last 3 months, Last 6 months, Custom range; choosing Custom reveals two date inputs); “Format” two-button pill toggle PDF and CSV. A muted line shows “48 transactions will be included.” Buttons: ghost “Cancel”, primary “Download”. A toast “Statement downloaded” follows.

### States

- No matches: the table is replaced by the muted centered line “No transactions match these filters.” with a ghost “Clear filters” button.
- No transactions at all: “No transactions yet. Money you send or receive will show up here.”
- Loading: ten gray placeholder rows. Error: soft red banner “We couldn’t load your transactions” with “Try again”.

### Responsive

- Below 1000px the stat row has two columns; below 520px one. The filter controls wrap to full-width rows.
- Below 860px the sidebar becomes the burger panel at the left of the navbar. The panel lists Overview, Payments, Transactions, Loans, then “On this page” with All, Money in, Money out and Pending (they filter and close the panel), then the user block and Sign out. The navbar quick-filter links are hidden at this size and “Export statement” stays.
- The table scrolls sideways inside its card (minimum width about 720px). The drawer becomes nearly full width.

### Motion

- Card reveal on load. Table rows tint on hover with a 3px blue bar sliding in at the left edge. The drawer slides in over 0.6s; its content dissolves in. Dropdown lists pop in. The table body fades briefly when filters change. Stat numbers count up when the account changes.

## 6. Customer – Loans (signed in, role: Customer)

### Purpose

- Shows the customer’s approved loan (balance, schedule, repayments), tracks the status of their applications and lets them apply for a new loan.
- Only a Customer can open it and only sees their own loans. A customer can apply but never approve or change a decision. Page title: “Loans · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel as in design.md (one soft blue glow, vertically centered, anchored at the right edge). White logo at the top. White-text pill links: Overview, Payments, Transactions, Loans (current page, solid blue pill). Bottom: “Amina Rahman”, “Customer” and a solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: anchor links My loan, Repayments, Applications, Apply, which scroll to their cards. Right: primary button “Apply for a loan” that scrolls to the form.
- **Heading row.** h1 “Loans” and the line “Track what you owe and apply for something new.” No control on the right.

### Layout, top to bottom

1. Heading row.
2. Stat row, four glow cards.
3. Row A: Active loan card (1fr) and Repayment schedule card (1.6fr).
4. Row B: Repayment history (1fr) and Applications (1fr).
5. Row C: Apply form, one full-width card with the estimate panel inside it on the right.

- 16px between rows and cards.

### Stat cards (orange glow above and below)

1. “Remaining balance” – $7,600.00 – “19 payments left”.
2. “Next payment” – $400.00 – “Due 05 Dec 2026”.
3. “Total paid” – $6,800.00 – “17 of 36 payments”.
4. “Applications” – 1 – “Under review”.

### Active loan card (id “my loan”)

- Title “Business expansion” (h3) with a green “Active” pill at the right. Sub line: “Business loan · approved 28 May 2025”.
- A 10px progress bar (light-blue track, blue fill) at 47% with the caption “47% repaid” under it.
- Rows with dividers: Amount borrowed – $12,000.00; Interest – $2,400.00; Total repayable – $14,400.00; Remaining balance – $7,600.00; Monthly payment – $400.00; Term – 36 months; Next payment – 05 Dec 2026; Paid out to – Savings · 1002 4471 9083 on 05 Jun 2025 (this was recorded as a loan disbursement transaction).

### Repayment schedule card (id “repayments”)

- Title “Repayment schedule”, sub line “Every payment is taken from your Savings account on the due date.”
- Table columns: No., Due date, Amount, Balance after, Status. Eight rows are shown by default:
  - 15 · 05 Sep 2026 · $400.00 · $8,400.00 · Paid (green)
  - 16 · 05 Oct 2026 · $400.00 · $8,000.00 · Paid
  - 17 · 05 Nov 2026 · $400.00 · $7,600.00 · Paid
  - 18 · 05 Dec 2026 · $400.00 · $7,200.00 · Upcoming (amber)
  - 19 · 05 Jan 2027 · $400.00 · $6,800.00 · Scheduled (gray)
  - 20 · 05 Feb 2027 · $400.00 · $6,400.00 · Scheduled
  - 21 · 05 Mar 2027 · $400.00 · $6,000.00 · Scheduled
  - 22 · 05 Apr 2027 · $400.00 · $5,600.00 · Scheduled
- A ghost small button “Show all 36 payments” under the table expands the list inside a scrollable area (max height 320px) and the button becomes “Show fewer”.

### Repayment history card

- Title “Repayment history”. Rows, newest first, each with the payment on the left (“Payment 17 · $400.00” and a 13px muted line “05 Nov 2026 · TXN-48033”) and a green “Completed” pill on the right: 17 · 05 Nov 2026 · TXN-48033; 16 · 05 Oct 2026 · TXN-47941; 15 · 05 Sep 2026 · TXN-47852; 14 · 05 Aug 2026 · TXN-47763; 13 · 05 Jul 2026 · TXN-47688. A ghost small link “View all in Transactions” at the bottom.

### Applications card (id “applications”)

- Title “Applications”. Rows, each clickable:
  - Education loan · $3,500.00 · 24 months — “Applied 18 Nov 2026” — Under review (amber)
  - Personal loan · $2,000.00 · 12 months — “Decided 02 Mar 2025” — Rejected (red)
  - Business expansion · $12,000.00 · 36 months — “Approved 28 May 2025” — Active (green)
- Statuses used across the product: Pending, Under review, Approved, Rejected, Active, Completed (gray).
- Clicking a row opens a drawer (440px, from the right) titled with the loan type. It shows a three-step vertical timeline (Submitted with date, Under review with date and the note “The bank is checking your details.”, Decision), then label-and-value rows: Loan type, Requested amount, Duration, Monthly income, Employment status and the customer’s description. A rejected application also shows the reason given by the bank; an approved one shows where the money was paid and a link to the loan.

### Apply form card (id “apply”)

- Title “Apply for a loan” (22px bold) and the line “Tell us what you need. The bank reviews every application.”
- Left, the form in two columns (stacking on small screens): “Loan type” dropdown (Personal, Business, Education, Home improvement); “Requested amount” number (minimum 500, maximum 50,000); “Loan duration” dropdown (12, 24, 36, 48 months); “Monthly income” number; “Employment status” dropdown (Employed, Self-employed, Student, Retired, Unemployed); “Pay into account” dropdown; then a full-width “Why do you need this loan?” textarea (20px radius, at least 20 and at most 300 characters, with a small counter at the bottom right). Primary button “Submit application”.
- Right, an estimate panel in a light-blue tint (14px radius, 20px padding): heading “Estimate”, rows Monthly payment, Total repayable, Interest, and the note “Estimate only, based on 6.7% a year (flat). The bank decides after review.” For example, $3,500.00 over 24 months gives a monthly payment of $165.29, total repayable $3,966.90 and interest $466.90. The panel updates as the amount or duration changes and shows dashes until both are filled.
- Validation messages (red, 13px, under the field): “Enter an amount between $500 and $50,000.”; “Enter your monthly income.”; “Tell us a little more (at least 20 characters).” When the monthly payment is more than 40% of the income, a soft amber hint appears under the income field: “This payment is more than 40% of your monthly income. The bank may decline it.”
- Submit opens a confirmation dialog “Submit application?” with the type, amount, duration, estimated payment and the line “You can’t edit it after sending.” (ghost “Back”, primary “Submit”). After confirming a toast says “Application submitted. We’ll let you know when it’s reviewed.”, the form clears, the Applications stat card goes up by one and the new application appears at the top of the Applications list as Pending (amber), sliding in.

### States

- No active loan: the Active loan card says “You have no active loan.” with a primary “Apply for a loan”; the schedule and history cards are replaced by one muted line each; stat cards show zeros.
- Loan fully repaid: the pill reads “Completed” (gray) and the schedule shows every row as Paid.
- Loading: gray placeholder blocks. Error: soft red banner with “Try again”.

### Responsive

- Below 1000px the stat row has two columns and rows stack; below 520px one column.
- Below 860px the sidebar becomes the burger panel at the left of the navbar. The panel lists the four page links, then “On this page” with My loan, Repayments, Applications and Apply (they scroll and close the panel), then the user block and Sign out. The navbar links are hidden and the “Apply for a loan” button stays.
- Tables scroll sideways inside their cards. The estimate panel moves under the form.

### Motion

- Card reveal on load. The progress bar fills over 1.2s. New application rows slide in. Drawer, dialog and dropdown animations as in design.md. Stat numbers count up.

## 7. Staff – Review queue (signed in, role: Bank staff)

### Purpose

- The single working page for bank staff. They register and verify customers, review transactions (search, filter, flag suspicious ones) and prepare loan applications for the admin by reading them, adding internal notes and forwarding them.
- Staff can never approve or reject a loan, approve their own requests, block or deactivate a customer, or change bank-wide settings. Those buttons do not exist on this page, and the server refuses them anyway. A Customer or Admin opening this page sees a short “You don’t have access” screen with a button back to their own home. Page title: “Review queue · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel (32px radius, one soft blue glow vertically centered and anchored at the right edge). White logo at the top. One white-text pill link, “Review queue”, shown as the current page (solid blue pill). Bottom: “Nadia Karim”, “Bank staff” and a solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: three tab links, Transactions (selected), Loans, Customers. Right: primary button “Register customer”. Choosing a tab swaps the main card without reloading.
- **Heading row.** h1 “Review queue” and the line “Transactions, loan applications and customers waiting for you.”

### Layout, top to bottom

1. Heading row.
2. Four stat cards.
3. One large white card holding the active tab (filters, table, pagination).

### Stat cards (orange glow above and below)

1. “Pending transactions” – 14 – “Waiting for review”.
2. “Loans to review” – 5 – “Applications”.
3. “Flagged today” – 2 – “Sent to admin”.
4. “Unverified customers” – 6 – “Need checking”.

### Transactions tab

- Filters in one wrapping row: search input “Search by transaction ID”; “Type” dropdown (All types, Deposit, Withdrawal, Fund transfer, Loan disbursement, Loan repayment); “Status” dropdown (Pending selected by default, plus All statuses, Completed, Failed, Reversed, Flagged); “From” and “To” date inputs.
- Table columns: Transaction ID, Type, Customer (name with the account number below in muted text), Date, Status, Amount, Action (a ghost small “Review” button). Sample rows:
  - TXN-48177 · Deposit · Amina Rahman · 10 Nov 2026 · Pending · $3,000.00
  - TXN-48160 · Withdrawal · Rahim Traders · 12 Nov 2026 · Flagged (red) · $24,000.00
  - TXN-48152 · Fund transfer · Imran Khan · 12 Nov 2026 · Pending · $4,800.00
  - TXN-48149 · Withdrawal · Sabbir Ahmed · 11 Nov 2026 · Pending · $600.00
  - TXN-48131 · Deposit · Nusrat Jahan · 09 Nov 2026 · Pending · $12,500.00 (shows a gray “Needs admin” pill next to the status because it is above staff approval limit)
- Pagination under the table, as in the customer Transactions page (“Showing 1–5 of 14”, Previous, Next).
- **Review drawer** (440px from the right, 32px radius). Top: Close button. Then the type label, the amount in 34px bold, the status pill. Label-and-value rows: Transaction ID, Type, Customer, From account, To account, Fee, Date, Description. Below, a short “Customer history” list with that customer’s last three transactions (ID, description, amount). If a rule matched, small gray chips explain why the item stands out: for example “Large amount”, “New recipient”.
  - Buttons at the bottom: for a deposit or withdrawal request up to $10,000.00 there are primary “Approve” and danger-ghost “Reject”, each opening a short confirmation dialog (reject asks for an optional reason); above that limit these two are replaced by the muted line “Above your approval limit. Flag it for an admin.” Always available: a ghost “Mark as reviewed” and a danger-ghost “Flag for admin”.
  - Own records: if the transaction belongs to the signed-in staff member, the action buttons are disabled with the line “You can’t review your own transaction.”
- **Flag dialog.** Title “Flag for admin”, a “Reason” dropdown (Unusually large amount, Repeated payments, Unfamiliar recipient, Other) and a “Note” textarea (required when the reason is Other). Buttons: ghost “Cancel”, primary “Flag transaction”. After confirming the row’s pill turns red “Flagged”, the Flagged today card goes up by one and a toast says “Flagged. The admin has been notified.”

### Loans tab

- Filters: search input “Search by applicant”; “Status” dropdown (Pending selected by default, plus Under review, All statuses).
- Table columns: Applicant (name and account number), Type, Amount, Duration, Applied, Status, Action (“Review”). Sample rows:
  - Sabbir Ahmed · Personal · $3,500.00 · 24 months · 18 Nov 2026 · Pending
  - Amina Rahman · Education · $3,500.00 · 24 months · 18 Nov 2026 · Under review
  - Lamia Chowdhury · Home improvement · $8,000.00 · 36 months · 14 Nov 2026 · Pending
  - Rahim Traders · Business · $25,000.00 · 48 months · 10 Nov 2026 · Under review
  - Nusrat Jahan · Personal · $1,200.00 · 12 months · 08 Nov 2026 · Pending
- **Loan drawer.** Top: Close. Applicant name, loan type and the status pill. Sections in order:
  1. Customer summary rows: Monthly income, Employment status, Account age, Existing loans, Average balance, and a small “Estimated payment vs income” line with a thin bar (for example 18%).
  2. The applicant’s description in a light gray rounded box.
  3. “Verification” with three checkboxes: Identity verified, Income documents seen, Address confirmed.
  4. “Internal notes”: a thread where each note shows initials, staff name, time and text (not visible to the customer); under it a textarea “Add an internal note” and a ghost small “Add note” button. New notes appear at the bottom with a quick fade.
  5. Buttons: primary “Forward to admin” (confirmation dialog “Forward this application to the admin?”; afterwards the status becomes Under review and a toast says “Forwarded to the admin”) and ghost “Request more info” (dialog with a message textarea that is sent to the customer).
  6. A muted line under the buttons: “Decisions are made by an admin. Staff can’t approve or reject loans.” No approve or reject buttons are ever shown.
  - Own applications: if the applicant is the signed-in staff member, the buttons are disabled with a soft amber note “This is your own application. Another staff member must handle it.”

### Customers tab

- Filters: search input “Search by name, email or account number”; “Verification” dropdown (All, Needs verification, Verified).
- Table columns: Customer (initials avatar, name, email below), Phone, Accounts, Registered, Verification (pill: amber “Needs verification” or green “Verified”), Action (“Open”). Sample rows: Imran Khan · 01711-000234 · 1 · 21 Nov 2026 · Needs verification; Tasnim Ahmed · 01819-554120 · 1 · 20 Nov 2026 · Needs verification; Farhan Islam · 01915-882201 · 2 · 15 Nov 2026 · Verified; Sabbir Ahmed · 01622-118840 · 1 · 11 Nov 2025 · Verified; Nusrat Jahan · 01733-905612 · 3 · 02 Feb 2022 · Verified.
- **Customer drawer.** Avatar, name and verification pill. Rows: Email, Phone, National ID (masked, for example “•••• 4821”), Address, Registered. Then “Accounts”: one small card per account (type, number, balance, status). Staff can view, not edit, balances.
  - “Verify information”: three checkboxes (Identity document, Address proof, Phone confirmed) and a primary “Mark as verified” button that stays disabled until all three are ticked. Verifying turns the pill green and lowers the Unverified customers stat.
  - “Create account” ghost button opens a dialog: “Account type” dropdown (Savings, Current, Business), “Opening note” textarea, buttons Cancel and Create account. Creating adds a card with a new 12-digit number, balance $0.00, status Active and a toast “Account created”.
  - A muted line “To block or deactivate a customer, report it to an admin.” with a ghost small “Report to admin” that opens the same flag dialog.

### Register customer dialog

- Opened from the navbar button. White, 32px radius, up to 480px wide. Title “Register a new customer”. Fields: Full name, Email, Phone, National ID number, “First account type” dropdown (Savings, Current, Business), Opening note (optional). A muted line “A temporary PIN is created for the customer.” Buttons: ghost “Cancel”, primary “Register customer”.
- Validation under each field in red: “Enter the customer’s full name.”, “Enter a valid email address.”, “This email is already registered.”, “Enter a valid phone number.”
- On success the dialog content changes to a success view: a check circle, “Customer registered”, name, new account number, and the temporary PIN shown once in a large tabular figure with a ghost small “Copy” button and the line “Share it with the customer in person. They’ll be asked to change it when they first sign in.”, plus a primary “Done”. The new customer appears at the top of the Customers tab as Needs verification and the Unverified customers card goes up by one.

### States

- Empty tabs: “Nothing waiting for review. Nice work.” (Transactions), “No applications to review.” (Loans), “No customers match.” (Customers), centered in muted text with a ghost “Clear filters” button when filters are active.
- Loading: gray placeholder rows. Error: soft red banner with “Try again”.

### Responsive

- Below 1000px the stat row has two columns; below 520px one column.
- Below 860px the sidebar becomes the burger panel at the left of the navbar. The panel lists Review queue, then “On this page” with Transactions, Loans and Customers (they switch the tab and close the panel; the current one is highlighted), then the user block and Sign out. The navbar tab links are hidden and the “Register customer” button stays.
- Tables scroll sideways inside the card. Drawers become nearly full width. The register dialog fills the width minus 32px.

### Motion

- Card reveal on load. Tab content blur-rises over 0.6s when switched. Drawers slide in and dissolve their content; dialogs pop in. Row hover tint with a blue bar. A flagged row’s pill cross-fades from amber to red. Stat numbers count up when they change.

## 8. Admin – Overview (signed in, role: Admin)

### Purpose

- The admin’s control room: totals for the whole bank, charts of how it is moving and a short list of what needs a decision right now.
- Only an Admin can open it. Staff and customers are sent to a “You don’t have access” screen. Page title: “Bank overview · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel (32px radius, one soft blue glow vertically centered and anchored at the right edge). White logo at the top. White-text pill links: Overview (current page, solid blue pill), Customers, Approvals, Settings. Bottom: “Farid Hossain”, “Administrator” and a solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: anchor links Summary, Volume, Accounts, Loans that scroll to those cards. Right: primary button “Review approvals (12)” that opens Approvals.
- **Heading row.** Left: h1 “Bank overview” and the line “Everything happening across the bank.” Right, aligned with the title: a 220px rounded dropdown “Period” with Last 6 months (default), Last 12 months, This year.

### Layout, top to bottom

1. Heading row.
2. Stat grid: eight glow cards in two rows of four (id “summary”).
3. Row A: Monthly transaction volume (1.6fr) and Account distribution (1fr).
4. Row B: Deposits vs withdrawals (1.6fr) and Loan approval statistics (1fr).
5. Row C: Monthly banking activity (1.6fr) and Needs your attention (1fr).
6. Row D: Recent activity, full width.

- 16px between rows and cards; ordinary cards have 24px padding.

### Stat cards (orange glow above and below, 8px radius, no border; label with an orange dot, 30px value, 13px caption)

1. “Total customers” – 4,820 – “Registered”.
2. “Bank accounts” – 6,134 – “Across all customers”.
3. “Total bank balance” – $48.2M – “Sum of all accounts”.
4. “Total transactions” – 92,410 – “All time”.
5. “Total deposits” – $31.6M – “Last 6 months”.
6. “Total withdrawals” – $19.3M – “Last 6 months”.
7. “Pending loan applications” – 12 – “Need a decision”.
8. “Flagged transactions” – 7 – “Need review”.

- Cards 5 and 6 follow the Period dropdown (their caption changes). Cards 7 and 8 are links: clicking them opens Approvals on the Loans tab and the Flagged tab.

### Row A

- **Monthly transaction volume** (id “volume”). Title, with the six-month total “86,400” at the right, sub line “Number of transactions per month”. Bar chart 170px high, six blue bars, last bar (current month) light blue, month labels under it. Values and heights: Jun 11,200 (64%), Jul 12,800 (73%), Aug 13,600 (77%), Sep 14,900 (85%), Oct 16,300 (93%), Nov 17,600 (100%).
- **Account distribution** (id “accounts”). Title, sub line “By account type”, a segmented flat bar (blue, light blue, pale blue) and a legend of rows with dots: Savings 52% · 3,190 accounts; Current 30% · 1,840; Business 18% · 1,104. A bold row at the bottom: Total · 6,134.

### Row B

- **Deposits vs withdrawals.** Title, with “+$12.3M net inflow” at the right, sub line “Money in and out per month, in millions”. A paired bar chart: for each month two touching bars, deposits blue and withdrawals light blue, with a small legend above (two dots with names). Deposits ($M): Jun 4.6 (79%), Jul 4.9 (84%), Aug 5.2 (90%), Sep 5.4 (93%), Oct 5.7 (98%), Nov 5.8 (100%). Withdrawals ($M): Jun 2.8 (48%), Jul 3.0 (52%), Aug 3.1 (53%), Sep 3.3 (57%), Oct 3.4 (59%), Nov 3.7 (64%). Percentages are relative to the tallest bar.
- **Loan approval statistics** (id “loans”). Title, with “180 applications” at the right. Three rows, each with a label, a count and a percentage on one line and a 10px progress bar below: Approved · 122 · 68% (blue); Rejected · 38 · 21% (light blue); Pending and under review · 20 · 11% (pale blue).

### Row C

- **Monthly banking activity.** Title, sub line “New accounts opened per month”. Six bars: Jun 88 (73%), Jul 94 (78%), Aug 101 (83%), Sep 97 (80%), Oct 112 (93%), Nov 121 (100%); same style as the volume chart.
- **Needs your attention.** Title. Three rows with dividers, each a count in a bold number, a label and a small ghost arrow button: “12 loan applications waiting” (opens Approvals, Loans tab); “9 deposit and withdrawal requests” (Approvals, second tab); “7 flagged transactions” (Approvals, Flagged tab).

### Row D

- **Recent activity.** Title. A vertical list of events with a small gray timestamp at the right: “Loan approved · Lamia Chowdhury · $8,000.00 · 22 Nov 2026”; “Account frozen · Imran Khan · 21 Nov 2026”; “Customer registered · Tasnim Ahmed · by Nadia Karim · 20 Nov 2026”; “Transaction flagged · TXN-48160 · by Nadia Karim · 12 Nov 2026”; “Limits updated · Daily transfer limit $10,000.00 · by Farid Hossain · 15 Nov 2026”.

### Interactions

- Changing the Period dropdown recalculates the deposit and withdrawal cards and every chart. Numbers count up; bars grow from the baseline over 1s.
- Hovering a bar lightens it and shows a tooltip with the month and the exact value. Hovering a stat card lifts it 4px and strengthens its glow; cards 7 and 8 and the attention rows are clickable.
- The navbar anchors scroll smoothly, leaving room under the sticky bar.

### States

- Loading: gray placeholder blocks in cards and charts. Error: soft red banner “We couldn’t load the overview” with “Try again”.
- A chart with no data shows flat 3% stubs and the muted line “No data for this period.”

### Responsive

- Below 1000px the stat grid becomes two columns and rows A to C stack; below 520px one column.
- Below 860px the sidebar becomes the burger panel at the left of the navbar. The panel lists Overview, Customers, Approvals, Settings, then “On this page” with Summary, Volume, Accounts and Loans, then the user block and Sign out. The navbar links are hidden; the “Review approvals” button stays.

### Motion

- Card reveal on load (0.1s stagger). Bars grow, segmented bars widen, progress bars fill over 1.2s. Hover lifts on stat cards. Burger, panel, tooltips and dropdown follow design.md.

## 9. Admin – Customers (signed in, role: Admin)

### Purpose

- The admin’s directory of every customer: find anyone, see their status and money, and change that status (activate, deactivate, block, freeze accounts, set limits).
- Only an Admin can open it. Page title: “Customers · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel, 32px radius, one soft blue glow vertically centered and anchored at the right edge (about a fifth of it cut off by the edge). White logo “Meridian” at the top with a light-blue dot. White-text pill links: Overview, Customers (current page, solid blue pill), Approvals, Settings. Bottom: “Farid Hossain”, “Administrator” and a solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px, padding 8px 8px 8px 24px. Left: logo. Centre: four filter links, All customers (selected), Active, Under review, Blocked; they filter the table and keep the status dropdown in step. Right: primary button “Export list”.
- **Heading row.** Left: h1 “Customers” (32px) with the line “Search, review and manage every customer account.” (17px muted). Right, level with the title: the “Add customer” button, a dark flat pill 44px high with a 28px blue circle holding a plus sign at its left and the text “Add customer” in 16px semibold white (padding 0 23px 0 9px). On hover it lifts 3px, its shadow deepens and the plus turns a quarter turn.

### Layout, top to bottom

1. Heading row (32px of space below).
2. Four stat cards.
3. One white card (24px padding) containing the filter row, the table and the pagination line.

### Stat cards (orange glow above and below, 8px radius, no border; label with an orange dot and a 30px value)

1. “Total customers” – 4,820.
2. “Under review” – 214.
3. “Active” – 4,512.
4. “Blocked” – 94.

- Total is the sum of the other three plus inactive accounts. The Total and Under review numbers rise when a customer is added; the Blocked number follows block and unblock actions.

### Filter row and table

- Filter row (16px above the table): search input (twice the width of the dropdowns) with placeholder “Search by name, email or account number”; “Status” rounded dropdown (All statuses, Active, Under review, Inactive, Blocked); “Account type” rounded dropdown (All account types, Savings, Current, Business). The table updates live as you type or choose.
- Table columns: Customer, Account type, Balance (right aligned, tabular), Joined, Status, Actions (right aligned). The Customer cell has a 38px round initials avatar (light-blue background, dark blue 13px bold initials) and, beside it, the name in bold gray ink and the email in 13px muted below. Status is a pill: Active green, Under review amber, Blocked red, Inactive gray. Actions: a ghost small “View” button.
- Sample rows:
  - Amina Rahman · amina@mail.com · Savings · $27,980.50 · Mar 2024 · Active
  - Rahim Traders · info@rahim.biz · Business · $91,200.00 · Jan 2023 · Under review
  - Imran Khan · imran@mail.com · Current · $410.00 · Aug 2025 · Blocked
  - Lamia Chowdhury · lamia@mail.com · Savings · $15,420.75 · Jun 2024 · Active
  - Sabbir Ahmed · sabbir@mail.com · Current · $3,120.00 · Nov 2025 · Active
  - Nusrat Jahan · nusrat@mail.com · Business · $58,340.10 · Feb 2022 · Inactive
- Below the table: a 13px muted line “Showing 6 of 4,820 customers” on the left and, on the right, a ghost small “Previous” (disabled on the first page) and a primary small “Next”.
- Row hover: the row tints light blue, a 3px blue bar slides in at its left edge and the avatar grows 10%.
- If nothing matches: the centered muted line “No customers match these filters. Clear the search to see everyone.”

### Add customer dialog

- Opens when “Add customer” is pressed. White, 32px radius, 32px padding, up to 440px wide, blurred backdrop, pop-in. Title “Add a new customer”. Fields: Full name, Email, “First account type” rounded dropdown (Savings, Current, Business). Buttons right aligned: ghost “Cancel”, primary “Add customer”.
- On submit the customer appears at the top of the table as Under review with a new account number and a zero balance, the filters reset, the counters update and a toast says “Customer added and sent for verification”.

### Customer drawer

- “View” opens a drawer from the right (up to 440px, 12px from the screen edges, 32px radius, 28px padding) over a blurred backdrop. The panel slides in over 0.6s and its content dissolves in 0.15s later. A ghost small “Close” button floats at the top right. Escape and a click on the backdrop also close it.
- Header: a 52px avatar, the customer name (22px bold) and the status pill. Below the header, three small pill tabs: Overview (selected), Accounts, Transactions.
- **Overview tab.** A flat dark balance card (20px radius) with the label “Balance”, the amount in 34px bold white, and rows Account number and Type. Then rows: Email; Customer since; Daily limit ($10,000.00). Buttons 22px below, wrapping: “Block account” (danger ghost) or, when blocked, “Unblock account” (primary); “Deactivate” or, when inactive, “Activate” (ghost).
- **Accounts tab.** One card per account showing the type, the number, the balance and a status pill. Each card has a “Frozen” switch (on = frozen), two small inputs “Daily limit” and “Per transaction limit” pre-filled with the current values and a ghost small “Save limits”. After the cards, a ghost “Create account” button opens a small dialog (account type dropdown, optional note).
- **Transactions tab.** A compact list of the customer’s latest eight transactions (ID, description, date, amount, status pill) and a ghost “Show more” button that loads eight more. Read only.

### Confirmations and feedback

- Every status change opens a confirmation dialog with a title, one sentence and the buttons Cancel and Confirm:
  - Block: “Block this account?” – “The customer will not be able to sign in or move money until you unblock it.”
  - Unblock: “Unblock this account?” – “The customer regains access to their accounts.”
  - Deactivate: “Deactivate this account?” – “The account stays on record but cannot be used.”
  - Activate: “Activate this account?” – “The customer can use their account again.”
  - Freeze: “Freeze this account?” – “Money can’t leave or enter this account until you unfreeze it.” Unfreeze mirrors it.
- After confirming, the table pill, the drawer pill and the stat counters update at once and a toast appears at the bottom: “Account blocked”, “Account unblocked”, “Account deactivated”, “Account activated”, “Account frozen”, “Account unfrozen” or “Limits saved”. The toast fades out after about 2.8s.
- Limit fields show a red message if the per-transaction limit is higher than the daily limit: “The per transaction limit can’t be higher than the daily limit.”

### States

- Loading: gray placeholder rows. Error: soft red banner “We couldn’t load customers” with “Try again”. No customers at all: “No customers yet.”

### Responsive

- Below 1000px the stat row has two columns; below 520px one column.
- Below 860px the sidebar disappears and a 40px round burger button appears at the left of the navbar, next to the logo. It opens the same sidebar as a 280px panel sliding in from the left over a blurred backdrop. The panel lists Overview, Customers, Approvals, Settings, then a divider and the heading “Customer views” with All customers, Active, Under review and Blocked (they filter the table and close the panel; the current one is highlighted), then the name, role and Sign out button. The navbar filter links are hidden at this size; “Export list” stays. The burger turns into an X while open; Escape, the backdrop and choosing a link close it.
- The table scrolls sideways inside its card (minimum width about 720px). The “Add customer” button moves below the heading text and aligns left.

### Motion

- Card reveal on load. Stat cards lift on hover and the glow strengthens. Dropdown lists pop open; the chevron turns half a turn. Drawer slide and dissolve, dialog pop, toast rise and fade, row hover bar and avatar growth as in design.md.

## 10. Admin – Approvals (signed in, role: Admin)

### Purpose

- The one place where the admin makes decisions: loan applications, deposit and withdrawal requests, and transactions flagged by staff or by automatic rules.
- Only an Admin can open it. An admin can never approve their own loan or request. Every approval records a transaction and notifies the customer. Page title: “Approvals · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel (32px radius, one soft blue glow vertically centered and anchored at the right edge). White logo at the top. White-text pill links: Overview, Customers, Approvals (current page, solid blue pill), Settings. Bottom: “Farid Hossain”, “Administrator”, solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: three tab links with counts, Loans (12) selected, Deposits and withdrawals (9), Flagged (7). The selected one is a light-blue pill. Right: primary button “Export” (exports the current tab as CSV).
- **Heading row.** h1 “Approvals” and the line “Decide on loans, money requests and flagged activity.” No control on the right.

### Layout, top to bottom

1. Heading row.
2. Four stat cards.
3. One white card (24px padding) with the filter row, the table of the active tab and the pagination line.

### Stat cards (orange glow above and below)

1. “Pending loans” – 12 – “Need a decision”.
2. “Pending requests” – 9 – “Deposits and withdrawals”.
3. “Flagged” – 7 – “Need review”.
4. “Approved this month” – 31 – “Loans and requests”.

### Loans tab

- Filters: search “Search by applicant”; “Status” dropdown (Pending and under review by default; All statuses, Pending, Under review, Approved, Rejected, Active, Completed); “Type” dropdown (All types, Personal, Business, Education, Home improvement).
- Table columns: Applicant (avatar, name, account number below), Type, Amount, Duration, Applied, Staff note (one line, truncated), Status, Action (ghost small “Review”). Sample rows:
  - Amina Rahman · Education · $3,500.00 · 24 months · 18 Nov 2026 · “Income verified” · Under review
  - Rahim Traders · Business · $25,000.00 · 48 months · 10 Nov 2026 · “Strong cash flow, forwarded” · Under review
  - Sabbir Ahmed · Personal · $3,500.00 · 24 months · 18 Nov 2026 · “Awaiting documents” · Pending
  - Lamia Chowdhury · Home improvement · $8,000.00 · 36 months · 14 Nov 2026 · “Documents complete” · Pending
  - Nusrat Jahan · Personal · $1,200.00 · 12 months · 08 Nov 2026 · “No notes” · Pending
- **Loan drawer** (440px from the right). Header: Close button, applicant name, loan type, status pill. Sections in order: (1) Application rows: Requested amount, Duration, Estimated monthly payment, Monthly income, Employment status, and the applicant’s description in a light gray rounded box. (2) Customer summary rows: Account age, Average balance, Existing loans, Payments made on time. (3) Staff notes: a thread of initials, name, time and note text. (4) Decision area, only for Pending and Under review: primary “Approve” and danger-ghost “Reject” side by side. For Active loans the decision area is replaced by a repayment block: a progress bar, remaining balance and the last five repayments. For Approved, Rejected and Completed it shows a decision record (who, when, reason).
- **Approve dialog.** Title “Approve this loan?” Rows: Amount – $3,500.00; Paid into – Savings · 1002 4471 9083; Monthly payment – $165.29 for 24 months; Total repayable – $3,966.90. A line below: “The money is paid out right away and recorded as a loan disbursement transaction. The customer is notified.” Buttons: ghost “Cancel”, primary “Approve loan”. After confirming: the status becomes Active, the pending counters drop by one and a toast says “Loan approved. Customer notified.”
- **Reject dialog.** Title “Reject this application?” A textarea labeled “Reason (shown to the customer)”, at least 10 characters; if empty the red message “Add a reason so the customer knows why.” appears. Buttons: ghost “Cancel”, danger “Reject application”. Afterwards the status becomes Rejected and a toast says “Application rejected. Customer notified.”
- Own application: if the applicant is the signed-in admin, Approve and Reject are disabled with the soft amber note “You can’t decide your own application.”

### Deposits and withdrawals tab

- Filters: search “Search by customer”; “Type” dropdown (All types, Deposit, Withdrawal); “Status” dropdown (Pending default, Approved, Rejected, All statuses).
- Table columns: Request (type and request ID in muted text), Customer (name and account), Amount, Requested, Note (truncated), Status, Action (primary small “Approve” and danger-ghost small “Reject”). Sample rows:
  - Deposit REQ-1031 · Amina Rahman · Savings · $3,000.00 · 10 Nov 2026 · “Cash deposit at branch” · Pending
  - Withdrawal REQ-1044 · Rahim Traders · Business · $24,000.00 · 12 Nov 2026 · “Supplier payment” · Pending
  - Deposit REQ-1047 · Nusrat Jahan · Business · $12,500.00 · 09 Nov 2026 · “Client cheque” · Pending
  - Withdrawal REQ-1050 · Sabbir Ahmed · Current · $600.00 · 11 Nov 2026 · no note · Pending
- Approve opens a dialog: “Approve this deposit?” (or withdrawal) with rows Customer, Account, Amount and the line “The balance changes right away and the customer is notified.” Buttons Cancel and Approve. A withdrawal larger than the balance shows a soft red line in the dialog “The balance is too low to approve this withdrawal.” and the Approve button stays disabled. Reject opens a dialog with an optional reason textarea.
- After approval the row’s pill turns green, a transaction is recorded and a toast says “Deposit approved. Balance updated.” (or “Withdrawal approved. Balance updated.”); after rejection “Request rejected. Customer notified.”
- Own requests: if the request belongs to the signed-in admin, both buttons are disabled with the title text “You can’t approve your own request.”

### Flagged tab

- Filters: search “Search by transaction ID”; “Reason” dropdown (All reasons, Unusually large amount, Repeated payments, Unfamiliar recipient, Other); “Flagged by” dropdown (Anyone, Staff, Automatic rule).
- Table columns: Transaction ID, Customer, Reason (pill), Flagged by, Amount, Date, Action (ghost small “Review”). Sample rows:
  - TXN-48160 · Rahim Traders · Unusually large amount · Nadia Karim · $24,000.00 · 12 Nov 2026
  - TXN-48152 · Imran Khan · Repeated payments · Automatic rule · $4,800.00 · 12 Nov 2026
  - TXN-48109 · Sabbir Ahmed · Unfamiliar recipient · Nadia Karim · $2,300.00 · 08 Nov 2026
  - TXN-48066 · Tasnim Ahmed · Unusually large amount · Automatic rule · $9,900.00 · 05 Nov 2026
- **Flag drawer.** Transaction rows (ID, type, from, to, amount, date, description), the flag reason and the flagger’s note in a light gray box, and the customer’s recent history (last three transactions). Buttons: primary “Clear flag”, ghost “Reverse transaction”, danger-ghost “Freeze account”. Each opens a confirmation dialog: “Clear this flag?” – “The transaction is treated as normal.”; “Reverse this transaction?” – “The money goes back to the sender. The original record stays in the history with the status Reversed.”; “Freeze this account?” – “Money can’t leave or enter it until you unfreeze it.” Toasts: “Flag cleared”, “Transaction reversed”, “Account frozen”.

### States

- Empty tab: “Nothing waiting. You’re all caught up.” centered in muted text. Loading: gray placeholder rows. Error: soft red banner with “Try again”.
- A decision that fails on the server leaves the row unchanged and shows the toast “Something went wrong. Nothing was changed.”

### Responsive

- Below 1000px the stat row has two columns; below 520px one column.
- Below 860px the sidebar becomes the burger panel at the left of the navbar, listing Overview, Customers, Approvals and Settings, then “On this page” with Loans, Deposits and withdrawals and Flagged (they switch the tab and close the panel; the current one is highlighted), then the user block and Sign out. The navbar tabs are hidden and “Export” stays.
- Tables scroll sideways inside the card; drawers and dialogs become nearly full width.

### Motion

- Card reveal on load. Tab content blur-rises over 0.6s. Row hover tint with a blue bar. Pills cross-fade when status changes. Drawer slide and dissolve, dialog pop, toast rise and fade, dropdown pop.

## 11. Admin – Settings (signed in, role: Admin)

### Purpose

- Bank-wide rules in one place: transaction limits, the rules that detect suspicious activity, security options, a read-only summary of what staff may do, and a log of recent changes.
- Only an Admin can open it. Staff and customers see a short “You don’t have access” screen, and the server refuses their requests. Page title: “Settings · Meridian”.

### Page frame

- Canvas-gray page; 264px sidebar, 20px gap, content up to 1160px wide, 16px outer padding.
- **Sidebar.** Floating dark panel (32px radius, one soft blue glow vertically centered and anchored at the right edge). White logo at the top. White-text pill links: Overview, Customers, Approvals, Settings (current page, solid blue pill). Bottom: “Farid Hossain”, “Administrator”, solid white “Sign out” pill.
- **Navbar.** Glass pill, sticky, centered, max width 860px. Left: logo. Centre: anchor links Limits, Suspicious activity, Security, Activity log (scroll to the cards). Right: primary button “Save changes”, disabled (faded) until something is edited.
- **Heading row.** h1 “Settings” and the line “Bank-wide rules. Changes apply to every customer.” No control on the right.

### Layout, top to bottom

1. Heading row.
2. Two columns, 16px gap: left (1.4fr) holds Transaction limits and Suspicious activity; right (1fr) holds Security, What staff can do and Activity log. Cards in a column are 16px apart. There are no stat cards on this page.
3. A floating unsaved-changes bar (see below).

### Transaction limits card (id “limits”)

- Title “Transaction limits” and the line “Applies to all customers unless an account has its own limit.”
- Fields, 16px apart, each with a label, a pill input with a dollar sign prefix and a 13px muted helper line:
  - “Daily transfer limit” – 10,000.00 – “The most one customer can send in a day.”
  - “Maximum single transaction” – 5,000.00 – “The most allowed in one transfer.”
  - “Minimum account balance” – 100.00 – “Money that always stays in an account.”
  - “Transfer fee” – 0.00 – “Charged to the sender for each transfer.”
  - “Staff approval limit” – 10,000.00 – “The largest deposit or withdrawal staff can approve.”
- A muted line at the bottom: “Last changed by Farid Hossain on 15 Nov 2026.”
- Validation under the field in red as you type: “The single-transaction maximum can’t be higher than the daily limit.”; “Enter a number of 0 or more.”; “The minimum balance can’t be higher than the maximum single transaction.” An invalid card keeps Save disabled.

### Suspicious activity card (id “suspicious activity”)

- Title “Suspicious activity” and the line “Simple rules that flag unusual payments for review.”
- Four rows with dividers, each with a switch at the left, a bold rule name, a 13px muted sentence with inline number inputs, and at the right a small gray count of flags this month:
  1. Large transaction – “Flag any transaction over $9,000.” – 14 flags this month.
  2. Rapid transfers – “Flag more than 5 transfers within 60 minutes.” – 6 flags.
  3. New recipient, high amount – “Flag a first payment to a new recipient over $3,000.” – 9 flags.
  4. Failed PIN attempts – “Flag after 3 wrong PINs in a row.” – 3 flags.
- Turning a switch off dims the sentence and disables its inputs.

### Security card (id “security”)

- Title “Security”. Rows with dividers: a switch “Require transaction PIN on every transfer” (on); a switch “Two-factor confirmation for sensitive actions” (on) with the helper “Large transfers and changes to these settings.”; a rounded dropdown “Session timeout” (15 minutes, 30 minutes selected, 1 hour); a rounded dropdown “Lock account after failed sign-ins” (3 attempts, 5 attempts selected, 10 attempts).

### What staff can do card (read only)

- Title “What staff can do”. Two short groups with blue dot bullets for the first group and gray dot bullets for the second:
  - Can do: register and verify customers; create customer accounts; review and flag transactions; approve routine deposits and withdrawals; add notes and forward loan applications.
  - Cannot do: approve or reject loans; approve their own requests; block or deactivate customers; change limits or anything on this page.

### Activity log card (id “activity log”)

- Title “Activity log”. Newest first, each with the change on one line and a muted line with who and when:
  - Daily transfer limit changed from $8,000.00 to $10,000.00 · Farid Hossain · 15 Nov 2026, 10:12
  - Rapid transfers rule turned on · Farid Hossain · 02 Nov 2026, 09:40
  - Session timeout set to 30 minutes · Farid Hossain · 21 Oct 2026, 16:05
  - Minimum account balance set to $100.00 · Farid Hossain · 12 Oct 2026, 11:20
  - Two-factor confirmation turned on · Farid Hossain · 01 Oct 2026, 14:48
- A ghost small “Show more” button at the bottom loads older entries.

### Unsaved changes bar and saving

- As soon as any value changes, a glass pill bar rises from the bottom of the screen: centered, up to 560px wide, 24px above the bottom edge, with the text “You have unsaved changes” at the left and, at the right, a ghost small “Discard” and a primary small “Save changes”. The navbar “Save changes” button becomes active at the same time and does the same thing. The bar hides when nothing is changed.
- “Discard” restores every field to its saved value with a quick fade.
- “Save changes” opens a confirmation dialog: title “Save these changes?”, a list of each change in the form “Daily transfer limit: $10,000.00 → $12,000.00”, and the line “Limits apply to every customer right away.” Buttons: ghost “Cancel”, primary “Save changes”.
- After saving: a toast “Settings saved”, the bar hides, the “Last changed” line updates and the Activity log gains new entries at the top with a quick fade.

### States

- Loading: gray placeholder blocks in cards. Error on save: nothing changes, the bar stays and a toast says “Something went wrong. Nothing was saved.”

### Responsive

- Below 1000px the two columns stack (left cards first).
- Below 860px the sidebar becomes the burger panel at the left of the navbar, listing Overview, Customers, Approvals, Settings, then “On this page” with Limits, Suspicious activity, Security and Activity log (they scroll and close the panel), then the user block and Sign out. The navbar links are hidden; “Save changes” stays. The unsaved bar spans the screen width minus 24px.

### Motion

- Card reveal on load. The unsaved bar rises with a 0.5s ease and fades out. Switches slide over 0.25s. Dimmed rules fade. Dialog pop, toast rise and fade, new log entries fade in.
