/* ============================================================
   Password strength rules, shared by Join and the reset-password
   page. Sign in never uses them, so existing accounts with older
   passwords can still get in.

   Required: 8+ characters, a lowercase letter, an uppercase
   letter, a number, not a well-known password, and not built from
   the person's own name or email. A symbol or 12+ characters make
   it stronger but are optional.
   ============================================================ */

const COMMON = [
  "password", "passw0rd", "p@ssword", "p@ssw0rd", "12345678", "123456789", "1234567890", "qwerty123", "qwertyuiop",
  "iloveyou", "welcome1", "welcome123", "admin123", "letmein1", "abc12345", "abcd1234", "football", "chelsea1",
  "arsenal1", "manutd12", "nigeria1", "nigeria123", "lagos123", "naija123", "student1", "student123", "school123",
  "campus123", "campusbarter", "barter123", "monkey123", "dragon123", "changeme", "11111111", "00000000", "asdfghjk",
];

function isSimpleRun(password) {
  const lower = password.toLowerCase();
  if (/^(.)\1+$/.test(lower)) return true;
  let up = true;
  let down = true;
  for (let i = 1; i < lower.length; i++) {
    if (lower.charCodeAt(i) !== lower.charCodeAt(i - 1) + 1) up = false;
    if (lower.charCodeAt(i) !== lower.charCodeAt(i - 1) - 1) down = false;
  }
  return up || down;
}

function isCommon(password) {
  const lower = password.toLowerCase();
  return COMMON.some((word) => lower === word || lower.startsWith(word)) || lower.includes("password") || isSimpleRun(password);
}

function usesPersonalInfo(password, { email = "", name = "" }) {
  const lower = password.toLowerCase();
  const local = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  if (local.length >= 4 && lower.includes(local)) return true;
  return name.toLowerCase().split(/\s+/).some((part) => {
    const clean = part.replace(/[^a-z]/g, "");
    return clean.length >= 4 && lower.includes(clean);
  });
}

export function checkPassword(password, context = {}) {
  const rules = [
    { key: "length", label: "At least 8 characters", ok: password.length >= 8 },
    { key: "lower", label: "A lowercase letter (a-z)", ok: /[a-z]/.test(password) },
    { key: "upper", label: "An uppercase letter (A-Z)", ok: /[A-Z]/.test(password) },
    { key: "digit", label: "A number (0-9)", ok: /\d/.test(password) },
    { key: "common", label: "Not a common or easy-to-guess password", ok: password.length === 0 ? false : !isCommon(password) },
    { key: "personal", label: "Doesn't contain your name or email", ok: password.length === 0 ? false : !usesPersonalInfo(password, context) },
  ];

  const valid = rules.every((rule) => rule.ok);
  const bonus = (/[^A-Za-z0-9]/.test(password) ? 1 : 0) + (password.length >= 12 ? 1 : 0);

  let level = 0; // 0 empty, 1 weak, 2 fair, 3 good, 4 strong
  if (password.length > 0) level = valid ? 2 + bonus : 1;

  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const firstFailing = rules.find((rule) => !rule.ok);

  return {
    rules,
    valid,
    level,
    label: labels[level],
    message: valid ? "" : firstFailing ? "Password needs: " + firstFailing.label.toLowerCase() + "." : "",
  };
}
