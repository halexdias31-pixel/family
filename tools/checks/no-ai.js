/* @family. — tools/checks/no-ai.js THE SITE NEVER USES AI (owner, 2 Dec): all marking, and everything else, is mechanical code. Fails when any
   tracked code or config (js/, backend/, tools/, data/settings/, .github/, package.json, index.html) calls an AI or LLM service: its API
   host, its SDK package, or its model endpoint. This file names them only to find them. Run in-process by tools/check.js. because: keeper */
'use strict';
const AI = new RegExp([
  'api\\.openai\\.com', 'openai\\.azure\\.com', 'api\\.anthropic\\.com', '@anthropic-ai/', 'generativelanguage\\.googleapis\\.com',
  'aiplatform\\.googleapis\\.com', '@google/generative-ai', '@google/genai', 'api\\.cohere\\.(?:ai|com)', 'api\\.mistral\\.ai',
  'api\\.groq\\.com', 'api\\.together\\.(?:xyz|ai)', 'api\\.replicate\\.com', 'api-inference\\.huggingface\\.co', 'router\\.huggingface\\.co',
  'bedrock-runtime', 'api\\.deepseek\\.com', 'api\\.perplexity\\.ai', 'api\\.x\\.ai', 'openrouter\\.ai/api', 'api\\.fireworks\\.ai',
  '/v1/chat/completions', '/v1/completions', '/v1/messages\\b', ':generateContent', 'require\\([\'"]openai[\'"]\\)', 'from [\'"]openai[\'"]',
  '"openai"\\s*:', 'langchain', 'ollama'
].join('|'), 'i');
module.exports = {
  files: f => /^(js|backend|tools|data\/settings|\.github)\/|^(package\.json|index\.html)$/.test(f) && f !== 'tools/checks/no-ai.js' && /\.(js|gs|json|ya?ml|html|py|sh)$/.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => { const m = l.match(AI); return m ? f + ':' + (i + 1) + ' ' + m[0] : null; }).filter(Boolean),
  breaks: [['x.js', "fetch('https://api.openai.com/v1/chat/completions')"], ['x.json', '"@anthropic-ai/sdk": "1"'], ['x.gs', "UrlFetchApp.fetch(u + ':generateContent')"]],
  clean: [['x.js', "fetch('https://api.postcodes.io/postcodes/x')"]],
  fail: 'the site never uses AI (owner, 2 Dec); these call an AI service',
  pass: 'no AI service called'
};
