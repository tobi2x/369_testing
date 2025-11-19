const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// ---- Config ----
const USERNAME = process.env.GRABDOCS_USERNAME;
const PASSWORD = process.env.GRABDOCS_PASSWORD;
const OTP = process.env.GRABDOCS_OTP_BYPASS;

// ---- Random Data ----
const randomValue = (arr) => arr[Math.floor(Math.random() * arr.length)];

const TITLES = [
  "Team Sync Meeting", "Strategy Review", "Client Project Discussion",
  "Operations Briefing", "Planning Session", "Weekly Check-In",
  "Performance Update", "Roadmap Review"
];

const DESCRIPTIONS = [
  "Discuss priorities and progress for the upcoming week.",
  "Review key deliverables and adjust timelines.",
  "Coordinate project action items with the team.",
  "Plan work distribution and outline next phase tasks.",
  "Address outstanding issues and finalize decisions."
];

const eventTitle = randomValue(TITLES);
const eventDescription = randomValue(DESCRIPTIONS);

// ---- Screenshot Directory ----
const DIR = "screenshots_grab_docs";
if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });

// ---- Setup ----
let browser, page;

const takeScreenshot = async (name) => {
  const file = path.join(DIR, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log("Screenshot saved:", file);
};

// Universal sleep fallback
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

describe("GrabDocs Calendar Automation Test", () => {
  jest.setTimeout(180000);

  beforeAll(async () => {
    console.log("\n=== GRABDOCS CALENDAR TEST START ===");

    if (!USERNAME || !PASSWORD) {
      throw new Error("Missing GRABDOCS_USERNAME / PASSWORD");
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
    await browser.close();
    console.log("\nGRABDOCS CALENDAR TEST COMPLETED.");
  });

  // --------------------------------------------------------------
  // [1] LOGIN + OTP
  // --------------------------------------------------------------
  test("[1] Login + OTP", async () => {
    console.log("\n[1] Logging In...");

    await page.goto("https://app.grabdocs.com/login", {
      waitUntil: "networkidle2",
    });

    const usernameField = await page.waitForSelector(
      "xpath/.//input[@type='text' and not(contains(@placeholder,'code'))]"
    );
    await usernameField.type(USERNAME);
    await sleep(500);

    const passwordField = await page.waitForSelector(
      "xpath/.//input[@type='password']"
    );
    await passwordField.type(PASSWORD);
    await sleep(500);

    const signIn = await page.$(
      "xpath/.//button[contains(., 'Sign in')]"
    );
    await signIn.click();
    await sleep(800);
    await takeScreenshot("calendar_login_success");

    console.log("Checking for OTP...");
    try {
      const otpInput = await page.waitForSelector(
        "xpath/.//input[contains(@placeholder,'code') or contains(@name,'otp') or contains(@id,'otp')]",
        { timeout: 12000 }
      );
      await sleep(500);
      if (OTP) {
        await otpInput.type(OTP);
        const verifyBtn = await page.$(
          "xpath/.//button[contains(., 'Verify')] | .//button[contains(., 'Continue')] | .//button[contains(., 'Submit')]"
        );
        if (verifyBtn) await verifyBtn.click();
        await takeScreenshot("calendar_otp_verified");
      } else {
        console.log("OTP field present but OTP env not set.");
      }
    } catch (e) {
      console.log("No OTP step required.");
    }

    // Dashboard
    await page.waitForSelector(
      "xpath/.//div[contains(., 'Drop files') or contains(., 'Workspace')]",
      { timeout: 60000 }
    );
    await takeScreenshot("calendar_dashboard_loaded");
  });

  // --------------------------------------------------------------
  // [2] NAVIGATE TO CALENDAR
  // --------------------------------------------------------------
  test("[2] Navigate to Calendar", async () => {
    console.log("\n[2] Navigating to Calendar...");

    const calendarBtn = await page.waitForSelector(
      "xpath/.//a[contains(., 'Calendar')]"
    );
    await calendarBtn.click();

    await sleep(15000);
    await takeScreenshot("calendar_page_loaded");

    // Always safe open Create page
    await page.goto("https://app.grabdocs.com/calendar/create", {
      waitUntil: "networkidle2",
    });

    await page.waitForSelector(
      "xpath/.//h1[contains(., 'Create New Event')]"
    );
    await takeScreenshot("calendar_create_event_screen");
  });

  // --------------------------------------------------------------
  // [3] CREATE EVENT
  // --------------------------------------------------------------
  test("[3] Create Event", async () => {
    console.log("\n[3] Creating Event...");

    const titleField = await page.waitForSelector(
      "xpath/.//input[@placeholder='Team Meeting, Client Call, etc.']"
    );
    await titleField.click({ clickCount: 3 });
    await titleField.type(eventTitle);
  await sleep(400);

    const descField = await page.waitForSelector(
      "xpath/.//textarea[@placeholder='Add details about the event...']"
    );
    await descField.type(eventDescription);
    await sleep(400);

    // Start date/time
    const startDate = await page.waitForSelector(
      "xpath/.//label[contains(., 'Start Date')]/following::input[@type='date'][1]"
    );
    await startDate.type("11/20/2025");

    const startTime = await page.waitForSelector(
      "xpath/.//label[contains(., 'Start Date')]/following::input[@type='time'][1]"
    );
    await startTime.type("10:00");

    // End date/time
    const endDate = await page.waitForSelector(
      "xpath/.//label[contains(., 'End Date')]/following::input[@type='date'][1]"
    );
    await endDate.type("11/20/2025");

    const endTime = await page.waitForSelector(
      "xpath/.//label[contains(., 'End Date')]/following::input[@type='time'][1]"
    );
    await endTime.type("11:00");

    await takeScreenshot("calendar_event_filled");

    const createBtn = await page.waitForSelector(
      "xpath/.//button[normalize-space()='Create Event'] | .//button[contains(., 'Create Event')]"
    );
    await createBtn.click();

    await sleep(3000);
    await takeScreenshot("calendar_event_created");

    console.log(`Event "${eventTitle}" created.`);
  });

  // --------------------------------------------------------------
  // [4] OPEN EVENT
  // --------------------------------------------------------------
  test("[4] Open Created Event", async () => {
    console.log("\n[4] Opening Event...");

    await page.goto("https://app.grabdocs.com/calendar", {
      waitUntil: "networkidle2",
    });

    await page.waitForSelector("xpath/.//div[contains(@class,'rbc-calendar')]");

    const eventTile = await page.waitForSelector(
      `xpath/.//div[contains(@class,'rbc-event-content')]//div[contains(., '${eventTitle}')]`
    );
    await eventTile.click();

    await takeScreenshot("calendar_event_opened");

    await page.waitForSelector(
      `xpath/.//h1[contains(., '${eventTitle}')]`
    );
  });

  // --------------------------------------------------------------
  // [5] DELETE EVENT
  // --------------------------------------------------------------
  test("[5] Delete Event", async () => {
    console.log("\n[5] Deleting Event...");

    const deleteBtn = await page.waitForSelector(
      "xpath/(//div[contains(@class,'space-x-2')]/button[contains(@class,'border-red')])[1] "
      + "| //button[contains(@aria-label,'Delete')] "
      + "| //button[normalize-space()='Delete'] "
      + "| //span[contains(.,'Delete')]/ancestor::button[1]"
    );

    await deleteBtn.click();

    const confirmBtn = await page.waitForSelector(
      "xpath/.//button[contains(., 'Delete')] | .//span[contains(., 'Delete')]/ancestor::button[1]"
    );

    await confirmBtn.click();

    await sleep(1500);
    await takeScreenshot("calendar_event_deleted");

    console.log("Event deleted successfully.");
  });
});
