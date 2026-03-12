const https = require('https');

/**
 * JSONFIRST intent parser for AutoGen multi-agent pipelines.
 * Parse user messages into structured JDON before routing between AutoGen agents.
 *
 * @param {string} text - Raw natural language input
 * @param {string} apiKey - Your JSONFIRST API key
 * @param {object} [options] - { mode: 'ANTI_CREDIT_WASTE_V2' | 'MAX_PERFORMANCE' }
 * @returns {Promise<object>} JDON structured intent
 */
function parseIntent(text, apiKey, options = {}) {
  const payload = JSON.stringify({
    text,
    mode: options.mode || 'ANTI_CREDIT_WASTE_V2'
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'jsonfirst.com',
      path: '/api/convert',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('Invalid JSON response from JSONFIRST')); }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

/**
 * AutoGen-compatible message preprocessor.
 * Wrap your AutoGen agent's receive() to parse intent before acting.
 *
 * @param {string} text - Incoming message text
 * @param {string} apiKey - JSONFIRST API key
 * @returns {Promise<{jdon, routeTo}>} Structured intent + suggested agent to route to
 */
async function routeMessage(text, apiKey, routingMap = {}) {
  const jdon = await parseIntent(text, apiKey);
  const action = jdon.jdons?.[0]?.action?.normalized;
  const routeTo = routingMap[action] || 'default_agent';
  return { jdon, routeTo };
}

module.exports = { parseIntent, routeMessage };
