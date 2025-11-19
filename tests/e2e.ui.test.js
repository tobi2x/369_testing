const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
require("dotenv").config();

// ---- Config ----
const USERNAME = process.env.GRABDOCS_USERNAME;
const PASSWORD = process.env.GRABDOCS_PASSWORD;
const OTP_CODE = process.env.GRABDOCS_OTP_BYPASS;

// File to upload (DOCX_TestPage.docx lives in the same folder as this script)
const FILE_TO_UPLOAD = path.join(__dirname, 'upload.docx');

// Screenshot directory
const SCREENSHOT_DIR = 'screenshots_grab_docs';
const sleep = ms => new Promise(res => setTimeout(res, ms));

// ---- Setup ----
let browser;
let page;

// Create screenshot directory if it doesn't exist
if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

// ---- Screenshot Helper ----
const takeScreenshot = async (name) => {
  const screenshotPath = path.join(SCREENSHOT_DIR, `${name}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  console.log(`Screenshot saved: ${screenshotPath}`);
};

describe('GrabDocs Upload Test Suite', () => {
  // Set timeout for all tests (2 minutes)
  jest.setTimeout(120000);

  beforeAll(async () => {
    console.log('\n=== GRABDOCS UPLOAD TEST START ===');

    // Validate environment variables
    if (!USERNAME || !PASSWORD) {
      throw new Error(
        'Missing required environment variables: GRABDOCS_USERNAME, GRABDOCS_PASSWORD'
      );
    }

    // Validate file exists
    if (!fs.existsSync(FILE_TO_UPLOAD)) {
      throw new Error(`File to upload not found: ${FILE_TO_UPLOAD}`);
    }

    // Launch browser
    browser = await puppeteer.launch({
      headless: false, // Set to true for headless mode
      args: ['--start-maximized', '--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: null,
    });

    page = await browser.newPage();
    await page.setDefaultTimeout(20000);
    await page.setDefaultNavigationTimeout(20000);
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
    console.log('\nGRABDOCS UPLOAD TEST COMPLETED SUCCESSFULLY.');
  });

  test('[1] Login and OTP Authentication', async () => {
    console.log('\n[1] Logging In...');

    // Navigate to login page
    await page.goto('https://app.grabdocs.com/login', {
      waitUntil: 'networkidle2',
    });

    // Wait for and fill username field
    await page.waitForSelector(
      "xpath/.//*[@type='text' and not(contains(@placeholder, 'code'))]",
      { visible: true }
    );
    const usernameField = await page.$(
      "xpath/.//*[@type='text' and not(contains(@placeholder, 'code'))]"
    );
    await usernameField.type(USERNAME);
  await sleep(500);

    // Wait for and fill password field
    await page.waitForSelector("xpath/.//*[@type='password']", { visible: true });
    const passwordField = await page.$("xpath/.//*[@type='password']");
    await passwordField.type(PASSWORD);
  await sleep(500);

    await takeScreenshot('upload_login_filled');

    // Click sign in button
    await page.waitForSelector("xpath/.//button[contains(., 'Sign in')]", {
      visible: true,
    });
    const signInButton = await page.$("xpath/.//button[contains(., 'Sign in')]");
    await signInButton.click();
  await sleep(800);
    await takeScreenshot('upload_login_submitted');

    console.log('Checking for OTP...');
    try {
      await page.waitForSelector(
        "xpath/.//*[contains(@placeholder, 'code') or contains(@placeholder, 'Code') or contains(@name, 'otp') or contains(@id, 'otp')]",
        { visible: true, timeout: 12000 }
      );
      const otpField = await page.$(
        "xpath/.//*[contains(@placeholder, 'code') or contains(@placeholder, 'Code') or contains(@name, 'otp') or contains(@id, 'otp')]"
      );
      if (OTP_CODE) {
        await otpField.type(OTP_CODE);
        await takeScreenshot('upload_otp_filled');
        const verifyButton = await page.$(
          "xpath/.//button[contains(., 'Verify') or contains(., 'Continue') or contains(., 'Submit')]"
        );
        if (verifyButton) await verifyButton.click();
        await takeScreenshot('upload_otp_submitted');
        await sleep(700);
      } else {
        console.log('OTP field present but OTP_CODE not set.');
      }
    } catch (e) {
      console.log('No OTP step required.');
    }

    // Wait for dashboard to load
    await page.waitForSelector(
      "xpath/.//*[contains(., 'Drop files') or contains(., 'Workspace')]",
      { visible: true, timeout: 60000 }
    );
    await takeScreenshot('upload_dashboard_loaded');
  await sleep(800);

    console.log('Login and OTP successful.');
  });

  test('[2] Navigate to Upload Page', async () => {
    console.log('\n[2] Opening Upload Page...');

    await page.goto('https://app.grabdocs.com/upload', {
      waitUntil: 'networkidle2',
    });
    await sleep(500);

    // Wait for upload area to be visible
    await page.waitForSelector(
      "xpath/.//*[contains(., 'Drop files') or @role='presentation' or @data-testid='dropzone']",
      { visible: true }
    );
    await takeScreenshot('upload_page_loaded');
  await sleep(500);

    console.log('Upload page loaded successfully.');
  });

  test('[3] Upload DOCX File', async () => {
    console.log('\n[3] Uploading DOCX file...');

    // Find the file input element
    await page.waitForSelector("xpath/.//*[@type='file']", { timeout: 30000 });
    const fileInput = await page.$("xpath/.//*[@type='file']");

    // Upload the file
    await fileInput.uploadFile(FILE_TO_UPLOAD);
    console.log(`File selected: ${FILE_TO_UPLOAD}`);
    await takeScreenshot('upload_file_selected');
  await sleep(700);

    // Wait for file to appear in the list
    const fileName = path.basename(FILE_TO_UPLOAD, path.extname(FILE_TO_UPLOAD));
    await page.waitForSelector(
      `xpath/.//*[contains(., '${fileName}')]`,
      { visible: true, timeout: 120000 }
    );
    console.log('Upload completed and file appeared in the list.');
    await takeScreenshot('upload_completed');
  await sleep(600);
  });

  test('[4] Verify File in Files Page', async () => {
    console.log('\n[4] Verifying file in Files page...');

    // Navigate to Files page
    await page.goto('https://app.grabdocs.com/files', {
      waitUntil: 'networkidle2',
    });
    await sleep(500);

    // Wait for Files page to load
    await page.waitForSelector(
      "xpath/(.//*[contains(., 'Quick Files')] | .//h1[contains(., 'Files')])[1]",
      { visible: true, timeout: 30000 }
    );

    // Verify file is visible
    const fileName = path.basename(FILE_TO_UPLOAD, path.extname(FILE_TO_UPLOAD));
  await sleep(1500);
    await page.waitForSelector(
      `xpath/.//*[contains(., '${fileName}')]`,
      { visible: true, timeout: 60000 }
    );
    console.log('File visible on Files page.');
    await takeScreenshot('upload_file_listed');
  });

  // test('[5] Logout', async () => {
  //   console.log('\n[5] Logging Out...');

  //   // Click profile/logout button
  //   await page.waitForSelector(
  //     "xpath/.//button[contains(., 'Logout') or contains(., 'Sign out')] | xpath/.//*[contains(., 'Log out')] | xpath/.//*[contains(@class, 'profile') or contains(@class, 'avatar')]",
  //     { visible: true }
  //   );
  //   const profileButton = await page.$(
  //     "xpath/.//button[contains(., 'Logout') or contains(., 'Sign out')] | xpath/.//*[contains(., 'Log out')] | xpath/.//*[contains(@class, 'profile') or contains(@class, 'avatar')]"
  //   );
  //   await profileButton.click();

  //   // Wait a moment for menu to appear
  //   await page.waitForTimeout(1000);

  //   // Click logout button in menu
  //   await page.waitForSelector(
  //     "xpath/.//button[contains(., 'Logout') or contains(., 'Sign out')] | xpath/.//*[contains(., 'Log out')]",
  //     { visible: true, timeout: 15000 }
  //   );
  //   const logoutButton = await page.$(
  //     "xpath/.//button[contains(., 'Logout') or contains(., 'Sign out')] | xpath/.//*[contains(., 'Log out')]"
  //   );
  //   await logoutButton.click();

  //   // Verify we're back at login page
  //   await page.waitForSelector("xpath/.//button[contains(., 'Sign in')]", {
  //     visible: true,
  //   });
  //   console.log('Logout successful.');
  //   await takeScreenshot('upload_logout_success');
  // });
});