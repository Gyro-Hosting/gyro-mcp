// SOE 07.12 (İŞ-20261201-20, kapı bulgusu): '.' / '..' refused by every external_ref input, list filters refuse invalid values.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = 'https://api.example/api/v1/client';

test('external_ref: "." and ".." refused, filters validated', async () => {
  const { createGyroServer } = await import('../src/server.js');
  const calls = [];
  const fetchImpl = async (u, o) => { calls.push([o.method, String(u)]); return new Response('{"data":{}}', { status: 200 }); };
  const t = createGyroServer({ token: 'wck_test', apiUrl: BASE, fetchImpl })._registeredTools;
  const ok = (tool, args) => t[tool].inputSchema.safeParse(args).success;
  for (const bad of ['.', '..', '', 'a b', 'a/b', '../x', 'ç', 'a'.repeat(129)]) {
    assert.equal(ok('find_service_by_external_ref', { external_ref: bad }), false, 'find ' + bad);
    assert.equal(ok('set_service_external_ref', { service_id: 5, external_ref: bad, confirm: true }), false, 'set ' + bad);
    assert.equal(ok('list_services', { external_ref: bad }), false, 'list_services ' + bad);
    assert.equal(ok('list_servers', { external_ref: bad }), false, 'list_servers ' + bad);
  }
  for (const good of ['...', '.a', 'a.', '..a', 'a..b', 'crm-1042', 'a:b.c_d-1', 'a'.repeat(128)]) {
    assert.equal(ok('find_service_by_external_ref', { external_ref: good }), true, 'find ' + good);
    assert.equal(ok('list_servers', { external_ref: good }), true, 'list_servers ' + good);
    assert.equal(ok('list_services', { external_ref: good }), true, 'list_services ' + good);
  }
  assert.equal(ok('list_servers', {}), true, 'filter stays optional');
});

test('find_service_by_external_ref: refs with ":" or ".." use the list filter', async () => {
  const { createGyroServer } = await import('../src/server.js');
  const calls = [];
  const fetchImpl = async (u, o) => {
    calls.push([o.method, String(u)]);
    const q = new URL(String(u)).searchParams.get('external_ref');
    const data = q === 'crm:1' || q === 'a..b' ? [{ id: 17200, type: 'server', status: 'active', product_line: 'cloud_server', name: 'x' }] : [];
    return new Response(JSON.stringify({ data, meta: { total: data.length, page: 1, limit: 5, next_page: 0 } }), { status: 200 });
  };
  const t = createGyroServer({ token: 'wck_test', apiUrl: BASE, fetchImpl })._registeredTools;
  let r = await t.find_service_by_external_ref.handler({ external_ref: 'crm:1' }, {});
  assert.equal(calls[0][0] + ' ' + calls[0][1], `GET ${BASE}/cloud/services?external_ref=crm%3A1&limit=5`);
  assert.ok(!r.isError);
  const d = JSON.parse(r.content[0].text).result.data;
  assert.deepEqual(d, { external_ref: 'crm:1', service_id: 17200, type: 'server', status: 'active', product_line: 'cloud_server' });
  r = await t.find_service_by_external_ref.handler({ external_ref: 'a..b' }, {});
  assert.equal(calls[1][1], `${BASE}/cloud/services?external_ref=a..b&limit=5`);
  assert.equal(JSON.parse(r.content[0].text).result.data.service_id, 17200);
  r = await t.find_service_by_external_ref.handler({ external_ref: 'crm:none' }, {});
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /external_ref_not_found/);
  assert.match(r.content[0].text, /"http_status": 404/);
  // plain refs keep the lookup endpoint
  await t.find_service_by_external_ref.handler({ external_ref: 'crm-1' }, {});
  assert.equal(calls[3][1], `${BASE}/cloud/external-refs/crm-1`);
});
