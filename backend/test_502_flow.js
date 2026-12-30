const BASE_URL = "http://localhost:5000/api";

async function test502() {
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "24AM1A0502", password: "24AM1A0502", role: "STUDENT" })
  });
  const loginData = await loginRes.json();
  console.log("loginRes user:", loginData.user);

  const meRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${loginData.token}` }
  });
  const meData = await meRes.json();
  console.log("meRes user profile:", meData.user?.profile);

  const attRes = await fetch(`${BASE_URL}/attendance/student/my-attendance`, {
    headers: { Authorization: `Bearer ${loginData.token}` }
  });
  const attData = await attRes.json();
  console.log("attData student:", attData.data?.student);
  console.log("attData overallPercentage:", attData.data?.overallPercentage);
}

test502().catch(console.error);
