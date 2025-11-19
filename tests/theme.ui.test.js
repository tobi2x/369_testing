const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
require("dotenv").config();

// ---- Config ----
const USERNAME = process.env.GRABDOCS_USERNAME;
const PASSWORD = process.env.GRABDOCS_PASSWORD;
const OTP_CODE = process.env.GRABDOCS_OTP_BYPASS;

// ---- Screenshot Directory ----
const SCREENSHOT_DIR = 'screenshots_grab_docs';

// ---- Setup ----
let browser;
let page;

// Create screenshot directory if it doesn't exist
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

// ---- Screenshot helper ----
const takeScreenshot = async (name) => {
  const filePath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  console.log(`Screenshot saved: ${filePath}`);
};
const sleep = ms => new Promise(res => setTimeout(res, ms));

describe('GrabDocs Settings: Display Theme Toggle', () => {

  jest.setTimeout(150000); // 2.5 mins

  beforeAll(async () => {
    console.log("\n=== GRABDOCS SETTINGS THEME TOGGLE START ===");

    if (!USERNAME || !PASSWORD) {
      throw new Error("Missing required env vars: GRABDOCS_USERNAME / PASSWORD");
    }

    browser = await puppeteer.launch({
      headless: false, 
      args: ['--start-maximized', '--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: null,
    });

    page = await browser.newPage();
    page.setDefaultTimeout(25000);
    page.setDefaultNavigationTimeout(25000);
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
    console.log("\nGRABDOCS SETTINGS THEME TOGGLE COMPLETED.");
  });


  // -------------------------------------------------------------
  // [1] LOGIN + OTP
  // -------------------------------------------------------------
  test('[1] Login + OTP (Settings)', async () => {
    console.log("\n[1] Logging In...");

    await page.goto("https://app.grabdocs.com/login", {
      waitUntil: "networkidle2"
    });

    // Username
    await page.waitForSelector(
      "xpath/.//input[@type='text' and not(contains(@placeholder,'code'))]"
    );
    const usernameField = await page.$(
      "xpath/.//input[@type='text' and not(contains(@placeholder,'code'))]"
    );
    await usernameField.type(USERNAME);
    await sleep(500);

    // Password
    await page.waitForSelector("xpath/.//input[@type='password']");
    const passwordField = await page.$("xpath/.//input[@type='password']");
    await passwordField.type(PASSWORD);
  await sleep(500);

    // Sign-in
    const signInBtn = await page.$("xpath/.//button[contains(., 'Sign in')]");
    await signInBtn.click();
  await sleep(800);
    await takeScreenshot("settings_login_submitted");

    console.log("Checking for OTP...");
    try {
      const otpField = await page.waitForSelector(
        "xpath/.//input[contains(@placeholder,'code') or contains(@name,'otp') or contains(@id,'otp')]",
        { timeout: 12000 }
      );
      if (OTP_CODE) {
        await otpField.type(OTP_CODE);
        const verifyBtn = await page.$(
          "xpath/.//button[contains(., 'Verify') or contains(., 'Continue') or contains(., 'Submit')]"
        );
        if (verifyBtn) await verifyBtn.click();
        await takeScreenshot("settings_otp_submitted");
        await sleep(700);
      } else {
        console.log("OTP field present but OTP_CODE not set.");
      }
    } catch (e) {
      console.log("No OTP step required.");
    }

    // Dashboard
    await page.waitForSelector(
      "xpath/.//*[contains(.,'Drop files') or contains(.,'Workspace')]",
      { timeout: 60000 }
    );
    await takeScreenshot("settings_dashboard_loaded");
  await sleep(800);

    console.log("Login + OTP successful.");
  });


  // -------------------------------------------------------------
  // [2] NAVIGATE TO SETTINGS > DISPLAY
  // -------------------------------------------------------------
  test('[2] Navigate to Settings > Display', async () => {
    console.log("\n[2] Navigating to Settings > Display...");

    await page.goto("https://app.grabdocs.com/settings", {
      waitUntil: "networkidle2"
    });
    await sleep(500);

    await page.waitForSelector(
      "xpath/(.//h1[contains(.,'Settings')] | .//div[contains(., 'Settings')])[1]",
      { visible: true }
    );

    // Try to click Display tab if it exists
    try {
      const displayTab = await page.$(
        "xpath/.//button[contains(., 'Display')] | .//a[contains(., 'Display')] | .//div[contains(@class,'tab') and contains(., 'Display')]"
      );
      if (displayTab) {
        await displayTab.click();
      }
    } catch (e) { /* ignore */ }

    await takeScreenshot("settings_display_page");
  await sleep(500);

    console.log("Settings > Display opened.");
  });


  // -------------------------------------------------------------
  // [3] THEME TOGGLE — LIGHT → SYSTEM
  // -------------------------------------------------------------
  test('[3] Toggle Theme (Light → System)', async () => {
    console.log("\n[3] Toggling Theme via dropdown...");
    const themeSelect = await page.waitForSelector(
      "xpath/.//select[option[@value='light'] and option[@value='dark'] and option[@value='system']]",
      { visible: true }
    );
    await sleep(600);
    await themeSelect.select('light');
    await sleep(1200);
    await takeScreenshot("settings_theme_light");
    const currentLight = await page.evaluate(() => localStorage.getItem('theme') || document.documentElement.getAttribute('data-theme'));
    console.log("Theme now:", currentLight);
    await sleep(600);
    await themeSelect.select('system');
    await sleep(1200);
    await takeScreenshot("settings_theme_system");
    const currentSystem = await page.evaluate(() => localStorage.getItem('theme') || document.documentElement.getAttribute('data-theme'));
    console.log("Theme now:", currentSystem);
  });


});
