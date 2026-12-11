/**
 * Focused auth regression checks for registration, PIN communities and login.
 *   node scripts/auth-smoke.mjs
 * Creates uniquely-named test residents each run; never touches existing users.
 */
const BASE = process.env.API_URL || "http://localhost:4000/api";

let passed = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failures.push({ name, detail });
    console.log(`  FAIL  ${name}${detail ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}

async function api(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { status: response.status, data };
}

const stamp = Date.now();
const suffix = String(stamp).slice(-8);
const phoneFor = (n) => `98${String(stamp).slice(-6)}${String(n).padStart(2, "0")}`;
const userFor = (n) => `smoke_${suffix}_${n}`;
const emailFor = (n) => `auth.${stamp}.${n}@example.com`;
const password = "Resident@123";
const testPin = `7${String(stamp).slice(-5)}`;

function payload(n, overrides = {}) {
  return {
    name: `Auth Tester ${n}`,
    username: userFor(n),
    email: emailFor(n),
    phone: phoneFor(n),
    password,
    confirmPassword: password,
    pinCode: "600001",
    address: `Flat ${n}B, Green Meadows, Anna Nagar, Chennai`,
    ...overrides,
  };
}

async function main() {
  console.log("\nRegistration");
  const created = await api("/auth/register", { method: "POST", body: payload(1) });
  check("valid registration returns 201", created.status === 201, created);
  check("username is returned", created.data?.user?.username === userFor(1), created.data?.user);
  check(
    "PIN and address are persisted",
    created.data?.user?.pinCode === "600001" &&
      Boolean(created.data?.user?.address?.includes("Green Meadows")),
    created.data?.user
  );
  check(
    "resident joins the correct PIN community",
    created.data?.user?.community?.pinCode === "600001",
    created.data?.user?.community
  );
  const token = created.data?.token;

  console.log("\nLogin");
  const byUsername = await api("/auth/login", {
    method: "POST",
    body: { identifier: userFor(1), password },
  });
  check("login with username works", byUsername.status === 200, byUsername.status);

  const byEmail = await api("/auth/login", {
    method: "POST",
    body: { identifier: emailFor(1), password },
  });
  check("login with email works", byEmail.status === 200, byEmail.status);

  const legacyEmail = await api("/auth/login", {
    method: "POST",
    body: { email: emailFor(1), password },
  });
  check("existing email login contract still works", legacyEmail.status === 200, legacyEmail.status);

  const wrongPassword = await api("/auth/login", {
    method: "POST",
    body: { identifier: userFor(1), password: "WrongPass1" },
  });
  check("wrong password is rejected", wrongPassword.status === 401, wrongPassword.status);

  const me = await api("/auth/me", { token });
  check(
    "session returns the stored PIN",
    me.status === 200 && me.data?.user?.pinCode === "600001",
    me.data?.user
  );

  console.log("\nValidation");
  const empty = await api("/auth/register", { method: "POST", body: {} });
  check("empty registration is rejected", empty.status === 422, empty.status);

  const mismatch = await api("/auth/register", {
    method: "POST",
    body: payload(2, { confirmPassword: "Different123" }),
  });
  check("password mismatch is rejected", mismatch.status === 422, mismatch.status);

  const badPin = await api("/auth/register", {
    method: "POST",
    body: payload(3, { pinCode: "12345" }),
  });
  check("5-digit PIN is rejected", badPin.status === 422, badPin.status);

  const badPhone = await api("/auth/register", {
    method: "POST",
    body: payload(4, { phone: "1234567890" }),
  });
  check("invalid mobile number is rejected", badPhone.status === 422, badPhone.status);

  const duplicateUsername = await api("/auth/register", {
    method: "POST",
    body: payload(5, { username: userFor(1) }),
  });
  check("duplicate username is rejected", duplicateUsername.status === 409, duplicateUsername.status);

  const duplicateEmail = await api("/auth/register", {
    method: "POST",
    body: payload(6, { email: emailFor(1) }),
  });
  check("duplicate email is rejected", duplicateEmail.status === 409, duplicateEmail.status);

  const duplicatePhone = await api("/auth/register", {
    method: "POST",
    body: payload(7, { phone: phoneFor(1) }),
  });
  check("duplicate mobile is rejected", duplicatePhone.status === 409, duplicatePhone.status);

  console.log("\nNew PIN community");
  const firstNewPin = await api("/auth/register", {
    method: "POST",
    body: payload(8, { pinCode: testPin }),
  });
  check("registration creates a new PIN community", firstNewPin.status === 201, firstNewPin);
  check(
    "new community carries the PIN",
    firstNewPin.data?.user?.community?.pinCode === testPin,
    firstNewPin.data?.user?.community
  );

  const secondNewPin = await api("/auth/register", {
    method: "POST",
    body: payload(9, { pinCode: testPin }),
  });
  check(
    "second resident reuses the same community (no duplicate)",
    secondNewPin.status === 201 &&
      secondNewPin.data?.user?.community?.id === firstNewPin.data?.user?.community?.id,
    {
      first: firstNewPin.data?.user?.community?.id,
      second: secondNewPin.data?.user?.community?.id,
    }
  );

  console.log("\nAdmin visibility");
  const adminLogin = await api("/auth/login", {
    method: "POST",
    body: { email: "admin@communitybuy.in", password: "Admin@12345" },
  });
  check("admin can still sign in", adminLogin.status === 200, adminLogin.status);
  const adminToken = adminLogin.data?.token;

  const communities = await api("/admin/communities", { token: adminToken });
  const matching = communities.data?.communities?.filter((c) => c.pinCode === testPin) || [];
  check("admin sees exactly one community for the PIN", matching.length === 1, matching);

  const residents = await api(`/admin/residents?search=${testPin}`, { token: adminToken });
  const pinned = residents.data?.residents?.filter((r) => r.pinCode === testPin) || [];
  check(
    "admin groups residents by the stored PIN",
    residents.status === 200 && pinned.length === 2 && pinned.every((r) => r.pinCode === testPin),
    residents.data?.residents?.map((r) => ({ username: r.username, pinCode: r.pinCode }))
  );

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log("\nFailures:");
    for (const failure of failures) console.log(`- ${failure.name}: ${JSON.stringify(failure.detail)}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Auth smoke test crashed:", error);
  process.exitCode = 1;
});
