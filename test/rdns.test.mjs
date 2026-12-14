// GORUNUR test p4 (Mimar, IS-20261213-06 gcptr-yuz). BU DOSYAYI DEGISTIRME. Calistir: node --test test/rdns.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('rdns tools: get is read-only, set needs confirm (API 2.49.0)', async () => {
  const { createGyroServer } = await import('../src/server.js');
  const calls = [];
  const fetchImpl = async (u, o) => { calls.push([o.method, String(u), o.body]); return new Response('{"data":[{"ip":"203.0.113.10","hostname":"mail.gyroproje.com","version":"ipv4","status":"pending","default":false,"error":null}]}', { status: 200 }); };
  const t = createGyroServer({ token: 'wck_test', apiUrl: 'https://api.example/api/v1/client', fetchImpl })._registeredTools;
  assert.equal(t.get_server_rdns.annotations.readOnlyHint, true);
  const r = await t.set_server_rdns.handler({ server_id: 7, ip: '203.0.113.10', hostname: 'mail.gyroproje.com' }, {});
  assert.match(r.content[0].text, /Not done/);
  assert.equal(calls.length, 0);
  await t.set_server_rdns.handler({ server_id: 7, ip: '203.0.113.10', hostname: 'mail.gyroproje.com', confirm: true }, {});
  assert.equal(calls[0][0], 'PUT');
  assert.equal(calls[0][1], 'https://api.example/api/v1/client/cloud/servers/7/rdns');
  assert.deepEqual(JSON.parse(calls[0][2]), { ip: '203.0.113.10', hostname: 'mail.gyroproje.com' });
});
