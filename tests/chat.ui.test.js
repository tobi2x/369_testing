const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// ---- Config ----
const USERNAME = process.env.GRABDOCS_USERNAME;
const PASSWORD = process.env.GRABDOCS_PASSWORD;
const OTP_CODE = process.env.GRABDOCS_OTP_BYPASS;

// ---- Screenshot Directory ----
const SCREENSHOT_DIR = "screenshots_grab_docs";

// ---- Setup ----
let browser;
let page;

// Ensure screenshot directory
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const takeScreenshot = async (name) => {
  const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`Screenshot saved: ${filePath}`);
};

// Universal sleep that works for all Puppeteer versions
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

describe("GrabDocs Auto 2FA + Dashboard + Chat Test", () => {
  jest.setTimeout(150000);

  beforeAll(async () => {
    console.log("\n=== GRABDOCS AUTOMATION TEST START ===");

    if (!USERNAME || !PASSWORD || !OTP_CODE) {
      throw new Error("Missing GRABDOCS_USERNAME / PASSWORD / OTP env vars");
    }

    browser = await puppeteer.launch({
      headless: false,
      args: ["--start-maximized", "--no-sandbox", "--disable-setuid-sandbox"],
      defaultViewport: null,
    });

    page = await browser.newPage();
    page.setDefaultTimeout(20000);
    page.setDefaultNavigationTimeout(20000);
  });

  afterAll(async () => {
    if (browser) await browser.close();
    console.log("\nGRABDOCS AUTOMATION TEST COMPLETED SUCCESSFULLY.");
  });

  test("[1] Login + Automatic OTP", async () => {
    console.log("\n[1] Performing Login Test...");

    await page.goto("https://app.grabdocs.com/login", {
      waitUntil: "networkidle2",
    });

    // Username field
    const usernameField = await page.waitForSelector(
      "xpath/.//input[@type='text' or contains(@placeholder,'Username')]"
    );
    await usernameField.type(USERNAME);

    // Password field
    const passwordField = await page.waitForSelector(
      "xpath/.//input[@type='password']"
    );
    await passwordField.type(PASSWORD);

    // Sign-in
    const signInButton = await page.$(
      "xpath/.//button[contains(., 'Sign in')]"
    );
    await signInButton.click();
    console.log("Credentials submitted — waiting for 2FA...");
    await takeScreenshot("login_success");

    // OTP
    const otpField = await page.waitForSelector(
      "xpath/.//input[@type='text' and (contains(@placeholder,'code') or contains(@placeholder,'OTP') or contains(@name,'otp'))]",
      { timeout: 30000 }
    );
    await otpField.type(OTP_CODE);
    console.log(`OTP entered: ${OTP_CODE}`);

    const verifyButton = await page.$(
      "xpath/.//button[contains(., 'Verify')] | .//button[contains(., 'Continue')] | .//button[contains(., 'Submit')]"
    );
    await verifyButton.click();
    console.log("Verifying OTP...");
    await takeScreenshot("otp_verified");

    // Dashboard
    await page.waitForSelector(
      "xpath/.//div[contains(., 'Drop files') or contains(., 'Upload documents') or contains(., 'Reach') or contains(., 'Workspace')]",
      { timeout: 60000 }
    );
    console.log("Dashboard loaded.");
    await takeScreenshot("dashboard_loaded");
  });

  test("[2] Chat Query + Reply", async () => {
    console.log("\n[2] Testing Chat Feature...");

    // Chat input
    const chatInput = await page.waitForSelector(
      "xpath/.//textarea | .//input[contains(@placeholder,'Ask') or contains(@placeholder,'message')]",
      { timeout: 30000 }
    );

    const query = 'find the document name  ';
    await chatInput.type(query);
    console.log(`Sent chat query: ${query}`);

    // Press Enter
    await page.keyboard.press("Enter");

    console.log("Waiting for chatbot reply...");
    await page.waitForSelector(
      "xpath/.//div[contains(., 'text') or contains(., 'document') or contains(., 'not found') or contains(., 'found')]",
      { timeout: 40000 }
    );
    console.log("Chatbot reply received.");
    await takeScreenshot("chat_reply_received");

    await sleep(1000);
  });

  // -------------------------------------------------------------
  // [3] LOGOUT not implemented yet
  // -------------------------------------------------------------
});
