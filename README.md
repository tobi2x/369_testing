
# GrabDocs E2E Testing Suite (Jest + Puppeteer)

This project is a **full end-to-end (E2E) automated testing suite** for the **GrabDocs** web application.
It uses **Jest** + **Puppeteer** to simulate real browser interactions, verify UI flows, test data entry, and validate dynamic features like OTP login, file upload, chat assistant responses, theme switching, and calendar event creation/deletion.

---

## ✨ Features

The automated suite currently supports:

### 🔐 **1. Login + OTP (2FA) Automation**

* Username + password submission
* Automatic OTP entry
* Dashboard verification
* Screenshot capture on each state

### 📤 **2. File Upload Workflow**

* Navigate to Upload page
* Upload `.docx` files
* Confirm appearance in Files list
* Screenshot after each step

### 🎨 **3. Settings > Theme Toggle**

* Navigate to Settings
* LocalStorage-based theme switching
* Light → System theme validation
* UI-independent toggle (works across app versions)

### 💬 **4. Smart Chat Feature Test**

* Send text message to chatbot
* Wait for response
* Screenshot of chat output

### 📅 **5. Calendar Create / Open / Delete Test**

* Navigate to Calendar
* Create event (with randomized title/description)
* Open event from calendar grid
* Delete event
* Full screenshot documentation

### 📸 **6. Screenshot Logging**

Every test saves screenshots automatically under:

```
/screenshots_grab_docs/
```

Useful for debugging and CI reporting.

---

## 📂 Project Structure

```
tests/
│
├── upload.ui.test.js        # File upload test
├── theme.ui.test.js         # Theme toggle test
├── chat.ui.test.js          # Chat interaction test
├── calendar.ui.test.js      # Calendar create/delete test
│
screenshots_grab_docs/       # Auto-generated screenshots
│
.env                         # Environment variables
README.md                    # This documentation
package.json
jest.config.js
```

---

## ⚙️ Setup

### 1. Install dependencies

```
npm install
```

Make sure Puppeteer is installed:

```
npm install puppeteer
```

### 2. Create a `.env` file

```
GRABDOCS_USERNAME=your_email_here
GRABDOCS_PASSWORD=your_password_here
GRABDOCS_OTP_BYPASS=123456
```

These values are automatically loaded in every test.

### 3. Make sure screenshots directory exists

The test suite will automatically create it if missing:

```
screenshots_grab_docs/
```

---

## ▶️ Running Tests

### Run a specific test:

```
npx jest tests/upload.ui.test.js --runInBand
```

### Run all tests:

```
npx jest --runInBand
```

> **Why `--runInBand`?**
> Puppeteer tests must run sequentially to avoid Chrome session conflicts.

---

## 🧪 Included Tests

### ✅ Upload Test

```
npx jest tests/upload.ui.test.js --runInBand
```

### 🎨 Settings / Theme Test

```
npx jest tests/theme.ui.test.js --runInBand
```

### 💬 Chat Test

```
npx jest tests/chat.ui.test.js --runInBand
```

### 📅 Calendar Test

```
npx jest tests/calendar.ui.test.js --runInBand
```

---

## 🛠 Tech Stack

* **Node.js**
* **Jest** – test runner
* **Puppeteer** – Chrome automation
* **dotenv** – loads testing credentials
* **XPath selectors** – robust locator strategy compatible with React/Next.js UI
