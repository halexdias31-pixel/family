#!/usr/bin/env node
/* @family. — tools/no-ai.js THE SITE NEVER USES AI (owner, 2 Dec): all marking, and everything else, is mechanical code. Fails when any
   tracked code or config (js/, backend/, tools/, data/settings/, .github/, package.json, index.html) calls an AI or LLM service: its API
   host, its SDK package, or its model endpoint. This file names them only to find them. because: keeper */
'use strict';
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
/* THE AI SERVICES: hosts, SDK packages and endpoints of every public LLM API. because: keeper */
const AI = new RegExp([
  'api\\.openai\\.com', 'openai\\.azure\\.com', 'api\\.anthropic\\.com', '@anthropic-ai/', 'generativelanguage\\.googleapis\\.com',
  'aiplatform\\.googleapis\\.com', '@google/generative-ai', '@google/genai', 'api\\.cohere\\.(?:ai|com)', 'api\\.mistral\\.ai',
  'api\\.groq\\.com', 'api\\.together\\.(?:xyz|ai)', 'api\\.replicate\\.com', 'api-inference\\.huggingface\\.co', 'router\\.huggingface\\.co',
  'bedrock-runtime', 'api\\.deepseek\\.com', 'api\\.perplexity\\.ai', 'api\\.x\\.ai', 'openrouter\\.ai/api', 'api\\.fireworks\\.ai',
  '/v1/chat/completions', '/v1/completions', '/v1/messages\\b', ':generateContent', 'require\\([\'"]openai[\'"]\\)', 'from [\'"]openai[\'"]',
  '"openai"\\s*:', 'langchain', 'ollama'
].join('|'), 'i');
const files = execSync('git ls-files js backend tools data/settings .github package.json index.html', { cwd: ROOT }).toString().split('\n')
  .filter(f => f && f !== 'tools/no-ai.js' && /\.(js|gs|json|ya?ml|html|py|sh)$/.test(f));
const bad = [];
files.forEach(f => { const p = path.join(ROOT, f); if (!fs.existsSync(p)) return;
  fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { const m = l.match(AI); if (m) bad.push(f + ':' + (i + 1) + ' ' + m[0]); }); });
if (bad.length) { console.log('no-ai: the site never uses AI (owner, 2 Dec); these call an AI service:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('no-ai: ' + files.length + ' files, no AI service called');
// @check (tools/check.js runs it in CI)
