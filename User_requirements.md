# **Task Title: Advanced Digital Banking Management System**

## **Task Overview**

Build a professional, secure, and feature-rich Digital Banking Management System using Next.js.

The platform should simulate a real-world banking environment where customers can manage their bank accounts, transfer funds, monitor transactions, apply for loans, and manage their financial activities.

The system will have three primary roles: **Admin, Bank Staff, and Customer**.

As a developer, your goal is to build more than a simple banking dashboard. You are expected to develop a complete banking workflow with proper business logic, transaction consistency, role-based permissions, and a professional user experience.

The application should feel like a modern fintech product that could realistically be used by a banking organization.

**User Roles & Capabilities**

**1\. Admin**

### **● Dashboard & Analytics**

Admin should have access to a complete banking overview:

- Total Registered Customers
- Total Bank Accounts
- Total Bank Balance
- Total Deposits
- Total Withdrawals
- Total Transactions
- Pending Loan Applications

Display analytics using charts and graphs.

### **● Customer Management**

Admin should be able to:

- View all customers
- Search customers
- View customer details
- Activate or deactivate accounts
- Block suspicious accounts
- View customer transaction history

### **● Bank Account Management**

Admin should be able to:

- Create bank accounts
- View all accounts
- Update account information
- Freeze or unfreeze accounts
- Set account transaction limits

### **● Loan Management**

Admin should be able to:

- View loan applications
- Approve loan applications
- Reject loan applications
- View loan repayment history

**2\. Bank Staff**

### **● Customer Operations**

Bank staff should be able to:

- Register new customers
- Create customer bank accounts
- Verify customer information
- View customer account details

### **● Transaction Management**

Staff should be able to:

- View transactions
- Search transactions by transaction ID
- Filter transactions by date and type
- Review pending transactions
- Flag suspicious transactions for admin review

### **● Loan Assistance**

Staff should be able to:

- View loan applications
- Review customer information
- Add internal notes
- Forward applications for admin approval

Staff should not have permission to approve their own loan applications or modify bank-wide financial settings.

**3\. Customer**

### **● Customer Dashboard**

Every customer should have a personalized dashboard displaying:

- Total Account Balance
- Total Deposits
- Total Withdrawals
- Recent Transactions
- Active Loans
- Account Information

Customers should be able to switch between multiple bank accounts if they have more than one.

### **● Account Management**

Customers should be able to:

- View account details
- View account number
- View account type
- Check available balance
- View account status
- Download account statements

Account types:

- Savings Account
- Current Account
- Business Account

### **● Fund Transfer**

Implement a complete fund transfer system.

Customers should be able to transfer money:

- Between their own accounts
- To another customer within the bank

Transfer form should include:

- Recipient Account Number
- Transfer Amount
- Description
- Transaction PIN

The system must validate:

- Sufficient balance
- Valid recipient account
- Account status
- Transaction limits
- Valid transaction PIN

Every successful transfer should generate a unique transaction ID.

Both sender and receiver should receive corresponding transaction records.

### **● Deposit & Withdrawal**

Customers should be able to submit deposit and withdrawal requests.

Each request should contain:

- Account
- Amount
- Request Date
- Description

Request statuses:

- Pending
- Approved
- Rejected

For this assessment, deposits and withdrawals can be simulated through an admin/staff approval workflow rather than real payment gateway integration.

**Core Features & Technical Requirements**

## **1\. Authentication & Role-Based Security**

Implement authentication using NextAuth or a custom authentication solution.

Required roles:

- Admin
- Bank Staff
- Customer

Implement proper route protection.

Examples:

- Customers cannot access admin dashboards.
- Staff cannot modify admin-only settings.
- Admin can access all management sections.
- Customers can only access their own financial information.

All authorization checks must be enforced on the server/API level, not just by hiding frontend components.

**2\. Transaction Management System**

Build a complete transaction management module.

Transaction types:

- Deposit
- Withdrawal
- Fund Transfer
- Loan Disbursement
- Loan Repayment

Every transaction should contain:

- Transaction ID
- Sender Account
- Receiver Account (if applicable)
- Transaction Type
- Amount
- Transaction Fee
- Transaction Date
- Transaction Status
- Description

Transaction statuses:

- Pending
- Completed
- Failed
- Reversed

Implement:

- Transaction history
- Transaction details
- Search by transaction ID
- Date filtering
- Type filtering
- Pagination
- Transaction receipt generation

**Important:** A fund transfer must update both accounts consistently. A failed transfer must never result in money being deducted from only one account.

**3\. Loan Management System**

Customers should be able to apply for loans.

Loan application fields:

- Loan Type
- Requested Amount
- Loan Duration
- Monthly Income
- Employment Status
- Application Description

Loan statuses:

- Pending
- Under Review
- Approved
- Rejected
- Active
- Completed

Customers should be able to:

- Apply for loans
- View application status
- View approved loan details
- View repayment schedule
- Track remaining loan balance
- View repayment history

Admin should be able to approve or reject loan applications.

Approved loans should be disbursed through a recorded banking transaction.

**4\. Redux Toolkit (Mandatory)**

Redux Toolkit must be used for global state management.

You are required to implement:

- Redux Store Configuration
- Multiple Slices
- Async Thunks or RTK Query
- Centralized Loading States
- Error Handling
- Authentication State
- Account State
- Transaction State
- Loan State

You should organize Redux logic into separate feature-based modules.

Avoid putting all application logic into a single slice.

**Bonus:** Use RTK Query for API data fetching, caching, invalidation, and synchronization.

**5\. Professional Banking UI/UX**

The UI must look like a production-level fintech banking application.

Required design elements:

- Professional sidebar navigation
- Modern dashboard cards
- Clean transaction tables
- Advanced filter interfaces
- Professional forms
- Interactive charts
- Account balance visualization
- Status badges
- Responsive navigation
- Confirmation dialogs

The application must support:

- Desktop
- Tablet
- Mobile

Use a consistent design system with professional typography, spacing, colors, and reusable components.

Avoid generic template-like dashboards.

**6\. Data Visualization**

Use Recharts or Chart.js.

Admin dashboard should include:

- Monthly Transaction Volume
- Deposit vs Withdrawal
- Account Distribution
- Loan Approval Statistics
- Monthly Banking Activity

Customer dashboard should include:

- Monthly Spending
- Monthly Deposit History
- Transaction Distribution

Charts should use real application data rather than hardcoded values.

**Security & Data Integrity**

Banking operations require strict data consistency.

Implement the following:

- Server-side balance validation
- Atomic fund transfers
- Transaction history preservation
- Account ownership verification
- Transaction PIN validation
- Role-based authorization
- Duplicate transaction prevention
- Proper error handling

A customer must never be able to:

- Transfer more money than their available balance.
- Modify their account balance directly.
- Access another customer's transactions.
- Approve their own deposit or withdrawal requests.
- Manipulate transaction amounts through frontend requests.

Use database transactions for financial operations wherever supported.

Never trust balance values sent from the frontend.

**Bonus Challenges**

These features are optional but highly recommended.

### **1\. Transaction Receipt**

Generate downloadable PDF receipts containing transaction details and a unique transaction reference.

### **2\. Notification System**

Notify customers when:

- Money is received.
- A transfer is completed.
- A deposit is approved.
- A withdrawal is rejected.
- A loan is approved or rejected.

### **3\. Transaction Limits**

Allow admin to configure:

- Daily transfer limit
- Maximum single transaction amount
- Minimum account balance

### **4\. Account Statement Export**

Allow customers to download transaction statements in CSV or PDF format.

### **5\. Two-Factor Authentication**

Implement an additional verification step for sensitive banking operations.

### **6\. Suspicious Transaction Detection**

Create a simple rule-based system that flags unusual transaction patterns for admin review.

### **7\. Dark Mode**

Implement a complete light/dark theme with consistent styling across all dashboard pages.

**Tech Stack**

● **Framework:** Next.js (App Router)

● **Language:** TypeScript (Preferred)

● **Styling:** Tailwind CSS or any professional UI library

● **State Management:** Redux Toolkit (Mandatory)

● **API Data Management:** RTK Query (Recommended)

● **Charts:** Recharts or Chart.js

● **Authentication:** NextAuth or Custom Authentication Solution

Use the above technologies as the core stack. Additional libraries may be used when necessary and should be documented in the README.

**What to Submit**

● **Live Link:** A fully deployed version of the banking application (Vercel or Netlify).

● **GitHub Repository:** A public repository containing clean, modular, and maintainable code.

● **README.md:** Must include:

- Project Overview
- Application Features
- User Roles & Permissions
- Redux Toolkit Architecture
- RTK Query Implementation
- Authentication Strategy
- Transaction Processing Logic
- Database Structure
- Security Implementation
- Environment Variables
- Local Setup Instructions
- Deployment Instructions
- Demo Credentials for all three roles

**Evaluation Focus**

The assessment will evaluate:

- Next.js App Router
- TypeScript
- Redux Toolkit Architecture
- RTK Query
- Authentication & Authorization
- Complex CRUD Operations
- Financial Business Logic
- Transaction Consistency
- Database Design
- API Integration
- Form Validation
- Data Visualization
- Professional UI/UX
- Responsive Design
- Security & Error Handling
- Code Quality & Maintainability

A beautiful dashboard without correct banking logic will not be considered a complete solution.

Similarly, implementing financial operations without proper security and transaction consistency will significantly affect the evaluation.

**The main objective is to demonstrate that you can build a realistic, secure, and professional digital banking platform using modern frontend technologies and proper application architecture.**

**Submission Rules & Details**

\*Create it fully using nextjs (both frontend and backend). But write the backend such that later i can rewrite it for FastAPI.

● The deployed application must be accessible to evaluators.

● GitHub repository must be public. **With proper [Redme.MD](http://Redme.MD) file**

● Demo credentials for Admin, Bank Staff, and Customer must be provided.

● All major banking workflows must be functional.

● No real banking credentials, real payment cards, or actual financial transactions should be used. This is a simulated banking assessment project.

● All required environment variables must be documented.

● The application must work properly on desktop and mobile.
