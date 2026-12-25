import { expect, test } from "@playwright/test"

test("unauthenticated users are redirected to login", async ({ page }) => {
  await page.goto("/")

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible()
})

test("login screen exposes the required credentials and registration path", async ({ page }) => {
  await page.goto("/login")

  await expect(page.getByLabel("Email")).toBeVisible()
  await expect(page.getByLabel("Password")).toBeVisible()
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Create one" })).toHaveAttribute("href", "/register")
})

test("sign-in errors stay on the form and a successful sign-in restores the requested page", async ({ page }) => {
  const apiHeaders = { "access-control-allow-origin": "*" }
  await page.route("**/auth/login", async (route) => {
    const credentials = route.request().postDataJSON()
    if (credentials.password === "correct-password") {
      await route.fulfill({
        headers: apiHeaders,
        json: { access_token: "browser-test-session", user: { name: "Retail Tester" } },
      })
    } else {
      await route.fulfill({ status: 401, headers: apiHeaders, json: { detail: { message: "Invalid credentials" } } })
    }
  })
  await page.route("**/datasets**", async (route) => {
    if (new URL(route.request().url()).port === "4173") return route.continue()
    const path = new URL(route.request().url()).pathname
    await route.fulfill({
      status: path === "/datasets" ? 200 : 404,
      headers: apiHeaders,
      json: path === "/datasets" ? { datasets: [] } : {},
    })
  })

  await page.goto("/datasets")
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel("Email").fill("retailer@example.com")
  await page.getByLabel("Password").fill("incorrect-password")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("alert")).toHaveText("Invalid credentials")

  await page.getByLabel("Password").fill("correct-password")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL(/\/datasets$/)
  await expect(page.getByRole("heading", { name: "Datasets", exact: true })).toBeVisible()
  await expect(page.getByText("No datasets yet.", { exact: false })).toBeVisible()
})
