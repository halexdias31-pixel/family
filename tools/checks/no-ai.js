/* @family. — tools/checks/no-ai.js NO AI ON THE SITE (owner, 28 Dec: "No AI on this site"): no front-end or backend file calls an AI service's
   API host or reads an AI service's key. Tools recognise things by their own measured rules (the LEGO recogniser's own measuring is plain
   maths, never flagged). Comments are left out, so a sentence naming a service is not a call. Planted: an api.anthropic.com call added back.
   because: owner+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const HOSTS = ['api\\.anthropic\\.com', 'api\\.openai\\.com', '[\\w-]+\\.openai\\.azure\\.com', 'generativelanguage\\.googleapis\\.com',
  'aiplatform\\.googleapis\\.com', 'api\\.mistral\\.ai', 'api\\.cohere\\.(?:ai|com)', 'api\\.groq\\.com', 'openrouter\\.ai',
  'api-inference\\.huggingface\\.co', 'router\\.huggingface\\.co', 'api\\.deepseek\\.com', 'api\\.x\\.ai', 'api\\.together\\.xyz',
  'api\\.replicate\\.com', 'api\\.perplexity\\.ai', 'bedrock-runtime\\.[\\w-]+\\.amazonaws\\.com', 'vision\\.googleapis\\.com'];
const KEYS = '\\b(?:ANTHROPIC|CLAUDE|OPENAI|GEMINI|GOOGLE_AI|MISTRAL|COHERE|GROQ|OPENROUTER|HUGGINGFACE|HF|DEEPSEEK|XAI|REPLICATE|PERPLEXITY)_(?:API_)?(?:KEY|TOKEN)\\b';
const RE = new RegExp('(?:' + HOSTS.join('|') + ')|' + KEYS + '|[\'"]anthropic-version[\'"]', 'i');
const list = (dir, ext) => { try { return fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith(ext)).map(f => (dir ? dir + '/' : '') + f); } catch (e) { return []; } };
function scan(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const files = list('backend', '.gs').concat(list('js', '.js'), list('', '.html'), ['data/settings/settings.json']);
  files.forEach(f => { let t; try { t = read(f); } catch (e) { return; } if (plant && plant.file === f) t = t.replace(plant.find, plant.put);
    const m = (f.endsWith('.json') ? t : strip(t)).match(RE); if (m) out.push(f + ' calls or keys an AI service: ' + m[0]); });
  return out;
}
module.exports = { fail: 'the site or backend calls an AI service', pass: 'nothing on the site or backend calls an AI service',
  run: (t, tr, p) => scan(t, p),
  breaks: [{ what: 'an api.anthropic.com call added back', file: 'backend/items.gs', find: 'epson: epsonAnswer_',
    put: 'see: () => UrlFetchApp.fetch(\'https://api.anthropic.com/v1/messages\'), epson: epsonAnswer_' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = scan(rd, null); f.forEach(x => console.error('no-ai: ' + x)); console.log('no-ai: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
