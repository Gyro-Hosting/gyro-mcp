// GORUNUR TEST — parca m1 (İŞ-20261201-20, MCP external_ref araclari). Bu dosyayi DEGISTIRME. node --test test/extref.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'https://api.example/api/v1/client';

async function tools() {
  const { createGyroServer } = await import('../src/server.js');
  const calls = [];
  const fetchImpl = async (u, o) => { calls.push([o.method, String(u), o.body]); return new Response('{"data":{"service_id":17200,"external_ref":"crm-1"}}', { status: 200 }); };
  return { t: createGyroServer({ token: 'wck_test', apiUrl: BASE, fetchImpl })._registeredTools, calls };
}

test('external_ref tools: registered with the right hints (m1)', async () => {
  const { t } = await tools();
  for (const n of ['get_service_external_ref', 'find_service_by_external_ref', 'set_service_external_ref', 'delete_service_external_ref']) assert.ok(t[n], n);
  assert.equal(t.get_service_external_ref.annotations.readOnlyHint, true);
  assert.equal(t.find_service_by_external_ref.annotations.readOnlyHint, true);
  assert.equal(t.set_service_external_ref.annotations.readOnlyHint, false);
  assert.equal(t.delete_service_external_ref.annotations.destructiveHint, true);
});

test('external_ref tools: reads call the API, writes need confirm (m1)', async () => {
  const { t, calls } = await tools();
  await t.get_service_external_ref.handler({ service_id: 17200 }, {});
  await t.find_service_by_external_ref.handler({ external_ref: 'crm-1' }, {});
  assert.deepEqual(calls.map((c) => c[0] + ' ' + c[1]), [
    `GET ${BASE}/cloud/services/17200/external_ref`,
    `GET ${BASE}/cloud/external-refs/crm-1`,
  ]);
  let r = await t.set_service_external_ref.handler({ service_id: 17200, external_ref: 'crm-2' }, {});
  assert.match(r.content[0].text, /Not done/);
  r = await t.delete_service_external_ref.handler({ service_id: 17200 }, {});
  assert.match(r.content[0].text, /Not done/);
  assert.equal(calls.length, 2);
  await t.set_service_external_ref.handler({ service_id: 17200, external_ref: 'crm-2', confirm: true }, {});
  assert.equal(calls[2][0], 'PUT');
  assert.equal(calls[2][1], `${BASE}/cloud/services/17200/external_ref`);
  assert.deepEqual(JSON.parse(calls[2][2]), { external_ref: 'crm-2' });
  await t.delete_service_external_ref.handler({ service_id: 17200, confirm: true }, {});
  assert.equal(calls[3][0] + ' ' + calls[3][1], `DELETE ${BASE}/cloud/services/17200/external_ref`);
});

test('list_services / list_servers: external_ref filter (m1)', async () => {
  const { t, calls } = await tools();
  await t.list_services.handler({ external_ref: 'crm-1' }, {});
  await t.list_servers.handler({ external_ref: 'crm-1' }, {});
  await t.list_servers.handler({}, {});
  assert.equal(calls[0][1], `${BASE}/cloud/services?external_ref=crm-1&limit=50`);
  assert.equal(calls[1][1], `${BASE}/cloud/servers?external_ref=crm-1&limit=50`);
  assert.equal(calls[2][1], `${BASE}/cloud/servers?limit=50`);
});
