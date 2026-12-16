const counties = new Set("Bartow,Chattahoochee,Cherokee,Clayton,Cobb,Coweta,DeKalb,Douglas,Fayette,Forsyth,Fulton,Gwinnett,Hall,Harris,Henry,Marion,Muscogee,Newton,Paulding,Pike,Rockdale,Spalding,Troup,Walton,White".split(",").map(name => name + " County"));
const services = new Set(["Companion Care", "Live-In Home Care", "Light Housekeeping", "Medication Management", "Senior Care", "Appointments Escort", "I’m not sure yet"]);
const relationships = new Set(["Family member", "Healthcare professional", "Social worker", "Other authorized referrer"]);
const experience = new Set(["No prior experience", "Less than one year", "One to three years", "More than three years"]);
const certifications = new Set(["CNA", "PCA", "Other", "None"]);
const consentVersion = "2026-12-15";
const maxFile = 5 * 1024 ** 2;

const textField = (data, name, max) => {
  const v = data.get(name);
  return typeof v === "string" ? v.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max + 1) : "";
};
function usPhone(input) {
  const digits = input.replace(/\D/g, "");
  const valid = /^[+\d(). -]+$/.test(input) && (!input.startsWith("+") || digits.length === 11) &&
    /^(?:1)?[2-9]\d{2}[2-9]\d{6}$/.test(digits);
  return valid ? "+1" + digits.slice(-10) : "";
}

export function parseSubmission(form) {
  const get = (key, max = 120) => textField(form, key, max);
  const type = get("type", 16);
  const id = get("requestId", 36);
  const phone = usPhone(get("phone", 32));
  const email = get("email", 160);
  const consent = get("consent", 4) === "on";
  const name = ["consultation", "career"].includes(type) ? [get("firstName", 60), get("lastName", 60)] : [get("fullName")];
  if (!["callback", "consultation", "career", "referral"].includes(type) ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || !name.every(Boolean) ||
      name.join(" ").length > 121 || !phone || !consent ||
      ((email || type === "career") && (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) return;
  const source = get("source", 40);
  const page = get("page", 150);
  const lead = { type, id, name: name.join(" "), phone, email, consent, consentVersion,
    source: /^[a-z0-9_-]{1,40}$/i.test(source) ? source : "website",
    page: /^\/[a-z0-9./-]{0,149}$/i.test(page) ? page : "/" };
  if (type === "callback" || type === "consultation") {
    Object.assign(lead, { zip: get("zip", 10), county: get("county", 40), service: get("service", 50) });
    if (!/^\d{5}(?:-\d{4})?$/.test(lead.zip) || !counties.has(lead.county) || !services.has(lead.service)) return;
  } else if (type === "referral") {
    Object.assign(lead, { relationship: get("relationship", 40), referredName: get("referredName"),
      referredPhone: usPhone(get("referredPhone", 32)), location: get("location", 75) });
    if (!relationships.has(lead.relationship) || !lead.referredName || lead.referredName.length > 120 ||
      !lead.referredPhone || !counties.has(lead.location)) return;
  } else {
    Object.assign(lead, { role: get("role", 80), location: get("location", 75), experience: get("experience", 40),
      certification: get("certification", 10), workAuthorization: get("workAuthorization", 4) === "on" });
    if (!/^[a-z0-9-]{1,80}$/.test(lead.role) || !lead.location || lead.location.length > 75 ||
        !experience.has(lead.experience) || !certifications.has(lead.certification) || !lead.workAuthorization) return;
    const resume = form.get("resume");
    if (resume?.size) {
      if (resume.size > maxFile || !/^[^/\\\r\n]{1,120}\.(pdf|docx?)$/i.test(resume.name)) return;
      lead.resume = resume;
    }
  }
  return lead;
}

async function attachment(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = [...bytes.slice(0, 8)].map(value => value.toString(16).padStart(2, "0")).join("");
  const valid = /\.pdf$/i.test(file.name) ? signature.startsWith("255044462d") :
    /\.docx$/i.test(file.name) ? signature.startsWith("504b0304") : signature === "d0cf11e0a1b11ae1";
  if (!valid) throw new Error("Invalid attachment");
  let binary = "";
  for (let i = 0; i < bytes.length; i += 16384) binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return { filename: file.name, content: btoa(binary) };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const origins = (env.SITE_ORIGINS || "").split(",").map(value => value.trim());
    if (!origin || !origins.includes(origin)) return new Response(null, { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, "Vary": "Origin", "Cache-Control": "no-store" };
    const answer = (status, accepted = false) => Response.json({ accepted }, { status, headers });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "Access-Control-Allow-Methods": "POST" } });
    if (request.method !== "POST") return answer(405);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > maxFile + 64 * 1024) return answer(413);
    try {
      const form = await request.formData();
      const lead = parseSubmission(form);
      const token = textField(form, "turnstile", 2048);
      if (!lead || !token || token.length > 2048) return answer(422);
      const verification = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST", body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token })
      });
      const check = await verification.json();
      if (!check.success || check.action !== lead.type || check.hostname !== new URL(origin).hostname) return answer(403);
      const { type, id, resume, ...fields } = lead;
      const time = new Date().toISOString();
      const record = { id, type, time, ...fields };
      const isLead = type === "callback" || type === "consultation";
      const result = isLead ? await fetch(env.SHEETS_INGEST_URL, {
        method: "POST", redirect: "follow",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: env.SHEETS_INGEST_SECRET, record })
      }) : null;
      if (result && (!result.ok || !(await result.json()).accepted)) return answer(502);
      const recipient = isLead ? env.LEADS_EMAIL : type === "career" ? env.CAREERS_EMAIL : env.REFERRALS_EMAIL;
      const subject = { callback: "New Razom callback request", consultation: "New Razom consultation request",
        career: "New Razom job application", referral: "New Razom care referral" }[type];
      const body = isLead ? "A new " + type + " request was recorded. Open the restricted Razom leads spreadsheet to review it.\n" +
        env.LEADS_SHEET_URL + "\nReference " + id : Object.entries({ id, type, ...fields }).map(([key, value]) => key + ": " + value).join("\n");
      const email = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": type + "/" + id },
        body: JSON.stringify({ from: env.FROM_EMAIL, to: [recipient], subject, text: body,
          ...(resume ? { attachments: [await attachment(resume)] } : {}) })
      });
      return email.ok ? answer(200, true) : answer(502);
    } catch {
      return answer(502);
    }
  }
};
