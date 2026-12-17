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
        _url: portfolio + '/',
        _subject: 'New inquiry from Kristian Mesa portfolio — ' + subject,
        _captcha: 'false',
        _template: 'table'
      }),
      signal: AbortSignal.timeout(25000)
    });
    // Report delivery failures without returning the provider's response or visitor data.
    if (!response.ok) return res.status(502).json({ sent: false, reason: 'upstream-' + response.status });
    const result = await response.json();
    if (/activat|confirm your email/i.test(result.message || ''))
      return res.status(502).json({ sent: false, reason: 'unconfirmed' });
    if (result.success !== true && result.success !== 'true')
      return res.status(502).json({ sent: false, reason: 'rejected' });
    return res.status(200).json({ sent: true });
  } catch (error) {
    if (error.name === 'TimeoutError') return res.status(504).json({ sent: false, reason: 'timeout' });
    return res.status(502).json({ sent: false, reason: error.name === 'SyntaxError' ? 'invalid-response' : 'connection' });
  }
};
