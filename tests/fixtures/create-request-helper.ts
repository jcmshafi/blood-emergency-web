import type { Page } from "@playwright/test";
export async function fillPatient(page: Page, name = "Wizard test patient") {
  await page.getByLabel("Patient name").fill(name);
  await page.getByLabel("Blood group").selectOption("O_POSITIVE");
  await page.getByLabel("Units needed").fill("2");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
export async function fillHospital(page: Page) {
  await page.getByLabel("Hospital name").fill("Integration test hospital");
  await page.getByLabel("Hospital address").fill("Test address, Dhaka");
  await page.getByLabel("Latitude").fill("23.81");
  await page.getByLabel("Longitude").fill("90.41");
  await page.getByLabel("Contact number").fill("00000000000");
  await page.getByLabel("Notes").fill("Software verification record. Not a real emergency.");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
