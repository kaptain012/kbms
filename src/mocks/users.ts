import { offset } from "@/lib/format";
import type { DemoUser } from "@/types";

/** Fictional demo accounts. Not real NSE staff records. */
export const seedUsers: DemoUser[] = [
  { id: "u-km", name: "Kingsley Mark", email: "kingsley.mark@example.test", role: "System Administrator", department: "IT Operations", status: "Active", mfa: true, lastSignIn: offset(0, -1) },
  { id: "u-aw", name: "Amina Wanjiru", email: "amina.wanjiru@example.test", role: "Knowledge Manager", department: "IT Operations", status: "Active", mfa: true, lastSignIn: offset(0, -3) },
  { id: "u-bo", name: "Brian Otieno", email: "brian.otieno@example.test", role: "Systems Administrator", department: "IT Operations", status: "Active", mfa: true, lastSignIn: offset(-1) },
  { id: "u-fn", name: "Faith Njeri", email: "faith.njeri@example.test", role: "SOC Analyst", department: "Risk & Compliance", status: "Active", mfa: true, lastSignIn: offset(0, -2) },
  { id: "u-dk", name: "David Kiprono", email: "david.kiprono@example.test", role: "Knowledge Reviewer", department: "Trading", status: "Active", mfa: true, lastSignIn: offset(-2) },
  { id: "u-gm", name: "Grace Mutua", email: "grace.mutua@example.test", role: "Knowledge Contributor", department: "Market Operations", status: "Active", mfa: true, lastSignIn: offset(-1, -4) },
  { id: "u-so", name: "Samuel Odhiambo", email: "samuel.odhiambo@example.test", role: "IT Support Associate", department: "IT Operations", status: "Active", mfa: true, lastSignIn: offset(0, -5) },
  { id: "u-la", name: "Lucy Achieng", email: "lucy.achieng@example.test", role: "Read-only Auditor", department: "Risk & Compliance", status: "Active", mfa: true, lastSignIn: offset(-6) },
  { id: "u-pm", name: "Peter Mwangi", email: "peter.mwangi@example.test", role: "IT Support Associate", department: "Finance", status: "Disabled", mfa: false, lastSignIn: offset(-48) },
];
