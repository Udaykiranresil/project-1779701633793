// services/emailService.js
const axios = require("axios");

async function sendDeploymentEmail(toEmail, toName, repoUrl, repoName) {
  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  if (!BREVO_API_KEY) {
    console.warn("⚠️  BREVO_API_KEY not set — skipping email");
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #09090b; margin: 0; padding: 40px 20px; }
        .card { max-width: 520px; margin: 0 auto; background: #18181b; border: 1px solid #27272a; border-radius: 16px; padding: 40px; }
        .badge { display: inline-block; background: rgba(74,222,128,0.12); border: 1px solid rgba(74,222,128,0.3); color: #4ade80; border-radius: 20px; padding: 4px 14px; font-size: 13px; margin-bottom: 24px; }
        h1 { color: #fafafa; font-size: 22px; font-weight: 600; margin: 0 0 8px; letter-spacing: -0.02em; }
        p { color: rgba(250,250,250,0.5); font-size: 14px; line-height: 1.6; margin: 0 0 24px; }
        .repo-box { background: #09090b; border: 1px solid #27272a; border-radius: 10px; padding: 16px 20px; margin-bottom: 28px; }
        .repo-label { color: rgba(250,250,250,0.35); font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px; }
        .repo-name { color: #a78bfa; font-size: 15px; font-weight: 500; }
        .btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #6d28d9); color: #fff !important; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-size: 14px; font-weight: 500; }
        .footer { margin-top: 32px; padding-top: 24px; border-top: 1px solid #27272a; color: rgba(250,250,250,0.2); font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="badge">✓ Deployment successful</div>
        <h1>Your project is live on GitHub!</h1>
        <p>Hi ${toName}, your project has been successfully deployed to GitHub via MyBuilder.</p>
        <div class="repo-box">
          <div class="repo-label">Repository</div>
          <div class="repo-name">${repoName}</div>
        </div>
        <a href="${repoUrl}" class="btn">View Repository →</a>
        <div class="footer">Deployed with MyBuilder · <a href="${repoUrl}" style="color:#7c3aed;text-decoration:none;">${repoUrl}</a></div>
      </div>
    </body>
    </html>
  `;

  await axios.post(
    "https://api.brevo.com/v3/smtp/email",
    {
      sender: { name: "MyBuilder", email: process.env.BREVO_SENDER_EMAIL || "noreply@mybuilder.app" },
      to: [{ email: toEmail, name: toName }],
      subject: `🚀 Project deployed — ${repoName}`,
      htmlContent,
    },
    { headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json" } }
  );

  console.log(`📧 Deployment email sent to ${toEmail}`);
}

module.exports = { sendDeploymentEmail };
