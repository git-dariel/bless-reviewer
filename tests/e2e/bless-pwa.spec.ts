import { expect, test } from "@playwright/test";

const SAMPLE_BLESS_REVIEWER = `BLESS_REVIEWER: 1
TITLE: C++ Operators & Basics Offline Test
SUBJECT: Computer Science
LANGUAGE: English
TOTAL_QUESTIONS: 3
TOTAL_POINTS: 3
BEGIN_QUESTION
ID: Q001
TYPE: MULTIPLE_CHOICE
POINTS: 1
QUESTION: Which operator accesses an identifier within a namespace, as in std::cout?
OPTION_A: ::
OPTION_B: <<
OPTION_C: %
OPTION_D: =
ANSWER: A
EXPLANATION: The scope resolution operator :: accesses identifiers inside a namespace.
SOURCE: Lecture 1
END_QUESTION
BEGIN_QUESTION
ID: Q002
TYPE: TRUE_FALSE
POINTS: 1
QUESTION: C++ is a compiled programming language.
ANSWER: TRUE
EXPLANATION: C++ source code is compiled into machine code before execution.
SOURCE: Lecture 1
END_QUESTION
BEGIN_QUESTION
ID: Q003
TYPE: MULTIPLE_SELECT
POINTS: 1
QUESTION: Which of the following are valid C++ comparison operators?
OPTION_A: ==
OPTION_B: !=
OPTION_C: ++
OPTION_D: --
ANSWER: A,B
EXPLANATION: == and != compare values, while ++ and -- increment or decrement.
SOURCE: Lecture 2
END_QUESTION
END_REVIEWER`;

const LEGACY_STUDY_BLOOM_REVIEWER = `STUDY_BLOOM_REVIEWER: 1
TITLE: Legacy Networking Reviewer
SUBJECT: Networking
LANGUAGE: English
TOTAL_QUESTIONS: 1
TOTAL_POINTS: 1
BEGIN_QUESTION
ID: L001
TYPE: TRUE_FALSE
POINTS: 1
QUESTION: DNS resolves human-readable domain names into IP addresses.
ANSWER: TRUE
END_QUESTION
END_REVIEWER`;

test.describe("Bless Production PWA & End-to-End Verification", () => {
  test("1. Global navigation, simplified headers, manifest, and service worker", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    // Manifest check
    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.ok()).toBeTruthy();
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe("Bless");
    expect(manifest.short_name).toBe("Bless");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#ECAEC7");
    expect(manifest.background_color).toBe("#FFFAF8");

    // SW file check
    const swRes = await request.get("/sw.js");
    expect(swRes.ok()).toBeTruthy();

    // Home page
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Ready to study?" })).toBeVisible();
    await expect(page.getByText("Import a Reviewer")).toBeVisible();
    await expect(page.getByText("Create with a Template")).toBeVisible();
    await expect(page.getByText("Create from study materials")).toHaveCount(0);

    // Universal bottom nav has only Home, Library, Settings (no sidebar, no top header)
    const nav = page.getByRole("navigation", { name: "Primary navigation" });
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Library" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Settings" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "History" })).toHaveCount(0);

    // /history redirects to /library
    await page.goto("/history");
    await expect(page).toHaveURL(/\/library$/);
    await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();

    // Settings
    await nav.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("2. Prompt Builder onboarding modal, presets, custom distribution, and downloads", async ({
    page,
  }) => {
    await page.goto("/reviewers/prompt-builder");

    // Onboarding modal auto-opens on first visit
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText("Prepare your study materials")).toBeVisible();
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText("Customize your reviewer")).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();

    // Reload: modal should stay dismissed
    await page.reload();
    await expect(page.getByRole("dialog")).toBeHidden();

    // Reopen via How it works
    await page.getByRole("button", { name: "How it works" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).click();

    // Ready immediately without title/subject
    await expect(page.getByText("Ready", { exact: true })).toBeVisible();
    await expect(page.getByText("Automatically determine an appropriate, descriptive reviewer title")).toBeVisible();

    // Download PDF reference
    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "PDF reference" }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toBe("bless-reviewer-format-v1.pdf");

    // Download Text reference
    const [txtDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Text reference" }).click(),
    ]);
    expect(txtDownload.suggestedFilename()).toBe("bless-reviewer-format-v1.txt");
  });

  test("3. Offline preparation, offline import of unseen local-ID reviewer, full quiz lifecycle, and cache clear preserving IndexedDB", async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Full SW + offline network emulation tested on Chromium");

    // Prepare offline resources via Offline Manager
    await page.goto("/settings/offline");
    await expect(page.getByRole("heading", { name: "Offline Manager" })).toBeVisible();

    // Wait for service worker to register & activate
    await page.waitForFunction(async () => {
      const reg = await navigator.serviceWorker.getRegistration("/");
      return Boolean(reg?.active);
    });

    // Prepare offline (without heavy OCR first or with OCR)
    await page.getByRole("button", { name: /Prepare for offline use|Repair missing resources/ }).click();
    await expect(page.getByText("Offline resources verified and cached.")).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText("Ready for offline studying, importing & OCR")).toBeVisible();

    // Go 100% OFFLINE
    await context.setOffline(true);

    // Reload Offline Manager while offline
    await page.reload();
    await expect(page.getByRole("heading", { name: "Offline Manager" })).toBeVisible();
    await expect(page.getByText("Offline", { exact: true })).toBeVisible();

    // Navigate to Import while offline and import a brand-new Bless Reviewer Format v1 TXT file
    await page.goto("/import?workflow=existing-reviewer");
    await expect(page.getByRole("heading", { name: "Import a reviewer" })).toBeVisible();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "cpp-offline-test.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(SAMPLE_BLESS_REVIEWER, "utf-8"),
    });
    await page.getByRole("button", { name: /Import/i }).click();

    // Wait for processing -> click "Review detected questions"
    await page.getByRole("button", { name: "Review detected questions" }).click();
    await page.waitForURL(/\/reviewers\/import-preview/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Review detected questions" })).toBeVisible();
    // Symbolic C++ operators (::, <<, %, =) and TRUE_FALSE should have 0 issues!
    await expect(page.getByText("All 3 questions are ready.")).toBeVisible();

    // Save reviewer -> navigates to UNSEEN local-ID route /reviewers/<id> while OFFLINE
    await page.getByRole("button", { name: "Create the reviewer" }).click();
    await page.waitForURL(/\/reviewers\/reviewer-/, { timeout: 15_000 });
    await expect(
      page.getByRole("heading", { name: "C++ Operators & Basics Offline Test" }),
    ).toBeVisible();

    // Hard reload on unseen local-ID reviewer route while OFFLINE!
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "C++ Operators & Basics Offline Test" }),
    ).toBeVisible();

    // Start quiz -> UNSEEN local-ID /quiz/<id> while OFFLINE
    await page.getByRole("button", { name: /Start quiz/i }).click();
    await page.waitForURL(/\/quiz\//, { timeout: 15_000 });

    // Answer all 3 questions
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(150);
      const checkBtn = page.getByRole("button", { name: /Check answer/i });
      if (await checkBtn.isVisible()) {
        await page.locator('input[type="checkbox"]').first().click();
        await checkBtn.click();
      } else {
        await page.locator("main main button").first().click();
      }
      const nextOrFinish = page.getByRole("button", { name: /^Next$|View results/i });
      await nextOrFinish.click();
    }

    // Should land on UNSEEN /results/<id> while OFFLINE
    await page.waitForURL(/\/results\//, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: "Quiz results" })).toBeVisible();

    // Verify legacy Study Bloom format import while offline
    await page.goto("/import?workflow=existing-reviewer");
    await page.locator('input[type="file"]').setInputFiles({
      name: "legacy-study-bloom.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(LEGACY_STUDY_BLOOM_REVIEWER, "utf-8"),
    });
    await page.getByRole("button", { name: /Import/i }).click();
    await page.getByRole("button", { name: "Review detected questions" }).click();
    await page.waitForURL(/\/reviewers\/import-preview/, { timeout: 20_000 });
    await expect(page.getByText("All 1 questions are ready.")).toBeVisible();

    // Go back online and test Clear App Caches -> verify IndexedDB reviewer STILL exists!
    await context.setOffline(false);
    await page.goto("/settings/offline");
    await page.getByRole("button", { name: "Clear app caches" }).click();
    await expect(
      page.getByText(/Your saved reviewers, documents, and quiz history were not touched/i),
    ).toBeVisible();
    await page.goto("/library");
    await expect(page.getByText("C++ Operators & Basics Offline Test")).toBeVisible();
  });

  test("4. Responsive viewports have zero horizontal overflow", async ({ page }) => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 820, height: 1180 },
      { width: 1180, height: 820 },
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/library", "/settings", "/settings/offline", "/reviewers/prompt-builder"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth + 1,
        );
        expect(overflow, `Horizontal overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);
      }
    }
  });
});
