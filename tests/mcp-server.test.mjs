import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { SCRIPTS_DIR, CME_VERSION } from '../scripts/lib/meta.mjs';

function queryMcpServer(requests) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(SCRIPTS_DIR, 'cme-mcp.mjs')], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const responses = [];
    let buf = '';

    proc.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed) {
          responses.push(JSON.parse(trimmed));
          if (responses.length >= requests.length) {
            proc.stdin.end();
          }
        }
      }
    });

    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) reject(new Error(`MCP exited with code ${code}`));
      else resolve(responses);
    });

    for (const req of requests) {
      proc.stdin.write(`${JSON.stringify(req)}\n`);
    }
  });
}

test('cme-mcp.mjs handles initialize, tools/list, cme_list_styles (16), and cme_list_presets (7)', async () => {
  const responses = await queryMcpServer([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
    { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'cme_list_styles', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'cme_list_presets', arguments: {} } }
  ]);

  assert.equal(responses.length, 4);
  assert.equal(responses[0].result.serverInfo.version, CME_VERSION);
  assert.ok(responses[1].result.tools.length >= 11);

  const styles = JSON.parse(responses[2].result.content[0].text);
  assert.equal(Object.keys(styles).length, 16);

  const presets = JSON.parse(responses[3].result.content[0].text);
  assert.equal(Object.keys(presets).length, 7);
});
