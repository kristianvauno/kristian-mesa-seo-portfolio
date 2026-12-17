const portfolio = 'https://kristian-mesa-seo-portfolio-04-sooty.vercel.app';
const inbox = 'Kristianmesa89@gmail.com';
const services = new Set([
  'Local SEO', 'Google Business Profile', 'Web development', 'Google Ads', 'Something else'
]);

// Only accept the visitor fields. The sender cannot set recipients, copies or redirects.
module.exports = async function inquiry(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ sent: false });
  }
  if (req.headers.origin && req.headers.origin !== portfolio) {
    return res.status(403).json({ sent: false });
  }
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return res.status(415).json({ sent: false });
  }

  const body = req.body || {};
  const field = key => typeof body[key] === 'string' ? body[key].trim() : '';
  const name = field('name');
  const email = field('email');
  const subject = field('subject');
  const message = field('message');
  if (body._honey || !name || name.length > 100 || /[\r\n]/.test(name) ||
      email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) ||
      !services.has(subject) || !message || message.length > 5000) {
    return res.status(422).json({ sent: false });
  }

  try {
    const response = await fetch('https://formsubmit.co/ajax/' + inbox, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Origin': portfolio,
        'Referer': portfolio + '/'
      },
      body: JSON.stringify({
        name, email, subject, message,
        _subject: 'New inquiry from Kristian Mesa portfolio — ' + subject,
        _captcha: 'false',
        _template: 'table'
      }),
      signal: AbortSignal.timeout(25000)
    });
    const result = await response.json();
    if (!response.ok || (result.success !== true && result.success !== 'true') ||
        /activat|confirm your email/i.test(result.message || '')) {
      return res.status(502).json({ sent: false });
    }
    return res.status(200).json({ sent: true });
  } catch (error) {
    return res.status(error.name === 'TimeoutError' ? 504 : 502).json({ sent: false });
  }
};
