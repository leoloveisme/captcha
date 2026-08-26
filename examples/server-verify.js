// Example: verifying a captcha from a Node/Express backend as a final,
// trusted check before accepting a form submission (recommended — never
// trust a client-side "valid: true" alone).
//
// Usage: POST /signup { captchaId, captchaAnswer, ...restOfForm }

const CAPTCHA_SERVICE_URL = process.env.CAPTCHA_SERVICE_URL; // e.g. https://captcha.your-domain.com
const CAPTCHA_API_KEY = process.env.CAPTCHA_API_KEY;

export async function verifyCaptcha(id, answer) {
  const res = await fetch(`${CAPTCHA_SERVICE_URL}/api/v1/captcha/${id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': CAPTCHA_API_KEY },
    body: JSON.stringify({ answer }),
  });

  if (!res.ok) throw new Error(`captcha-service returned ${res.status}`);
  const { valid } = await res.json();
  return valid;
}

// app.post('/signup', async (req, res) => {
//   const { captchaId, captchaAnswer } = req.body;
//   if (!(await verifyCaptcha(captchaId, captchaAnswer))) {
//     return res.status(400).json({ error: 'Captcha verification failed' });
//   }
//   // ... create the account
// });
